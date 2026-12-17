package com.simmer.simmer_backend.service;

import com.simmer.simmer_backend.dto.*;
import com.simmer.simmer_backend.model.*;
import com.simmer.simmer_backend.repository.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final RecipeIngredientRepository recipeIngredientRepository;
    private final RecipeStepRepository recipeStepRepository;
    private final UserPantryRepository userPantryRepository;

    public RecipeService(RecipeRepository recipeRepository,
            RecipeIngredientRepository recipeIngredientRepository,
            RecipeStepRepository recipeStepRepository,
            UserPantryRepository userPantryRepository) {
        this.recipeRepository = recipeRepository;
        this.recipeIngredientRepository = recipeIngredientRepository;
        this.recipeStepRepository = recipeStepRepository;
        this.userPantryRepository = userPantryRepository;
    }

    public List<RecipeResponse> getRecipes(String search, List<Long> excludeAllergenIds) {
        return findFilteredRecipes(search, excludeAllergenIds).stream()
                .map(this::toRecipeResponse)
                .collect(Collectors.toList());
    }

    public Optional<RecipeDetailResponse> getRecipeById(Long id) {
        return recipeRepository.findById(id).map(this::toRecipeDetailResponse);
    }

    public List<RecipeMatchResponse> getMatchedRecipes(Long userId, String search, List<Long> excludeAllergenIds) {
        Set<Long> pantryIngredientIds = userPantryRepository.findByUserId(userId).stream()
                .map(pantryItem -> pantryItem.getIngredient().getId())
                .collect(Collectors.toSet());

        List<Recipe> recipes = findFilteredRecipes(search, excludeAllergenIds);

        return recipes.stream()
                .map(recipe -> toRecipeMatchResponse(recipe, pantryIngredientIds))
                .sorted(Comparator
                        .comparingInt(RecipeMatchResponse::getMatchPercentage).reversed()
                        .thenComparingInt(r -> r.getMissingIngredients().size()))
                .collect(Collectors.toList());
    }

    private List<Recipe> findFilteredRecipes(String search, List<Long> excludeAllergenIds) {
        if (excludeAllergenIds != null && !excludeAllergenIds.isEmpty()) {
            List<Recipe> recipes = recipeRepository.findRecipesExcludingAllergens(excludeAllergenIds);
            if (search != null && !search.isBlank()) {
                String lowerSearch = search.toLowerCase();
                return recipes.stream()
                        .filter(r -> r.getTitle().toLowerCase().contains(lowerSearch))
                        .collect(Collectors.toList());
            }
            return recipes;
        } else if (search != null && !search.isBlank()) {
            return recipeRepository.findByTitleContainingIgnoreCase(search);
        } else {
            return recipeRepository.findAll();
        }
    }

    private RecipeResponse toRecipeResponse(Recipe recipe) {
        List<RecipeIngredient> ingredients = recipeIngredientRepository.findByRecipeId(recipe.getId());
        NutritionInfo nutrition = calculateNutritionPerServing(ingredients, recipe.getServings());
        List<String> allergens = extractAllergens(ingredients);

        return new RecipeResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDescription(),
                recipe.getServings(),
                recipe.getImageUrl(),
                recipe.getPrepTime(),
                recipe.getDifficulty(),
                nutrition,
                allergens);
    }

    private RecipeDetailResponse toRecipeDetailResponse(Recipe recipe) {
        List<RecipeIngredient> recipeIngredients = recipeIngredientRepository.findByRecipeId(recipe.getId());
        List<RecipeStep> recipeSteps = recipeStepRepository.findByRecipeIdOrderByStepNumberAsc(recipe.getId());

        NutritionInfo nutrition = calculateNutritionPerServing(recipeIngredients, recipe.getServings());
        List<String> allergens = extractAllergens(recipeIngredients);

        List<RecipeIngredientResponse> ingredientDtos = recipeIngredients.stream()
                .map(ri -> new RecipeIngredientResponse(
                        ri.getIngredient().getId(),
                        ri.getIngredient().getName(),
                        ri.getQuantity(),
                        ri.getUnit().getId(),
                        ri.getUnit().getName()))
                .collect(Collectors.toList());

        List<RecipeStepResponse> stepDtos = recipeSteps.stream()
                .map(s -> new RecipeStepResponse(
                        s.getStepNumber(),
                        s.getInstruction(),
                        s.getTimerMinutes()))
                .collect(Collectors.toList());

        return new RecipeDetailResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDescription(),
                recipe.getServings(),
                recipe.getImageUrl(),
                recipe.getPrepTime(),
                recipe.getDifficulty(),
                nutrition,
                allergens,
                ingredientDtos,
                stepDtos);
    }

    private RecipeMatchResponse toRecipeMatchResponse(Recipe recipe, Set<Long> pantryIngredientIds) {
        List<RecipeIngredient> recipeIngredients = recipeIngredientRepository.findByRecipeId(recipe.getId());
        NutritionInfo nutrition = calculateNutritionPerServing(recipeIngredients, recipe.getServings());
        List<String> allergens = extractAllergens(recipeIngredients);

        int matchedCount = 0;
        List<String> missingIngredients = new ArrayList<>();

        for (RecipeIngredient ri : recipeIngredients) {
            Long ingId = ri.getIngredient().getId();
            if (pantryIngredientIds.contains(ingId)) {
                matchedCount++;
            } else {
                missingIngredients.add(ri.getIngredient().getName());
            }
        }

        int totalCount = recipeIngredients.size();
        int matchPercentage = (totalCount == 0) ? 0 : (int) Math.round((matchedCount * 100.0) / totalCount);

        return new RecipeMatchResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDescription(),
                recipe.getServings(),
                recipe.getImageUrl(),
                recipe.getPrepTime(),
                recipe.getDifficulty(),
                nutrition,
                allergens,
                matchPercentage,
                matchedCount,
                totalCount,
                missingIngredients);
    }

    private NutritionInfo calculateNutritionPerServing(List<RecipeIngredient> ingredients, Integer servings) {
        double totalCalories = 0.0;
        double totalProteins = 0.0;
        double totalCarbs = 0.0;
        double totalFat = 0.0;

        for (RecipeIngredient ri : ingredients) {
            if (ri.getQuantity() == null || ri.getIngredient() == null || ri.getUnit() == null) {
                continue;
            }

            double factor = getHundredGramFactor(ri.getQuantity(), ri.getUnit().getName());
            Ingredient ing = ri.getIngredient();

            if (ing.getCalories() != null)
                totalCalories += factor * ing.getCalories();
            if (ing.getProteins() != null)
                totalProteins += factor * ing.getProteins();
            if (ing.getCarbs() != null)
                totalCarbs += factor * ing.getCarbs();
            if (ing.getFat() != null)
                totalFat += factor * ing.getFat();
        }

        int divisor = (servings != null && servings > 0) ? servings : 1;

        return new NutritionInfo(
                (int) Math.round(totalCalories / divisor),
                roundOneDecimal(totalProteins / divisor),
                roundOneDecimal(totalCarbs / divisor),
                roundOneDecimal(totalFat / divisor));
    }

    private double getHundredGramFactor(float qty, String unitName) {
        String unit = unitName.toLowerCase();
        if (unit.equals("g") || unit.equals("ml")) {
            return qty / 100.0;
        } else if (unit.equals("kg") || unit.equals("l")) {
            return qty * 10.0;
        } else if (unit.equals("tbsp")) {
            return (qty * 15.0) / 100.0;
        } else if (unit.equals("tsp")) {
            return (qty * 5.0) / 100.0;
        } else {
            return (qty * 50.0) / 100.0;
        }
    }

    private float roundOneDecimal(double value) {
        return (float) (Math.round(value * 10.0) / 10.0);
    }

    private List<String> extractAllergens(List<RecipeIngredient> ingredients) {
        return ingredients.stream()
                .flatMap(ri -> ri.getIngredient().getAllergens().stream())
                .map(Allergen::getName)
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }
}