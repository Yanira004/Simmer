package com.simmer.simmer_backend.dto;

public class RecipeIngredientResponse {
    private Long ingredientId;
    private String ingredientName;
    private Float quantity;
    private Long unitId;
    private String unitName;

    public RecipeIngredientResponse(Long ingredientId, String ingredientName,
            Float quantity, Long unitId, String unitName) {
        this.ingredientId = ingredientId;
        this.ingredientName = ingredientName;
        this.quantity = quantity;
        this.unitId = unitId;
        this.unitName = unitName;
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public String getIngredientName() {
        return ingredientName;
    }

    public Float getQuantity() {
        return quantity;
    }

    public Long getUnitId() {
        return unitId;
    }

    public String getUnitName() {
        return unitName;
    }
}