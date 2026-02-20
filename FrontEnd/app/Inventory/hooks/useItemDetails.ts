import { useState, useCallback } from 'react';
import inventoryService from '../../../services/inventoryService';
import { getUserData } from '../../../utils/auth';

export interface ItemDetails {
  id: string | number;
  name: string;
  salePrice: number;
  purchasePrice: number;
  stock?: number;
  quantity?: number;
  hsnCode?: string;
  hsnSacCode?: string;
  unit?: string;
  primaryUnit?: string;
  taxRate?: string | number;
  category?: string | any;
  code?: string;
  itemCode?: string;
  currentStock?: number;
  maximumRetailPrice?: number;
  mrp?: number;
  salePriceMode?: 'WITH_TAX' | 'WITHOUT_TAX';
  taxType?: string;
}

export const useItemDetails = (itemId: string | number | undefined) => {
  const [item, setItem] = useState<ItemDetails | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCurrentStock = useCallback(async (id: string | number | undefined): Promise<number> => {
    try {
      const userData = await getUserData();
      if (!userData || !userData.id) {
        return 0;
      }

      const inventoryData = await inventoryService.getInventoryByUser();
      if (!Array.isArray(inventoryData)) return 0;

      const itemInventory = inventoryData.find((inv: any) =>
        inv.itemId === Number(id) || inv.id === Number(id)
      );

      return itemInventory?.currentStock || 0;
    } catch (err) {
      console.error('Error fetching stock:', err);
      return 0;
    }
  }, []);

  const loadItemDetails = useCallback(async (itemParam?: string) => {
    if (!itemId && !itemParam) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch transactions
      if (itemId) {
        try {
          const fetchedTransactions = await inventoryService.getTransactions(Number(itemId));
          setTransactions(fetchedTransactions && fetchedTransactions.length > 0 ? fetchedTransactions : []);
        } catch (err) {
          console.warn('Could not fetch transactions:', err);
          setTransactions([]);
        }
      }

      let itemData: ItemDetails | null = null;

      // Try to parse from params first
      if (itemParam) {
        try {
          itemData = JSON.parse(itemParam) as ItemDetails;
        } catch (e) {
          // Item param not in JSON format, will fetch from API
        }
      }

      if (itemData && itemData.name) {
        const stock = await fetchCurrentStock(itemData.id);
        setItem({
          ...itemData,
          stock: stock,
          currentStock: stock,
          category: typeof itemData.category === 'string'
            ? itemData.category
            : (itemData.category?.name || 'Uncategorized'),
        });
      } else if (itemId) {
        const fetchedItem = await inventoryService.getItemById(Number(itemId));

        if (!fetchedItem) throw new Error("Item not found");

        const stock = await fetchCurrentStock(fetchedItem.id!);

        const fetched = fetchedItem as { maximumRetailPrice?: number; MaximumRetailPrice?: number; salePriceMode?: 'WITH_TAX' | 'WITHOUT_TAX'; taxType?: string };
        const transformedItem: ItemDetails = {
          id: fetchedItem.id || itemId,
          name: fetchedItem.name,
          salePrice: fetchedItem.salePrice || 0,
          purchasePrice: fetchedItem.purchasePrice || 0,
          stock: stock,
          currentStock: stock,
          hsnCode: fetchedItem.hsnSacCode || '',
          hsnSacCode: fetchedItem.hsnSacCode,
          unit: fetchedItem.primaryUnit || 'pcs',
          primaryUnit: fetchedItem.primaryUnit,
          taxRate: fetchedItem.taxRate,
          category: typeof fetchedItem.category === 'string'
            ? fetchedItem.category
            : fetchedItem.category?.name || 'Uncategorized',
          code: fetchedItem.code,
          itemCode: fetchedItem.code,
          quantity: fetchedItem.quantity,
          maximumRetailPrice: fetched.maximumRetailPrice ?? fetched.MaximumRetailPrice,
          mrp: fetched.maximumRetailPrice ?? fetched.MaximumRetailPrice,
          salePriceMode: fetched.salePriceMode,
          taxType: fetched.taxType,
        };

        setItem(transformedItem);
      } else {
        throw new Error('Item ID not provided');
      }
    } catch (err: any) {
      console.error('Error loading item details:', err);
      setError(err.message || 'Failed to load item details');
    } finally {
      setLoading(false);
    }
  }, [itemId, fetchCurrentStock]);

  const deleteItem = useCallback(async (id: string | number) => {
    try {
      setLoading(true);
      await inventoryService.deleteItem(Number(id));
    } catch (err: any) {
      console.error('Error deleting item:', err);
      setError(err.message || 'Failed to delete item');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { item, transactions, loading, error, loadItemDetails, fetchCurrentStock, deleteItem };
};

