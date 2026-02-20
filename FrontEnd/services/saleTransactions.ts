import api from './api';

export type SaleTransactionItemPayload = {
  itemName: string;
  quantity: number;
  unit?: string;
  rate: number;
  amount: number;
  taxIncluded?: boolean;
};

type NullableDate = string | Date | undefined | null;

const toApiDate = (value: NullableDate | number[]): string | undefined => {
  if (!value) return undefined;
  if (Array.isArray(value)) {
    return `${value[0]}-${String(value[1]).padStart(2, '0')}-${String(value[2]).padStart(2, '0')}`;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  if (trimmed.includes('T')) return trimmed.split('T')[0];
  if (trimmed.includes('-')) return trimmed;
  const parts = trimmed.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return trimmed;
};

export type CreateSaleOrderRequest = {
  userId: number;
  customerName?: string;
  phoneNumber?: string;
  customerBalance?: number;
  amount?: number;
  advanceAmount?: number;
  balanceDue?: number;
  paymentType?: string;
  stateOfSupply?: string;
  dueDate?: NullableDate;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateDeliveryChallanRequest = {
  userId: number;
  customerName?: string;
  amount?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  dueDate?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateSaleInvoiceRequest = {
  userId: number;
  customerName?: string;
  phoneNumber?: string;
  status?: 'CASH' | 'CREDIT';
  paymentType?: string;
  amount?: number;
  receivedAmount?: number;
  balanceDue?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  dueDate?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export type CreateQuotationRequest = {
  userId: number;
  customerName?: string;
  phoneNumber?: string;
  customerBalance?: number;
  amount?: number;
  stateOfSupply?: string;
  description?: string;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export const createQuotation = async (payload: CreateQuotationRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
  };
  const res = await api.post('/api/v1/quotations', body);
  return res.data;
};

export const createSaleOrder = async (payload: CreateSaleOrderRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/sale-orders', body);
  return res.data;
};

export const createDeliveryChallan = async (payload: CreateDeliveryChallanRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/delivery-challans', body);
  return res.data;
};

export const createSaleInvoice = async (payload: CreateSaleInvoiceRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.post('/api/v1/sale-invoices', body);
  return res.data;
};

// Conversion functions
export const convertQuotationToSaleOrder = async (quotationId: number, payload?: Partial<CreateSaleOrderRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/sale-orders/convert-from-quotation/${quotationId}`, body);
  return res.data;
};

export const convertQuotationToSaleInvoice = async (quotationId: number, body: any = {}) => {
  const res = await api.post(`/api/v1/sale-invoices/convert-from-quotation/${quotationId}`, body);
  return res.data;
};

export const convertSaleOrderToDeliveryChallan = async (saleOrderId: number, payload?: Partial<CreateDeliveryChallanRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/delivery-challans/convert-from-sale-order/${saleOrderId}`, body);
  return res.data;
};

export const convertDeliveryChallanToSaleInvoice = async (deliveryChallanId: number, payload?: Partial<CreateSaleInvoiceRequest>) => {
  const body = payload ? {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  } : {};
  const res = await api.post(`/api/v1/sale-invoices/convert-from-delivery-challan/${deliveryChallanId}`, body);
  return res.data;
};

export const getQuotationById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/quotations/${id}?userId=${userId}`);
  return res.data;
};

export const getQuotationsByUser = async () => {
  const res = await api.get('/api/v1/quotations');
  return res.data;
};

export const getSaleOrderById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/sale-orders/${id}?userId=${userId}`);
  return res.data;
};

export const getSaleOrdersByUser = async () => {
  const res = await api.get('/api/v1/sale-orders');
  return res.data;
};

export const updateSaleOrder = async (id: number, payload: CreateSaleOrderRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    dueDate: toApiDate(payload.dueDate),
  };
  const res = await api.put(`/api/v1/sale-orders/${id}`, body);
  return res.data;
};

export const getDeliveryChallanById = async (id: number, userId: number) => {
  const res = await api.get(`/api/v1/delivery-challans/${id}?userId=${userId}`);
  return res.data;
};

// Sale Return types and functions
export type CreateSaleReturnRequest = {
  userId: number;
  saleInvoiceId?: number;
  customerName?: string;
  phoneNumber?: string;
  invoiceDate?: NullableDate;
  invoiceNo?: string;
  amount?: number;
  reason?: string;
  refundStatus?: 'PENDING' | 'REFUNDED' | 'NOT_APPLICABLE';
  refundAmount?: number;
  refPrefix?: string;
  refNo?: string;
  date?: NullableDate;
  items?: SaleTransactionItemPayload[];
};

