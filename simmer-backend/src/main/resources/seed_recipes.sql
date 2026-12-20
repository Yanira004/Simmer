-- =============================================================================
-- Simmer Seed Script: 14 Varied Recipes with Ingredients & Cooking Steps
-- =============================================================================
-- Idempotent script safe to run multiple times without creating duplicates.
-- Skips any recipe whose title already exists (case-insensitive) and only
-- inserts recipe_ingredients and recipe_steps for newly inserted recipes.
-- Uses only existing ingredients from `ingredients` and existing units from `units`.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Ensure difficulty column exists & synchronize identity sequences
-- -----------------------------------------------------------------------------
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20);

SELECT setval(
    pg_get_serial_sequence('ingredients', 'id'),
    COALESCE((SELECT MAX(id) FROM ingredients), 1),
    (SELECT COUNT(*) > 0 FROM ingredients)
);

SELECT setval(
    pg_get_serial_sequence('recipes', 'id'),
    COALESCE((SELECT MAX(id) FROM recipes), 1),
    (SELECT COUNT(*) > 0 FROM recipes)
);

SELECT setval(
    pg_get_serial_sequence('recipe_ingredients', 'id'),
    COALESCE((SELECT MAX(id) FROM recipe_ingredients), 1),
    (SELECT COUNT(*) > 0 FROM recipe_ingredients)
);

SELECT setval(
    pg_get_serial_sequence('recipe_steps', 'id'),
    COALESCE((SELECT MAX(id) FROM recipe_steps), 1),
    (SELECT COUNT(*) > 0 FROM recipe_steps)
);

-- Ensure additional specialty ingredients exist (idempotent)
INSERT INTO ingredients (name, calories, proteins, carbs, fat)
SELECT v.name, v.calories, v.proteins, v.carbs, v.fat
FROM (VALUES
    ('Graham Crackers',    423.0,  6.9, 76.8, 10.1),
    ('Vanilla Extract',    288.0,  0.1, 12.7,  0.1),
    ('Jalapeño',            29.0,  0.9,  6.5,  0.4),
    ('Cilantro',            23.0,  2.1,  3.7,  0.5),
    ('Lime Juice',          25.0,  0.4,  8.4,  0.1)
) AS v(name, calories, proteins, carbs, fat)
WHERE NOT EXISTS (
    SELECT 1 FROM ingredients i WHERE LOWER(i.name) = LOWER(v.name)
);

