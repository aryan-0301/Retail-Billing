import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScreen from '@/components/KeyboardScreen';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getUserData } from '../../../../utils/auth';
import { saveSale, type SaleData } from '../../../../services/salesStorage';
import { createDeliveryChallan, createSaleInvoice, createSaleOrder, convertQuotationToSaleOrder, convertSaleOrderToDeliveryChallan, convertDeliveryChallanToSaleInvoice, getQuotationById, getSaleOrderById, getDeliveryChallanById, type SaleTransactionItemPayload } from '../../../../services/saleTransactions';
import { getItems, type ItemDTO } from '../../../../services/item';
import { inventoryService, type Unit } from '../../../../services/inventoryService';
import { getCustomers, getSuppliers } from '../../../../services/customerSupplierService';
import { DatePickerButton } from '../Components/DatePickerButton';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';
import { setConvertedSaleOrder } from '../../../../services/saleOrderConversionStorage';
import { setItemSaveCallback, clearItemSaveCallback } from '../../../Invoice/hooks/itemCallbackStore';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';

type TransactionType = 'Sale Order' | 'Delivery Challan' | 'Sale Invoice';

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

const UnifiedTransaction: React.FC = () => {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const transactionType: TransactionType = (params.type as TransactionType) || 'Sale Order';
  const [userId, setUserId] = React.useState<number | null>(null);
  const [userIdStr, setUserIdStr] = React.useState<string>('');
  const [isSaving, setIsSaving] = React.useState(false);
  const [date, setDate] = React.useState(() => formatDisplayDate());
  const [receiptNo, setReceiptNo] = React.useState('Auto');

  React.useEffect(() => {
    if (transactionType === 'Sale Invoice') {
      setPrefixName('INV');
      setUsePrefix('add');
    } else if (transactionType === 'Sale Order') {
      setPrefixName('ORD');
      setUsePrefix('add');
    } else if (transactionType === 'Delivery Challan') {
      setPrefixName('DC');
      setUsePrefix('add');
    }
  }, [transactionType]);
  const [customerName, setCustomerName] = React.useState('');
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [customerBalance, setCustomerBalance] = React.useState<number | null>(null);
  const [dueDate, setDueDate] = React.useState(() => formatDisplayDate());
  const [usePrefix, setUsePrefix] = React.useState<'none' | 'add'>('none');
  const [showMoreOptions, setShowMoreOptions] = React.useState(false);
  const [totalAmount, setTotalAmount] = React.useState('');
  const [showAddPrefixModal, setShowAddPrefixModal] = React.useState(false);
  const [prefixName, setPrefixName] = React.useState('');

  // Add Items sheet state
  // const [showAddItemSheet, setShowAddItemSheet] = React.useState(false); // REMOVED
  // const [itemName, setItemName] = React.useState(''); // REMOVED
  // const [quantity, setQuantity] = React.useState(''); // REMOVED
  // const [unit, setUnit] = React.useState('Unit'); // REMOVED
  // const [rate, setRate] = React.useState(''); // REMOVED
  // const [taxMode, setTaxMode] = React.useState<'Without Tax' | 'With Tax'>('Without Tax'); // REMOVED
  // const [showUnitSheet, setShowUnitSheet] = React.useState(false); // REMOVED
  // const [unitSearchQuery, setUnitSearchQuery] = React.useState(''); // REMOVED
  // const [showTaxSheet, setShowTaxSheet] = React.useState(false); // REMOVED
  // const [discountInput, setDiscountInput] = React.useState(''); // REMOVED
  // const [isDiscountPercent, setIsDiscountPercent] = React.useState(true); // REMOVED
  // const [gstRate, setGstRate] = React.useState<number>(18); // REMOVED
  const [items, setItems] = React.useState<ItemLine[]>([]);

  // const [itemSuggestions, setItemSuggestions] = React.useState<ItemDTO[]>([]); // REMOVED
  // const [showItemSuggestions, setShowItemSuggestions] = React.useState(false); // REMOVED
  // const [isLoadingItems, setIsLoadingItems] = React.useState(false); // REMOVED
  // const suppressNextFetchRef = React.useRef(false); // REMOVED

  // Units state
  // const [units, setUnits] = React.useState<Unit[]>([]); // REMOVED
  // const [isLoadingUnits, setIsLoadingUnits] = React.useState(false); // REMOVED
  const { showAlert } = useAppAlert();

  // Party/Customer autocomplete state - NOW HANDLED BY PartyAutocomplete component

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getUserData();
        if (data?.id) {
          setUserId(Number(data.id));
          setUserIdStr(data.id.toString());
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

  // Load data from previous document for conversion
  React.useEffect(() => {
    const loadConversionData = async () => {
      if (!userId) return;

      const quotationId = params.quotationId ? Number(params.quotationId) : null;
      const saleOrderId = params.saleOrderId ? Number(params.saleOrderId) : null;
      const deliveryChallanId = params.deliveryChallanId ? Number(params.deliveryChallanId) : null;

      try {
        if (quotationId && transactionType === 'Sale Order') {
          const quotation = await getQuotationById(quotationId, userId);
          if (quotation) {
            setCustomerName(quotation.customerName || '');
            setDate(quotation.date ? formatDisplayDate(new Date(quotation.date)) : formatDisplayDate());
            setTotalAmount(quotation.amount ? quotation.amount.toString() : '');
            if (quotation.items && quotation.items.length > 0) {
              const convertedItems: ItemLine[] = quotation.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        } else if (saleOrderId && transactionType === 'Delivery Challan') {
          const saleOrder = await getSaleOrderById(saleOrderId, userId);
          if (saleOrder) {
            setCustomerName(saleOrder.customerName || '');
            setPhoneNumber(saleOrder.phoneNumber || '');
            setDate(saleOrder.date ? formatDisplayDate(new Date(saleOrder.date)) : formatDisplayDate());
            setDueDate(saleOrder.dueDate ? formatDisplayDate(new Date(saleOrder.dueDate)) : formatDisplayDate());
            setTotalAmount(saleOrder.amount ? saleOrder.amount.toString() : '');
            if (saleOrder.items && saleOrder.items.length > 0) {
              const convertedItems: ItemLine[] = saleOrder.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        } else if (saleOrderId && transactionType === 'Sale Invoice') {
          // Convert Sale Order to Sale Invoice
          const saleOrder = await getSaleOrderById(saleOrderId, userId);
          if (saleOrder) {
            setCustomerName(saleOrder.customerName || '');
            setPhoneNumber(saleOrder.phoneNumber || '');
            // Initialize date as today for new invoice, but could essentially be order date if needed.
            // Usually invoices are created on current date.
            setDate(formatDisplayDate());

            // Auto-fill items
            if (saleOrder.items && saleOrder.items.length > 0) {
              const convertedItems: ItemLine[] = saleOrder.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }

            // Calculate total based on items if needed, or use order amount
            setTotalAmount(saleOrder.amount ? saleOrder.amount.toString() : '');
          }
        } else if (deliveryChallanId && transactionType === 'Sale Invoice') {
          const deliveryChallan = await getDeliveryChallanById(deliveryChallanId, userId);
          if (deliveryChallan) {
            setCustomerName(deliveryChallan.customerName || '');
            setDate(deliveryChallan.date ? formatDisplayDate(new Date(deliveryChallan.date)) : formatDisplayDate());
            setDueDate(deliveryChallan.dueDate ? formatDisplayDate(new Date(deliveryChallan.dueDate)) : formatDisplayDate());
            setTotalAmount(deliveryChallan.amount ? deliveryChallan.amount.toString() : '');
            if (deliveryChallan.items && deliveryChallan.items.length > 0) {
              const convertedItems: ItemLine[] = deliveryChallan.items.map((item: any) => ({
                itemName: item.itemName || '',
                quantity: item.quantity?.toString() || '0',
                unit: item.unit || 'Unit',
                rate: item.rate?.toString() || '0',
                discount: '0',
                tax: '0',
                total: item.amount?.toString() || '0',
                taxIncluded: item.taxIncluded || false,
              }));
              setItems(convertedItems);
            }
          }
        }
      } catch (error) {
        console.error('Error loading conversion data:', error);
      }
    };

    loadConversionData();
  }, [userId, params.quotationId, params.saleOrderId, params.deliveryChallanId, transactionType]);

  // Fetch units from database
  // Fetch units from database - REMOVED

  // Debounced search for items
  // Debounced search for items - REMOVED

  // Debounced search for parties/customers and suppliers - NOW HANDLED BY PartyAutocomplete component

  // Use units from database, fallback to default if empty
  // Use units from database - REMOVED
  // Input sanitizers
  const sanitizeInteger = (text: string) => text.replace(/[^0-9]/g, '');
  const sanitizeDecimal = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
    return cleaned;
  };

  // calculateItemTotal - REMOVED
  // handleItemSelect - REMOVED




  const handleAddItem = () => {
    // Navigate to shared Add Items screen
    setItemSaveCallback((itemData: any) => {
      // Map the returned itemData to UnifiedTransaction's ItemLine format
      const newItem: ItemLine = {
        itemName: itemData.itemName,
        quantity: itemData.quantity,
        unit: itemData.unit,
        rate: itemData.rate, // This is unitPrice from addItems
        discount: itemData.discountValue?.toFixed(2) || "0.00",
        tax: itemData.taxAmount?.toFixed(2) || "0.00",
        total: itemData.total?.toFixed(2) || "0.00",
        taxIncluded: itemData.taxType === 'TAX_INCLUSIVE',
      };

      setItems(prev => [...prev, newItem]);

      // Update total amount
      const currentTotal = parseFloat(totalAmount) || 0;
      const newItemTotal = parseFloat(newItem.total) || 0;
      setTotalAmount((currentTotal + newItemTotal).toFixed(2));
    });

    router.push('/Invoice/addItems' as any);
  };

  const getHeaderTitle = () => {
    return transactionType;
  };

  const getAddItemTitle = () => {
    return `Add Items to ${transactionType}`;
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

  const buildItemPayloads = (): SaleTransactionItemPayload[] =>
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
    setPhoneNumber('');
    setCustomerBalance(null);
    const todayString = formatDisplayDate();
    setDate(todayString);
    setDueDate(todayString);
    setReceiptNo('Auto');
    setUsePrefix('none');
    setPrefixName('');
    setTotalAmount('');
    setItems([]);
    // Removed unused state resets
    setShowAddPrefixModal(false);
    setShowMoreOptions(false);
  };

  const persistSaleLocally = async (refNo?: string, entityId?: number | string, amountValue?: number) => {
    if (!userId) return;

    // Convert date (dd/mm/yyyy) to ISO (yyyy-mm-dd) for correct sorting
    let isoDate = date;
    if (date.includes('/')) {
      const [d, m, y] = date.split('/');
      isoDate = `${y}-${m}-${d}`;
    }

    const saleRecord: SaleData = {
      id: entityId ? String(entityId) : Date.now().toString(),
      invoiceNumber: refNo || receiptNo,
      customerName: customerName || 'Walk-in Customer',
      customerPhone: phoneNumber || undefined,
      paymentMode: 'Cash',
      totalAmount: typeof amountValue === 'number' ? amountValue.toFixed(2) : totalAmount || '0',
      date: isoDate,
      transactionType,
      items: items.map((line) => ({
        itemName: line.itemName,
        quantity: line.quantity,
        unit: line.unit,
        rate: line.rate,
        tax: line.tax,
      })),
      userId: userIdStr || String(userId),
    };
    await saveSale(saleRecord);
  };

  const handleSaveTransaction = async (options?: { resetAfter?: boolean }) => {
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
    const computedTotal =
      payloadItems.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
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
      const dueDateValue = showDueDate ? dueDate : undefined;
      const quotationId = params.quotationId ? Number(params.quotationId) : null;
      const saleOrderId = params.saleOrderId ? Number(params.saleOrderId) : null;
      const deliveryChallanId = params.deliveryChallanId ? Number(params.deliveryChallanId) : null;

      let response: any = null;
      if (transactionType === 'Sale Order') {
        if (quotationId) {
          // Convert from quotation
          response = await convertQuotationToSaleOrder(quotationId, {
            userId,
            phoneNumber: phoneNumber || undefined,
            paymentType: 'Cash',
            balanceDue: amountValue,
            advanceAmount: 0,
            dueDate: dueDateValue,
          });
        } else {
          response = await createSaleOrder({
            userId,
            customerName: customerName.trim(),
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            paymentType: 'Cash',
            balanceDue: amountValue,
            advanceAmount: 0,
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      } else if (transactionType === 'Delivery Challan') {
        if (saleOrderId) {
          // Convert from sale order
          response = await convertSaleOrderToDeliveryChallan(saleOrderId, {
            userId,
            date,
            dueDate: dueDateValue,
          });
        } else {
          response = await createDeliveryChallan({
            userId,
            customerName: customerName.trim(),
            amount: amountValue,
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      } else {
        if (deliveryChallanId) {
          // Convert from delivery challan
          response = await convertDeliveryChallanToSaleInvoice(deliveryChallanId, {
            userId,
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            receivedAmount: amountValue,
            balanceDue: 0,
            status: 'CASH',
            paymentType: 'Cash',
            date,
            dueDate: dueDateValue,
          });
        } else {
          response = await createSaleInvoice({
            userId,
            customerName: customerName.trim(),
            phoneNumber: phoneNumber || undefined,
            amount: amountValue,
            receivedAmount: amountValue,
            balanceDue: 0,
            status: 'CASH',
            paymentType: 'Cash',
            refPrefix: prefixValue,
            date,
            dueDate: dueDateValue,
            items: payloadItems,
          });
        }
      }

      // Only persist Sale Invoices to local storage for Recent Sales display.
      // Sale Orders and Delivery Challans should not appear until converted.
      if (transactionType === 'Sale Invoice') {
        await persistSaleLocally(response?.refNo, response?.id, amountValue);
      }
      if (response?.refNo) {
        setReceiptNo(response.refNo);
      } else if (response?.invoiceNumber) {
        setReceiptNo(response.invoiceNumber);
      }

      // If we converted from a Sale Order to a Sale Invoice, mark the order as converted
      if (transactionType === 'Sale Invoice' && saleOrderId && response?.id) {
        await setConvertedSaleOrder(saleOrderId, response.id);
      }

      showAlert({
        type: 'success',
        title: 'Success',
        message: `${transactionType} saved successfully.`,
        primaryLabel: 'OK',
        onPrimaryPress: () => {
          if (options?.resetAfter) {
            resetForm();
          } else {
            router.back();
          }
        },
      });
    } catch (error: any) {
      const serverMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.response?.data ||
        error?.message;
      showAlert({
        type: 'error',
        title: 'Unable to save',
        message: typeof serverMessage === 'string'
          ? serverMessage
          : 'Something went wrong. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Determine which fields to show based on transaction type
  const showPhoneNumber = transactionType === 'Sale Order' || transactionType === 'Sale Invoice';
  const showDueDate = transactionType === 'Delivery Challan';

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
        <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)}>
          <Ionicons name="settings-outline" size={22} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.separator} />

      <KeyboardScreen
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Transaction Details */}
        <View style={styles.section}>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={styles.label}>Receipt No.</Text>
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
            onSelectParty={async (party) => {
              console.log('[Sales] Party selected:', JSON.stringify(party));
              setCustomerName(party.name);
              setPhoneNumber(party.phone || '');

              // Try to get balance from party object first
              const bal = party.balance ?? party.openingBalance;
              console.log('[Sales] Balance from party object:', bal);

              if (bal != null) {
                setCustomerBalance(Number(bal));
              } else {
                // Fallback: fetch customer by ID to get balance
                try {
                  const customers = await getCustomers();
                  const found = (Array.isArray(customers) ? customers : []).find((c: any) => c.id === party.id);
                  console.log('[Sales] Fetched customer:', JSON.stringify(found));
                  if (found && found.balance != null) {
                    setCustomerBalance(Number(found.balance));
                  } else {
                    setCustomerBalance(0);
                  }
                } catch (err) {
                  console.error('[Sales] Error fetching customer balance:', err);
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
            showAddButton={false}
          />

          {/* Display balance separately below */}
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

        {/* Phone Number - Show for Sale Order and Sale Invoice */}
        {showPhoneNumber && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.fieldInputWrapper}>
              <TextInput style={styles.fieldInput} value={phoneNumber} onChangeText={(t) => setPhoneNumber(sanitizeInteger(t))} keyboardType="phone-pad" maxLength={10} />
            </View>
          </View>
        )}

        {/* Due Date - Show for Delivery Challan */}
        {showDueDate && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Due Date</Text>
            <DatePickerButton value={dueDate} onChange={setDueDate} />
          </View>
        )}

        {/* Items List */}
        {items.length > 0 && (
          <View style={styles.itemsListContainer}>
            <Text style={styles.itemsListTitle}>Items ({items.length})</Text>
            {items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemLeft}>
                  <Text style={styles.itemName}>{item.itemName}</Text>
                  <Text style={styles.itemDetails}>{item.quantity} {item.unit} × ₹{item.rate}</Text>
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
              <TextInput style={styles.amountInput} value={totalAmount} onChangeText={(t) => setTotalAmount(sanitizeDecimal(t))} placeholder="0" keyboardType="numeric" />
              <View style={styles.amountUnderline} />
            </View>
          </View>
        </View>
      </KeyboardScreen>

      {/* Footer */}
      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom > 0 ? insets.bottom : 12 }]}>
        <TouchableOpacity
          style={[styles.saveNewButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSaveTransaction({ resetAfter: true })}
          disabled={isSaving}
        >
          <Text style={styles.saveNewText} numberOfLines={1} adjustsFontSizeToFit>Save & New</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.buttonDisabled]}
          onPress={() => handleSaveTransaction()}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveText}>
            {(params.quotationId || params.saleOrderId || params.deliveryChallanId) ? 'Confirm' : 'Save'}
          </Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.shareFloatingButton} onPress={() => setShowMoreOptions(true)}>
          <Ionicons name="share" size={20} color="#fff" />
        </TouchableOpacity>
      </View>


      {/* Add Items Sheet */}
      {/* Add Items Sheet - REMOVED */}

      {/* More Options Sheet */}
      {showMoreOptions && (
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
      )}

      {/* Add Prefix Center Modal */}
      {showAddPrefixModal && (
        <View style={styles.centerModalOverlay}>
          <View style={styles.centerCard}>
            <Text style={styles.centerTitle}>Add Prefix</Text>
            <Text style={styles.centerLabel}>Prefix Name</Text>
            <View style={styles.centerInputWrapper}>
              <TextInput style={styles.centerInput} value={prefixName} onChangeText={setPrefixName} placeholder="e.g., INV" placeholderTextColor="#9aa7b2" autoCapitalize="characters" />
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
      )}

      {/* Unit selector sheet - REMOVED */}
      {/* Tax mode sheet - REMOVED */}
    </SafeAreaView>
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
  customerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
    backgroundColor: '#e6f9ee',
  },
  balanceBadgeNegative: {
    backgroundColor: '#fff0f0',
  },
  balanceAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  balanceAmountPositive: {
    color: '#059669',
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
  suffixIcon: { marginLeft: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: '#e3f2fd', justifyContent: 'center', alignItems: 'center' },
  itemsListContainer: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#fff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#e0e0e0' },
  itemsListTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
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
  scrollContent: { paddingBottom: 160 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    // paddingBottom is handled inline based on safe area
    backgroundColor: '#F5F5F5', // Match screen background
    // Removed border and shadow for flat look
  },
  saveNewButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  saveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  saveButton: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  buttonDisabled: { opacity: 0.6 },
  shareFloatingButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#c6040a', justifyContent: 'center', alignItems: 'center' },
  // bottom sheets
  modalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  bottomSheet: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 },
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
  fullscreenSheetOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.2)' },
  fullscreenSheet: { flex: 1, backgroundColor: '#fff' },
  addHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff' },
  addHeaderTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  addSheetScroll: { flex: 1 },
  addContent: { paddingHorizontal: 16, paddingBottom: 160 },
  smallLabel: { fontSize: 12, color: '#c6040a', marginTop: 8, marginBottom: 6 },
  bigInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff' },
  bigInput: { fontSize: 16, color: '#333' },
  row2Inline: { flexDirection: 'row', marginTop: 14 },
  colBox: { flex: 1 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff', minHeight: 44 },
  inputBoxText: { fontSize: 14, color: '#333', padding: 0, margin: 0 },
  addFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    // paddingBottom handled inline
    backgroundColor: '#F5F5F5',
  },
  addSaveNew: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  addSaveNewText: { fontSize: 16, fontWeight: '500', color: '#333' },
  addSave: { backgroundColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, height: 48, flex: 1, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  addSaveText: { fontSize: 16, fontWeight: '500', color: '#fff' },
  // Totals & discount styles for add items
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
  // Unit selector search
  unitSearchBar: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  unitSearchIcon: { marginRight: 6 },
  unitSearchInput: { flex: 1, color: '#333' },
  addNewUnitLink: { paddingVertical: 12 },
  loadingContainer: { paddingVertical: 20, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 8, fontSize: 14, color: '#666' },
  unitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  unitLabel: { fontSize: 14, color: '#333' },
  unitAbbr: { fontSize: 14, color: '#666' },
  // Center modal styles
  centerModalOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, zIndex: 1100 },
  centerCard: { width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16 },
  centerTitle: { fontSize: 18, fontWeight: '600', color: '#111', marginBottom: 12 },
  centerLabel: { fontSize: 12, color: '#c6040a', marginBottom: 6 },
  centerInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 16 },
  centerInput: { fontSize: 16, color: '#333' },
  centerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  centerActionText: { color: '#c6040a', fontSize: 16, fontWeight: '600' },
  // Item suggestions styles
  suggestionsContainer: { marginTop: 4, marginBottom: 8, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', maxHeight: 150, zIndex: 1000, overflow: 'hidden' },
  suggestionsScrollView: { maxHeight: 150 },
  suggestionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  suggestionContent: { flex: 1 },
  suggestionName: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 2 },
  suggestionCode: { fontSize: 12, color: '#666', marginBottom: 2 },
  suggestionPrice: { fontSize: 13, color: '#c6040a', fontWeight: '600' },
  suggestionUnit: { fontSize: 12, color: '#666', marginLeft: 8 },
  loadingIndicator: { position: 'absolute', right: 12, top: 12 },
  // Party suggestions styles
  partySuggestionsContainer: {
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    maxHeight: 200,
    zIndex: 1000,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  partySuggestionsScrollView: {
    maxHeight: 200,
  },
  partySuggestionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  partySuggestionContent: {
    flex: 1,
  },
  partySuggestionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  partySuggestionPhone: {
    fontSize: 12,
    color: '#666',
  },
  partySuggestionBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#28a745',
    marginLeft: 8,
  },
  partySuggestionBalanceNegative: {
    color: '#dc3545',
  },
  addPartyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#fff7f7',
  },
  addPartyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c6040a',
    marginLeft: 8,
  },
  partyLoadingIndicator: {
    position: 'absolute',
    right: 12,
    top: 12,
  },
  partyTypeBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  partyTypeBadgeCustomer: {
    backgroundColor: '#e3f2fd',
  },
  partyTypeBadgeSupplier: {
    backgroundColor: '#fff3e0',
  },
  partyTypeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  partyTypeTextCustomer: {
    color: '#1976d2',
  },
  partyTypeTextSupplier: {
    color: '#f57c00',
  },
});

export default UnifiedTransaction;

