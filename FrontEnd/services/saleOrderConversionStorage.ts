import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'sale_order_converted_invoice';

export type ConvertedMap = Record<string, number>; // saleOrderId -> saleInvoiceId

export async function getConvertedSaleOrders(): Promise<ConvertedMap> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ConvertedMap;
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export async function setConvertedSaleOrder(saleOrderId: number, saleInvoiceId: number): Promise<void> {
  const map = await getConvertedSaleOrders();
  map[String(saleOrderId)] = saleInvoiceId;
  await AsyncStorage.setItem(KEY, JSON.stringify(map));
}

export async function getInvoiceIdForSaleOrder(saleOrderId: number): Promise<number | null> {
  const map = await getConvertedSaleOrders();
  const id = map[String(saleOrderId)];
  return id != null ? id : null;
}
