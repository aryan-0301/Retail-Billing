import * as React from "react";
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
    Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Footer from "../../components/App_Components/Footer";
import Header from "../../components/App_Components/header";
import { getSalesWithBills, type SaleData } from "../../services/salesStorage";
import { getUserData, type UserData } from "../../utils/auth";
import { getBusinessWallet, getNewWalletBalance } from "../../services/walletService";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";
import { generateInvoiceHtml, mapSaleDataToInvoiceData } from "../../utils/invoiceGenerator";

const SaleInvoices: React.FC = () => {
    const { showAlert } = useAppAlert();
    const [loading, setLoading] = React.useState(true);
    const [refreshing, setRefreshing] = React.useState(false);
    const [userData, setUserData] = React.useState<UserData | null>(null);
    const [salesData, setSalesData] = React.useState<SaleData[]>([]);
    const [showInvoicePreview, setShowInvoicePreview] = React.useState(false);
    const [selectedSale, setSelectedSale] = React.useState<SaleData | null>(null);
    const [businessName, setBusinessName] = React.useState("");
    const [businessEmail, setBusinessEmail] = React.useState("");
    const [totalRevenue, setTotalRevenue] = React.useState(0);

    const loadData = React.useCallback(async () => {
        try {
            const ud = await getUserData();
            setUserData(ud || null);
            if (ud) {
                setBusinessName(ud.businessName || ud.username || "Retail Billing");
                setBusinessEmail(ud.email || "");

                const sales = await getSalesWithBills(ud.id.toString());
                setSalesData(sales);

                // Fetch Revenue from Business Wallet (Same as Homepage)
                try {
                    const walletResponse = await getBusinessWallet();
                    const wallet = 'wallet' in walletResponse ? walletResponse.wallet : walletResponse;
                    if (wallet && 'amount' in wallet) {
                        setTotalRevenue(wallet.amount || 0);
                    }
                } catch (err) {
                    console.error("Error loading total revenue for sales dashboard:", err);
                }
            }
        } catch (error) {
            console.error("Error loading sales invoices:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            loadData();
        }, [loadData])
    );

    const onRefresh = React.useCallback(() => {
        setRefreshing(true);
        loadData();
    }, [loadData]);

    const handleProfileNavigation = () => {
        router.push("/User-pages/Profile");
    };

    const handleLogout = () => {
        router.replace("/Authentication/LogIn");
    };

    const formatDate = (dateString: string): string => {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return dateString;
        }
    };

    const parseCurrency = (value: string): number => {
        const cleaned = (value || "").replace(/[₹,\s]/g, "");
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
    };

    const toTaxPercent = (tax: string): number => {
        const cleaned = (tax || "").replace(/[%\s]/g, "");
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
    };

    const buildInvoiceHtml = (sale: SaleData): string => {
        const invoiceData = mapSaleDataToInvoiceData(sale, businessName, businessEmail);
        return generateInvoiceHtml(invoiceData);
    };

    const handleSalePress = (sale: SaleData) => {
        setSelectedSale(sale);
        setShowInvoicePreview(true);
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <ActivityIndicator size="large" color="#c6040a" style={{ marginTop: 50 }} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
            <Header
                username={userData?.username || "User"}
                onUserPress={handleProfileNavigation}
                onLogout={handleLogout}
            />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#c6040a"]} />
                }
            >
                {/* Dashboard Header */}
                <View style={styles.sectionHeaderContainer}>
                    <Text style={styles.sectionTitle}>Sales Dashboard</Text>
                </View>

                {/* Performance Stats Widget (Total Revenue) */}
                <View style={styles.statsSection}>
                    <View style={styles.statsCard}>
                        <View style={styles.statItem}>
                            <View style={[styles.statIconContainer, { backgroundColor: '#E8F5E9' }]}>
                                <Ionicons name="stats-chart" size={24} color="#2E7D32" />
                            </View>
                            <View>
                                <Text style={styles.statLabel}>Total Revenue</Text>
                                <Text style={styles.statValue}>₹ {totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Recent Sales History */}

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Recent Sales History</Text>
                        <TouchableOpacity onPress={() => router.push("/User-pages/AllSales")}>
                            <Text style={styles.viewAllText}>View All</Text>
                        </TouchableOpacity>
                    </View>

                    {salesData.length > 0 ? (
                        <View style={styles.salesList}>
                            {salesData.slice(0, 20).map((sale, index) => {
                                const amount = typeof sale.totalAmount === 'string' ? parseFloat(sale.totalAmount) : Number(sale.totalAmount || 0);
                                return (
                                    <TouchableOpacity
                                        key={index}
                                        style={styles.saleItem}
                                        onPress={() => handleSalePress(sale)}
                                    >
                                        <View style={styles.saleIcon}>
                                            <Ionicons
                                                name={sale.paymentMode === "Credit" ? "card-outline" : "cash-outline"}
                                                size={20}
                                                color={sale.paymentMode === "Credit" ? "#FF9800" : "#4CAF50"}
                                            />
                                        </View>
                                        <View style={styles.saleDetails}>
                                            <Text style={styles.customerName}>{sale.customerName || "Cash Sale"}</Text>
                                            <Text style={styles.saleMeta}>
                                                {sale.paymentMode} • {formatDate(sale.date)}
                                            </Text>
                                            <Text style={styles.invoiceNo}>Inv: {sale.invoiceNumber}</Text>
                                        </View>
                                        <Text style={styles.saleAmount}>₹ {amount.toFixed(2)}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="document-text-outline" size={64} color="#ccc" />
                            <Text style={styles.emptyText}>No sales recorded yet</Text>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Floating Add Sale Button */}
            <TouchableOpacity
                style={styles.addNewButton}
                onPress={() => router.push({ pathname: "/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction", params: { type: "Sale Invoice" } })}
            >
                <Ionicons name="flash" size={18} color="#fff" />
                <Text style={styles.addNewText}>Add Sale Now</Text>
            </TouchableOpacity>

            <Footer />

            {/* Invoice Preview Modal */}
            <Modal visible={showInvoicePreview} transparent animationType="slide">
                <SafeAreaView style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Invoice Preview</Text>
                            <TouchableOpacity onPress={() => setShowInvoicePreview(false)}>
                                <Ionicons name="close-circle" size={28} color="#c6040a" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.webviewContainer}>
                            {selectedSale && (
                                <WebView
                                    source={{ html: buildInvoiceHtml(selectedSale) }}
                                    style={styles.webview}
                                    originWhitelist={["*"]}
                                />
                            )}
                        </View>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={async () => {
                                    if (!selectedSale) return;
                                    const html = buildInvoiceHtml(selectedSale);
                                    const file = await Print.printToFileAsync({ html });
                                    await Sharing.shareAsync(file.uri);
                                }}
                            >
                                <Ionicons name="share-social-outline" size={20} color="#fff" />
                                <Text style={styles.actionButtonText}>Share</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionButton, { backgroundColor: "#c6040a" }]}
                                onPress={async () => {
                                    if (!selectedSale) return;
                                    const html = buildInvoiceHtml(selectedSale);
                                    await Print.printAsync({ html });
                                }}
                            >
                                <Ionicons name="print-outline" size={20} color="#fff" />
                                <Text style={styles.actionButtonText}>Print</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F5F7FA" },
    scrollContent: { padding: 16, paddingBottom: 220 },
    sectionHeaderContainer: {
        marginBottom: 16,
        marginTop: 8,
        paddingHorizontal: 4,
    },
    statsSection: {
        marginBottom: 20,
    },
    statsCard: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 20,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    statItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    statIconContainer: {
        width: 52,
        height: 52,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
    },
    statLabel: {
        fontSize: 14,
        color: "#666",
        fontWeight: "500",
        marginBottom: 4,
    },
    statValue: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#1a1a1a",
    },
    section: { backgroundColor: "#fff", borderRadius: 16, padding: 16, elevation: 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
    sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },
    viewAllText: { color: "#c6040a", fontWeight: "600" },
    salesList: { gap: 12 },
    saleItem: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#eee" },
    saleIcon: { width: 44, height: 44, borderRadius: 10, backgroundColor: "#F8F9FA", alignItems: "center", justifyContent: "center", marginRight: 12 },
    saleDetails: { flex: 1 },
    customerName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
    saleMeta: { fontSize: 12, color: "#666", marginTop: 2 },
    invoiceNo: { fontSize: 11, color: "#999", marginTop: 2 },
    saleAmount: { fontSize: 16, fontWeight: "bold", color: "#28a745" },
    emptyState: { alignItems: "center", paddingVertical: 50 },
    emptyText: { marginTop: 12, fontSize: 16, color: "#999" },
    addNewButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#c6040a",
        borderRadius: 28,
        paddingVertical: 14,
        paddingHorizontal: 24,
        position: "absolute",
        bottom: 110,
        alignSelf: "center",
        shadowColor: "#c6040a",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
        zIndex: 10,
    },
    addNewText: { color: "#fff", fontSize: 15, fontWeight: "700", marginLeft: 8 },
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
    modalContent: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, height: "90%" },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: "#eee" },
    modalTitle: { fontSize: 18, fontWeight: "bold" },
    webviewContainer: { flex: 1, padding: 8 },
    webview: { flex: 1 },
    modalActions: { flexDirection: "row", padding: 16, gap: 12 },
    actionButton: { flex: 1, height: 50, borderRadius: 12, backgroundColor: "#2576e0", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    actionButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});

export default SaleInvoices;
