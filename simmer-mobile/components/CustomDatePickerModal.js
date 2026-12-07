import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { isoToDisplayDate, validateAndConvertDate } from '../utils/dateUtils';

export default function CustomDatePickerModal({ visible, value, onSelect, onClose }) {
  const parsed = validateAndConvertDate(value || '');
  const selectedIso = parsed.valid && parsed.iso ? parsed.iso : undefined;

  const today = new Date();
  const initialYear = selectedIso ? parseInt(selectedIso.slice(0, 4), 10) : today.getFullYear();
  const initialMonth = selectedIso ? parseInt(selectedIso.slice(5, 7), 10) : today.getMonth() + 1;

  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [showYearGrid, setShowYearGrid] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0);
  

  useEffect(() => {
    if (visible) {
      setViewYear(initialYear);
      setViewMonth(initialMonth);
      setShowYearGrid(false);
    }
  }, [visible, value]);

  const currentViewDate = `${viewYear}-${String(viewMonth).padStart(2, '0')}-01`;
  const years = Array.from({ length: 12 }, (_, i) => today.getFullYear() - 1 + i);

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Select Expiration Date</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.yearBar}>
            <TouchableOpacity
              style={styles.yearButton}
              onPress={() => setShowYearGrid((prev) => !prev)}
            >
              <Text style={styles.yearButtonText}>{viewYear}</Text>
              <Ionicons
                name={showYearGrid ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {showYearGrid ? (
            <View style={styles.yearGrid}>
              {years.map((yr) => {
                const isActive = yr === viewYear;
                return (
                  <TouchableOpacity
                    key={yr}
                    style={[styles.yearCell, isActive && styles.yearCellActive]}
                    onPress={() => {
                      setViewYear(yr);
                      setShowYearGrid(false);
                      setCalendarKey((k) => k + 1);
                    }}
                  >
                    <Text style={[styles.yearCellText, isActive && styles.yearCellTextActive]}>
                      {yr}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Calendar
              key={currentViewDate}
              current={currentViewDate}
              monthFormat="MMMM"
              onMonthChange={(m) => {
                setViewYear(m.year);
                setViewMonth(m.month);
              }}
              markedDates={
                selectedIso
                  ? {
                      [selectedIso]: {
                        selected: true,
                        selectedColor: COLORS.primary,
                        selectedTextColor: COLORS.white,
                      },
                    }
                  : {}
              }
              onDayPress={(day) => {
                onSelect(isoToDisplayDate(day.dateString));
                onClose();
              }}
              theme={{
                backgroundColor: COLORS.background,
                calendarBackground: COLORS.background,
                textSectionTitleColor: COLORS.textSecondary,
                selectedDayBackgroundColor: COLORS.primary,
                selectedDayTextColor: COLORS.white,
                todayTextColor: COLORS.accent,
                dayTextColor: COLORS.textPrimary,
                textDisabledColor: COLORS.border,
                arrowColor: COLORS.primary,
                monthTextColor: COLORS.primary,
                textMonthFontSize: 16,
                textMonthFontWeight: '700',
                textDayFontWeight: '500',
                textDayHeaderFontWeight: '600',
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 6,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  yearBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  yearArrow: {
    padding: 4,
  },
  yearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  yearButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    alignContent: 'center',
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 8,
  },
  yearCell: {
    width: '30%',
    paddingVertical: 12,
    borderRadius: 4,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  yearCellActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  yearCellText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  yearCellTextActive: {
    color: COLORS.white,
  },
});