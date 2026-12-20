-- =============================================================================
-- Simmer Seed Script: Common Cooking Ingredients & Standard Allergens
-- =============================================================================
-- Idempotent script safe to run multiple times without creating duplicates.
-- Note: `allergens.name` and `ingredients.name` do not have UNIQUE constraints
-- in the JPA schema, so existence checks (`WHERE NOT EXISTS`) are used there,
-- while `ingredient_allergens` uses `ON CONFLICT (ingredient_id, allergen_id) DO NOTHING`.
--
-- Nutritional values are realistic USDA-based estimates per 100g / 100ml.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Ensure identity sequences are synchronized with existing rows
-- -----------------------------------------------------------------------------
SELECT setval(
    pg_get_serial_sequence('allergens', 'id'),
    COALESCE((SELECT MAX(id) FROM allergens), 1),
    (SELECT COUNT(*) > 0 FROM allergens)
);

SELECT setval(
    pg_get_serial_sequence('ingredients', 'id'),
    COALESCE((SELECT MAX(id) FROM ingredients), 1),
    (SELECT COUNT(*) > 0 FROM ingredients)
);

-- -----------------------------------------------------------------------------
-- 1. Seed Standard Allergens
--    Reuses existing `Lactose` (already linked to Milk & Chocolate in DB)
--    alongside Gluten, Eggs, Peanuts, Fish, Soy, and Tree Nuts.
-- -----------------------------------------------------------------------------
INSERT INTO allergens (name)
SELECT v.name
FROM (VALUES
    ('Lactose'),
    ('Gluten'),
    ('Eggs'),
    ('Peanuts'),
    ('Fish'),
    ('Soy'),
    ('Tree Nuts')
) AS v(name)
WHERE NOT EXISTS (
    SELECT 1 FROM allergens a WHERE LOWER(a.name) = LOWER(v.name)
);

-- -----------------------------------------------------------------------------
-- 2. Seed Common Cooking Ingredients (per 100g / 100ml)
--    Skips any ingredient already present (case-insensitive match).
--    Also skips 'All-Purpose Flour' if generic 'Flour' already exists in DB.
-- -----------------------------------------------------------------------------
INSERT INTO ingredients (name, calories, proteins, carbs, fat)
SELECT v.name, v.calories, v.proteins, v.carbs, v.fat
FROM (VALUES
    -- Proteins
    ('Chicken Breast',     165.0, 31.0,  0.0,  3.6),
    ('Ground Beef',        215.0, 18.6,  0.0, 15.0),
    ('Pork Tenderloin',    143.0, 21.0,  0.0,  6.0),
    ('Salmon',             208.0, 20.4,  0.0, 13.4),
    ('Tuna',               132.0, 28.0,  0.0,  1.3),
    ('Eggs',               155.0, 13.0,  1.1, 11.0),
    ('Tofu',                76.0,  8.0,  1.9,  4.8),
    ('Bacon',              417.0, 12.6,  1.4, 39.7),

    -- Dairy
    ('Milk',                42.0,  3.4,  5.0,  1.0),
    ('Butter',             717.0,  0.9,  0.1, 81.1),
    ('Heavy Cream',        340.0,  2.8,  2.8, 36.1),
    ('Cheddar Cheese',     403.0, 24.9,  1.3, 33.1),
    ('Parmesan',           431.0, 38.5,  4.1, 28.6),
    ('Mozzarella',         280.0, 27.5,  3.1, 17.1),
    ('Greek Yogurt',        73.0, 10.0,  3.9,  1.9),
    ('Cream Cheese',       342.0,  5.9,  4.1, 34.2),

    -- Grains & Pasta
    ('White Rice',         365.0,  7.1, 80.0,  0.7),
    ('Basmati Rice',       356.0,  7.9, 78.0,  0.6),
    ('Spaghetti',          371.0, 13.0, 75.0,  1.5),
    ('Penne Pasta',        371.0, 13.0, 75.0,  1.5),
    ('All-Purpose Flour',  364.0, 10.0, 76.0,  1.0),
    ('Breadcrumbs',        395.0, 13.4, 72.0,  5.3),
    ('Rolled Oats',        389.0, 16.9, 66.3,  6.9),
    ('Tortilla',           312.0,  8.2, 52.2,  7.8),

    -- Vegetables & Aromatics
    ('Onion',               40.0,  1.1,  9.3,  0.1),
    ('Garlic',             149.0,  6.4, 33.1,  0.5),
    ('Tomato',              18.0,  0.9,  3.9,  0.2),
    ('Cherry Tomatoes',     18.0,  0.9,  3.9,  0.2),
    ('Potato',              77.0,  2.0, 17.5,  0.1),
    ('Carrot',              41.0,  0.9,  9.6,  0.2),
    ('Bell Pepper',         31.0,  1.0,  6.0,  0.3),
    ('Spinach',             23.0,  2.9,  3.6,  0.4),
    ('Broccoli',            34.0,  2.8,  6.6,  0.4),
    ('Mushroom',            22.0,  3.1,  3.3,  0.3),
    ('Ginger',              80.0,  1.8, 17.8,  0.8),
    ('Zucchini',            17.0,  1.2,  3.1,  0.3),
    ('Jalapeño',            29.0,  0.9,  6.5,  0.4),
    ('Cilantro',            23.0,  2.1,  3.7,  0.5),

    -- Pantry & Oils
    ('Olive Oil',          884.0,  0.0,  0.0, 100.0),
    ('Vegetable Oil',      884.0,  0.0,  0.0, 100.0),
    ('Soy Sauce',           53.0,  8.1,  4.9,  0.6),
    ('Tomato Paste',        82.0,  4.3, 18.9,  0.5),
    ('Coconut Milk',       197.0,  2.0,  2.8, 21.3),
    ('Honey',              304.0,  0.3, 82.4,  0.0),
    ('Sugar',              387.0,  0.0, 100.0, 0.0),
    ('Salt',                 0.0,  0.0,  0.0,  0.0),
    ('Black Pepper',       251.0, 10.4, 64.0,  3.3),
    ('Graham Crackers',    423.0,  6.9, 76.8, 10.1),
    ('Vanilla Extract',    288.0,  0.1, 12.7,  0.1),
    ('Lime Juice',          25.0,  0.4,  8.4,  0.1),

    -- Legumes & Nuts
    ('Chickpeas',          364.0, 19.3, 60.7,  6.0),
    ('Red Lentils',        358.0, 24.6, 63.4,  1.1),
    ('Peanuts',            567.0, 25.8, 16.1, 49.2),
    ('Almonds',            579.0, 21.2, 21.6, 49.9)
) AS v(name, calories, proteins, carbs, fat)
WHERE NOT EXISTS (
    SELECT 1
    FROM ingredients i
    WHERE LOWER(i.name) = LOWER(v.name)
       OR (LOWER(v.name) = 'all-purpose flour' AND LOWER(i.name) = 'flour')
);