INSERT INTO ingredient_allergens (ingredient_id, allergen_id)
SELECT i.id, a.id
FROM ingredients i
JOIN allergens   a ON LOWER(a.name) = 'gluten'
WHERE LOWER(i.name) = 'graham crackers'
ON CONFLICT (ingredient_id, allergen_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 1. Insert 14 Recipes (skip any recipe whose title already exists)
-- -----------------------------------------------------------------------------
CREATE TEMP TABLE _seeded_recipes (
    id    BIGINT,
    title VARCHAR(255)
) ON COMMIT DROP;

WITH inserted_recipes AS (
    INSERT INTO recipes (title, description, servings, image_url, prep_time, difficulty, is_personal, author_id)
    SELECT v.title, v.description, v.servings, v.image_url, v.prep_time, v.difficulty, false, NULL
    FROM (VALUES
        (
            'Garlic Butter Chicken',
            'Juicy pan-seared chicken breast basted in rich garlic butter with freshly cracked black pepper. Quick enough for any weeknight dinner.',
            2,
            'https://images.pexels.com/photos/5638529/pexels-photo-5638529.jpeg?auto=compress&cs=tinysrgb&w=800',
            '25 min',
            'Easy'
        ),
        (
            'Classic Cheese Omelette',
            'Fluffy French-style folded omelette filled with melted cheddar cheese and cooked gently in butter.',
            1,
            'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=800&q=80',
            '10 min',
            'Easy'
        ),
        (
            'Spaghetti Marinara',
            'Al dente spaghetti tossed in a bright, garlicky homemade tomato sauce and finished with grated Parmesan.',
            4,
            'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=800&q=80',
            '30 min',
            'Medium'
        ),
        (
            'Creamy Mushroom Pasta',
            'Tender penne pasta coated in a velvety garlic, mushroom, heavy cream, and Parmesan sauce.',
            3,
            'https://www.themealdb.com/images/media/meals/0jv5gx1661040802.jpg',
            '25 min',
            'Medium'
        ),
        (
            'Salmon & Broccoli Bowl',
            'Pan-seared Atlantic salmon served over fluffy basmati rice with tender roasted broccoli and a savory soy glaze.',
            2,
            'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
            '30 min',
            'Hard'
        ),
        (
            'Crispy Tofu Stir-Fry',
            'Golden crispy tofu tossed with bell pepper, carrot, zucchini, fresh ginger, and savory soy sauce over steamed white rice.',
            2,
            'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
            '25 min',
            'Medium'
        ),
        (
            'Red Lentil Coconut Curry',
            'Warming, creamy red lentil curry simmered in coconut milk with garlic, ginger, tomato paste, and fresh spinach.',
            4,
            'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=800&q=80',
            '35 min',
            'Medium'
        ),
        (
            'Chicken & Rice Skillet',
            'A comforting one-pan dinner of seared chicken breast simmered with white rice, sweet bell pepper, onion, and garlic.',
            3,
            'https://images.unsplash.com/photo-1516714435131-44d6b64dc6a2?auto=format&fit=crop&w=800&q=80',
            '40 min',
            'Hard'
        ),
        (
            'Spinach Mozzarella Quesadilla',
            'Crispy golden flour tortillas stuffed with wilted garlic spinach and gooey melted mozzarella cheese.',
            2,
            'https://images.pexels.com/photos/32351725/pexels-photo-32351725.jpeg?auto=compress&cs=tinysrgb&w=800',
            '15 min',
            'Easy'
        ),
        (
            'Honey Oat Pancakes',
            'Wholesome, tender pancakes made with rolled oats, flour, milk, and eggs, lightly sweetened and drizzled with honey.',
            2,
            'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
            '20 min',
            'Easy'
        ),
        (
            'Tuna & Chickpea Salad',
            'Protein-packed Mediterranean-inspired salad combining tuna, hearty chickpeas, sweet cherry tomatoes, onion, and olive oil.',
            2,
            'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
            '15 min',
            'Easy'
        ),
        (
            'Cheesy Baked Potatoes',
            'Fluffy oven-baked potatoes loaded with butter, melted cheddar cheese, crispy bacon, and a cool dollop of Greek yogurt.',
            2,
            'https://images.pexels.com/photos/34495400/pexels-photo-34495400.jpeg?auto=compress&cs=tinysrgb&w=800',
            '50 min',
            'Medium'
        ),
        (
            'Classic Baked Cheesecake',
            'Rich, velvety New York-style baked cheesecake with a buttery graham cracker crust and hints of pure vanilla.',
            8,
            'https://www.themealdb.com/images/media/meals/swttys1511385853.jpg',
            '75 min',
            'Hard'
        ),
        (
            'Simmered Mexican Salsa',
            'Vibrant, smoky red tomato salsa gently simmered with onion, garlic, jalapeño, fresh cilantro, and zesty lime juice.',
            4,
            'https://www.themealdb.com/images/media/meals/hkz4k71782590338.jpg',
            '25 min',
            'Easy'
        )
    ) AS v(title, description, servings, image_url, prep_time, difficulty)
    WHERE NOT EXISTS (
        SELECT 1 FROM recipes r WHERE LOWER(r.title) = LOWER(v.title)
    )
    RETURNING id, title
)
INSERT INTO _seeded_recipes (id, title)
SELECT id, title FROM inserted_recipes;

-- -----------------------------------------------------------------------------
-- 2. Insert Recipe Ingredients (4-8 ingredients per recipe)
-- -----------------------------------------------------------------------------
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, unit_id, quantity)
SELECT r.id, i.id, u.id, v.quantity
FROM (VALUES
    -- 1. Garlic Butter Chicken (6)
    ('Garlic Butter Chicken',         'Chicken Breast',   'g',    400.0),
    ('Garlic Butter Chicken',         'Butter',           'g',     40.0),
    ('Garlic Butter Chicken',         'Olive Oil',        'tbsp',   1.0),
    ('Garlic Butter Chicken',         'Garlic',           'g',     20.0),
    ('Garlic Butter Chicken',         'Salt',             'tsp',    1.0),
    ('Garlic Butter Chicken',         'Black Pepper',     'tsp',    0.5),

    -- 2. Classic Cheese Omelette (6)
    ('Classic Cheese Omelette',       'Eggs',             'pcs',    3.0),
    ('Classic Cheese Omelette',       'Milk',             'ml',    30.0),
    ('Classic Cheese Omelette',       'Cheddar Cheese',   'g',     45.0),
    ('Classic Cheese Omelette',       'Butter',           'g',     15.0),
    ('Classic Cheese Omelette',       'Salt',             'tsp',    0.5),
    ('Classic Cheese Omelette',       'Black Pepper',     'tsp',    0.25),

    -- 3. Spaghetti Marinara (8)
    ('Spaghetti Marinara',            'Spaghetti',        'g',    320.0),
    ('Spaghetti Marinara',            'Tomato',           'g',    500.0),
    ('Spaghetti Marinara',            'Tomato Paste',     'tbsp',   2.0),
    ('Spaghetti Marinara',            'Onion',            'g',    100.0),
    ('Spaghetti Marinara',            'Garlic',           'g',     15.0),
    ('Spaghetti Marinara',            'Olive Oil',        'tbsp',   2.0),
    ('Spaghetti Marinara',            'Parmesan',         'g',     40.0),
    ('Spaghetti Marinara',            'Salt',             'tsp',    1.0),

    -- 4. Creamy Mushroom Pasta (8)
    ('Creamy Mushroom Pasta',         'Penne Pasta',      'g',    300.0),
    ('Creamy Mushroom Pasta',         'Mushroom',         'g',    250.0),
    ('Creamy Mushroom Pasta',         'Heavy Cream',      'ml',   200.0),
    ('Creamy Mushroom Pasta',         'Parmesan',         'g',     50.0),
    ('Creamy Mushroom Pasta',         'Butter',           'g',     25.0),
    ('Creamy Mushroom Pasta',         'Garlic',           'g',     12.0),
    ('Creamy Mushroom Pasta',         'Salt',             'tsp',    1.0),
    ('Creamy Mushroom Pasta',         'Black Pepper',     'tsp',    0.5),

    -- 5. Salmon & Broccoli Bowl (7)
    ('Salmon & Broccoli Bowl',        'Salmon',           'g',    300.0),
    ('Salmon & Broccoli Bowl',        'Basmati Rice',     'g',    160.0),
    ('Salmon & Broccoli Bowl',        'Broccoli',         'g',    220.0),
    ('Salmon & Broccoli Bowl',        'Soy Sauce',        'tbsp',   2.0),
    ('Salmon & Broccoli Bowl',        'Olive Oil',        'tbsp',   2.0),
    ('Salmon & Broccoli Bowl',        'Garlic',           'g',     10.0),
    ('Salmon & Broccoli Bowl',        'Black Pepper',     'tsp',    0.5),

    -- 6. Crispy Tofu Stir-Fry (8)
    ('Crispy Tofu Stir-Fry',          'Tofu',             'g',    300.0),
    ('Crispy Tofu Stir-Fry',          'White Rice',       'g',    160.0),
    ('Crispy Tofu Stir-Fry',          'Bell Pepper',      'g',    150.0),
    ('Crispy Tofu Stir-Fry',          'Carrot',           'g',    100.0),
    ('Crispy Tofu Stir-Fry',          'Zucchini',         'g',    150.0),
    ('Crispy Tofu Stir-Fry',          'Soy Sauce',        'tbsp',   3.0),
    ('Crispy Tofu Stir-Fry',          'Ginger',           'g',     15.0),
    ('Crispy Tofu Stir-Fry',          'Vegetable Oil',    'tbsp',   2.0),

    -- 7. Red Lentil Coconut Curry (8)
    ('Red Lentil Coconut Curry',      'Red Lentils',      'g',    250.0),
    ('Red Lentil Coconut Curry',      'Coconut Milk',     'ml',   400.0),
    ('Red Lentil Coconut Curry',      'Onion',            'g',    120.0),
    ('Red Lentil Coconut Curry',      'Garlic',           'g',     15.0),
    ('Red Lentil Coconut Curry',      'Ginger',           'g',     15.0),
    ('Red Lentil Coconut Curry',      'Tomato Paste',     'tbsp',   2.0),
    ('Red Lentil Coconut Curry',      'Spinach',          'g',    100.0),
    ('Red Lentil Coconut Curry',      'Vegetable Oil',    'tbsp',   1.0),

    -- 8. Chicken & Rice Skillet (8)
    ('Chicken & Rice Skillet',        'Chicken Breast',   'g',    450.0),
    ('Chicken & Rice Skillet',        'White Rice',       'g',    240.0),
    ('Chicken & Rice Skillet',        'Onion',            'g',    100.0),
    ('Chicken & Rice Skillet',        'Bell Pepper',      'g',    140.0),
    ('Chicken & Rice Skillet',        'Garlic',           'g',     12.0),
    ('Chicken & Rice Skillet',        'Olive Oil',        'tbsp',   2.0),
    ('Chicken & Rice Skillet',        'Salt',             'tsp',    1.0),
    ('Chicken & Rice Skillet',        'Black Pepper',     'tsp',    0.5),

    -- 9. Spinach Mozzarella Quesadilla (6)
    ('Spinach Mozzarella Quesadilla', 'Tortilla',         'pcs',    2.0),
    ('Spinach Mozzarella Quesadilla', 'Mozzarella',       'g',    140.0),
    ('Spinach Mozzarella Quesadilla', 'Spinach',          'g',    120.0),
    ('Spinach Mozzarella Quesadilla', 'Garlic',           'g',      8.0),
    ('Spinach Mozzarella Quesadilla', 'Butter',           'g',     15.0),
    ('Spinach Mozzarella Quesadilla', 'Salt',             'tsp',    0.5),

    -- 10. Honey Oat Pancakes (7)
    ('Honey Oat Pancakes',            'Rolled Oats',      'g',     80.0),
    ('Honey Oat Pancakes',            'Flour',            'g',     80.0),
    ('Honey Oat Pancakes',            'Milk',             'ml',   200.0),
    ('Honey Oat Pancakes',            'Eggs',             'pcs',    2.0),
    ('Honey Oat Pancakes',            'Honey',            'tbsp',   2.0),
    ('Honey Oat Pancakes',            'Butter',           'g',     20.0),
    ('Honey Oat Pancakes',            'Salt',             'tsp',    0.25),

    -- 11. Tuna & Chickpea Salad (7)
    ('Tuna & Chickpea Salad',         'Tuna',             'g',    180.0),
    ('Tuna & Chickpea Salad',         'Chickpeas',        'g',    200.0),
    ('Tuna & Chickpea Salad',         'Cherry Tomatoes',  'g',    150.0),
    ('Tuna & Chickpea Salad',         'Onion',            'g',     50.0),
    ('Tuna & Chickpea Salad',         'Olive Oil',        'tbsp',   2.0),
    ('Tuna & Chickpea Salad',         'Salt',             'tsp',    0.5),
    ('Tuna & Chickpea Salad',         'Black Pepper',     'tsp',    0.5),

    -- 12. Cheesy Baked Potatoes (7)
    ('Cheesy Baked Potatoes',         'Potato',           'g',    500.0),
    ('Cheesy Baked Potatoes',         'Cheddar Cheese',   'g',     80.0),
    ('Cheesy Baked Potatoes',         'Bacon',            'g',     80.0),
    ('Cheesy Baked Potatoes',         'Butter',           'g',     20.0),
    ('Cheesy Baked Potatoes',         'Greek Yogurt',     'g',     60.0),
    ('Cheesy Baked Potatoes',         'Olive Oil',        'tbsp',   1.0),
    ('Cheesy Baked Potatoes',         'Salt',             'tsp',    1.0),

    -- 13. Classic Baked Cheesecake (7)
    ('Classic Baked Cheesecake',      'Graham Crackers',  'g',    200.0),
    ('Classic Baked Cheesecake',      'Butter',           'g',     80.0),
    ('Classic Baked Cheesecake',      'Cream Cheese',     'g',    600.0),
    ('Classic Baked Cheesecake',      'Sugar',            'g',    180.0),
    ('Classic Baked Cheesecake',      'Eggs',             'pcs',    3.0),
    ('Classic Baked Cheesecake',      'Heavy Cream',      'ml',   200.0),
    ('Classic Baked Cheesecake',      'Vanilla Extract',  'tsp',    2.0),

    -- 14. Simmered Mexican Salsa (8)
    ('Simmered Mexican Salsa',        'Tomato',           'g',    500.0),
    ('Simmered Mexican Salsa',        'Onion',            'g',    100.0),
    ('Simmered Mexican Salsa',        'Garlic',           'g',     15.0),
    ('Simmered Mexican Salsa',        'Jalapeño',         'g',     30.0),
    ('Simmered Mexican Salsa',        'Cilantro',         'g',     20.0),
    ('Simmered Mexican Salsa',        'Lime Juice',       'ml',    30.0),
    ('Simmered Mexican Salsa',        'Olive Oil',        'tbsp',   1.0),
    ('Simmered Mexican Salsa',        'Salt',             'tsp',    1.0)
) AS v(recipe_title, ingredient_name, unit_name, quantity)
JOIN _seeded_recipes r ON LOWER(r.title) = LOWER(v.recipe_title)
JOIN ingredients     i ON LOWER(i.name)  = LOWER(v.ingredient_name)
JOIN units           u ON LOWER(u.name)  = LOWER(v.unit_name);

