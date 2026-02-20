import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScreen from '@/components/KeyboardScreen';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { getUserData } from '../../../../utils/auth';
import { createPurchase, getPurchaseById, type PurchaseDTO, type ItemInfoDTO } from '../../../../services/purchaseService';
import { createPurchaseOrder, updateOrder as updatePurchaseOrder, getPurchaseOrderById, convertPurchaseOrderToPurchase, markPurchaseOrderAsConverted, type PurchaseOrderDTO, type PurchaseOrderItemDTO } from '../../../../services/purchaseOrderService';
import { getItems, type ItemDTO } from '../../../../services/item';
import { inventoryService, type Unit } from '../../../../services/inventoryService';
import { PartyAutocomplete } from '../Components/PartyAutocomplete';

import { AmountInput } from '../Components/AmountInput';
import { DatePickerButton } from '../Components/DatePickerButton';
import { useAmountSanitizer } from '../Hooks/useAmountSanitizer';
import { useDocumentNumber } from '../Hooks/useDocumentNumber';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';

type TransactionType = 'Purchase' | 'Purchase Order';

const formatDisplayDate = (dateValue: Date = new Date()) => {
    const dd = dateValue.getDate().toString().padStart(2, '0');
    const mm = (dateValue.getMonth() + 1).toString().padStart(2, '0');
    const yyyy = dateValue.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
};
// Use a safe version of d/mm/yyyy
const formatDateString = (date: Date) => {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
};

type ItemLine = {
    itemId: number;
    itemName: string;
    quantity: string;
    unit: string;
    rate: string;
    discount: string;
    tax: string;
    total: string;
    taxIncluded: boolean;
    hsnSacCode?: string;
    taxRate?: number;
    discountPercent?: number;
    discountAmount?: number;
};


