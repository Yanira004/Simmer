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

    public RecipeService(RecipeRepository recipeRepository,
            RecipeIngredientRepository recipeIngredientRepository,
            RecipeStepRepository recipeStepRepository) {
        this.recipeRepository = recipeRepository;
        this.recipeIngredientRepository = recipeIngredientRepository;
        this.recipeStepRepository = recipeStepRepository;
    }

    public List<RecipeResponse> getRecipes(String search, List<Long> excludeAllergenIds) {
        List<Recipe> recipes;

        if (excludeAllergenIds != null && !excludeAllergenIds.isEmpty()) {
            recipes = recipeRepository.findRecipesExcludingAllergens(excludeAllergenIds);
            if (search != null && !search.isBlank()) {
                String lowerSearch = search.toLowerCase();
                recipes = recipes.stream()
                        .filter(r -> r.getTitle().toLowerCase().contains(lowerSearch))
                        .collect(Collectors.toList());
            }
        } else if (search != null && !search.isBlank()) {
            recipes = recipeRepository.findByTitleContainingIgnoreCase(search);
        } else {
            recipes = recipeRepository.findAll();
        }

        return recipes.stream()
                .map(this::toRecipeResponse)
                .collect(Collectors.toList());
    }

    public Optional<RecipeDetailResponse> getRecipeById(Long id) {
        return recipeRepository.findById(id).map(this::toRecipeDetailResponse);
    }

    private RecipeResponse toRecipeResponse(Recipe recipe) {
        List<RecipeIngredient> ingredients = recipeIngredientRepository.findByRecipeId(recipe.getId());
        int totalCalories = calculateTotalCalories(ingredients);
        List<String> allergens = extractAllergens(ingredients);

        return new RecipeResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getDescription(),
                recipe.getServings(),
                recipe.getImageUrl(),
                recipe.getPrepTime(),
                totalCalories,
                allergens);
    }

    private RecipeDetailResponse toRecipeDetailResponse(Recipe recipe) {
        List<RecipeIngredient> recipeIngredients = recipeIngredientRepository.findByRecipeId(recipe.getId());
        List<RecipeStep> recipeSteps = recipeStepRepository.findByRecipeIdOrderByStepNumberAsc(recipe.getId());

        int totalCalories = calculateTotalCalories(recipeIngredients);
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
                totalCalories,
                allergens,
                ingredientDtos,
                stepDtos);
    }

    private int calculateTotalCalories(List<RecipeIngredient> ingredients) {
        double total = 0.0;
        for (RecipeIngredient ri : ingredients) {
            Float calPer100 = ri.getIngredient().getCalories();
            if (calPer100 == null || ri.getQuantity() == null)
                continue;

            String unit = ri.getUnit().getName().toLowerCase();
            float qty = ri.getQuantity();

            if (unit.equals("g") || unit.equals("ml")) {
                total += (qty / 100.0) * calPer100;
            } else if (unit.equals("kg") || unit.equals("l")) {
                total += qty * 10.0 * calPer100;
            } else if (unit.equals("tbsp")) {
                total += (qty * 15.0 / 100.0) * calPer100;
            } else if (unit.equals("tsp")) {
                total += (qty * 5.0 / 100.0) * calPer100;
            } else {
                total += (qty * 50.0 / 100.0) * calPer100;
            }
        }
        return (int) Math.round(total);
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