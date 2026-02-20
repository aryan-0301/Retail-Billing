import api from './api';
import Constants from 'expo-constants';

export type ItemDTO = {
  id: number;
  name: string;
  unitPrice?: number;
  salePrice?: number;
  finalPrice?: number;
  // Extra fields coming from backend ItemResponseDTO
  hsnSacCode?: string;
  taxRate?: number;
  taxType?: string;
  salePriceMode?: string;
  primaryUnit?: string;
  secondaryUnit?: string;
  expiryDate?: string;
  purchasePrice?: number;
  maximumRetailPrice?: number;
  // salePrice is already defined above
  salePriceWithTax?: number;
  salePriceWithoutTax?: number;
  quantity?: number; // Inventory quantity
};

// GET /api/v1/items or /api/v1/items?q=...
export async function getItems(query?: string, userId?: number): Promise<ItemDTO[]> {
  const params: Record<string, string | number> = {};
  if (query && query.trim()) params.q = query.trim();

  const finalUserId = userId ?? (Constants.expoConfig?.extra as any)?.userId ?? 1;
  if (finalUserId != null) params.userId = Number(finalUserId);

  const resp = await api.get<ItemDTO[]>('/api/v1/items', { params });
  return resp.data || [];
}

