import React, { useMemo, useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { WebView } from "react-native-webview";
import { Ionicons } from '@expo/vector-icons';
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import type { InvoiceResponseDTO } from "../../services/invoice";
import { generateInvoiceHtml, mapInvoiceDtoToInvoiceData, mapSaleInvoiceToInvoiceData, mapSaleDataToInvoiceData } from "../../utils/invoiceGenerator";
import { getUserData } from "../../utils/auth";
import { useAppAlert } from "../../components/App_Components/AppAlertProvider";
import { getSaleInvoiceById } from "../../services/saleTransactions";
import { getSales, getSalesWithBills, type SaleData } from "../../services/salesStorage";

export default function Invoice() {
  const router = useRouter();
  const params = useLocalSearchParams<{ invoice?: string; invoiceData?: string; saleId?: string }>();
  // We can't use useAppAlert here easily if it's not wrapped, but usually it is.
  // Safely try to use it, or fallback to Alert.
  let showAlert: any;
  try {
    const alertContext = useAppAlert();
    showAlert = alertContext.showAlert;
  } catch (e) {
    // ignore
    showAlert = (config: any) => Alert.alert(config.title, config.message);
  }

  const [businessName, setBusinessName] = useState("Retail Billing");
  const [businessEmail, setBusinessEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const parsedInvoiceData: any = useMemo(() => {
    if (params.invoiceData) {
      try {
        return JSON.parse(params.invoiceData);
      } catch {
        return undefined;
      }
    }
    return undefined;
  }, [params.invoiceData]);

  const [fetchedInvoiceData, setFetchedInvoiceData] = useState<any>(null);

  const invoice: InvoiceResponseDTO | undefined = useMemo(() => {
    if (!params.invoice) return undefined;
    try {
      return JSON.parse(params.invoice) as InvoiceResponseDTO;
    } catch {
      return undefined;
    }
  }, [params.invoice]);

  useEffect(() => {
    if (params.saleId) {
      const fetchSaleInvoice = async () => {
        try {
          console.log("[Invoice] params.saleId:", params.saleId);

          // 1. Try to find in local storage/API merged list (handles cases where ID is Invoice Number)
          const userData = await getUserData();
          if (userData && userData.id) {
            const allSales = await getSalesWithBills(userData.id.toString());
            const matchingSale = allSales.find(s =>
              String(s.id) === String(params.saleId) ||
              s.invoiceNumber === params.saleId
            );

            if (matchingSale) {
              console.log("[Invoice] Found in merged sales list:", matchingSale.invoiceNumber);
              setFetchedInvoiceData(matchingSale);
              return;
            }
          }

          const id = parseInt(params.saleId!, 10);
          console.log("[Invoice] Parsed ID:", id);

          if (!isNaN(id)) {
            const data = await getSaleInvoiceById(id);
            console.log("[Invoice] Fetched Data:", data ? "Success" : "Null");
            setFetchedInvoiceData(data);
          } else {
            console.error("[Invoice] Invalid ID parsed from params and not found in local storage");
            if (showAlert) {
              showAlert({
                title: "Error",
                message: "Invoice not found.",
                type: "error"
              });
            }
          }
        } catch (error) {
          console.error("Error fetching sale invoice:", error);
          if (showAlert) {
            showAlert({
              title: "Error",
              message: "Failed to load invoice details.",
              type: "error"
            });
          }
        }
      };
      fetchSaleInvoice();
    }
  }, [params.saleId]);

  useEffect(() => {
    const fetchBusinessInfo = async () => {
      try {
        const userData = await getUserData();
        if (userData) {
          setBusinessName(userData.username || "Retail Billing");
          setBusinessEmail(userData.email || "");
        }
      } catch (e) {
        console.error("Failed to load user data", e);
      } finally {
        setLoading(false);
      }
    };
    fetchBusinessInfo();
  }, []);

  const htmlContent = useMemo(() => {
    if (parsedInvoiceData) {
      // If we passed pre-mapped InvoiceData, generate HTML directly
      // We might need to ensure business info is merged if missing
      return generateInvoiceHtml({
        ...parsedInvoiceData,
        businessName: parsedInvoiceData.businessName || businessName,
        businessEmail: parsedInvoiceData.businessEmail || businessEmail
      });
    }
    if (fetchedInvoiceData) {
      // Check if it's local SaleData or API InvoiceResponseDTO
      // SaleData has 'transactionType' or 'userId', DTO has 'grandTotal' (number) vs 'totalAmount' (string in SaleData)
      // A simple check is if it has 'grandTotal' property as number -> DTO
      // Or check 'items[0].tax' type.

      // Let's assume if it has 'invoiceNumber' and 'items' it's compatible, but we need the right mapper.
      // DTO has 'taxAmount', SaleData has 'totalAmount' string.
      if ('grandTotal' in fetchedInvoiceData && typeof fetchedInvoiceData.grandTotal === 'number') {
        const data = mapSaleInvoiceToInvoiceData(fetchedInvoiceData, businessName, businessEmail);
        return generateInvoiceHtml(data);
      } else {
        // Assume SaleData
        const data = mapSaleDataToInvoiceData(fetchedInvoiceData as SaleData, businessName, businessEmail);
        return generateInvoiceHtml(data);
      }
    }
    if (!invoice) return "";
    const data = mapInvoiceDtoToInvoiceData(invoice, businessName, businessEmail);
    return generateInvoiceHtml(data);
  }, [invoice, parsedInvoiceData, fetchedInvoiceData, businessName, businessEmail]);

  const handleSharePdf = async () => {
    try {
      const file = await Print.printToFileAsync({ html: htmlContent });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { dialogTitle: 'Share Invoice PDF' });
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      console.error("PDF generation error:", error);
      Alert.alert('Error', 'Failed to generate PDF');
    }
  };

  const handlePrint = async () => {
    try {
      await Print.printAsync({ html: htmlContent });
    } catch (error) {
      console.error("Print error:", error);
      Alert.alert('Error', 'Failed to print invoice');
    }
  };


  if ((!invoice && !parsedInvoiceData && !fetchedInvoiceData && !params.saleId) || loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c6040a" />
      </SafeAreaView>
    );
  }

  const invoiceNumber = parsedInvoiceData?.invoiceNumber || invoice?.invoiceNumber || fetchedInvoiceData?.refNo || fetchedInvoiceData?.invoiceNumber || "-";

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Invoice #{invoiceNumber}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.webViewContainer}>
        <WebView
          source={{ html: htmlContent }}
          style={styles.webview}
          originWhitelist={['*']}
          scalesPageToFit={true}
          bounces={false}
          showsVerticalScrollIndicator={false}
        />
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.button, styles.shareButton]} onPress={handleSharePdf}>
          <Ionicons name="share-outline" size={20} color="#fff" />
          <Text style={styles.buttonText}>Share PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.printButton]} onPress={handlePrint}>
          <Ionicons name="print-outline" size={20} color="#fff" />
          <Text style={styles.buttonText}>Print</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  backButton: {
    padding: 4,
  },
  webViewContainer: {
    flex: 1,
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 12,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  shareButton: {
    backgroundColor: '#2196F3',
  },
  printButton: {
    backgroundColor: '#4CAF50',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  }
});
