package com.simmer.simmer_backend.dto;

public class RecipeStepResponse {
    private Integer stepNumber;
    private String instruction;
    private Integer timerMinutes;

    public RecipeStepResponse(Integer stepNumber, String instruction, Integer timerMinutes) {
        this.stepNumber = stepNumber;
        this.instruction = instruction;
        this.timerMinutes = timerMinutes;
    }

    public Integer getStepNumber() {
        return stepNumber;
    }

    public String getInstruction() {
        return instruction;
    }

    public Integer getTimerMinutes() {
        return timerMinutes;
    }
}