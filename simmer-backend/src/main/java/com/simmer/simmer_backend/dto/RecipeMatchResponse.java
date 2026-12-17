package com.simmer.simmer_backend.dto;

import java.util.List;

public class RecipeMatchResponse {
    private Long id;
    private String title;
    private String description;
    private Integer servings;
    private String imageUrl;
    private String prepTime;
    private String difficulty;
    private NutritionInfo nutritionPerServing;
    private List<String> allergens;
    private Integer matchPercentage;
    private Integer matchedIngredientsCount;
    private Integer totalIngredientsCount;
    private List<String> missingIngredients;

    public RecipeMatchResponse(Long id, String title, String description, Integer servings,
            String imageUrl, String prepTime, String difficulty, NutritionInfo nutritionPerServing,
            List<String> allergens, Integer matchPercentage, Integer matchedIngredientsCount,
            Integer totalIngredientsCount, List<String> missingIngredients) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.servings = servings;
        this.imageUrl = imageUrl;
        this.prepTime = prepTime;
        this.difficulty = difficulty;
        this.nutritionPerServing = nutritionPerServing;
        this.allergens = allergens;
        this.matchPercentage = matchPercentage;
        this.matchedIngredientsCount = matchedIngredientsCount;
        this.totalIngredientsCount = totalIngredientsCount;
        this.missingIngredients = missingIngredients;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public Integer getServings() {
        return servings;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getPrepTime() {
        return prepTime;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public NutritionInfo getNutritionPerServing() {
        return nutritionPerServing;
    }

    public List<String> getAllergens() {
        return allergens;
    }

    public Integer getMatchPercentage() {
        return matchPercentage;
    }

    public Integer getMatchedIngredientsCount() {
        return matchedIngredientsCount;
    }

    public Integer getTotalIngredientsCount() {
        return totalIngredientsCount;
    }

    public List<String> getMissingIngredients() {
        return missingIngredients;
    }
}