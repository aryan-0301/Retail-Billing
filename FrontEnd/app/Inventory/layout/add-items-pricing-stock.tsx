import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, ScrollView, Modal, FlatList } from 'react-native';
import KeyboardScreen from '@/components/KeyboardScreen';
import { Button as RNEButton } from 'react-native-elements';
import { Button, Divider, TextInput, Menu } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import SalePriceInputField from '../Components/SalePriceInputField';
import DiscountPercentage from '../Components/DiscountPercentage';


type PricingStockProps = {
  salePrice: string;
  setSalePrice: (val: string) => void;
  purchasePrice: string;
  setPurchasePrice: (val: string) => void;
  selectedTax: string;
  setSelectedTax: (val: string) => void;
  selectedTaxType: string;
  setSelectedTaxType: (val: string) => void;

  openingStock: string;
  setOpeningStock: (val: string) => void;
  asOfDateStock: Date;
  setAsOfDateStock: (val: Date) => void;

  pricePerUnit: string;
  setPricePerUnit: (val: string) => void;
  minStockQty: string;
  setMinStockQty: (val: string) => void;
  itemLocation: string;
  setItemLocation: (val: string) => void;
};




const AddItemPricingStock: React.FC<PricingStockProps> = ({
  salePrice,
  setSalePrice,
  purchasePrice,
  setPurchasePrice,
  selectedTax,
  setSelectedTax,
  selectedTaxType,
  setSelectedTaxType,
  openingStock,
  setOpeningStock,
  asOfDateStock,
  setAsOfDateStock,
  pricePerUnit,
  setPricePerUnit,
  minStockQty,
  setMinStockQty,
  itemLocation,
  setItemLocation,
}) => {
  // Local UI state
  const [activeTab, setActiveTab] = useState<'pricing' | 'stock'>('pricing');
  const [taxMenuVisible, setTaxMenuVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time'>('date');

  const openDatePicker = () => {
    if (Platform.OS === 'android') {
      setShowDatePicker(true);
      setDatePickerMode('date');
    } else {
      setShowDatePicker(true);
    }
  };

  const openTaxMenu = () => setTaxMenuVisible(true);
  const closeTaxMenu = () => setTaxMenuVisible(false);

  const handleTaxSelect = (tax: string) => {
    setSelectedTax(tax);
    closeTaxMenu();
  };



  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setAsOfDateStock(selectedDate);
    }
  };




  const renderPricingTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Sale Price</Text>
      <SalePriceInputField
        salePrice={salePrice}
        onChangePrice={setSalePrice}
        selectedTaxType={selectedTaxType}
        onSelectTaxType={setSelectedTaxType}
      />



      <Divider style={styles.divider} />

      <Text style={styles.sectionTitle}>Purchase Price</Text>
      <TextInput
        label="Purchase Price"
        value={purchasePrice}
        onChangeText={setPurchasePrice}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
        textColor="#000"
      />

      <Divider style={styles.divider} />

      <Text style={styles.sectionTitle}>Taxes</Text>
      <TouchableOpacity
        onPress={openTaxMenu}
        style={[styles.textInput, styles.taxInput]}
      >
        <Text style={{ color: selectedTax ? '#000' : '#666' }}>{selectedTax || 'Select Tax'}</Text>
        <Icon name="chevron-down" size={24} color="#666" />
      </TouchableOpacity>
    </View>
  );



  // Define tax rates
  const TAX_RATES = [
    'Exempted',
    'GST@0%', 'IGST@0%',
    'GST@0.25%', 'IGST@0.25%',
    'GST@3%', 'IGST@3%',
    'GST@5%', 'IGST@5%',
    'GST@12%', 'IGST@12%',
    'GST@18%', 'IGST@18%',
    'GST@28%', 'IGST@28%'
  ];

  const renderStockTab = () => (
    <View style={styles.tabContent}>
      <TextInput
        label="Opening Stock"
        value={openingStock}
        onChangeText={setOpeningStock}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
        textColor="#000"
      />

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>As of Date</Text>
        <TouchableOpacity
          style={[styles.textInput, styles.dateInput]}
          onPress={openDatePicker}
        >
          <Text style={styles.dateText}>{asOfDateStock.toLocaleDateString()}</Text>
          <Icon name="calendar-month" size={20} color="#666" style={styles.calendarIcon} />
        </TouchableOpacity>
        {(showDatePicker || Platform.OS === 'ios') && (
          <DateTimePicker
            value={asOfDateStock}
            mode={datePickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            minimumDate={new Date(2000, 0, 1)}
            maximumDate={new Date(2100, 0, 1)}
            themeVariant="light"
          />
        )}
      </View>

      <TextInput
        label="Price/Unit"
        value={pricePerUnit}
        onChangeText={setPricePerUnit}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
        textColor="#000"
      />

      <TextInput
        label="Min Stock Quantity"
        value={minStockQty}
        onChangeText={setMinStockQty}
        mode="outlined"
        style={styles.textInput}
        keyboardType="numeric"
        textColor="#000"
      />

      <TextInput
        label="Item Location"
        value={itemLocation}
        onChangeText={setItemLocation}
        mode="outlined"
        style={styles.textInput}
        placeholder="e.g., Warehouse A, Shelf 3"
        placeholderTextColor="#666"
        textColor="#000"
      />
    </View>
  );

  return (
    <View style={styles.container}>


      {/* pricing and stock  */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'pricing' ? styles.activeTab : styles.inactiveTab,
          ]}
          onPress={() => setActiveTab('pricing')}
        >
          <Text
            style={[
              styles.tabButtonText,
              activeTab === 'pricing' ? styles.activeTabText : styles.inactiveTabText,
            ]}
          >
            Pricing
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'stock' ? styles.activeTab : styles.inactiveTab,
          ]}
          onPress={() => setActiveTab('stock')}
        >
          <Text
            style={[
              styles.tabButtonText,
              activeTab === 'stock' ? styles.activeTabText : styles.inactiveTabText,
            ]}
          >
            Stock
          </Text>
        </TouchableOpacity>
      </View>


      <KeyboardScreen
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          {activeTab === 'pricing' ? renderPricingTab() : renderStockTab()}
        </View>
      </KeyboardScreen>

      {/* Tax Selection Modal */}
      <Modal
        visible={taxMenuVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={closeTaxMenu}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Tax</Text>
              <TouchableOpacity onPress={closeTaxMenu}>
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={['None', ...TAX_RATES]}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => handleTaxSelect(item)}
                >
                  <Text style={[
                    styles.modalItemText,
                    selectedTax === item && styles.selectedModalItemText
                  ]}>{item}</Text>
                  {selectedTax === item && (
                    <Icon name="check" size={20} color="#c6040a" />
                  )}
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <Divider />}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default AddItemPricingStock;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    padding: 16,
    paddingBottom: 20,
  },
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    paddingTop: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  activeTab: {
    borderBottomColor: '#c6040a',
  },
  activeTabText: {
    color: '#c6040a',
    fontWeight: '600',
  },
  inactiveTabText: {
    color: '#666',
  },
  inactiveTab: {
    borderBottomColor: 'transparent',
    borderBottomWidth: 2,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
    marginTop: 8,
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: '#fff',
    marginBottom: 16,
    color: '#000',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 4,
  },
  dateText: {
    fontSize: 16,
    color: '#1a1a1a',
  },
  calendarIcon: {
    marginLeft: 8,
  },
  taxInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 4,
    padding: 12,
    marginBottom: 16,
  },
  addButton: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  addButtonLabel: {
    fontSize: 14,
    color: '#1a73e8',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#4a90a4',
    marginVertical: 16,
  },
  disabledInput: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  disabledText: {
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  modalItemText: {
    fontSize: 16,
    color: '#333',
  },
  selectedModalItemText: {
    color: '#c6040a',
    fontWeight: '600',
  },
});