package com.simmer.simmer_backend.dto;

public class NutritionInfo {
    private Integer calories;
    private Float proteins;
    private Float carbs;
    private Float fat;

    public NutritionInfo(Integer calories, Float proteins, Float carbs, Float fat) {
        this.calories = calories;
        this.proteins = proteins;
        this.carbs = carbs;
        this.fat = fat;
    }

    public Integer getCalories() {
        return calories;
    }

    public Float getProteins() {
        return proteins;
    }

    public Float getCarbs() {
        return carbs;
    }

    public Float getFat() {
        return fat;
    }
}