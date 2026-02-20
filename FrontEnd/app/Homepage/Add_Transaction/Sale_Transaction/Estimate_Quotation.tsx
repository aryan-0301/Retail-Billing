import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScreen from '@/components/KeyboardScreen';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { DatePickerButton } from '../Components/DatePickerButton';
import { getUserData } from '../../../../utils/auth';
import { createQuotation } from '../../../../services/saleTransactions';
import { getCustomers } from '../../../../services/customerSupplierService';
import { useAppAlert } from '@/components/App_Components/AppAlertProvider';
import { setItemSaveCallback, clearItemSaveCallback } from '../../../Invoice/hooks/itemCallbackStore';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';
import { Party } from '../Hooks/usePartyAutocomplete';

const formatDisplayDate = (dateValue: Date = new Date()) => {
  const dd = dateValue.getDate().toString().padStart(2, '0');
  const mm = (dateValue.getMonth() + 1).toString().padStart(2, '0');
  const yyyy = dateValue.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

type ItemLine = {
  itemName: string;
  quantity: string;
  unit: string;
  rate: string;
  discount: string;
  tax: string;
  total: string;
  taxIncluded: boolean;
};

const Estimate_Quotation: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = React.useState<number | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [receiptNo, setReceiptNo] = React.useState('Auto');
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [customerName, setCustomerName] = React.useState('');
  const [customerPhone, setCustomerPhone] = React.useState('');
  const [customerBalance, setCustomerBalance] = React.useState<number | null>(null);
  const [usePrefix, setUsePrefix] = React.useState<'none' | 'add'>('add');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [totalAmount, setTotalAmount] = React.useState('');
  const [showAddPrefixModal, setShowAddPrefixModal] = React.useState(false);
  const [prefixName, setPrefixName] = React.useState('EST');

  const [items, setItems] = React.useState<ItemLine[]>([]);

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getUserData();
        if (data?.id) {
          setUserId(Number(data.id));
        }
      } catch (error) {
        console.error('Failed to load user data', error);
      }
    };
    fetchUser();

    // Clear callback on unmount
    return () => {
      clearItemSaveCallback();
    };
  }, []);

  // Removed unused unit fetching and effects

  // Input sanitizers
  const sanitizeDecimal = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    return cleaned;
  };

  const handleAddItem = () => {
    // Navigate to shared Add Items screen
    setItemSaveCallback((itemData: any) => {
      // Map the returned itemData to Estimate_Quotation's ItemLine format
      const newItem: ItemLine = {
        itemName: itemData.itemName,
        quantity: itemData.quantity,
        unit: itemData.unit,
        rate: itemData.rate,
        discount: itemData.discountValue?.toFixed(2) || "0.00",
        tax: itemData.taxAmount?.toFixed(2) || "0.00",
        total: itemData.total?.toFixed(2) || "0.00",
        taxIncluded: itemData.taxType === 'TAX_INCLUSIVE',
      };

      setItems(prev => [...prev, newItem]);

      // Update total amount
      setTotalAmount(prev => {
        const currentTotal = parseFloat(prev) || 0;
        const newItemTotal = parseFloat(newItem.total) || 0;
        return (currentTotal + newItemTotal).toFixed(2);
      });
    });

    router.push('/Invoice/addItems' as any);
  };

  const toNumber = (value?: string | number) => {
    if (typeof value === 'number') return Number.isNaN(value) ? 0 : value;
    if (!value) return 0;
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const getPrefixValue = () =>
    usePrefix === 'add' && prefixName.trim().length > 0
      ? prefixName.trim().toUpperCase()
      : undefined;

  const buildItemPayloads = () =>
    items
      .filter((line) => line.itemName.trim().length > 0)
      .map((line) => ({
        itemName: line.itemName.trim(),
        quantity: toNumber(line.quantity),
        unit: line.unit,
        rate: toNumber(line.rate),
        amount: toNumber(line.total),
        taxIncluded: line.taxIncluded,
      }));

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerBalance(null);
    const todayString = formatDisplayDate();
    setDate(todayString);
    setReceiptNo('Auto');
    setUsePrefix('none');
    setPrefixName('');
    setTotalAmount('');
    setItems([]);
    setShowAddPrefixModal(false);
    setShowMoreOptions(false);
  };

  const handleSaveQuotation = async (options?: { resetAfter?: boolean }) => {
    if (isSaving) return;
    if (!userId) {
      showAlert({
        type: 'error',
        title: 'Not authorized',
        message: 'User information missing. Please log in again.',
      });
      return;
    }
    if (!customerName.trim()) {
      showAlert({
        type: 'error',
        title: 'Missing details',
        message: 'Customer Name is required.',
      });
      return;
    }
    const payloadItems = buildItemPayloads();
    if (payloadItems.length === 0) {
      showAlert({
        type: 'error',
        title: 'Missing items',
        message: 'Please add at least one item before saving.',
      });
      return;
    }

    const explicitTotal = toNumber(totalAmount);
    const computedTotal = payloadItems.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
    const amountValue = explicitTotal > 0 ? explicitTotal : computedTotal;

    if (amountValue <= 0) {
      showAlert({
        type: 'error',
        title: 'Invalid amount',
        message: 'Total amount must be greater than zero.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const prefixValue = getPrefixValue();
      const response = await createQuotation({
        userId,
        customerName: customerName.trim(),
        phoneNumber: customerPhone.trim(),
        amount: amountValue,
        refPrefix: prefixValue,
        date,
        items: payloadItems,
      });

      if (response?.refNo) {
        setReceiptNo(response.refNo);
      }

      showAlert({
        type: 'success',
        title: 'Success',
        message: 'Quotation saved successfully.',
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (options?.resetAfter) {
            resetForm();
          } else {
            router.push('/Homepage/Add_Transaction/Sale_Transaction/QuotationList');
          }
        },
      });
    } catch (error: any) {
      const serverMessage = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'Failed to save quotation';
      showAlert({
        type: 'error',
        title: 'Error',
        message: serverMessage,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Estimate/Quotation</Text>
        <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)}>
          <Ionicons name="settings-outline" size={22} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.separator} />

      <KeyboardScreen style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        {/* Transaction Details */}
        <View style={styles.section}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={styles.label}>Quotation No.</Text>
              <View style={styles.inputRow}>
                <Text style={styles.valueText}>{receiptNo}</Text>
              </View>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Date</Text>
              <DatePickerButton value={date} onChange={setDate} />
            </View>
          </View>
        </View>

        <View style={styles.separator} />

        {/* Customer */}
        <View style={styles.fieldGroup}>
          <PartyAutocomplete
            value={customerName}
            onChange={setCustomerName}
            onSelectParty={async (party: Party) => {
              setCustomerName(party.name);
              setCustomerPhone(party.phone || '');
              const bal = party.balance ?? party.openingBalance;
              if (bal != null) {
                setCustomerBalance(Number(bal));
              } else {
                try {
                  const customers = await getCustomers();
                  const found = (Array.isArray(customers) ? customers : []).find((c: any) => c.id === party.id);
                  if (found && found.balance != null) {
                    setCustomerBalance(Number(found.balance));
                  } else {
                    setCustomerBalance(0);
                  }
                } catch {
                  setCustomerBalance(0);
                }
              }
            }}
            partyType="customer"
            userId={userId}
            placeholder="Enter customer name"
            label="Customer Name"
            showBalance={true}
            showTypeBadge={false}
            required={!customerName}
          />
          {customerBalance != null && (
            <View style={styles.balanceRow}>
              <View style={styles.balanceInfo}>
                <Ionicons name="wallet-outline" size={16} color="#666" />
                <Text style={styles.balanceLabelText}>Party Balance</Text>
              </View>
              <View style={[
                styles.balanceBadge,
                customerBalance < 0 ? styles.balanceBadgeNegative : styles.balanceBadgePositive
              ]}>
                <Text style={[
                  styles.balanceAmount,
                  customerBalance < 0 ? styles.balanceAmountNegative : styles.balanceAmountPositive
                ]}>
                  ₹{Math.abs(customerBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
                <Text style={[
                  styles.balanceType,
                  customerBalance < 0 ? styles.balanceAmountNegative : styles.balanceAmountPositive
                ]}>
                  {customerBalance < 0 ? ' Payable' : ' Receivable'}
                </Text>
              </View>
            </View>
          )}
        </View>



        {/* Phone Number */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <View style={styles.fieldInputWrapper}>
            <TextInput
              style={styles.fieldInput}
              value={customerPhone}
              onChangeText={(text) => {
                const sanitized = text.replace(/[^0-9]/g, '');
                if (sanitized.length <= 10) {
                  setCustomerPhone(sanitized);
                }
              }}
              placeholder="Enter phone number (10 digits)"
              placeholderTextColor="#999"
              keyboardType="numeric"
              maxLength={10}
            />
          </View>
        </View>

        {/* Items List */}
        {items.length > 0 && (
          <View style={styles.itemsSection}>
            <Text style={styles.sectionTitle}>Items</Text>
            {items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemLeft}>
                  <Text style={styles.itemName}>{item.itemName}</Text>
                  <Text style={styles.itemDetails}>
                    {item.quantity} {item.unit} × ₹{item.rate}
                  </Text>
                </View>
                <Text style={styles.itemTotal}>₹{item.total}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Add Items */}
        <TouchableOpacity style={styles.addItemsRow} onPress={handleAddItem}>
          <Ionicons name="add-circle" size={16} color="#1976d2" />
          <Text style={styles.addItemsText}>Add Items</Text>
          <Text style={styles.addItemsOptional}> (Optional)</Text>
        </TouchableOpacity>

        {/* Total Amount */}
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <View style={styles.amountRight}>
            <Text style={styles.currency}>₹</Text>
            <View style={styles.amountInputContainer}>
              <TextInput
                style={styles.amountInput}
                value={totalAmount}
                onChangeText={(t) => setTotalAmount(sanitizeDecimal(t))}
                placeholder="0"
                keyboardType="numeric"
              />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>
      </KeyboardScreen>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 12 }]}>
        <TouchableOpacity
          style={styles.saveNewButton}
          onPress={() => handleSaveQuotation({ resetAfter: true })}
          disabled={isSaving}
        >
          <Text style={styles.saveNewText} numberOfLines={1} adjustsFontSizeToFit>Save & New</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={() => handleSaveQuotation()}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveText}>Save</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </View>



      {/* More Options Sheet */}
      {
        showMoreOptions && (
          <View style={styles.modalOverlay}>
            <View style={styles.moreOptionsSheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>More Options</Text>
                <TouchableOpacity onPress={() => setShowMoreOptions(false)}>
                  <Ionicons name="close" size={22} color="#333" />
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Share</Text></TouchableOpacity>
              <TouchableOpacity style={styles.optionRow}><Text style={styles.optionText}>Print</Text></TouchableOpacity>
            </View>
          </View>
        )
      }

      {/* Add Prefix Center Modal */}
      {
        showAddPrefixModal && (
          <View style={styles.centerModalOverlay}>
            <View style={styles.centerCard}>
              <Text style={styles.centerTitle}>Add Prefix</Text>
              <Text style={styles.centerLabel}>Prefix Name</Text>
              <View style={styles.centerInputWrapper}>
                <TextInput
                  style={styles.centerInput}
                  value={prefixName}
                  onChangeText={setPrefixName}
                  placeholder="e.g., QUO"
                  placeholderTextColor="#9aa7b2"
                  autoCapitalize="characters"
                />
              </View>
              <View style={styles.centerActions}>
                <TouchableOpacity onPress={() => setShowAddPrefixModal(false)}>
                  <Text style={styles.centerActionText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setUsePrefix('add'); setShowAddPrefixModal(false); }}>
                  <Text style={styles.centerActionText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )
      }
    </SafeAreaView >
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  separator: { height: 1, backgroundColor: '#e3f2fd' },
  content: { flex: 1 },
  section: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 16 },
  row2: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { flex: 1, marginHorizontal: 8 },
  label: { fontSize: 10, color: '#9aa0a6', marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  valueText: { flex: 1, fontSize: 12, color: '#333' },
  fieldGroup: { marginHorizontal: 16, marginTop: 12 },
  fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  balanceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  balanceLabelText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  balanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  balanceBadgePositive: {
    backgroundColor: '#e6f4ea',
  },
  balanceBadgeNegative: {
    backgroundColor: '#fce8e6',
  },
  balanceAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  balanceAmountPositive: {
    color: '#28a745',
  },
  balanceAmountNegative: {
    color: '#dc3545',
  },
  balanceType: {
    fontSize: 11,
    fontWeight: '600',
  },
  fieldInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 10 },
  fieldInput: { flex: 1, fontSize: 14, color: '#333' },
  itemsSection: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#fff', borderRadius: 8, padding: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 12 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemLeft: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 },
  itemDetails: { fontSize: 12, color: '#666' },
  itemTotal: { fontSize: 14, fontWeight: '600', color: '#333' },
  addItemsRow: { marginHorizontal: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12 },
  addItemsText: { color: '#c6040a', marginLeft: 6, fontWeight: '600' },
  addItemsOptional: { color: '#888' },
  totalSection: { marginTop: 12, backgroundColor: '#e3f2fd', paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: 14, color: '#333' },
  amountRight: { flexDirection: 'row', alignItems: 'center' },
  currency: { fontWeight: '700', color: '#333' },
  amountInputContainer: { position: 'relative', marginLeft: 10, minWidth: 120 },
  amountInput: { fontWeight: '700', color: '#333', textAlign: 'right', paddingRight: 0 },
  amountUnderline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, borderBottomWidth: 1, borderBottomColor: '#333', borderStyle: 'dashed' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, backgroundColor: '#F5F5F5' },
  saveNewButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  saveButtonDisabled: { opacity: 0.6 },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  shareFloatingButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center' },
  // bottom sheets
  modalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end', zIndex: 3000 },
  bottomSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, maxHeight: '80%' },
  moreOptionsSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  sheetSubTitle: { fontSize: 12, color: '#666', marginTop: 8, marginBottom: 8 },
  prefixRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  prefixPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  prefixPillActiveNone: { backgroundColor: '#fff5f5', borderColor: '#ffb3b3' },
  prefixPillActiveAdd: { backgroundColor: '#FFF5F5', borderColor: '#ffb3b3' },
  prefixPillText: { fontSize: 12, color: '#666' },
  prefixPillTextActiveNone: { color: '#ff4d4d' },
  prefixPillTextActiveAdd: { color: '#c6040a' },
  sheetInputWrapper: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  sheetInput: { fontSize: 14, color: '#333' },
  sheetSaveButton: { backgroundColor: '#c6040a', borderRadius: 8, alignItems: 'center', paddingVertical: 12 },
  sheetSaveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  optionRow: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  optionText: { fontSize: 14, color: '#333' },
  // Add items sheet styles
  fullscreenSheetOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.2)', zIndex: 2000 },
  fullscreenSheet: { flex: 1, backgroundColor: '#fff' },
  addHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  addHeaderTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  addContent: { paddingHorizontal: 16, paddingBottom: 20 },
  smallLabel: { fontSize: 12, color: '#c6040a', marginTop: 8, marginBottom: 6 },
  bigInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  bigInput: { fontSize: 16, color: '#333' },
  row2Inline: { flexDirection: 'row', marginTop: 14 },
  colBox: { flex: 1 },
  inputBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff' },
  inputBoxText: { flex: 1, fontSize: 14, color: '#333', padding: 0, margin: 0 },
  addFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, backgroundColor: '#F5F5F5' },
  addSaveNew: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  addSaveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  addSave: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  addSaveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  // Totals & unit
  totalsCard: { marginTop: 16, padding: 12, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0' },
  totalsTitle: { color: '#666', fontSize: 12, marginBottom: 10 },
  totalsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  totalsLeft: { flexDirection: 'row', alignItems: 'center' },
  totalsLabel: { fontSize: 14, color: '#333' },
  totalsHint: { fontSize: 12, color: '#888', marginLeft: 6 },
  totalsValue: { fontSize: 14, color: '#333' },
  discountRight: { flexDirection: 'row', alignItems: 'center' },
  discountToggle: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
  discountToggleActive: { borderColor: '#f5c97a', backgroundColor: '#fff7e6' },
  discountToggleText: { color: '#333', fontWeight: '600' },
  discountToggleTextActive: { color: '#d48a00', fontWeight: '700' },
  dropdownBox: { minWidth: 120 },
  // Unit search
  unitSearchBar: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8 },
  unitSearchIcon: { marginRight: 6 },
  unitSearchInput: { flex: 1, color: '#333' },
  addNewUnitLink: { paddingVertical: 12 },
  unitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  unitLabel: { fontSize: 14, color: '#333' },
  unitAbbr: { fontSize: 14, color: '#666' },
  centerModalOverlay: {
    position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100
  },
  centerCard: {
    width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 16
  },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: {
    borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16
  },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },
  // Item suggestions
  suggestionsContainer: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    maxHeight: 150,
    overflow: 'hidden',
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  suggestionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  suggestionName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  suggestionPrice: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  suggestionHint: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },

});

export default Estimate_Quotation;
