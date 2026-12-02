package com.simmer.simmer_backend.repository;

import com.simmer.simmer_backend.model.Recipe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {
    List<Recipe> findByTitleContainingIgnoreCase(String title);

    List<Recipe> findByAuthorId(Long authorId);

    List<Recipe> findByIsPersonal(Boolean isPersonal);

    @Query("SELECT r FROM Recipe r WHERE r.id NOT IN " +
            "(SELECT ri.recipe.id FROM RecipeIngredient ri JOIN ri.ingredient i JOIN i.allergens a WHERE a.id IN :allergenIds)")
    List<Recipe> findRecipesExcludingAllergens(@Param("allergenIds") List<Long> allergenIds);
}