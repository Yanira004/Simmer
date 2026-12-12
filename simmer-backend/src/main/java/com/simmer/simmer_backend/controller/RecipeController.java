package com.simmer.simmer_backend.controller;

import com.simmer.simmer_backend.dto.RecipeDetailResponse;
import com.simmer.simmer_backend.dto.RecipeMatchResponse;
import com.simmer.simmer_backend.dto.RecipeResponse;
import com.simmer.simmer_backend.service.RecipeService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recipes")
@CrossOrigin(origins = "*")
public class RecipeController {

    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    // GET: /api/recipes
    // GET: /api/recipes?search=chicken
    // GET: /api/recipes?excludeAllergens=1,2
    // GET: /api/recipes?search=pasta&excludeAllergens=1
    @GetMapping
    public ResponseEntity<List<RecipeResponse>> getAllRecipes(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) List<Long> excludeAllergens) {
        return ResponseEntity.ok(recipeService.getRecipes(search, excludeAllergens));
    }

    // GET: /api/recipes/1
    @GetMapping("/{id}")
    public ResponseEntity<RecipeDetailResponse> getRecipeById(@PathVariable Long id) {
        return recipeService.getRecipeById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // GET: /api/recipes/match/1
    // GET: /api/recipes/match/1?search=chicken&excludeAllergens=1
    @GetMapping("/match/{userId}")
    public ResponseEntity<List<RecipeMatchResponse>> getMatchedRecipes(
            @PathVariable Long userId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) List<Long> excludeAllergens) {
        return ResponseEntity.ok(recipeService.getMatchedRecipes(userId, search, excludeAllergens));
    }
}