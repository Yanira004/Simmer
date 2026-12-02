package com.simmer.simmer_backend.repository;

import com.simmer.simmer_backend.model.Ingredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {
    List<Ingredient> findByNameContainingIgnoreCase(String name);

    @Query("SELECT i FROM Ingredient i WHERE i.id NOT IN " +
            "(SELECT i2.id FROM Ingredient i2 JOIN i2.allergens a WHERE a.id IN :allergenIds)")
    List<Ingredient> findIngredientsExcludingAllergens(@Param("allergenIds") List<Long> allergenIds);
}