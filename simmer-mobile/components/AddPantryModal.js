import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import CustomDatePickerModal from './CustomDatePickerModal';
import { API_BASE_URL, CURRENT_USER_ID } from '../constants/api';
import {
  formatDateToDisplay,
  validateAndConvertDate,
  displayDateToDateObj,
} from '../utils/dateUtils';

export default function AddPantryModal({ visible, onClose, onAdded }) {
  const [ingredients, setIngredients] = useState([]);
  const [units, setUnits] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [expirationDate, setExpirationDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      loadOptions();
    }
  }, [visible]);

  const loadOptions = async () => {
    setLoadingData(true);
    try {
      const [ingRes, unitRes] = await Promise.all([
        fetch(`${API_BASE_URL}/ingredients`),
        fetch(`${API_BASE_URL}/units`),
      ]);
      const ingData = await ingRes.json();
      const unitData = await unitRes.json();
      setIngredients(ingData);
      setUnits(unitData);
      if (unitData.length > 0 && !selectedUnit) {
        setSelectedUnit(unitData[0]);
      }
    } catch (error) {
      console.error('Error loading options:', error);
      Alert.alert('Error', 'Could not load ingredients and units.');
    } finally {
      setLoadingData(false);
    }
  };

  const resetForm = () => {
    setSearchQuery('');
    setSelectedIngredient(null);
    setQuantity('');
    setExpirationDate('');
    setShowDatePicker(false);
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      setExpirationDate(formatDateToDisplay(selectedDate));
      clearError('expirationDate');
    }
  };

  const handleSubmit = async () => {
    const newErrors = {};

    if (!selectedIngredient) {
      newErrors.ingredient = 'Please select an ingredient from the list.';
    }

    const trimmedQty = quantity.trim();
    const parsedQuantity = parseFloat(trimmedQty.replace(',', '.'));
    if (!trimmedQty) {
      newErrors.quantity = 'Please fill in the quantity.';
    } else if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      newErrors.quantity = 'Please enter a valid number.';
    }

    if (!selectedUnit) {
      newErrors.unit = 'Please select a measurement unit.';
    }

    const dateResult = validateAndConvertDate(expirationDate);
    if (!dateResult.valid) {
      newErrors.expirationDate = dateResult.error;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/pantry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: CURRENT_USER_ID,
          ingredientId: selectedIngredient.id,
          unitId: selectedUnit.id,
          quantity: parsedQuantity,
          expirationDate: dateResult.iso,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to add item.');
      }

      resetForm();
      onAdded();
      onClose();
    } catch (error) {
      console.error('Error adding pantry item:', error);
      Alert.alert('Error', 'Could not save ingredient to pantry.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredIngredients = ingredients.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Add to Pantry</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          {loadingData ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 40 }} />
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.label}>Ingredient</Text>
              <TextInput
                style={[styles.input, errors.ingredient && styles.inputError]}
                placeholder="Search ingredients..."
                placeholderTextColor={COLORS.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />

              <ScrollView
                style={styles.ingredientList}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
              >
                {filteredIngredients.map((item) => {
                  const isSelected = selectedIngredient?.id === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.ingredientRow, isSelected && styles.ingredientRowSelected]}
                      onPress={() => {
                        setSelectedIngredient(item);
                        clearError('ingredient');
                      }}
                    >
                      <Text
                        style={[
                          styles.ingredientRowText,
                          isSelected && styles.ingredientRowTextSelected,
                        ]}
                      >
                        {item.name}
                      </Text>
                      <Text style={styles.ingredientCalories}>{item.calories} kcal</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {errors.ingredient && <Text style={styles.errorText}>{errors.ingredient}</Text>}

              <Text style={styles.label}>Quantity</Text>
              <TextInput
                style={[styles.input, errors.quantity && styles.inputError]}
                placeholder="e.g. 500.0"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="decimal-pad"
                value={quantity}
                onChangeText={(text) => {
                  setQuantity(text);
                  clearError('quantity');
                }}
              />
              {errors.quantity && <Text style={styles.errorText}>{errors.quantity}</Text>}

              <Text style={styles.label}>Unit</Text>
              <View style={styles.unitContainer}>
                {units.map((unit) => {
                  const isSelected = selectedUnit?.id === unit.id;
                  return (
                    <TouchableOpacity
                      key={unit.id}
                      style={[styles.unitPill, isSelected && styles.unitPillSelected]}
                      onPress={() => {
                        setSelectedUnit(unit);
                        clearError('unit');
                      }}
                    >
                      <Text
                        style={[styles.unitPillText, isSelected && styles.unitPillTextSelected]}
                      >
                        {unit.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {errors.unit && <Text style={styles.errorText}>{errors.unit}</Text>}

              <Text style={styles.label}>Expiration Date (optional)</Text>
              <View style={[styles.dateInputRow, errors.expirationDate && styles.inputError]}>
                <TextInput
                  style={styles.dateTextInput}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={COLORS.textSecondary}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  value={expirationDate}
                  onChangeText={(text) => {
                    setExpirationDate(text);
                    clearError('expirationDate');
                  }}
                />
                <TouchableOpacity
                  style={styles.calendarButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
              {errors.expirationDate && (
                <Text style={styles.errorText}>{errors.expirationDate}</Text>
              )}

              <CustomDatePickerModal
                visible={showDatePicker}
                value={expirationDate}
                onSelect={(formattedDate) => {
                  setExpirationDate(formattedDate);
                  clearError('expirationDate');
                }}
                onClose={() => setShowDatePicker(false)}
              />

              <TouchableOpacity
                style={[styles.submitButton, submitting && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <Text style={styles.submitButtonText}>
                  {submitting ? 'Saving...' : 'Add Ingredient'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: 20,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FFF5F5',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
  },
  dateTextInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  calendarButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  ingredientList: {
    maxHeight: 140,
    marginTop: 8,
    backgroundColor: COLORS.white,
    borderRadius: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  ingredientRowSelected: {
    backgroundColor: COLORS.surface,
  },
  ingredientRowText: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  ingredientRowTextSelected: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  ingredientCalories: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  unitContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  unitPill: {
    backgroundColor: COLORS.surface,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  unitPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  unitPillTextSelected: {
    color: COLORS.white,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});