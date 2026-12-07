import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { API_BASE_URL } from '../constants/api';
import CustomDatePickerModal from './CustomDatePickerModal';
import {
  formatDateToDisplay,
  isoToDisplayDate,
  validateAndConvertDate,
  displayDateToDateObj,
} from '../utils/dateUtils';

export default function EditPantryModal({ visible, item, onClose, onUpdated }) {
  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(false);

  const [quantity, setQuantity] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [expirationDate, setExpirationDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && item) {
      setQuantity(String(item.quantity));
      setSelectedUnitId(item.unitId);
      setExpirationDate(isoToDisplayDate(item.expirationDate));
      setShowDatePicker(false);
      setErrors({});
      loadUnits();
    }
  }, [visible, item]);

  const loadUnits = async () => {
    setLoadingUnits(true);
    try {
      const response = await fetch(`${API_BASE_URL}/units`);
      const data = await response.json();
      setUnits(data);
    } catch (error) {
      console.error('Error loading units:', error);
    } finally {
      setLoadingUnits(false);
    }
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

  const handleSave = async () => {
    const newErrors = {};

    const trimmedQty = quantity.trim();
    const parsedQuantity = parseFloat(trimmedQty.replace(',', '.'));
    if (!trimmedQty) {
      newErrors.quantity = 'Please fill in the quantity.';
    } else if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      newErrors.quantity = 'Please enter a valid positive number.';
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
      const response = await fetch(`${API_BASE_URL}/pantry/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: parsedQuantity,
          unitId: selectedUnitId,
          expirationDate: dateResult.iso,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to update item.');
      }

      onUpdated();
      onClose();
    } catch (error) {
      console.error('Error updating pantry item:', error);
      Alert.alert('Error', 'Could not update pantry item.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!item) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Edit {item.ingredientName}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Quantity</Text>
          <TextInput
            style={[styles.input, errors.quantity && styles.inputError]}
            placeholder="e.g. 500"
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
          {loadingUnits ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
          ) : (
            <View style={styles.unitContainer}>
              {units.map((unit) => {
                const isSelected = selectedUnitId === unit.id;
                return (
                  <TouchableOpacity
                    key={unit.id}
                    style={[styles.unitPill, isSelected && styles.unitPillSelected]}
                    onPress={() => setSelectedUnitId(unit.id)}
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
          )}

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
            onPress={handleSave}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'Saving...' : 'Save Changes'}
            </Text>
          </TouchableOpacity>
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
    letterSpacing: 1,
    textTransform: 'uppercase',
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