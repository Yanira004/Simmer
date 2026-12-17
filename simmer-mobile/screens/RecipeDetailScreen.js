import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { API_BASE_URL as API_URL, CURRENT_USER_ID } from '../constants/api';

// Componentă dedicată pentru Simmer Timer (per pas)
function StepTimer({ minutes }) {
  const initialSeconds = minutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(initialSeconds);
  };

  return (
    <View style={styles.timerCard}>
      <View style={styles.timerHeader}>
        <View style={styles.timerDot} />
        <Text style={styles.timerLabel}>SIMMER TIMER</Text>
      </View>

      <View style={styles.timerDisplayRow}>
        <Text style={styles.timerPrefix}>Timer: </Text>
        <Text style={styles.timerValue}>{formatTime(secondsLeft)}</Text>
        <Text style={styles.timerSuffix}> {secondsLeft === 0 ? 'done!' : 'left'}</Text>
      </View>

      <View style={styles.timerButtonsRow}>
        <TouchableOpacity
          style={styles.timerPrimaryBtn}
          onPress={() => setRunning((prev) => !prev)}
        >
          <Ionicons
            name={running ? 'pause' : 'play'}
            size={14}
            color={COLORS.primary}
          />
          <Text style={styles.timerPrimaryBtnText}>
            {running ? 'Pause' : secondsLeft === 0 ? 'Done' : 'Start'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.timerSecondaryBtn} onPress={handleReset}>
          <Ionicons name="refresh" size={14} color={COLORS.white} />
          <Text style={styles.timerSecondaryBtnText}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function RecipeDetailScreen({ route, navigation }) {
  const { recipeId } = route.params;

  const [recipe, setRecipe] = useState(null);
  const [pantryIds, setPantryIds] = useState(new Set());
  const [servings, setServings] = useState(1);
  const [stayAwake, setStayAwake] = useState(true);

  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [checkedSteps, setCheckedSteps] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      const [recipeRes, pantryRes] = await Promise.all([
        fetch(`${API_URL}/recipes/${recipeId}`),
        fetch(`${API_URL}/pantry/${CURRENT_USER_ID}`),
      ]);

      if (!recipeRes.ok) {
        throw new Error(`Server error: ${recipeRes.status}`);
      }

      const recipeData = await recipeRes.json();
      setRecipe(recipeData);
      setServings(recipeData.servings || 1);

      if (pantryRes.ok) {
        const pantryData = await pantryRes.json();
        const ids = new Set(pantryData.map((item) => item.ingredient?.id ?? item.ingredientId));
        setPantryIds(ids);
      }
    } catch (err) {
      console.log('RECIPE DETAIL ERROR:', err);
      setError('Could not load recipe details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [recipeId]);

  const toggleIngredient = (id) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleStep = (stepNumber) => {
    setCheckedSteps((prev) => ({ ...prev, [stepNumber]: !prev[stepNumber] }));
  };

  const formatQuantity = (qty) => {
    if (qty == null) return '';
    const rounded = Math.round(qty * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Recipe not found.'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchDetail}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const baseServings = recipe.servings || 1;
  const scale = servings / baseServings;
  const nutrition = recipe.nutritionPerServing || {
    calories: 0,
    proteins: 0,
    carbs: 0,
    fat: 0,
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Hero Image + Overlay Controls */}
        <View style={styles.heroContainer}>
          {recipe.imageUrl ? (
            <Image source={{ uri: recipe.imageUrl }} style={styles.heroImage} />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}>
              <Ionicons name="restaurant-outline" size={48} color={COLORS.textSecondary} />
            </View>
          )}

          <SafeAreaView style={styles.heroOverlay}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stayAwakePill}
              onPress={() => setStayAwake((prev) => !prev)}
              activeOpacity={0.85}
            >
              <Ionicons name="sunny-outline" size={14} color={COLORS.white} />
              <Text style={styles.stayAwakeText}>Screen Stay Awake</Text>
              <View style={[styles.stayAwakeBadge, !stayAwake && styles.stayAwakeBadgeOff]}>
                <Text style={styles.stayAwakeBadgeText}>{stayAwake ? 'ON' : 'OFF'}</Text>
              </View>
            </TouchableOpacity>
          </SafeAreaView>
        </View>

        {/* Main Content Sheet */}
        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>SIMMER RECIPE</Text>
          <Text style={styles.title}>{recipe.title}</Text>

          {!!recipe.description && (
            <Text style={styles.description}>{recipe.description}</Text>
          )}

          {/* Meta Info + Allergens */}
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={14} color={COLORS.textPrimary} />
            <Text style={styles.metaBold}>{recipe.prepTime}</Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={styles.metaBold}>{recipe.ingredients?.length || 0} ingredients</Text>
          </View>

          {recipe.allergens && recipe.allergens.length > 0 && (
            <View style={styles.allergensRow}>
              <Ionicons name="alert-circle-outline" size={14} color={COLORS.accent} />
              <Text style={styles.allergensText}>
                Contains: {recipe.allergens.join(', ')}
              </Text>
            </View>
          )}

          {/* Servings Scaler */}
          <View style={styles.servingsCard}>
            <View>
              <Text style={styles.servingsTitle}>Servings</Text>
              <Text style={styles.servingsSubtitle}>
                Amounts shown for {servings} {servings === 1 ? 'person' : 'people'}
              </Text>
            </View>

            <View style={styles.servingsControls}>
              <TouchableOpacity
                style={styles.servingBtn}
                onPress={() => setServings((prev) => Math.max(1, prev - 1))}
              >
                <Ionicons name="remove" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>

              <Text style={styles.servingsValue}>{servings}</Text>

              <TouchableOpacity
                style={styles.servingBtn}
                onPress={() => setServings((prev) => prev + 1)}
              >
                <Ionicons name="add" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Nutrition Per Serving */}
          <Text style={styles.sectionMicroTitle}>NUTRITION · PER SERVING</Text>
          <View style={styles.nutritionRow}>
            <View style={styles.nutritionBox}>
              <Text style={styles.nutritionValue}>{nutrition.calories}</Text>
              <Text style={styles.nutritionLabel}>kcal</Text>
            </View>
            <View style={styles.nutritionBox}>
              <Text style={styles.nutritionValue}>{nutrition.proteins}g</Text>
              <Text style={styles.nutritionLabel}>Protein</Text>
            </View>
            <View style={styles.nutritionBox}>
              <Text style={styles.nutritionValue}>{nutrition.carbs}g</Text>
              <Text style={styles.nutritionLabel}>Carbs</Text>
            </View>
            <View style={styles.nutritionBox}>
              <Text style={styles.nutritionValue}>{nutrition.fat}g</Text>
              <Text style={styles.nutritionLabel}>Fat</Text>
            </View>
          </View>

          {/* Ingredients */}
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <View style={styles.listContainer}>
            {(recipe.ingredients || []).map((ing) => {
              const isChecked = !!checkedIngredients[ing.ingredientId];
              const inPantry = pantryIds.has(ing.ingredientId);
              const scaledQty = formatQuantity(ing.quantity * scale);

              return (
                <TouchableOpacity
                  key={ing.ingredientId}
                  style={styles.checkRow}
                  activeOpacity={0.7}
                  onPress={() => toggleIngredient(ing.ingredientId)}
                >
                  <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                    {isChecked && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
                  </View>

                  <Text style={[styles.checkText, isChecked && styles.checkTextDone]}>
                    {scaledQty} {ing.unitName} {ing.ingredientName}
                  </Text>

                  <View
                    style={[
                      styles.pantryBadge,
                      inPantry ? styles.pantryBadgeIn : styles.pantryBadgeMissing,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pantryBadgeText,
                        inPantry ? styles.pantryBadgeTextIn : styles.pantryBadgeTextMissing,
                      ]}
                    >
                      {inPantry ? 'In Pantry' : 'Missing'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.divider} />

          {/* Instructions */}
          <Text style={styles.sectionTitle}>Instructions</Text>
          <View style={styles.listContainer}>
            {(recipe.steps || []).map((step) => {
              const isDone = !!checkedSteps[step.stepNumber];
              return (
                <View key={step.stepNumber} style={styles.stepBlock}>
                  <TouchableOpacity
                    style={styles.checkRow}
                    activeOpacity={0.7}
                    onPress={() => toggleStep(step.stepNumber)}
                  >
                    <View style={[styles.checkbox, isDone && styles.checkboxChecked]}>
                      {isDone && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
                    </View>

                    <Text style={[styles.stepText, isDone && styles.checkTextDone]}>
                      {step.stepNumber}. {step.instruction}
                    </Text>
                  </TouchableOpacity>

                  {step.timerMinutes > 0 && <StepTimer minutes={step.timerMinutes} />}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  heroContainer: {
    position: 'relative',
    height: 250,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.border,
  },
  heroPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroOverlay: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 28,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stayAwakePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(43, 76, 59, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  stayAwakeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  stayAwakeBadge: {
    backgroundColor: '#E6F0EA',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  stayAwakeBadgeOff: {
    backgroundColor: COLORS.border,
  },
  stayAwakeBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 40,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: COLORS.accent,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  metaBold: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metaDot: {
    color: COLORS.textSecondary,
  },
  allergensRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  allergensText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.accent,
  },
  servingsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#EBF2EE',
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    marginBottom: 18,
  },
  servingsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  servingsSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  servingsControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  servingBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  servingsValue: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 20,
    textAlign: 'center',
  },
  sectionMicroTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  nutritionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  nutritionBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  nutritionLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  listContainer: {
    gap: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 21,
  },
  checkTextDone: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  pantryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pantryBadgeIn: {
    backgroundColor: '#E6F0EA',
  },
  pantryBadgeMissing: {
    backgroundColor: '#FBECE8',
  },
  pantryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pantryBadgeTextIn: {
    color: COLORS.primary,
  },
  pantryBadgeTextMissing: {
    color: COLORS.accent,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 22,
  },
  stepBlock: {
    gap: 10,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  timerCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    marginLeft: 32,
  },
  timerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  timerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#A8D5BA',
  },
  timerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#D4E7DC',
  },
  timerDisplayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 14,
  },
  timerPrefix: {
    fontSize: 14,
    color: '#D4E7DC',
  },
  timerValue: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
  },
  timerSuffix: {
    fontSize: 14,
    color: '#D4E7DC',
  },
  timerButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timerPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    paddingVertical: 10,
    borderRadius: 20,
  },
  timerPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  timerSecondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    paddingVertical: 10,
    borderRadius: 20,
  },
  timerSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
});