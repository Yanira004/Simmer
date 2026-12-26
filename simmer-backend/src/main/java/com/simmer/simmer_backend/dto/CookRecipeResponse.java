package com.simmer.simmer_backend.dto;

import java.util.List;

public class CookRecipeResponse {
    private List<String> updatedItems;
    private List<String> removedItems;
    private List<String> skippedItems;
    private List<String> unitMismatchItems;

    public CookRecipeResponse(List<String> updatedItems, List<String> removedItems, List<String> skippedItems,
            List<String> unitMismatchItems) {
        this.updatedItems = updatedItems;
        this.removedItems = removedItems;
        this.skippedItems = skippedItems;
        this.unitMismatchItems = unitMismatchItems;
    }

    public List<String> getUpdatedItems() {
        return updatedItems;
    }

    public List<String> getRemovedItems() {
        return removedItems;
    }

    public List<String> getSkippedItems() {
        return skippedItems;
    }

    public List<String> getUnitMismatchItems() {
        return unitMismatchItems;
    }

}
