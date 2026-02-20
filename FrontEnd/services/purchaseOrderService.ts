import api from './api';
import { getUserData } from '@/utils/auth';

export interface PurchaseOrderItemDTO {
  id?: number;
  itemId: number;
  quantity: number;
  unit: string;
  rate: number;
  taxIncluded: boolean;
  amount: number;
  discountPercent?: number;
  discountAmount?: number;
  itemName?: string;
}

export interface PurchaseOrderDTO {
  id?: number;
  supplierId: number;
  supplierName?: string;
  partyName?: string;
  dueDate: string; // ISO date string
  totalAmount: number;
  advanceAmount?: number;
  balanceDue?: number;
  paymentType?: string; // CASH, CHEQUE, BANK
  refNo?: string;
  description?: string;
  stateOfSupply?: string;
  userId?: number;
  convertedPurchaseId?: number;
  items: PurchaseOrderItemDTO[];
  createdAt?: string;
  updatedAt?: string;
}

// POST /api/v1/purchase-orders
export async function createPurchaseOrder(order: PurchaseOrderDTO): Promise<PurchaseOrderDTO> {
  const userData = await getUserData();
  if (!userData?.id) {
    throw new Error('User not authenticated');
  }

  const payload: PurchaseOrderDTO = {
    ...order,
    userId: Number(userData.id),
  };

  const res = await api.post<PurchaseOrderDTO>('/api/v1/purchase-orders', payload);
  return res.data;
}

// GET /api/v1/purchase-orders
export async function getPurchaseOrders(): Promise<PurchaseOrderDTO[]> {
  const res = await api.get<PurchaseOrderDTO[]>('/api/v1/purchase-orders');
  return res.data || [];
}

// GET /api/v1/purchase-orders/{id}
export async function getPurchaseOrderById(id: number): Promise<PurchaseOrderDTO> {
  const res = await api.get<PurchaseOrderDTO>(`/api/v1/purchase-orders/${id}`);
  return res.data;
}

// Convert Purchase Order to Purchase
export async function convertPurchaseOrderToPurchase(order: any): Promise<any> {
  const { createPurchase } = require('./purchaseService');

  // Ensure we have full order data if items are missing (summary object case)
  let fullOrder = order;
  if (!order.items || order.items.length === 0) {
    fullOrder = await getPurchaseOrderById(order.id);
  }

  // Create a deep copy to prevent mutation of the original order object
  const orderCopy = JSON.parse(JSON.stringify(fullOrder));

  const purchasePayload = {
    billNo: `PUR-${orderCopy.id}-${Date.now().toString().slice(-4)}`,
    purchaseDate: new Date().toISOString().split('T')[0],
    supplier: {
      id: orderCopy.supplierId,
      name: orderCopy.supplierName || orderCopy.partyName || 'Unknown Supplier',
      phone: '' // We don't have phone in PO DTO, but backend handles by ID if provided
    },
    items: (orderCopy.items || []).map((item: any) => ({
      id: item.itemId, // Item identity
      name: item.itemName,
      quantity: item.quantity || 1,
      purchasePrice: item.rate || 0,
      taxRate: 0, // Default for now
      discountPercent: item.discountPercent || 0,
      discountAmount: item.discountAmount || 0,
    })),
    totalAmount: orderCopy.totalAmount || 0, // Use exact total from purchase order
    paidAmount: 0 // Default
  };

  return createPurchase(purchasePayload);
}

// Mark Purchase Order as Converted
export async function markPurchaseOrderAsConverted(id: number, purchaseId: number): Promise<void> {
  await api.post(`/api/v1/purchase-orders/${id}/mark-converted/${purchaseId}`);
}

/**
 * Update existing Purchase Order
 * PUT /api/v1/purchase-orders/{id}
 */
export async function updateOrder(id: number, userId: number, order: PurchaseOrderDTO): Promise<PurchaseOrderDTO> {
  const payload = {
    ...order,
    userId
  };
  const res = await api.put<PurchaseOrderDTO>(`/api/v1/purchase-orders/${id}`, payload);
  return res.data;
}

