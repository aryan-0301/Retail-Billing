import { useState, useEffect, useRef, useCallback } from 'react';
import { getItems, ItemDTO } from '../../../services/item';

export interface ItemSuggestion {
  id: number;
  name: string;
  unitPrice?: number;
  maximumRetailPrice?: number;
  salePrice?: number;
  finalPrice?: number;
  hsnSacCode?: string | null;
  taxRate?: number | null;
  primaryUnit?: string | null;
  taxType?: string | null;
  salePriceMode?: string | null;
  purchasePrice?: number | null;
}

export const useItemSuggestions = (searchTerm: string) => {
  const [suggestions, setSuggestions] = useState<ItemSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const suppressNextFetchRef = useRef(false);

  const fetchSuggestions = useCallback(async (q: string) => {
    try {
      setIsLoading(true);
      const data: ItemDTO[] = await getItems(q);
      const searchTerm = q.toLowerCase().trim();
      const filtered = (data || []).filter((it) =>
        it.name.toLowerCase().includes(searchTerm)
      );
      const mapped: ItemSuggestion[] = filtered.map((it) => ({
        id: it.id,
        name: it.name,
        unitPrice: it.unitPrice ?? it.salePrice ?? 0,
        maximumRetailPrice: it.maximumRetailPrice,
        salePrice: it.salePrice,
        finalPrice: it.finalPrice,
        hsnSacCode: it.hsnSacCode,
        taxRate: it.taxRate,
        primaryUnit: it.primaryUnit || (it as any).primary_unit || (it as any).unit,
        taxType: it.taxType || (it as any).tax_type,
        salePriceMode: it.salePriceMode || (it as any).sale_price_mode,
        purchasePrice: it.purchasePrice,
      }));
      setSuggestions(mapped);
      setShowSuggestions(mapped.length > 0);
    } catch (e) {
      setSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (suppressNextFetchRef.current) {
      suppressNextFetchRef.current = false;
      return;
    }
    const term = (searchTerm || "").trim();
    if (!term || term.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(() => {
      fetchSuggestions(term);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, fetchSuggestions]);

  const selectSuggestion = useCallback((suggestion: ItemSuggestion) => {
    suppressNextFetchRef.current = true;
    setShowSuggestions(false);
    return suggestion;
  }, []);

  return { suggestions, showSuggestions, isLoading, selectSuggestion };
};