const UnifiedPurchaseTransaction: React.FC = () => {
    const params = useLocalSearchParams();
    const insets = useSafeAreaInsets();
    const transactionType: TransactionType = (params.type as TransactionType) || 'Purchase';
    const isPurchase = transactionType === 'Purchase';

    const { showAlert } = useAppAlert();
    const [userId, setUserId] = React.useState<number | null>(null);
    const [isSaving, setIsSaving] = React.useState(false);
    const [isReadOnly, setIsReadOnly] = React.useState(false);

    // Determine if we are in "Edit Mode" for Purchase Order
    const isEditMode = !isPurchase && !!params.purchaseOrderId && !params.converting;

    const [date, setDate] = React.useState(() => formatDateString(new Date()));
    const [dueDate, setDueDate] = React.useState(() => formatDateString(new Date()));
    const [partyName, setPartyName] = React.useState('');
    const [selectedSupplierId, setSelectedSupplierId] = React.useState<number | null>(null);
    const [phoneNumber, setPhoneNumber] = React.useState('');
    const [supplierBalance, setSupplierBalance] = React.useState<number | null>(null);

    const [items, setItems] = React.useState<ItemLine[]>([]);
    const [totalAmount, setTotalAmount] = React.useState('');
    const [paidAmount, setPaidAmount] = React.useState('');
    const [isFullyPaid, setIsFullyPaid] = React.useState(false);
    const [balanceDue, setBalanceDue] = React.useState(0);

    const { sanitizeInteger, sanitizeDecimal } = useAmountSanitizer();
    const documentNumber = useDocumentNumber({
        initialNumber: isPurchase ? '' : '1', // Empty for purchase to force user input
        initialPrefix: isPurchase ? 'PRCH' : 'PORD',
        initialUsePrefix: 'add'
    });

    // Add Items sheet state
    const [showAddItemSheet, setShowAddItemSheet] = React.useState(false);
    const [itemName, setItemName] = React.useState('');
    const [quantity, setQuantity] = React.useState('');
    const [unit, setUnit] = React.useState('Unit');
    const [rate, setRate] = React.useState('');
    const [taxMode, setTaxMode] = React.useState<'Without Tax' | 'With Tax'>('Without Tax');
    const [showUnitSheet, setShowUnitSheet] = React.useState(false);
    const [unitSearchQuery, setUnitSearchQuery] = React.useState('');
    const [discountInput, setDiscountInput] = React.useState('');
    const [isDiscountPercent, setIsDiscountPercent] = React.useState(true);
    const [gstRate, setGstRate] = React.useState<number>(18);

    // Item suggestions
    const [itemSuggestions, setItemSuggestions] = React.useState<ItemDTO[]>([]);
    const [showItemSuggestions, setShowItemSuggestions] = React.useState(false);
    const [isLoadingItems, setIsLoadingItems] = React.useState(false);
    const suppressNextFetchRef = React.useRef(false);

    // Units state
    const [units, setUnits] = React.useState<Unit[]>([]);
    const [isLoadingUnits, setIsLoadingUnits] = React.useState(false);

    React.useEffect(() => {
        const fetchUser = async () => {
            const data = await getUserData();
            if (data?.id) setUserId(Number(data.id));
        };
        fetchUser();
    }, []);

    // Load existing data if editing or converting
    React.useEffect(() => {
        const loadData = async () => {
            if (!userId) return;

            // Load Purchase Order data
            const poId = params.purchaseOrderId ? Number(params.purchaseOrderId) : null;
            if (poId) {
                try {
                    const po = await getPurchaseOrderById(poId);
                    if (po) {
                        setPartyName(po.partyName || po.supplierName || '');
                        setSelectedSupplierId(po.supplierId);
                        setTotalAmount(po.totalAmount?.toString() || '');
                        setDueDate(po.dueDate ? formatDateString(new Date(po.dueDate)) : formatDateString(new Date()));
                        const isConverting = params.converting === 'true';

                        // Only set read-only if NOT converting and NOT editing.
                        // When converting, we want the form to be editable (footer visible).
                        if (!isConverting && params.mode !== 'edit') {
                            setIsReadOnly(true);
                        }

                        // Also set current date for the converted purchase
                        setDate(formatDateString(new Date()));
                        if (po.convertedPurchaseId && !isConverting) {
                            setIsReadOnly(true);
                        }
                        if (po.items) {
                            const mapped = po.items.map(it => ({
                                itemId: it.itemId,
                                itemName: it.itemName || 'Unknown',
                                quantity: it.quantity?.toString() || '0',
                                unit: it.unit || 'Unit',
                                rate: it.rate?.toString() || '0',
                                discount: '0',
                                tax: '0',
                                total: it.amount?.toString() || '0',
                                taxIncluded: it.taxIncluded ?? true
                            }));
                            setItems(mapped);
                        }
                    }
                } catch (e) {
                    console.error("Failed to load PO data", e);
                }
            }

            // Load Purchase data
            const purchaseId = params.purchaseId ? Number(params.purchaseId) : null;
            if (purchaseId) {
                try {
                    const purchase = await getPurchaseById(purchaseId);
                    if (purchase) {
                        setPartyName(purchase.supplier?.name || '');
                        setSelectedSupplierId(purchase.supplier?.id || null);
                        setPhoneNumber(purchase.supplier?.phone || '');
                        setTotalAmount(purchase.totalAmount?.toString() || '');
                        setPaidAmount(purchase.paidAmount?.toString() || '0');
                        setIsFullyPaid(purchase.paidAmount === purchase.totalAmount);
                        documentNumber.setDocumentNo(purchase.billNo || 'Auto');
                        setDate(purchase.purchaseDate ? formatDateString(new Date(purchase.purchaseDate)) : formatDateString(new Date()));
                        setIsReadOnly(true); // Purchases are always read-only when viewing

                        if (purchase.items) {
                            const mapped = purchase.items.map((it: any) => ({
                                itemId: it.id,
                                itemName: it.name || 'Unknown',
                                quantity: it.quantity?.toString() || '0',
                                unit: 'Unit',
                                rate: it.purchasePrice?.toString() || '0',
                                discount: '0',
                                tax: '0',
                                taxRate: it.taxRate || 0,
                                total: ((it.purchasePrice || 0) * (it.quantity || 0)).toString(),
                                taxIncluded: true
                            }));
                            setItems(mapped);
                        }
                    }
                } catch (e) {
                    console.error("Failed to load purchase data", e);
                }
            }
        };
        loadData();
    }, [userId, params.purchaseOrderId, params.purchaseId]);

    const handlePartySelect = (party: any) => {
        setPartyName(party.name || '');
        setSelectedSupplierId(party.id);
        if (party.phone) setPhoneNumber(party.phone);
        setSupplierBalance(Number(party.balance ?? party.openingBalance ?? 0));
    };

    // Load units
    React.useEffect(() => {
        const loadUnits = async () => {
            try {
                setIsLoadingUnits(true);
                const res = await inventoryService.getUnits();
                const normalized: Unit[] = (res || []).map((u: any) => ({
                    id: Number(u.id ?? 0),
                    name: u.name ?? u.unitName ?? "",
                    short_name: u.short_name ?? u.shortName ?? "",
                    allow_decimal: Boolean(u.allow_decimal ?? false),
                    created_at: u.created_at ?? "",
                    updated_at: u.updated_at ?? "",
                }));
                setUnits(normalized);
            } catch (error) {
                console.error('Failed to load units', error);
                setUnits([{ id: 1, name: 'Unit', short_name: 'Unit', allow_decimal: true, created_at: '', updated_at: '' }]);
            } finally {
                setIsLoadingUnits(false);
            }
        };
        loadUnits();
    }, []);

    const UNIT_OPTIONS = React.useMemo(() => {
        if (units.length > 0) {
            return units.map((u) => ({
                label: u.name.toUpperCase(),
                abbr: u.short_name || u.name,
                id: u.id,
            }));
        }
        return [{ label: 'UNIT', abbr: 'Unit', id: 0 }];
    }, [units]);

    const handleItemSelect = (selectedItem: ItemDTO) => {
        suppressNextFetchRef.current = true;
        setItemName(selectedItem.name);
        setShowItemSuggestions(false);
        setRate(String(selectedItem.purchasePrice ?? selectedItem.unitPrice ?? 0));
        setGstRate(selectedItem.taxRate ?? 18);
        setUnit(selectedItem.primaryUnit || 'Unit');
        setTaxMode(selectedItem.taxType?.toUpperCase() === 'INCLUSIVE' ? 'With Tax' : 'Without Tax');
    };

    // Item Search
    React.useEffect(() => {
        if (suppressNextFetchRef.current) {
            suppressNextFetchRef.current = false;
            return;
        }

        const term = (itemName || "").trim();
        if (!term || term.length < 2) {
            setItemSuggestions([]);
            setShowItemSuggestions(false);
            return;
        }
        const timeout = setTimeout(async () => {
            setIsLoadingItems(true);
            try {
                const rawResults = await getItems(term, userId || undefined);
                const filtered = rawResults.filter(i =>
                    (i.name || '').toLowerCase().includes(term.toLowerCase())
                );
                setItemSuggestions(filtered);
                setShowItemSuggestions(filtered.length > 0);
            } catch (e) {
                console.error(e);
            } finally {
                setIsLoadingItems(false);
            }
        }, 300);
        return () => clearTimeout(timeout);
    }, [itemName]);

    // Refresh items on focus (in case user added a new item and came back)
    useFocusEffect(
        React.useCallback(() => {
            const term = (itemName || "").trim();
            if (term.length >= 2) {
                // Trigger a fresh search to see if item now exists
                const fetchItems = async () => {
                    try {
                        const rawResults = await getItems(term, userId || undefined);
                        const filtered = rawResults.filter(i =>
                            (i.name || '').toLowerCase().includes(term.toLowerCase())
                        );
                        setItemSuggestions(filtered);
                    } catch (e) {
                        console.error(e);
                    }
                };
                fetchItems();
            }
        }, [itemName, userId])
    );

    const calculateItemTotal = () => {
        const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
        const d = parseFloat(discountInput) || 0;
        const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
        const taxable = Math.max(sub - discAmt, 0);
        const taxAmt = (taxable * gstRate) / 100;
        return (taxable + taxAmt).toFixed(2);
    };

    React.useEffect(() => {
        const total = items.reduce((sum, item) => sum + parseFloat(item.total), 0);
        setTotalAmount(total.toFixed(2));
        if (isFullyPaid) setPaidAmount(total.toFixed(2));
    }, [items, isFullyPaid]);

    React.useEffect(() => {
        const total = parseFloat(totalAmount) || 0;
        const paid = parseFloat(paidAmount) || 0;
        setBalanceDue(total - paid);
    }, [totalAmount, paidAmount]);

    const addItemToList = () => {
        if (!itemName || !quantity || !rate) return;

        // Check if item exists in suggestions (case-insensitive match)
        const existingItem = itemSuggestions.find(i => i.name.toLowerCase() === itemName.trim().toLowerCase());

        if (!existingItem) {
            showAlert({
                type: 'error',
                title: 'Item Not Found',
                message: 'This item does not exist in inventory. You must add it first.',
                primaryLabel: 'Add New Item',
                secondaryLabel: 'Cancel',
                onPrimaryPress: () => {
                    // Navigate to Add Item screen
                    router.push({
                        pathname: '/Inventory/add_items',
                        params: {
                            // We could pass item name if the screen supported it, but simpler to just let them add.
                        }
                    } as any);
                },
                onSecondaryPress: () => {
                    // Do nothing, just close
                }
            });
            return;
        }

        const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
        const d = parseFloat(discountInput) || 0;
        const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
        const taxable = Math.max(sub - discAmt, 0);
        // User requested: "directly multiply the rate with the quantity and keep as the total amount"
        // Meaning: Do not add tax to the total.
        const taxAmt = 0;
        const total = (taxable + taxAmt).toFixed(2);

        const newItem: ItemLine = {
            itemId: existingItem.id,
            itemName: existingItem.name,
            quantity,
            unit,
            rate,
            discount: discAmt.toFixed(2),
            tax: '0.00', // Explicitly 0 tax as requested
            total,
            taxIncluded: false, // Force false
            taxRate: 0, // Force 0 or keep gstRate but don't use it? Let's use 0 to be safe
            discountPercent: isDiscountPercent ? d : 0,
            discountAmount: discAmt
        };
        setItems([...items, newItem]);
        setShowAddItemSheet(false);
        resetItemForm();
    };

    const resetItemForm = () => {
        setItemName('');
        setQuantity('');
        setRate('');
        setDiscountInput('');
        setUnit('Unit');
        setTaxMode('Without Tax');
        setGstRate(18);
        setShowItemSuggestions(false);
        setItemSuggestions([]);
    };

    const convertToISODate = (str: string) => {
        const [d, m, y] = str.split('/');
        return `${y}-${m}-${d}`;
    };

    const handleSave = async (saveAndNew = false) => {
        if (!selectedSupplierId) {
            showAlert({
                type: 'error',
                title: 'Supplier Required',
                message: 'Supplier not found. Please add the party first from Add New Party screen.',
                primaryLabel: 'Add New Party',
                onPrimaryPress: () => router.push('/Party Details/Parties/PartyFrom' as any),
                secondaryLabel: 'Cancel'
            });
            return;
        }

        if (isPurchase && !documentNumber.documentNo.trim()) {
            showAlert({ type: 'error', title: 'Validation', message: 'Bill Number is required' });
            return;
        }

        if (items.length === 0) {
            showAlert({ type: 'error', title: 'Validation', message: 'At least one item is required' });
            return;
        }
        setIsSaving(true);
        try {
            if (isPurchase) {
                const purchaseData: PurchaseDTO = {
                    billNo: documentNumber.documentNo,
                    purchaseDate: convertToISODate(date),
                    supplier: { id: selectedSupplierId, name: partyName, phone: phoneNumber },
                    items: items.map(it => ({
                        id: it.itemId || undefined,
                        name: it.itemName,
                        quantity: parseFloat(it.quantity),
                        purchasePrice: parseFloat(it.rate),
                        taxRate: it.taxRate,
                        discountPercent: it.discountPercent,
                        discountAmount: it.discountAmount
                    })),
                    totalAmount: parseFloat(totalAmount),
                    paidAmount: parseFloat(paidAmount) || 0
                };
                const purchase = await createPurchase(purchaseData);

                // If converting from purchase order, mark it as converted
                const isConverting = params.converting === 'true';
                const poId = params.purchaseOrderId ? Number(params.purchaseOrderId) : null;
                if (isConverting && poId && purchase?.id) {
                    await markPurchaseOrderAsConverted(poId, purchase.id);
                }
            } else {
                const poData: PurchaseOrderDTO = {
                    supplierId: selectedSupplierId,
                    partyName,
                    dueDate: convertToISODate(dueDate),
                    totalAmount: parseFloat(totalAmount),
                    items: items.map(it => ({
                        itemId: it.itemId,
                        quantity: parseFloat(it.quantity),
                        rate: parseFloat(it.rate),
                        amount: parseFloat(it.total),
                        unit: it.unit,
                        taxIncluded: it.taxIncluded
                    }))
                };
                if (params.purchaseOrderId) {
                    await updatePurchaseOrder(Number(params.purchaseOrderId), userId!, poData as any);
                } else {
                    await createPurchaseOrder(poData);
                }
            }
            showAlert({
                type: 'success',
                title: 'Success',
                message: `${transactionType} ${isEditMode ? 'updated' : 'saved'}`,
                onPrimaryPress: () => saveAndNew ? resetForm() : router.back()
            });
        } catch (e: any) {
            const errorMsg = e.response?.data?.message || (typeof e.response?.data === 'string' ? e.response?.data : e.message);
            showAlert({ type: 'error', title: 'Error', message: errorMsg });
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setItems([]);
        setPartyName('');
        setSelectedSupplierId(null);
        setPhoneNumber('');
        setSupplierBalance(null);
        setTotalAmount('');
        setPaidAmount('');
        setIsFullyPaid(false);
    };

    return (
        <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {isReadOnly
                        ? `${transactionType} (CLOSED)`
                        : isEditMode
                            ? `Edit ${transactionType}`
                            : transactionType
                    }
                </Text>
                <TouchableOpacity onPress={() => router.push('/Transaction_Settings' as any)}>
                    <Ionicons name="settings-outline" size={22} color="#333" />
                </TouchableOpacity>
            </View>

            <KeyboardScreen style={styles.content}>
                <View style={styles.section}>
                    <View style={{ width: '35%' }}>
                        <DatePickerButton value={date} onChange={setDate} label="Date" />
                    </View>

                    <View style={{ height: 12 }} />

                    <PartyAutocomplete
                        value={partyName}
                        onChange={setPartyName}
                        onSelectParty={handlePartySelect}
                        partyType="supplier"
                        label="Supplier *"
                        userId={userId}
                        showBalance={true}
                        editable={!isReadOnly}
                    />

                    {supplierBalance !== null && selectedSupplierId && (
                        <View style={styles.balanceRow}>
                            <View style={styles.balanceInfo}>
                                <Ionicons name="wallet-outline" size={16} color="#666" />
                                <Text style={styles.balanceLabel}>Party Balance</Text>
                            </View>
                            <View style={[
                                styles.balanceBadge,
                                supplierBalance < 0 ? styles.balanceBadgeNegative : styles.balanceBadgePositive
                            ]}>
                                <Text style={[
                                    styles.balanceAmount,
                                    supplierBalance < 0 ? styles.balanceAmountPositive : styles.balanceAmountNegative
                                ]}>
                                    ₹{Math.abs(supplierBalance).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </Text>
                                <Text style={[
                                    styles.balanceType,
                                    supplierBalance < 0 ? styles.balanceAmountPositive : styles.balanceAmountNegative
                                ]}>
                                    {supplierBalance < 0 ? ' Receivable' : ' Payable'}
                                </Text>
                            </View>
                        </View>
                    )}

                    <View style={{ height: 12 }} />

                    <View>
                        {isPurchase && (
                            <View>
                                <Text style={styles.fieldLabel}>Bill No. *</Text>
                                <View style={styles.fieldInputWrapper}>
                                    <TextInput
                                        style={styles.fieldInput}
                                        value={documentNumber.documentNo}
                                        onChangeText={documentNumber.setDocumentNo}
                                        placeholder="Enter Bill No"
                                    />
                                </View>
                            </View>
                        )}
                    </View>
                </View>

                {!isPurchase && (
                    <View style={styles.fieldGroup}>
                        <DatePickerButton
                            value={dueDate}
                            onChange={setDueDate}
                            label="Due Date"
                            disabled={isReadOnly}
                        />
                    </View>
                )}

                {/* Items List */}
                {items.length > 0 && (
                    <View style={styles.itemsListContainer}>
                        <Text style={styles.itemsListTitle}>Items ({items.length})</Text>
                        {items.map((it, idx) => (
                            <View key={idx} style={styles.itemRow}>
                                <View style={styles.itemLeft}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text style={styles.itemName}>{it.itemName}</Text>
                                        {!isReadOnly && (
                                            <TouchableOpacity onPress={() => setItems(items.filter((_, i) => i !== idx))}>
                                                <Ionicons name="trash-outline" size={18} color="red" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                    <Text style={styles.itemDetails}>{it.quantity} {it.unit} x ₹{it.rate}</Text>
                                </View>
                                <Text style={styles.itemTotal}>₹{it.total}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {!isReadOnly && (
                    <TouchableOpacity style={styles.addItemsRow} onPress={() => setShowAddItemSheet(true)}>
                        <Ionicons name="add-circle" size={16} color="#c6040a" />
                        <Text style={styles.addItemsText}>Add Items</Text>
                        <Text style={styles.addItemsOptional}> (Optional)</Text>
                    </TouchableOpacity>
                )}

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
                                editable={false}
                            />
                            <View style={styles.amountUnderline} />
                        </View>
                    </View>
                </View>

                {isPurchase && (
                    <View style={styles.section}>
                        <Text style={styles.fieldLabel}>Paid Amount</Text>
                        <View style={styles.fieldInputWrapper}>
                            <TextInput style={styles.fieldInput} value={paidAmount} onChangeText={setPaidAmount} placeholder="0.00" keyboardType="numeric" />
                        </View>
                        <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Balance Due: ₹{balanceDue.toFixed(2)}</Text>
                    </View>
                )}
            </KeyboardScreen>

            {!isReadOnly && (
                <View style={[styles.mainFooter, { paddingBottom: Math.max(35, insets.bottom + 25) }]}>
                    {!isEditMode && (
                        <TouchableOpacity
                            style={styles.saveNewButton}
                            onPress={() => handleSave(true)}
                            disabled={isSaving}
                        >
                            <Text style={styles.saveNewText}>Save & New</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={styles.saveBtn} onPress={() => handleSave()} disabled={isSaving}>
                        {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{params.converting === 'true' ? 'Confirm' : isEditMode ? 'Update' : 'Save'}</Text>}
                    </TouchableOpacity>
                </View>
            )}

            {/* Add Items Sheet */}
            {showAddItemSheet && (
                <View style={styles.fullscreenSheetOverlay}>
                    <SafeAreaView style={styles.fullscreenSheet} edges={["top", "bottom"]}>
                        <View style={styles.addHeader}>
                            <TouchableOpacity onPress={() => {
                                setShowAddItemSheet(false);
                                setShowItemSuggestions(false);
                                setItemSuggestions([]);
                            }}>
                                <Ionicons name="arrow-back" size={24} color="#333" />
                            </TouchableOpacity>
                            <Text style={styles.addHeaderTitle}>Add Items to {transactionType}</Text>
                            <View style={{ width: 24 }} />
                        </View>

                        <ScrollView
                            style={styles.addSheetScroll}
                            contentContainerStyle={styles.addContent}
                            keyboardShouldPersistTaps="handled"
                        >
                            <Text style={styles.smallLabel}>Item Name</Text>
                            <View style={styles.bigInputWrapper}>
                                <TextInput
                                    style={styles.bigInput}
                                    value={itemName}
                                    onChangeText={setItemName}
                                    placeholder="Enter item name"
                                    autoFocus
                                />
                                {isLoadingItems && <ActivityIndicator size="small" color="#c6040a" style={styles.loadingIndicator} />}
                            </View>

                            {showItemSuggestions && itemSuggestions.length > 0 && (
                                <View style={styles.suggestionsContainer}>
                                    <ScrollView style={styles.suggestionsScrollView} keyboardShouldPersistTaps="handled">
                                        {itemSuggestions.map((item, index) => (
                                            <TouchableOpacity key={index} style={styles.suggestionItem} onPress={() => handleItemSelect(item)}>
                                                <Text style={styles.suggestionName}>{item.name}</Text>
                                                <Text style={styles.suggestionPrice}>₹{Number(item.purchasePrice ?? 0).toFixed(2)}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            <View style={styles.row2Inline}>
                                <View style={[styles.colBox, { marginRight: 10 }]}>
                                    <Text style={styles.smallLabel}>Quantity</Text>
                                    <View style={styles.inputBox}>
                                        <TextInput
                                            style={[styles.inputBoxText, { flex: 1 }]}
                                            value={quantity}
                                            onChangeText={(t) => setQuantity(sanitizeDecimal(t))}
                                            keyboardType="numeric"
                                            placeholder="0"
                                        />
                                    </View>
                                </View>
                                <View style={[styles.colBox, { marginLeft: 10 }]}>
                                    <Text style={styles.smallLabel}>Unit</Text>
                                    <TouchableOpacity style={[styles.inputBox, { justifyContent: 'space-between' }]} onPress={() => setShowUnitSheet(true)}>
                                        <Text style={[styles.inputBoxText, { color: '#666' }]}>{unit}</Text>
                                        <Ionicons name="chevron-down" size={16} color="#666" />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.row2Inline}>
                                <View style={[styles.colBox, { marginRight: 10 }]}>
                                    <Text style={styles.smallLabel}>Rate (Price/Unit)</Text>
                                    <View style={styles.inputBox}>
                                        <TextInput
                                            style={[styles.inputBoxText, { flex: 1 }]}
                                            value={rate}
                                            onChangeText={(t) => setRate(sanitizeDecimal(t))}
                                            keyboardType="numeric"
                                            placeholder="0.00"
                                        />
                                    </View>
                                </View>
                            </View>

                            {(quantity.trim() !== '' || rate.trim() !== '') && (
                                <View style={styles.totalsCard}>
                                    <Text style={styles.totalsTitle}>Totals & Taxes</Text>
                                    <View style={styles.totalsRow}>
                                        <Text style={styles.totalsLabel}>Subtotal</Text>
                                        <Text style={styles.totalsValue}>₹ {((parseFloat(rate) || 0) * (parseFloat(quantity) || 0)).toFixed(2)}</Text>
                                    </View>
                                    <View style={styles.totalsRow}>
                                        <Text style={styles.totalsLabel}>Discount</Text>
                                        <View style={styles.discountRight}>
                                            <View style={[styles.inputBox, { minWidth: 80, marginRight: 8 }]}>
                                                <TextInput
                                                    style={styles.inputBoxText}
                                                    value={discountInput}
                                                    onChangeText={(t) => setDiscountInput(sanitizeDecimal(t))}
                                                    keyboardType="numeric"
                                                    placeholder="0"
                                                />
                                            </View>
                                            <TouchableOpacity
                                                style={[styles.discountToggle, isDiscountPercent ? styles.discountToggleActive : undefined]}
                                                onPress={() => setIsDiscountPercent(!isDiscountPercent)}
                                            >
                                                <Text style={[styles.discountToggleText, isDiscountPercent ? styles.discountToggleTextActive : undefined]}>
                                                    {isDiscountPercent ? '%' : '₹'}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    <View style={[styles.totalsRow, { borderTopWidth: 1, borderTopColor: '#f0f0f0', marginTop: 8, paddingTop: 8 }]}>
                                        <Text style={[styles.totalsLabel, { fontWeight: '700' }]}>Total Amount</Text>
                                        <Text style={[styles.totalsValue, { fontWeight: '700', color: '#c6040a' }]}>₹ {
                                            (() => {
                                                const sub = (parseFloat(rate) || 0) * (parseFloat(quantity) || 0);
                                                const d = parseFloat(discountInput) || 0;
                                                const discAmt = isDiscountPercent ? (sub * d) / 100 : d;
                                                const taxable = Math.max(sub - discAmt, 0);
                                                // const taxAmt = (taxable * gstRate) / 100; 
                                                // Don't add tax to total as requested
                                                return taxable.toFixed(2);
                                            })()
                                        }</Text>
                                    </View>
                                </View>
                            )}
                        </ScrollView>

                        <View style={[styles.addFooter, { paddingBottom: Math.max(35, insets.bottom + 25) }]}>
                            <TouchableOpacity style={styles.addSaveNew} onPress={resetItemForm}>
                                <Text style={styles.addSaveNewText}>Clear</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.addSave} onPress={addItemToList}>
                                <Text style={styles.addSaveText}>Add Item</Text>
                            </TouchableOpacity>
                        </View>
                    </SafeAreaView >
                </View >
            )}

            {/* Unit selector sheet */}
            {
                showUnitSheet && (
                    <View style={styles.modalOverlay}>
                        <View style={styles.bottomSheet}>
                            <View style={styles.sheetHeader}>
                                <Text style={styles.sheetTitle}>Change Item Unit</Text>
                                <TouchableOpacity onPress={() => setShowUnitSheet(false)}><Ionicons name="close" size={22} color="#333" /></TouchableOpacity>
                            </View>
                            <TextInput style={styles.unitSearchInput} placeholder="Search for a Unit" value={unitSearchQuery} onChangeText={setUnitSearchQuery} />
                            <ScrollView style={{ maxHeight: 300 }}>
                                {UNIT_OPTIONS.filter(u => u.label.includes(unitSearchQuery.toUpperCase())).map((u, i) => (
                                    <TouchableOpacity key={i} style={styles.unitRow} onPress={() => { setUnit(u.abbr); setShowUnitSheet(false); }}>
                                        <Text style={styles.unitLabel}>{u.label} ({u.abbr})</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>
                )
            }


        </SafeAreaView >
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    header: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, alignItems: 'center', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
    headerTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
    content: { flex: 1 },
    section: { backgroundColor: '#fff', padding: 16, marginBottom: 12 },
    row: { flexDirection: 'row', gap: 10 },
    col: { flex: 1 },
    fieldGroup: { marginHorizontal: 16, marginTop: 12 },
    fieldLabel: { fontSize: 12, color: '#9aa0a6', marginBottom: 6 },
    fieldInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', paddingHorizontal: 12, paddingVertical: 10 },
    fieldInput: { flex: 1, fontSize: 14, color: '#333' },
    itemsListContainer: { marginHorizontal: 16, marginTop: 12, backgroundColor: '#fff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#e0e0e0' },
    itemsListTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
    itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    itemLeft: { flex: 1, marginRight: 10 },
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
    mainFooter: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderColor: '#eee', backgroundColor: '#fff', gap: 10 },
    saveNewButton: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', padding: 15, borderRadius: 8, alignItems: 'center' },
    saveNewText: { color: '#333', fontWeight: '500' },
    saveBtn: { flex: 1, backgroundColor: '#c6040a', padding: 15, borderRadius: 8, alignItems: 'center' },
    saveBtnText: { color: '#fff', fontWeight: 'bold' },
    // Fullscreen Sheet Styles
    fullscreenSheetOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 },
    fullscreenSheet: { flex: 1, backgroundColor: '#fff' },
    addHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, alignItems: 'center', borderBottomWidth: 1, borderColor: '#eee' },
    addHeaderTitle: { fontSize: 18, fontWeight: 'bold' },
    addSheetScroll: { flex: 1 },
    addContent: { padding: 16 },
    smallLabel: { fontSize: 12, color: '#c6040a', marginTop: 8, marginBottom: 6 },
    bigInputWrapper: { borderWidth: 2, borderColor: '#c6040a', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center' },
    bigInput: { flex: 1, fontSize: 16, color: '#333' },
    loadingIndicator: { marginLeft: 10 },
    suggestionsContainer: { marginTop: 4, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', maxHeight: 150, overflow: 'hidden' },
    suggestionsScrollView: { maxHeight: 150 },
    suggestionItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    suggestionName: { fontSize: 14, fontWeight: '600' },
    suggestionPrice: { fontSize: 14, color: '#c6040a' },
    row2Inline: { flexDirection: 'row', gap: 10, marginTop: 10 },
    colBox: { flex: 1 },
    inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff', minHeight: 44 },
    inputBoxText: { fontSize: 14, color: '#333' },
    totalsCard: { marginTop: 16, padding: 12, backgroundColor: '#f9f9f9', borderRadius: 8, borderWidth: 1, borderColor: '#eee' },
    totalsTitle: { color: '#666', fontSize: 12, marginBottom: 8 },
    totalsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
    totalsLabel: { fontSize: 14, color: '#333' },
    totalsValue: { fontSize: 14 },
    discountRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    discountToggle: { padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#fff' },
    discountToggleActive: { borderColor: '#c6040a', backgroundColor: '#fff5f5' },
    discountToggleText: { fontSize: 14, fontWeight: 'bold' },
    discountToggleTextActive: { color: '#c6040a' },
    addFooter: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderColor: '#eee', backgroundColor: '#fff', gap: 10 },
    addSaveNew: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', padding: 15, borderRadius: 8, alignItems: 'center' },
    addSaveNewText: { color: '#333' },
    addSave: { flex: 1, backgroundColor: '#c6040a', padding: 15, borderRadius: 8, alignItems: 'center' },
    addSaveText: { color: '#fff', fontWeight: 'bold' },
    // Bottom Sheets & Modals
    modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', zIndex: 1100 },
    bottomSheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    sheetTitle: { fontSize: 16, fontWeight: 'bold' },
    unitSearchInput: { borderWidth: 1, borderColor: '#eee', padding: 10, borderRadius: 8, marginBottom: 10 },
    unitRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    unitLabel: { fontSize: 14 },
    optionRow: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    optionText: { fontSize: 14 },
    // Party Balance Display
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
    balanceLabel: {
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
    }
});

export default UnifiedPurchaseTransaction;
