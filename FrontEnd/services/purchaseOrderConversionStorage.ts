import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'purchase_order_converted_purchase';

export type ConvertedPurchaseMap = Record<string, number>; // purchaseOrderId -> purchaseId

export async function getConvertedPurchaseOrders(): Promise<ConvertedPurchaseMap> {
    try {
        const raw = await AsyncStorage.getItem(KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as ConvertedPurchaseMap;
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
}

export async function setConvertedPurchaseOrder(purchaseOrderId: number, purchaseId: number): Promise<void> {
    const map = await getConvertedPurchaseOrders();
    map[String(purchaseOrderId)] = purchaseId;
    await AsyncStorage.setItem(KEY, JSON.stringify(map));
}

export async function getPurchaseIdForPurchaseOrder(purchaseOrderId: number): Promise<number | null> {
    const map = await getConvertedPurchaseOrders();
    const id = map[String(purchaseOrderId)];
    return id != null ? id : null;
}
