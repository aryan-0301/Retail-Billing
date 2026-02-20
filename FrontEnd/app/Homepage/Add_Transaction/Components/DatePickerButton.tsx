import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

interface DatePickerButtonProps {
  value: string;
  onChange: (date: string) => void;
  label?: string;
  disabled?: boolean;
}

export const DatePickerButton: React.FC<DatePickerButtonProps> = ({
  value,
  onChange,
  label,
  disabled
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const handleDateChange = (event: any, picked?: Date) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (event.type === 'dismissed' || !picked) return;

    setSelectedDate(picked);
    const dd = picked.getDate().toString().padStart(2, '0');
    const mm = (picked.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = picked.getFullYear();
    onChange(`${dd}/${mm}/${yyyy}`);
  };

  return (
    <>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity
        style={[styles.button, disabled && styles.disabledButton]}
        onPress={() => !disabled && setShowPicker(true)}
        disabled={disabled}
      >
        <Text style={[styles.dateText, disabled && styles.disabledText]}>{value}</Text>
        {!disabled && <Ionicons name="chevron-down" size={16} color="#4a90a4" />}
      </TouchableOpacity>
      {showPicker && (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
          />
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 14,
    color: '#333',
    marginRight: 8,
  },
  disabledButton: {
    backgroundColor: '#f5f5f5',
    borderColor: '#eee',
  },
  disabledText: {
    color: '#999',
  },
  pickerContainer: {
    position: 'absolute',
    top: '62%',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
});