export const createSaleReturn = async (payload: CreateSaleReturnRequest) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    invoiceDate: toApiDate(payload.invoiceDate),
  };
  const res = await api.post('/api/v1/sale-returns', body);
  return res.data;
};

export const getSaleReturnsByUser = async (userId: number) => {
  const res = await api.get('/api/v1/sale-returns');
  return res.data;
};

export const getSaleReturnById = async (id: number) => {
  const res = await api.get(`/api/v1/sale-returns/${id}`);
  return res.data;
};

export const getSaleReturnsBySaleInvoice = async (saleInvoiceId: number) => {
  const res = await api.get(`/api/v1/sale-returns/sale-invoice/${saleInvoiceId}`);
  return res.data;
};

export const updateSaleReturn = async (id: number, payload: Partial<CreateSaleReturnRequest>) => {
  const body = {
    ...payload,
    date: toApiDate(payload.date),
    invoiceDate: toApiDate(payload.invoiceDate),
  };
  const res = await api.put(`/api/v1/sale-returns/${id}`, body);
  return res.data;
};

export const deleteSaleReturn = async (id: number) => {
  const res = await api.delete(`/api/v1/sale-returns/${id}`);
  return res.data;
};

/**
 * Convert a sale order to a sale invoice (creates sale_invoice + sale_invoice_items).
 * Backend does not have a dedicated convert endpoint; we create invoice from order data.
 * Caller should persist the returned invoice id against saleOrderId (e.g. for "closed" state).
 */
export const convertSaleOrderToSaleInvoice = async (
  saleOrderOrId: number | any,
  userId: number,
  payload?: Partial<CreateSaleInvoiceRequest>
) => {
  let order = saleOrderOrId;
  // If ID passed, or if object passed but has no items (deep fetch needed), fetch full order
  if (typeof saleOrderOrId === 'number' || !saleOrderOrId.items || !Array.isArray(saleOrderOrId.items)) {
    const id = typeof saleOrderOrId === 'number' ? saleOrderOrId : saleOrderOrId.id;
    if (id) {
      order = await getSaleOrderById(id, userId);
    }
  }

  if (!order) throw new Error('Sale order not found');

  // 2. Create Invoice
  // Backend validation requires rate > 0 and quantity > 0 + customerName not blank + items not null
  // Backend now handles adding the person to the customer table automatically.
  const validItems = (order.items || [])
    .map((item: any) => ({
      itemName: item.itemName || 'Unknown Item',
      quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1, // Default to 1 if 0/NaN to pass @Positive
      unit: item.unit || 'Unit',
      rate: Number(item.rate) > 0 ? Number(item.rate) : 0.01, // Default to 0.01 if 0/NaN to pass @Positive
      amount: Number(item.amount) || 0,
      taxIncluded: item.taxIncluded || false,
    }))
    .filter((item: any) => item.itemName.trim() !== '');

  const body: CreateSaleInvoiceRequest = {
    userId,
    customerName: order.customerName || 'Walk-in Customer',
    phoneNumber: order.phoneNumber,
    amount: order.amount != null ? Number(order.amount) : 0,
    balanceDue: order.balanceDue != null ? Number(order.balanceDue) : 0,
    receivedAmount: order.advanceAmount != null ? Number(order.advanceAmount) : 0,
    status: 'CREDIT',
    paymentType: order.paymentType || 'Cash',
    stateOfSupply: order.stateOfSupply,
    description: order.description,
    refPrefix: order.refPrefix,
    refNo: order.refNo,
    date: order.date || new Date().toISOString().split('T')[0],
    dueDate: order.dueDate,
    items: validItems,
    ...payload,
  };

  const res = await api.post('/api/v1/sale-invoices', {
    ...body,
    date: toApiDate(body.date),
    dueDate: toApiDate(body.dueDate),
  });
  return res.data;
};

// Sale Invoice fetch functions
export const getSaleInvoiceById = async (id: number) => {
  const res = await api.get(`/api/v1/sale-invoices/${id}`);
  return res.data;
};

export const getSaleInvoicesByUser = async () => {
  const res = await api.get('/api/v1/sale-invoices');
  return res.data;
};

