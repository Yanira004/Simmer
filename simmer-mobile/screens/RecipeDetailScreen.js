import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Vibration,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { API_BASE_URL as API_URL, CURRENT_USER_ID } from '../constants/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function extractMinutesFromText(text) {
  if (!text) return null;

  const minMatch = text.match(/(\d+)\s*(?:-\s*\d+\s*)?(?:minutes?|mins?)\b/i);
  if (minMatch) {
    const mins = parseInt(minMatch[1], 10);
    return mins > 0 ? mins : null;
  }

  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:-\s*\d+(?:\.\d+)?\s*)?(?:hours?|hrs?)\b/i);
  if (hourMatch) {
    const mins = Math.round(parseFloat(hourMatch[1]) * 60);
    return mins > 0 ? mins : null;
  }

  return null;
}

function StepTimer({ minutes }) {
  const [customMinutes, setCustomMinutes] = useState(minutes);
  const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
  const [running, setRunning] = useState(false);
  const [ringing, setRinging] = useState(false);

  const intervalRef = useRef(null);
  const endTimeRef = useRef(null);
  const notifIdRef = useRef(null);
  const player = useAudioPlayer(require('../assets/alarm.mp3'));

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      Vibration.cancel();
      try {
        player.pause();
      } catch {}
    };
  }, [player]);

  const cancelScheduledNotification = async () => {
    if (notifIdRef.current) {
      await Notifications.cancelScheduledNotificationAsync(notifIdRef.current).catch(() => {});
      notifIdRef.current = null;
    }
  };

  const scheduleNotification = async (seconds) => {
    await cancelScheduledNotification();
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;

    notifIdRef.current = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Simmer Timer Done!',
        body: `Your ${customMinutes}-minute cooking step is finished.`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, seconds),
      },
    });
  };

  const startAlarm = async () => {
    setRinging(true);
    Vibration.vibrate([0, 500, 400], true);

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
      });
      player.loop = true;
      player.seekTo(0);
      player.play();
    } catch (err) {
      console.log('ALARM SOUND ERROR:', err);
    }
  };

  const stopAlarm = async () => {
    setRinging(false);
    Vibration.cancel();
    try {
      player.pause();
      player.seekTo(0);
    } catch {}
  };

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setSecondsLeft(remaining);

        if (remaining <= 0) {
          clearInterval(intervalRef.current);
          setRunning(false);
          startAlarm();
        }
      }, 500);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleToggleRun = async () => {
    if (ringing) {
      await stopAlarm();
      return;
    }

    if (running) {
      setRunning(false);
      await cancelScheduledNotification();
    } else {
      const secsToRun = secondsLeft === 0 ? customMinutes * 60 : secondsLeft;
      setSecondsLeft(secsToRun);
      endTimeRef.current = Date.now() + secsToRun * 1000;
      setRunning(true);
      await scheduleNotification(secsToRun);
    }
  };

  const adjustMinutes = async (delta) => {
    if (ringing) await stopAlarm();

    if (running) {
      const nextSeconds = Math.max(60, secondsLeft + delta * 60);
      setSecondsLeft(nextSeconds);
      endTimeRef.current = Date.now() + nextSeconds * 1000;
      await scheduleNotification(nextSeconds);
    } else {
      const nextMins = Math.max(1, customMinutes + delta);
      setCustomMinutes(nextMins);
      setSecondsLeft(nextMins * 60);
    }
  };

  const handleReset = async () => {
    setRunning(false);
    await stopAlarm();
    await cancelScheduledNotification();
    setCustomMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  return (
    <View style={[styles.timerCard, ringing && styles.timerCardRinging]}>
      <View style={styles.timerHeader}>
        <View style={styles.timerDot} />
        <Text style={styles.timerLabel}>
          {ringing ? 'TIME IS UP!' : 'SIMMER TIMER'}
        </Text>
      </View>

      <View style={styles.timerDisplayRow}>
        <TouchableOpacity
          style={styles.timerAdjustBtn}
          onPress={() => adjustMinutes(-1)}
          activeOpacity={0.75}
        >
          <Ionicons name="remove" size={16} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.timerCenter}>
          <Text style={styles.timerValue}>{formatTime(secondsLeft)}</Text>
          <Text style={styles.timerSuffix}>
            {ringing ? 'ringing...' : secondsLeft === 0 ? 'done!' : `${customMinutes} min`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.timerAdjustBtn}
          onPress={() => adjustMinutes(1)}
          activeOpacity={0.75}
        >
          <Ionicons name="add" size={16} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.timerButtonsRow}>
        <TouchableOpacity style={styles.timerPrimaryBtn} onPress={handleToggleRun}>
          <Ionicons
            name={ringing ? 'volume-mute' : running ? 'pause' : 'play'}
            size={14}
            color={ringing ? COLORS.accent : COLORS.primary}
          />
          <Text
            style={[
              styles.timerPrimaryBtnText,
              ringing && { color: COLORS.accent },
            ]}
          >
            {ringing ? 'Stop Alarm' : running ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start'}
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
  const [activeStep, setActiveStep] = useState(null);
  const [copied, setCopied] = useState(false);
  const [cooked, setCooked] = useState(false);
  const [cooking, setCooking] = useState(false);
  const [cookSummary, setCookSummary] = useState(null);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      const [recipeRes, pantryRes] = await Promise.all([
        fetch(`${API_URL}/recipes/${recipeId}`),
        fetch(`${API_URL}/pantry/user/${CURRENT_USER_ID}`),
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
    setActiveStep((prev) => (prev === stepNumber ? null : stepNumber));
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

  const missingIngredients = (recipe.ingredients || []).filter(
    (ing) => !pantryIds.has(ing.ingredientId)
  );

  const handleCopyMissing = async () => {
    if (missingIngredients.length === 0) return;
    const lines = missingIngredients.map((ing) => {
      const scaledQty = formatQuantity(ing.quantity * scale);
      return `- ${scaledQty} ${ing.unitName} ${ing.ingredientName}`.trim();
    });

    const textToCopy = lines.join('\n');

    await Clipboard.setStringAsync(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDoneCooking  = async () => {
    if ( cooking || cooked ) return;

    try{
      setCooking(true);

      const res  = await fetch(
        `${API_URL}/pantry/user/${CURRENT_USER_ID}/cook/${recipeId}?servings=${servings}`,
        { method : 'POST' }
      );

      if(!res.ok){
        const errText = await res.text();
        throw new Error(errText || `Server error: ${res.status}`);
      }

      const summary = await res.json();
      setCooked(true);

      const pantryRes = await fetch(`${API_URL}/pantry/user/${CURRENT_USER_ID}`);
      if (pantryRes.ok) {
        const pantryData = await pantryRes.json();
        const ids = new Set(
          pantryData.map((item) => item.ingredient?.id ?? item.ingredientId)
        );
        setPantryIds(ids);
      }

      setCookSummary(summary);
    } catch (err) {
      console.log('COOK RECIPE ERROR:', err);
      Alert.alert('Error', 'Could not update your pantry. Please try again.');
    } finally {
      setCooking(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* 1. Poza fixă în fundal */}
      <View style={styles.heroContainer}>
        {recipe.imageUrl ? (
          <Image source={{ uri: recipe.imageUrl }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.heroPlaceholder]}>
            <Ionicons name="restaurant-outline" size={48} color={COLORS.textSecondary} />
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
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
            <Text style={styles.metaBold}>{recipe.difficulty}</Text>
          </View>

          {recipe.allergens && recipe.allergens.length > 0 && (
            <View style={styles.allergensRow}>
              <Ionicons name="alert-circle-outline" size={14} color={COLORS.accent} />
              <Text style={styles.allergensText}>
                Contains: {recipe.allergens.join(', ')}
              </Text>
            </View>
          )}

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

                  {!inPantry && (
                    <Ionicons
                      name="cart-outline"
                      size={18}
                      color={COLORS.accent}
                      style={{ marginLeft: 8 }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {missingIngredients.length > 0 && (
            <TouchableOpacity
              style={[styles.copyButton, copied && styles.copyButtonActive]}
              onPress={handleCopyMissing}
              activeOpacity={0.75}
            >
              <Text style={[styles.copyButtonText, copied && styles.copyButtonTextActive]}>
                {copied ? 'Copied!' : 'Copy missing ingredients'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Instructions */}
          <Text style={styles.sectionTitle}>Instructions</Text>
          <View style={styles.listContainer}>
            {(recipe.steps || []).map((step) => {
              const isActive = activeStep === step.stepNumber;
              const detectedMinutes = extractMinutesFromText(step.instruction);

              return (
                <View key={step.stepNumber} style={styles.stepBlock}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => toggleStep(step.stepNumber)}
                  >
                    <Text style={[styles.stepText, isActive && styles.stepTextActive]}>
                      {step.stepNumber}. {step.instruction}
                    </Text>
                  </TouchableOpacity>

                  {detectedMinutes && <StepTimer minutes={detectedMinutes} />}
                </View>
              );
            })}
          </View>

          {/* Mark as Cooked */}
          <TouchableOpacity
            style={[
              styles.cookedButton,
              cooked && styles.cookedButtonDone,
              cooking && { opacity: 0.7 },
            ]}
            onPress={handleDoneCooking}
            disabled={cooking || cooked}
            activeOpacity={0.8}
          >
            <View style={styles.cookedButtonMainRow}>
              {cooking ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={[styles.cookedButtonText, cooked && styles.cookedButtonTextDone]}>
                  {cooked ? 'Cooked · Pantry Updated' : 'Done Cooking'}
                </Text>
              )}
            </View>

            {!cooked && !cooking && (
              <Text style={styles.cookedButtonSubtext}>
                Deduct ingredients from my pantry
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 3. Butoanele flotante mereu vizibile sus */}
      <SafeAreaView
        edges={['top']}
        style={styles.heroOverlay}
        pointerEvents="box-none"
      >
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

        {/* Fereastra raport Done Cooking */}
        <Modal
        visible={cookSummary !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCookSummary(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="checkmark" size={28} color={COLORS.primary} />
            </View>

            <Text style={styles.modalEyebrow}>SIMMER PANTRY</Text>
            <Text style={styles.modalTitle}>Pantry Updated</Text>

            {cookSummary &&
            !cookSummary.updatedItems?.length &&
            !cookSummary.removedItems?.length &&
            !cookSummary.unitMismatchItems?.length ? (
              <Text style={styles.modalEmptyText}>
                None of these ingredients were found in your pantry.
              </Text>
            ) : (
              <View style={styles.modalSections}>
                {cookSummary?.updatedItems?.length > 0 && (
                  <View style={styles.modalSectionBox}>
                    <View style={styles.modalSectionHeader}>
                      <View style={[styles.modalDot, { backgroundColor: COLORS.primary }]} />
                      <Text style={styles.modalSectionLabel}>UPDATED QUANTITIES</Text>
                    </View>
                    <Text style={styles.modalSectionItems}>
                      {cookSummary.updatedItems.join(', ')}
                    </Text>
                  </View>
                )}

                {cookSummary?.removedItems?.length > 0 && (
                  <View style={styles.modalSectionBox}>
                    <View style={styles.modalSectionHeader}>
                      <View style={[styles.modalDot, { backgroundColor: COLORS.accent }]} />
                      <Text style={styles.modalSectionLabel}>USED UP & REMOVED</Text>
                    </View>
                    <Text style={styles.modalSectionItems}>
                      {cookSummary.removedItems.join(', ')}
                    </Text>
                  </View>
                )}

                {cookSummary?.unitMismatchItems?.length > 0 && (
                  <View style={styles.modalSectionBox}>
                    <View style={styles.modalSectionHeader}>
                      <View style={[styles.modalDot, { backgroundColor: COLORS.textSecondary }]} />
                      <Text style={styles.modalSectionLabel}>DIFFERENT UNITS (SKIPPED)</Text>
                    </View>
                    <Text style={styles.modalSectionItems}>
                      {cookSummary.unitMismatchItems.join(', ')}
                    </Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setCookSummary(null)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      </SafeAreaView>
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 240,
    flexGrow: 1,
  },
  heroOverlay: {
    position: 'absolute',
    top: 8,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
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
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    backgroundColor: COLORS.surface,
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
    backgroundColor: COLORS.background,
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
    backgroundColor: COLORS.surfaceSoft,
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
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 26,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  copyButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  copyButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  copyButtonTextActive: {
    color: COLORS.white,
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
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  stepTextActive: {
    fontSize: 16.5,
    fontWeight: '600',
    color: COLORS.primary,
    lineHeight: 24,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  timerCenter: {
    alignItems: 'center',
  },
  timerAdjustBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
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
  timerCardRinging: {
    backgroundColor: COLORS.accent,
  },
  cookedButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  cookedButtonMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cookedButtonDone: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  cookedButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  cookedButtonTextDone: {
    color: COLORS.primary,
  },
  cookedButtonSubtext: {
    fontSize: 11.5,
    color: COLORS.white,
    opacity: 0.72,
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 8,
  },
  modalIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#E6F0EA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalEyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.primary,
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  modalEmptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalSections: {
    width: '100%',
    gap: 10,
    marginBottom: 20,
  },
  modalSectionBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  modalDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  modalSectionLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
  },
  modalSectionItems: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  modalButton: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});