-- -----------------------------------------------------------------------------
-- 3. Link Ingredients to Allergens in `ingredient_allergens`
-- -----------------------------------------------------------------------------
INSERT INTO ingredient_allergens (ingredient_id, allergen_id)
SELECT i.id, a.id
FROM (VALUES
    -- Dairy / Lactose
    ('Milk',              'Lactose'),
    ('Butter',            'Lactose'),
    ('Heavy Cream',       'Lactose'),
    ('Cheddar Cheese',    'Lactose'),
    ('Parmesan',          'Lactose'),
    ('Mozzarella',        'Lactose'),
    ('Greek Yogurt',      'Lactose'),
    ('Cream Cheese',      'Lactose'),

    -- Eggs
    ('Eggs',              'Eggs'),

    -- Gluten
    ('Flour',             'Gluten'),
    ('All-Purpose Flour', 'Gluten'),
    ('Spaghetti',         'Gluten'),
    ('Penne Pasta',       'Gluten'),
    ('Breadcrumbs',       'Gluten'),
    ('Rolled Oats',       'Gluten'),
    ('Tortilla',          'Gluten'),
    ('Soy Sauce',         'Gluten'),
    ('Graham Crackers',   'Gluten'),

    -- Fish
    ('Salmon',            'Fish'),
    ('Tuna',              'Fish'),

    -- Soy
    ('Tofu',              'Soy'),
    ('Soy Sauce',         'Soy'),

    -- Peanuts
    ('Peanuts',           'Peanuts'),

    -- Tree Nuts
    ('Almonds',           'Tree Nuts')
) AS m(ingredient_name, allergen_name)
JOIN ingredients i ON LOWER(i.name) = LOWER(m.ingredient_name)
JOIN allergens   a ON LOWER(a.name) = LOWER(m.allergen_name)
ON CONFLICT (ingredient_id, allergen_id) DO NOTHING;

COMMIT;
