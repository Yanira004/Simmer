package com.simmer.simmer_backend.service;

import com.simmer.simmer_backend.model.Ingredient;
import com.simmer.simmer_backend.model.Recipe;
import com.simmer.simmer_backend.model.RecipeIngredient;
import com.simmer.simmer_backend.model.Unit;
import com.simmer.simmer_backend.model.User;
import com.simmer.simmer_backend.model.UserPantry;
import com.simmer.simmer_backend.dto.CookRecipeResponse;
import com.simmer.simmer_backend.dto.PantryItemRequest;
import com.simmer.simmer_backend.dto.PantryItemResponse;
import com.simmer.simmer_backend.repository.IngredientRepository;
import com.simmer.simmer_backend.repository.RecipeIngredientRepository;
import com.simmer.simmer_backend.repository.RecipeRepository;
import com.simmer.simmer_backend.repository.UnitRepository;
import com.simmer.simmer_backend.repository.UserPantryRepository;
import com.simmer.simmer_backend.repository.UserRepository;
import com.simmer.simmer_backend.util.UnitConverter;

import jakarta.transaction.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

@Service
public class UserPantryService {

    private final UserPantryRepository userPantryRepository;
    private final UserRepository userRepository;
    private final IngredientRepository ingredientRepository;
    private final UnitRepository unitRepository;
    private final RecipeRepository recipeRepository;
    private final RecipeIngredientRepository recipeIngredientRepository;

    public UserPantryService(
            UserPantryRepository userPantryRepository,
            UserRepository userRepository,
            IngredientRepository ingredientRepository,
            UnitRepository unitRepository,
            RecipeRepository recipeRepository,
            RecipeIngredientRepository recipeIngredientRepository) {
        this.userPantryRepository = userPantryRepository;
        this.userRepository = userRepository;
        this.ingredientRepository = ingredientRepository;
        this.unitRepository = unitRepository;
        this.recipeRepository = recipeRepository;
        this.recipeIngredientRepository = recipeIngredientRepository;
    }

    private PantryItemResponse toResponse(UserPantry item) {
        return new PantryItemResponse(
                item.getId(),
                item.getIngredient().getId(),
                item.getIngredient().getName(),
                item.getIngredient().getCalories(),
                item.getQuantity(),
                item.getUnit().getId(),
                item.getUnit().getName(),
                item.getExpirationDate());
    }

