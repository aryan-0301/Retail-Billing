import React, { useState, useEffect } from "react";
import inventoryService, { Unit } from "../../services/inventoryService";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import KeyboardScreen from "@/components/KeyboardScreen";
import { TextInput, Button, Text } from "react-native-paper";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import { getItemSaveCallback } from "./hooks/itemCallbackStore";
import { Icon } from "react-native-elements";
import { useItemSuggestions } from "./hooks/useItemSuggestions";
import { useItemTotals } from "./hooks/useItemTotals";
import { useInventoryStock } from "./hooks/useInventoryStock";
import { useUserData } from "./hooks/useUserData";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

const FOOTER_TOP_PADDING = 16;
const BUTTON_MIN_HEIGHT = 48;

import { checkSaleRestriction } from "../../services/walletService";

export default function AddItemToSale() {
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const footerBottomPadding = Math.max(20, insets.bottom + 16);
  const contentBottomPadding = Math.max(120, Math.min(160, windowHeight * 0.18));
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("Unit");
  const [rate, setRate] = useState("");
  // Tax type for Vyapar-style GST handling
  const [taxType, setTaxType] = useState<"TAX_EXCLUSIVE" | "TAX_INCLUSIVE">("TAX_EXCLUSIVE");
  const [discountPercent, setDiscountPercent] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [selectedHsnCode, setSelectedHsnCode] = useState<string | undefined>(undefined);
  const [selectedGstRate, setSelectedGstRate] = useState<number | undefined>(undefined);
  const [units, setUnits] = useState<Unit[]>([]);

  const { businessName, businessEmail, userId } = useUserData();

  useEffect(() => {
    const loadUnits = async () => {
      try {
        const data = await inventoryService.getUnits();
        setUnits(data || []);
      } catch (err) {
        console.error("Failed to load units:", err);
      }
    };
    loadUnits();

    // Check Restrictions on Entry
    const checkAccess = async () => {
      if (!userId) return;
      try {
        const result = await checkSaleRestriction(userId);
        if (result.restricted) {
          showAlert({
            type: 'error',
            title: 'Access Denied',
            message: result.reason || 'Sale restricted due to loan/wallet status.',
            primaryLabel: 'Go to Wallet',
            onPrimaryPress: () => router.push('/Homepage/Wallets/BusinessWallet' as any),
            secondaryLabel: 'Cancel',
            onSecondaryPress: () => router.back(),
          });
        } else if (result.showWarning) {
          // Warn but allow
          // We might not want to spam this if they just saw it on dashboard, but safety first.
        }
      } catch (e) {
        console.error("Failed access check", e);
      }
    };
    checkAccess();
  }, [userId]);

  const { suggestions, showSuggestions, isLoading: isLoadingSuggestions, selectSuggestion } = useItemSuggestions(itemName);
  const { subtotal, discountValue, taxAmount, total, taxableAmount, cgst, sgst } = useItemTotals({
    quantity,
    rate,
    discountPercent,
    taxType,
    gstRate: selectedGstRate,
  });
  const { getAvailableStock, reduceLocalStock } = useInventoryStock(userId);

  const handleSelectSuggestion = (s: typeof suggestions[0]) => {
    const selected = selectSuggestion(s);
    setItemName(selected.name);
    setSelectedItemId(selected.id);

    // Auto-fill Rate: prioritize salePrice for sale transactions
    if (selected.salePrice != null) {
      setRate(String(selected.salePrice));
    } else if (selected.maximumRetailPrice != null) {
      setRate(String(selected.maximumRetailPrice));
    } else if (selected.unitPrice != null) {
      setRate(String(selected.unitPrice));
    } else if (selected.finalPrice != null) {
      setRate(String(selected.finalPrice));
    }

    // Auto-fill unit if available
    const primaryUnitValue = selected.primaryUnit || (selected as any).primary_unit || (selected as any).unit;
    if (primaryUnitValue) {
      setUnit(primaryUnitValue);
    }
    // Capture HSN and GST from inventory item for invoice use (read-only)
    setSelectedHsnCode(selected.hsnSacCode || undefined);
    setSelectedGstRate(selected.taxRate ?? undefined);

    // Auto-fill Tax Type if available
    if (selected.taxType || selected.salePriceMode) {
      const mode = (selected.salePriceMode || "").toUpperCase();
      const type = (selected.taxType || "").toUpperCase();
      console.log("🔍 [handleSelectSuggestion] Auto-filling tax type. Mode:", mode, "Type:", type);

      if (mode === "WITH_TAX" || type.includes("INCLUSIVE") || type.includes("WITH TAX")) {
        setTaxType("TAX_INCLUSIVE");
      } else {
        setTaxType("TAX_EXCLUSIVE");
      }
    }
  };

  const handleSaveCommon = (): boolean => {
    if (!itemName || !quantity || !rate) {
      alert("Please fill in all required fields");
      return false;
    }

    // NEW: Check Sale Restriction (Loan/Balance) before allowing add
    // We make this check async, but handleSaveCommon is synchronous.
    // Ideally we should have checked on mount or made this async.
    // For now, we will assume the user shouldn't be here if restricted, but as a safeguard we can't easily block sync.
    // However, the user asked for the popup "while generating an invoice".
    // "Convert to Invoice" is likely where the final check happens, but adding items is part of it.
    // If we want to block HERE, we need to make handleSaveCommon async or check in useEffect.
    // Let's check in useEffect similar to Homepage to be safe.

    // ... logic continues ...

    const desiredQty = parseFloat(quantity) || 0;
    if (desiredQty <= 0) {
      showAlert({
        type: 'error',
        title: 'Validation Error',
        message: 'Quantity must be greater than 0',
      });
      return false;
    }

    const availableStock = getAvailableStock(selectedItemId, itemName);
    if (availableStock !== undefined) {
      if (availableStock <= 0) {
        showAlert({
          type: 'error',
          title: 'Stock Alert',
          message: 'Stock is 0 please re fill stock',
        });
        return false;
      }
      if (desiredQty > availableStock) {
        showAlert({
          type: 'error',
          title: 'Stock Alert',
          message: 'Stock is 0 please re fill stock',
        });
        return false;
      }
    }

    // Check if item was selected from suggestions (exists in inventory)
    if (!selectedItemId) {
      showAlert({
        type: 'error',
        title: 'Item Not Found',
        message: 'This item does not exist in inventory. You must add it first.',
        primaryLabel: 'Add New Item',
        secondaryLabel: 'Cancel',
        onPrimaryPress: () => {
          router.push('/Inventory/add_items');
        },
        onSecondaryPress: () => {
          // Do nothing
        }
      });
      return false;
    }

    // Build the payload that will be passed back to the invoice screen.
    // NOTE: HSN and GST come from inventory and are not editable here.
    const itemData = {
      itemId: selectedItemId,
      itemName,
      hsnCode: selectedHsnCode,
      gstRate: selectedGstRate,
      taxType,
      quantity,
      unit,
      rate,
      subtotal,
      discountPercent,
      discountValue,
      taxableAmount,
      cgst,
      sgst,
      taxAmount,
      total,
    };

    // Get callback from store and execute it
    const callback = getItemSaveCallback();
    if (callback) {
      try {
        callback(itemData);
        if (availableStock !== undefined) {
          reduceLocalStock(selectedItemId, itemName, desiredQty);
        }
        return true;
      } catch (e) {
        alert("Could not add item. Please try again.");
        return false;
      }
    } else {
      alert("Unable to add item to invoice. Please go back and try again.");
      return false;
    }
  };

  const resetForm = () => {
    setItemName("");
    setQuantity("");
    setRate("");
    setUnit("Unit");
    setTaxType("TAX_EXCLUSIVE");
    setDiscountPercent("");
    setSelectedItemId(null);
    setSelectedHsnCode(undefined);
    setSelectedGstRate(undefined);
  };

  const handleSaveAndStay = () => {
    const ok = handleSaveCommon();
    if (ok) {
      resetForm();
      alert("Item added");
    }
  };

  const handleSaveAndClose = () => {
    const ok = handleSaveCommon();
    if (ok) {
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Icon name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Items to Sale Order</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <KeyboardScreen
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: contentBottomPadding }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Item Name */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Item Name</Text>
          <TextInput
            mode="outlined"
            value={itemName}
            onChangeText={(txt) => {
              setItemName(txt);
              setSelectedItemId(null);
            }}
            style={styles.input}
            outlineStyle={styles.inputOutline}
            activeOutlineColor="#c6040a"
            placeholder="Enter item name"
            placeholderTextColor="#999"
            textColor="#000"
            autoCapitalize="words"
          />
          {showSuggestions && (
            <View style={styles.suggestionsContainer}>
              {isLoadingSuggestions ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#c6040a" />
                  <Text style={styles.suggestionHint}>Searching...</Text>
                </View>
              ) : suggestions.length === 0 ? (
                <Text style={styles.suggestionHint}>No items found</Text>
              ) : (
                <ScrollView
                  style={styles.suggestionsScrollView}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                >
                  {suggestions.map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      style={styles.suggestionItem}
                      onPress={() => handleSelectSuggestion(s)}
                    >
                      <View style={styles.suggestionContent}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.suggestionText}>{s.name}</Text>
                          {s.purchasePrice != null && (
                            <Text style={styles.suggestionSubtext}>Purchase Price: ₹{Number(s.purchasePrice).toFixed(2)}</Text>
                          )}
                        </View>
                        {s.salePrice != null && (
                          <Text style={styles.suggestionPrice}>Sale: ₹{Number(s.salePrice).toFixed(2)}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          )}
        </View>

        {/* Quantity & Unit */}
        <View style={styles.row}>
          <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.inputLabel}>Quantity</Text>
            <TextInput
              mode="outlined"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              activeOutlineColor="#c6040a"
              placeholder="Quantity"
              placeholderTextColor="#999"
              textColor="#000"
            />
          </View>

          <View style={[styles.inputContainer, { flex: 1 }]}>
            <Text style={styles.inputLabel}>Unit</Text>
            <Picker
              selectedValue={unit}
              onValueChange={setUnit}
              dropdownIconColor="#666"
              style={styles.picker}
            >
              <Picker.Item label="Unit" value="Unit" />
              {units.map((u) => {
                const unitName = (u as any).unitName || (u as any).name;
                const shortName = (u as any).shortName || (u as any).short_name;
                return (
                  <Picker.Item key={u.id} label={`${unitName} (${shortName})`} value={unitName} />
                );
              })}
              {/* Fallback for common units if backend is empty or doesn't have them */}
              {units.length === 0 && (
                <>
                  <Picker.Item label="BAGS (bag)" value="BAGS (bag)" />
                  <Picker.Item label="BOTTLES (btl)" value="BOTTLES (btl)" />
                  <Picker.Item label="BOX (box)" value="BOX (box)" />
                  <Picker.Item label="PIECES (pcs)" value="PIECES (pcs)" />
                  <Picker.Item label="KILOGRAMS (kg)" value="KILOGRAMS (kg)" />
                </>
              )}
            </Picker>
          </View>
        </View>

        {/* Rate & Tax Type */}
        <View style={styles.row}>
          <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.inputLabel}>Rate (Price/Unit)</Text>
            <TextInput
              mode="outlined"
              value={rate}
              onChangeText={setRate}
              keyboardType="numeric"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              activeOutlineColor="#c6040a"
              placeholder="0.00"
              placeholderTextColor="#999"
              textColor="#000"
              left={<TextInput.Affix text="₹" />}
            />
          </View>

          <View style={[styles.inputContainer, { flex: 1 }]}>
            <Text style={styles.inputLabel}>Tax Type</Text>
            <Picker
              selectedValue={taxType}
              onValueChange={(val: "TAX_EXCLUSIVE" | "TAX_INCLUSIVE") => setTaxType(val)}
              dropdownIconColor="#666"
              style={styles.picker}
            >
              <Picker.Item label="Tax Exclusive" value="TAX_EXCLUSIVE" />
              <Picker.Item label="Tax Inclusive" value="TAX_INCLUSIVE" />
            </Picker>
          </View>
        </View>

        {/* --- Totals & Taxes Section --- */}
        {itemName && quantity && rate ? (
          <View style={styles.totalsBox}>
            <Text style={styles.sectionTitle}>Totals & Taxes</Text>

            {/* Subtotal */}
            <View style={styles.totalRow}>
              <Text style={styles.label}>Subtotal (Rate × Qty)</Text>
              <Text style={styles.value}>₹ {subtotal.toFixed(2)}</Text>
            </View>

            {/* Discount Row */}
            <View style={[styles.totalRow, { alignItems: "center" }]}>
              <Text style={styles.label}>Discount</Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  flex: 1,
                  marginLeft: 10,
                }}
              >
                {/* % input */}
                <View style={styles.discountBox}>
                  <TextInput
                    mode="outlined"
                    value={discountPercent}
                    onChangeText={setDiscountPercent}
                    keyboardType="numeric"
                    style={styles.discountInput}
                    outlineStyle={styles.inputOutline}
                    placeholder="0.0"
                    textColor="#000"
                  />
                  <Text style={styles.discountSuffix}>%</Text>
                </View>

                {/* ₹ value */}
                <View style={styles.rupeeBox}>
                  <Text style={styles.rupeePrefix}>₹</Text>
                  <Text style={styles.rupeeValue}>
                    {discountValue.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>

            {/* GST & Total Row (Taxable + GST breakup) */}
            <View style={[styles.totalRowColumn, { marginTop: 6 }]}>
              <Text style={styles.label}>Taxable Amount</Text>
              <Text style={[styles.value, { fontWeight: "700", fontSize: 15, marginTop: 2 }]}>
                ₹ {taxableAmount.toFixed(2)}
              </Text>
              {selectedGstRate != null && (
                <Text style={[styles.label, { marginTop: 4, lineHeight: 18 }]}>
                  GST @ {selectedGstRate}% ({taxType.replace("_", " ")})
                </Text>
              )}
              <View style={{ marginTop: 6 }}>
                <Text style={styles.label}>GST Amount</Text>
                <Text style={[styles.value, { fontWeight: "700", fontSize: 15, marginTop: 2 }]}>
                  ₹ {taxAmount.toFixed(2)}
                </Text>
                {taxAmount > 0 && (
                  <Text style={[styles.label, { marginTop: 4, fontSize: 12, lineHeight: 16 }]}>
                    CGST: ₹ {cgst.toFixed(2)} | SGST: ₹ {sgst.toFixed(2)}
                  </Text>
                )}
              </View>
            </View>

            {/* Total Amount (Taxable + GST) */}
            <View
              style={[
                styles.totalRow,
                {
                  borderTopWidth: 1,
                  borderTopColor: "#ccc",
                  marginTop: 8,
                  paddingTop: 8,
                },
              ]}
            >
              <Text style={[styles.label, { fontWeight: "bold" }]}>
                Total Amount
              </Text>
              <Text style={[styles.value, { fontWeight: "bold" }]}>
                ₹ {total.toFixed(2)}
              </Text>
            </View>
          </View>
        ) : null}
      </KeyboardScreen>

      {/* Footer - extra padding so buttons are visible and not stuck to bottom */}
      <View style={[styles.footerSafeArea, { paddingBottom: footerBottomPadding }]}>
        <View style={[styles.footer, { paddingTop: FOOTER_TOP_PADDING }]}>
          <Button
            mode="outlined"
            onPress={handleSaveAndStay}
            style={[styles.button, { borderColor: "#c6040a" }]}
            textColor="#c6040a"
            contentStyle={[styles.buttonContent, { minHeight: BUTTON_MIN_HEIGHT }]}
          >
            Save & New
          </Button>
          <Button
            mode="contained"
            onPress={handleSaveAndClose}
            style={[styles.button, { backgroundColor: "#c6040a" }]}
            textColor="#fff"
            contentStyle={[styles.buttonContent, { minHeight: BUTTON_MIN_HEIGHT }]}
          >
            Save
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  headerSafeArea: {
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: { padding: 8, marginRight: 8 },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
    flex: 1,
    textAlign: "center",
  },
  content: { padding: 16 },
  inputContainer: { marginBottom: 16 },
  inputLabel: { fontSize: 14, color: "#000", marginBottom: 8, marginLeft: 4, fontWeight: "500" },
  input: { backgroundColor: "#fff", height: 48, color: "#000" },
  inputOutline: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  row: { flexDirection: "row", marginBottom: 8 },
  picker: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
    height: 48,
    justifyContent: "center",
    color: "#000",
  },
  totalsBox: {
    marginTop: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12, color: "#000" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  label: { fontSize: 14, color: "#000" },
  value: { fontSize: 14, color: "#000" },
  totalRowColumn: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 2,
  },

  // Discount Box
  discountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f90",
    borderRadius: 4,
    marginRight: 10,
    height: 40,
    flex: 1,
  },
  discountInput: {
    flex: 1,
    height: 40,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    color: "#000",
  },
  discountSuffix: {
    paddingHorizontal: 8,
    color: "#f90",
    fontWeight: "600",
  },

  // ₹ Value Box
  rupeeBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 4,
    height: 40,
    paddingHorizontal: 10,
    minWidth: 100,
    justifyContent: "space-between",
  },
  rupeePrefix: { color: "#000" },
  rupeeValue: { fontSize: 14, color: "#000", fontWeight: "500" },

  // Tax Picker
  taxBox: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 4,
    marginRight: 10,
    height: 40,
    justifyContent: "center",
  },

  footerSafeArea: {
    backgroundColor: "#F5F5F5",
    borderTopWidth: 1,
    borderTopColor: "#E8E8E8",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#F5F5F5",
  },
  button: { flex: 1, marginHorizontal: 4, borderRadius: 8 },
  buttonContent: { height: 48, justifyContent: "center" },
  // Suggestions dropdown styles
  suggestionsContainer: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginTop: 4,
    maxHeight: 150,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 10,
  },
  suggestionsScrollView: {
    maxHeight: 150,
  },
  suggestionHint: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: "#000",
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  suggestionContent: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  suggestionText: {
    color: "#000",
    fontSize: 14,
    flex: 1,
    paddingRight: 8,
  },
  suggestionPrice: {
    color: "#c6040a",
    fontWeight: "600",
  },
  suggestionSubtext: {
    color: "#666",
    fontSize: 12,
    marginTop: 2,
  },
});

