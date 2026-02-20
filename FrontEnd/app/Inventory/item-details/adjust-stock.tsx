import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Appbar, RadioButton, TextInput, Button } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import KeyboardScreen from '@/components/KeyboardScreen';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLocalSearchParams, router } from 'expo-router';
import { useStockAdjustment } from '../hooks/useStockAdjustment';
import { formatNumberAsYouType, parseFormattedNumber } from '../../../utils/numberFormatter';
import { useAppAlert } from '../../../components/App_Components/AppAlertProvider';

type AdjustmentType = 'Add' | 'Reduce';

const formatDisplayDate = (d: Date) => {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const AdjustStockScreen: React.FC = () => {
  const params = useLocalSearchParams<{ id?: string; itemId?: string }>();
  const targetItemId = params.itemId || params.id;
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('Add');
  const [dateValue, setDateValue] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [details, setDetails] = useState('');

  const { adjustStock, loading } = useStockAdjustment();
  const { showAlert } = useAppAlert();

  const isAddStock = adjustmentType === 'Add';
  const buttonText = isAddStock ? 'Add Stock' : 'Reduce Stock';
  const buttonColor = '#c6040a';

  const handleSubmit = async () => {
    if (!targetItemId) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Missing item reference to adjust stock.',
      });
      return;
    }
    const qty = parseFormattedNumber(quantity);
    if (!qty || qty <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid Quantity',
        message: 'Please enter a valid quantity greater than 0.',
      });
      return;
    }

    const result = await adjustStock(targetItemId, qty, adjustmentType);
    if (result.success) {
      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Stock adjusted successfully.',
        primaryLabel: 'OK',
        onPrimaryPress: () => router.back(),
      });
    } else {
      showAlert({
        type: 'error',
        title: 'Error',
        message: result.error || 'Failed to adjust stock.',
      });
    }
  };

  const handleDateChange = (_event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selectedDate) {
      setDateValue(selectedDate);
      if (Platform.OS === 'ios') setShowDatePicker(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} color="#1a1a1a" />
        <Appbar.Content title="Adjust Stock" titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <KeyboardScreen contentContainerStyle={styles.scrollContent}>
        {/* --- Stock Adjustment Type Selector --- */}
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setAdjustmentType('Add')}
          >
            <RadioButton.Android
              value="Add"
              status={isAddStock ? 'checked' : 'unchecked'}
              onPress={() => setAdjustmentType('Add')}
              color={buttonColor}
            />
            <Text style={styles.radioLabel}>Add Stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.radioOption}
            onPress={() => setAdjustmentType('Reduce')}
          >
            <RadioButton.Android
              value="Reduce"
              status={!isAddStock ? 'checked' : 'unchecked'}
              onPress={() => setAdjustmentType('Reduce')}
              color={buttonColor}
            />
            <Text style={styles.radioLabel}>Reduce Stock</Text>
          </TouchableOpacity>
        </View>

        {/* --- Form Inputs --- */}

        {/* 1. Adjustment Date Input */}
        <View style={styles.dateInputContainer}>
          <TouchableOpacity
            style={styles.dateTouchable}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <TextInput
              mode="outlined"
              label="Enter Adjustment Date"
              value={formatDisplayDate(dateValue)}
              style={styles.input}
              theme={{ colors: { primary: buttonColor, onSurface: '#1a1a1a' } }}
              editable={false}
              pointerEvents="none"
            />
            <View style={styles.calendarIcon} pointerEvents="none">
              <Icon name="calendar-month-outline" size={24} color="#666" />
            </View>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={dateValue}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
          />
        )}

        {/* 2. Quantity Input */}
        <TextInput
          mode="outlined"
          label="Quantity"
          value={quantity}
          onChangeText={(text) => {
            const formatted = formatNumberAsYouType(text, false);
            setQuantity(formatted);
          }}
          keyboardType="numeric"
          style={styles.input}
          theme={{ colors: { primary: buttonColor, onSurface: '#1a1a1a' } }}
        />

        {/* 3. Price Input */}
        <TextInput
          mode="outlined"
          label="Enter Price"
          value={price}
          onChangeText={(text) => {
            const formatted = formatNumberAsYouType(text, true);
            setPrice(formatted);
          }}
          keyboardType="numeric"
          style={styles.input}
          theme={{ colors: { primary: buttonColor, onSurface: '#1a1a1a' } }}
        />

        {/* 4. Adjustment Details Input */}
        <TextInput
          mode="outlined"
          label="Adjustment Details"
          value={details}
          onChangeText={setDetails}
          style={styles.input}
          multiline
          numberOfLines={4}
          theme={{ colors: { primary: buttonColor, onSurface: '#1a1a1a' } }}
        />
      </KeyboardScreen>

      {/* --- Submit Button (Fixed at Bottom) --- */}
      <View style={styles.bottomButtonContainer}>
        <Button
          mode="contained"
          onPress={handleSubmit}
          style={[styles.submitButton, { backgroundColor: buttonColor }]}
          labelStyle={styles.submitButtonLabel}
          contentStyle={styles.submitButtonContent}
          disabled={!quantity || loading}
        >
          {buttonText}
        </Button>
      </View>
    </View>
  );
};

// --- Stylesheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#fff',
    elevation: 0,
  },
  headerTitle: {
    color: '#1a1a1a',
    fontSize: 18,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100, // Space for the fixed button
  },
  
  // Radio Group Styles
  radioGroup: {
    flexDirection: 'row',
    marginBottom: 20,
    justifyContent: 'flex-start',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  radioLabel: {
    fontSize: 16,
    color: '#333',
  },
  
  // Input Styles
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
    color: '#000',
  },
  dateInputContainer: {
    marginBottom: 16,
  },
  dateTouchable: {
    position: 'relative',
  },
  calendarIcon: {
    position: 'absolute',
    right: 12,
    top: 28,
    zIndex: 1,
    padding: 5,
  },

  // Bottom Button Styles
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'white',
    // Subtle shadow for lift
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 5,
  },
  submitButton: {
    borderRadius: 8,
  },
  submitButtonContent: {
    height: 50,
  },
  submitButtonLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
});

export default AdjustStockScreen;