-- -----------------------------------------------------------------------------
-- 3. Insert Recipe Steps (3-5 steps per recipe)
-- -----------------------------------------------------------------------------
INSERT INTO recipe_steps (recipe_id, step_number, instruction, timer_minutes)
SELECT r.id, v.step_number, v.instruction, v.timer_minutes
FROM (VALUES
    -- 1. Garlic Butter Chicken (4 steps)
    ('Garlic Butter Chicken', 1, 'Pat the chicken breasts dry and season both sides evenly with salt and black pepper. Finely mince the garlic.', NULL),
    ('Garlic Butter Chicken', 2, 'Heat olive oil in a skillet over medium-high heat and sear the chicken breasts until golden brown on the first side.', 6),
    ('Garlic Butter Chicken', 3, 'Flip the chicken, lower the heat to medium, and add butter and minced garlic. Baste the chicken continuously with the foaming garlic butter until cooked through.', 6),
    ('Garlic Butter Chicken', 4, 'Transfer the chicken to a warm plate and let it rest before slicing and spooning the pan sauce on top.', 3),

    -- 2. Classic Cheese Omelette (4 steps)
    ('Classic Cheese Omelette', 1, 'Whisk the eggs, milk, salt, and black pepper together in a bowl until smooth and frothy. Grate the cheddar cheese.', NULL),
    ('Classic Cheese Omelette', 2, 'Melt the butter in a non-stick skillet over medium-low heat until foaming, swirling to coat the surface.', 1),
    ('Classic Cheese Omelette', 3, 'Pour in the egg mixture and gently push the set edges toward the center while tilting the pan until mostly set.', 3),
    ('Classic Cheese Omelette', 4, 'Sprinkle cheddar cheese over one half, fold the omelette in half, and cook briefly until the cheese melts before serving.', 1),

    -- 3. Spaghetti Marinara (5 steps)
    ('Spaghetti Marinara', 1, 'Finely dice the onion and tomatoes, and mince the garlic. Bring a large pot of salted water to a boil.', NULL),
    ('Spaghetti Marinara', 2, 'Heat olive oil in a saucepan over medium heat and saute the diced onion until soft and translucent.', 5),
    ('Spaghetti Marinara', 3, 'Stir in the garlic and tomato paste for one minute, then add the diced tomatoes and salt and simmer until thickened.', 15),
    ('Spaghetti Marinara', 4, 'Cook the spaghetti in the boiling salted water until al dente, then drain, reserving a splash of pasta water.', 9),
    ('Spaghetti Marinara', 5, 'Toss the spaghetti into the marinara sauce with a splash of pasta water if needed and serve topped with grated Parmesan.', NULL),

    -- 4. Creamy Mushroom Pasta (4 steps)
    ('Creamy Mushroom Pasta', 1, 'Slice the mushrooms evenly, mince the garlic, and grate the Parmesan cheese.', NULL),
    ('Creamy Mushroom Pasta', 2, 'Boil the penne pasta in salted water until al dente, then drain and reserve a little pasta water.', 10),
    ('Creamy Mushroom Pasta', 3, 'Melt butter in a large skillet over medium-high heat and saute the mushrooms until deeply golden brown.', 6),
    ('Creamy Mushroom Pasta', 4, 'Stir in the garlic, pour in the heavy cream, season with salt and black pepper, and simmer gently before tossing in the penne and Parmesan.', 4),

    -- 5. Salmon & Broccoli Bowl (4 steps)
    ('Salmon & Broccoli Bowl', 1, 'Rinse the basmati rice until the water runs clear, cut the broccoli into florets, and mince the garlic.', NULL),
    ('Salmon & Broccoli Bowl', 2, 'Simmer the basmati rice covered in lightly salted water over low heat until fluffy and tender.', 15),
    ('Salmon & Broccoli Bowl', 3, 'Toss the broccoli with half the olive oil and garlic, then roast at 200 C until bright green and tender-crisp.', 12),
    ('Salmon & Broccoli Bowl', 4, 'Season the salmon with black pepper, pan-sear in the remaining olive oil for 4 minutes per side, drizzle with soy sauce, and assemble the bowls.', 8),

    -- 6. Crispy Tofu Stir-Fry (5 steps)
    ('Crispy Tofu Stir-Fry', 1, 'Press the tofu dry and cut into cubes. Thinly slice the bell pepper, carrot, and zucchini, and grate the ginger.', NULL),
    ('Crispy Tofu Stir-Fry', 2, 'Cook the white rice in boiling water over low heat until tender, then keep warm.', 15),
    ('Crispy Tofu Stir-Fry', 3, 'Heat vegetable oil in a wok or skillet over high heat and fry the tofu cubes until crispy and golden on all sides, then set aside.', 7),
    ('Crispy Tofu Stir-Fry', 4, 'Stir-fry the carrot, bell pepper, zucchini, and grated ginger in the same pan until crisp-tender.', 4),
    ('Crispy Tofu Stir-Fry', 5, 'Return the tofu to the pan, add soy sauce, toss briskly over high heat to coat, and serve over warm white rice.', 2),

    -- 7. Red Lentil Coconut Curry (4 steps)
    ('Red Lentil Coconut Curry', 1, 'Rinse the red lentils thoroughly. Finely chop the onion, mince the garlic, and grate the ginger.', NULL),
    ('Red Lentil Coconut Curry', 2, 'Heat vegetable oil in a pot over medium heat and saute the onion, garlic, and ginger until fragrant and softened.', 5),
    ('Red Lentil Coconut Curry', 3, 'Stir in the tomato paste, red lentils, coconut milk, and 400 ml water, then simmer covered until soft and creamy.', 20),
    ('Red Lentil Coconut Curry', 4, 'Fold in the fresh spinach and cook gently until wilted, then serve hot.', 2),

    -- 8. Chicken & Rice Skillet (4 steps)
    ('Chicken & Rice Skillet', 1, 'Cut the chicken breast into bite-sized chunks, dice the onion and bell pepper, mince the garlic, and rinse the white rice.', NULL),
    ('Chicken & Rice Skillet', 2, 'Heat olive oil in a deep skillet over medium-high heat, season the chicken with salt and black pepper, and brown it lightly.', 6),
    ('Chicken & Rice Skillet', 3, 'Add the onion, bell pepper, and garlic to the skillet and saute until softened and fragrant.', 4),
    ('Chicken & Rice Skillet', 4, 'Stir in the white rice and 500 ml water, bring to a boil, then cover and simmer on low heat until the rice is tender and fluffy.', 18),

    -- 9. Spinach Mozzarella Quesadilla (4 steps)
    ('Spinach Mozzarella Quesadilla', 1, 'Shred or thinly slice the mozzarella, rinse the spinach, and mince the garlic.', NULL),
    ('Spinach Mozzarella Quesadilla', 2, 'Melt half the butter in a skillet over medium heat and saute the spinach, garlic, and salt until just wilted, then set aside.', 3),
    ('Spinach Mozzarella Quesadilla', 3, 'Place a tortilla in the skillet with the remaining butter, top one half with mozzarella and cooked spinach, and fold over.', NULL),
    ('Spinach Mozzarella Quesadilla', 4, 'Toast each quesadilla over medium heat until crispy and golden on both sides with melted cheese inside, then slice into wedges.', 5),

    -- 10. Honey Oat Pancakes (4 steps)
    ('Honey Oat Pancakes', 1, 'Mix the rolled oats, flour, and salt in a bowl. Whisk the eggs, milk, and half the honey in a separate bowl.', NULL),
    ('Honey Oat Pancakes', 2, 'Fold the wet ingredients into the dry ingredients until just combined and let the batter rest so the oats soften.', 5),
    ('Honey Oat Pancakes', 3, 'Melt a little butter in a non-stick skillet over medium heat, pour in batter to form pancakes, and cook until bubbles form on top.', 3),
    ('Honey Oat Pancakes', 4, 'Flip the pancakes and cook until golden on the underside, then stack and drizzle with the remaining honey.', 2),

    -- 11. Tuna & Chickpea Salad (3 steps)
    ('Tuna & Chickpea Salad', 1, 'Drain and flake the tuna, rinse and drain the cooked chickpeas, halve the cherry tomatoes, and thinly slice the onion.', NULL),
    ('Tuna & Chickpea Salad', 2, 'Combine the tuna, chickpeas, cherry tomatoes, and onion in a large salad bowl.', NULL),
    ('Tuna & Chickpea Salad', 3, 'Drizzle with olive oil, season with salt and black pepper, toss gently, and let rest briefly before serving.', 5),

    -- 12. Cheesy Baked Potatoes (5 steps)
    ('Cheesy Baked Potatoes', 1, 'Preheat the oven to 200 C. Scrub the potatoes, prick all over with a fork, rub with olive oil, and coat with salt.', NULL),
    ('Cheesy Baked Potatoes', 2, 'Bake the potatoes directly on the oven rack until the skins are crisp and the insides are easily pierced with a fork.', 40),
    ('Cheesy Baked Potatoes', 3, 'Dice the bacon and fry in a skillet over medium heat until crispy, then transfer to paper towels to drain.', 6),
    ('Cheesy Baked Potatoes', 4, 'Split each baked potato lengthwise, fluff the insides with a fork, and stir in butter and grated cheddar cheese.', NULL),
    ('Cheesy Baked Potatoes', 5, 'Return the potatoes to the warm oven briefly until the cheese melts, then top with crispy bacon and Greek yogurt.', 3),

    -- 13. Classic Baked Cheesecake (5 steps)
    ('Classic Baked Cheesecake', 1, 'Crush the graham crackers into fine crumbs, mix thoroughly with melted butter, and press firmly into the bottom of a lined springform pan.', NULL),
    ('Classic Baked Cheesecake', 2, 'Bake the crust for 10 minutes until lightly golden, then remove from the oven and set aside.', 10),
    ('Classic Baked Cheesecake', 3, 'Beat the softened cream cheese and sugar until completely smooth, then mix in the eggs, heavy cream, and vanilla extract just until combined.', NULL),
    ('Classic Baked Cheesecake', 4, 'Pour the filling over the crust, smooth the top, and bake the cheesecake for 50 minutes until the edges are set and the center has a slight jiggle.', 50),
    ('Classic Baked Cheesecake', 5, 'Turn off the oven, let the cheesecake cool gradually to room temperature, and refrigerate until thoroughly chilled before slicing.', NULL),

    -- 14. Simmered Mexican Salsa (4 steps)
    ('Simmered Mexican Salsa', 1, 'Roughly chop the tomatoes, onion, garlic, and seeded jalapeño, and finely chop the fresh cilantro.', NULL),
    ('Simmered Mexican Salsa', 2, 'Pulse the tomatoes, onion, garlic, and jalapeño in a blender or food processor until coarsely blended to a chunky consistency.', NULL),
    ('Simmered Mexican Salsa', 3, 'Heat the olive oil in a saucepan, pour in the blended salsa with salt, and simmer over low heat for 15 minutes until thickened.', 15),
    ('Simmered Mexican Salsa', 4, 'Remove from heat, stir in the fresh cilantro and lime juice, adjust seasoning to taste, and serve warm or chilled.', NULL)
) AS v(recipe_title, step_number, instruction, timer_minutes)
JOIN _seeded_recipes r ON LOWER(r.title) = LOWER(v.recipe_title);

COMMIT;
