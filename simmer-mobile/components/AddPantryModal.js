import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { API_BASE_URL, CURRENT_USER_ID } from '../constants/api';

export default function AddPantryModal({ visible, onClose, onAdded }) {
  const [ingredients, setIngredients] = useState([]);
  const [units, setUnits] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [expirationDate, setExpirationDate] = useState('');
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
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!selectedIngredient) {
      Alert.alert('Missing ingredient', 'Please select an ingredient.');
      return;
    }

    const parsedQuantity = parseFloat(quantity.replace(',', '.'));
    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      Alert.alert('Invalid quantity', 'Please enter a valid positive number.');
      return;
    }

    if (!selectedUnit) {
      Alert.alert('Missing unit', 'Please select a measurement unit.');
      return;
    }

    const trimmedDate = expirationDate.trim();
    if (trimmedDate && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      Alert.alert('Invalid date', 'Use format YYYY-MM-DD (e.g. 2026-12-31).');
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
          expirationDate: trimmedDate || null,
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
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.overlay}
      >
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
                style={styles.input}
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
                      onPress={() => setSelectedIngredient(item)}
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

              <Text style={styles.label}>Quantity</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 500"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="decimal-pad"
                value={quantity}
                onChangeText={setQuantity}
              />

              <Text style={styles.label}>Unit</Text>
              <View style={styles.unitContainer}>
                {units.map((unit) => {
                  const isSelected = selectedUnit?.id === unit.id;
                  return (
                    <TouchableOpacity
                      key={unit.id}
                      style={[styles.unitPill, isSelected && styles.unitPillSelected]}
                      onPress={() => setSelectedUnit(unit)}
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

              <Text style={styles.label}>Expiration Date (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textSecondary}
                value={expirationDate}
                onChangeText={setExpirationDate}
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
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