    public List<PantryItemResponse> getPantryForUser(Long userId) {
        return userPantryRepository.findByUserId(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public PantryItemResponse addToPantry(PantryItemRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid userId: " + request.getUserId()));
        ;
        Ingredient ingredient = ingredientRepository.findById(request.getIngredientId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid ingredientId: " + request.getIngredientId()));
        ;
        Unit unit = unitRepository.findById(request.getUnitId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid unitId: " + request.getUnitId()));
        ;

        UserPantry pantryItem = new UserPantry();
        pantryItem.setUser(user);
        pantryItem.setIngredient(ingredient);
        pantryItem.setUnit(unit);
        pantryItem.setQuantity(request.getQuantity());
        pantryItem.setExpirationDate(request.getExpirationDate());

        UserPantry saved = userPantryRepository.save(pantryItem);
        return toResponse(saved);

    }

    public Optional<PantryItemResponse> updatePantryItem(Long id, PantryItemRequest request) {
        Optional<UserPantry> existingOpt = userPantryRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return Optional.empty();
        }

        UserPantry item = existingOpt.get();

        if (request.getQuantity() != null) {
            item.setQuantity(request.getQuantity());
        }

        if (request.getUnitId() != null) {
            Unit unit = unitRepository.findById(request.getUnitId())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid unitId: " + request.getUnitId()));
            item.setUnit(unit);
        }

        item.setExpirationDate(request.getExpirationDate());

        UserPantry updated = userPantryRepository.save(item);
        return Optional.of(toResponse(updated));
    }

    public boolean deletePantryItem(Long id) {
        if (!userPantryRepository.existsById(id)) {
            return false;
        }

        userPantryRepository.deleteById(id);
        return true;
    }

    @Transactional
    public CookRecipeResponse cookRecipe(Long userId, Long recipeId, Integer requestedServings) {
        if (!userRepository.existsById(userId)) {
            throw new IllegalArgumentException("Invalid userId: " + userId);
        }

        Recipe recipe = recipeRepository.findById(recipeId)
                .orElseThrow(() -> new IllegalArgumentException("Invalid recipeId: " + recipeId));

        List<RecipeIngredient> recipeIngredients = recipeIngredientRepository.findByRecipeId(recipeId);
        List<UserPantry> userPantryItems = userPantryRepository.findByUserId(userId);

        int baseServings = (recipe.getServings() != null && recipe.getServings() > 0) ? recipe.getServings() : 1;
        int targetServings = (requestedServings != null && requestedServings > 0) ? requestedServings : baseServings;
        float scale = (float) targetServings / baseServings;

        Map<Long, List<UserPantry>> pantryByIngredient = userPantryItems.stream()
                .collect(Collectors.groupingBy(item -> item.getIngredient().getId()));

        for (List<UserPantry> items : pantryByIngredient.values()) {
            items.sort(Comparator.comparing(
                    UserPantry::getExpirationDate,
                    Comparator.nullsLast(Comparator.naturalOrder())));
        }

        List<String> updatedItems = new ArrayList<>();
        List<String> removedItems = new ArrayList<>();
        List<String> skippedItems = new ArrayList<>();
        List<String> unitMismatchItems = new ArrayList<>();

        for (RecipeIngredient ri : recipeIngredients) {
            Long ingredientId = ri.getIngredient().getId();
            String ingredientName = ri.getIngredient().getName();
            List<UserPantry> matches = pantryByIngredient.get(ingredientId);

            if (matches == null || matches.isEmpty()) {
                skippedItems.add(ingredientName);
                continue;
            }

            float remainingNeeded = ri.getQuantity() * scale;
            String recipeUnit = ri.getUnit().getName();

            boolean anyDeducted = false;
            boolean anyUpdated = false;
            boolean anyRemoved = false;
            boolean hadUnitMismatch = false;

            for (UserPantry pantryItem : matches) {
                if (remainingNeeded <= 0.001f) {
                    break;
                }

                String pantryUnit = pantryItem.getUnit().getName();
                Optional<Float> neededInPantryUnitOpt = UnitConverter.convert(remainingNeeded, recipeUnit, pantryUnit);

                if (neededInPantryUnitOpt.isEmpty()) {
                    hadUnitMismatch = true;
                    continue;
                }

                float neededInPantryUnit = neededInPantryUnitOpt.get();
                float available = pantryItem.getQuantity();
                anyDeducted = true;

                if (available <= neededInPantryUnit + 0.01f) {
                    userPantryRepository.delete(pantryItem);
                    anyRemoved = true;

                    float consumedInRecipeUnit = UnitConverter.convert(available, pantryUnit, recipeUnit)
                            .orElse(remainingNeeded);
                    remainingNeeded = Math.max(0f, remainingNeeded - consumedInRecipeUnit);
                } else {
                    float newQuantity = Math.round((available - neededInPantryUnit) * 100f) / 100f;
                    pantryItem.setQuantity(newQuantity);
                    userPantryRepository.save(pantryItem);
                    anyUpdated = true;
                    remainingNeeded = 0f;
                }
            }

            if (!anyDeducted && hadUnitMismatch) {
                unitMismatchItems.add(ingredientName);
            } else if (anyRemoved && !anyUpdated) {
                removedItems.add(ingredientName);
            } else if (anyUpdated) {
                updatedItems.add(ingredientName);
            }
        }

        return new CookRecipeResponse(updatedItems, removedItems, skippedItems, unitMismatchItems);
    }

}