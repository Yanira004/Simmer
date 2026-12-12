package com.simmer.simmer_backend.dto;

import java.util.List;

public class RecipeResponse {
    private Long id;
    private String title;
    private String description;
    private Integer servings;
    private String imageUrl;
    private String prepTime;
    private Integer totalCalories;
    private List<String> allergens;

    public RecipeResponse(Long id, String title, String description, Integer servings, String imageUrl, String prepTime,
            Integer totalCalories, List<String> allergens) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.servings = servings;
        this.imageUrl = imageUrl;
        this.prepTime = prepTime;
        this.totalCalories = totalCalories;
        this.allergens = allergens;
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

    public Integer getTotalCalories() {
        return totalCalories;
    }

    public List<String> getAllergens() {
        return allergens;
    }

}
