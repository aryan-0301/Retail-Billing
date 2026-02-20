
import { InvoiceResponseDTO } from '../services/invoice';
import { SaleData } from '../services/salesStorage';

export interface InvoiceItemData {
  itemName: string;
  quantity: number;
  unit: string;
  rate: number;
  taxPercent: number;
  amount: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: InvoiceItemData[];
  subtotal: number;
  totalTaxAmount: number;
  grandTotal: number;
  paymentMode: string;
  receivedAmount: number;
  balanceDue: number;
  businessName?: string;
  businessEmail?: string;
}

const parseCurrency = (value: string | number | undefined): number => {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const cleaned = value.replace(/[₹,\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const toTaxPercent = (tax: string | number | undefined): number => {
  if (tax === undefined || tax === null) return 0;
  if (typeof tax === 'number') return tax;
  const cleaned = tax.replace(/[%\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
};

export const mapSaleDataToInvoiceData = (sale: SaleData, businessName: string, businessEmail: string): InvoiceData => {
  const items = sale.items.map(it => {
    const qty = parseCurrency(it.quantity);
    const rate = parseCurrency(it.rate);
    const taxPercent = toTaxPercent(it.tax);
    const itemSubtotal = qty * rate;
    const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
    const amount = itemSubtotal + itemTaxAmount;

    return {
      itemName: it.itemName,
      quantity: qty,
      unit: it.unit || "pcs",
      rate: rate,
      taxPercent: taxPercent,
      amount: amount
    };
  });

  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
  const totalTaxAmount = items.reduce((sum, item) => {
    const itemSubtotal = item.quantity * item.rate;
    return sum + (itemSubtotal * item.taxPercent / 100);
  }, 0);

  const grandTotal = subtotal + totalTaxAmount;


  return {
    invoiceNumber: sale.invoiceNumber || "-",
    date: formatDate(sale.date),
    customerName: sale.customerName || "Cash Sale",
    customerPhone: sale.customerPhone,
    customerEmail: sale.customerEmail,
    items: items,
    subtotal: subtotal,
    totalTaxAmount: totalTaxAmount,
    grandTotal: grandTotal, // Or use sale.totalAmount if trusted
    paymentMode: sale.paymentMode,
    receivedAmount: parseCurrency(sale.receivedAmount),
    balanceDue: parseCurrency(sale.balanceDue),
    businessName: businessName,
    businessEmail: businessEmail
  };
};

export const mapInvoiceDtoToInvoiceData = (dto: InvoiceResponseDTO, businessName: string, businessEmail: string): InvoiceData => {
  const items = dto.items.map(it => {
    const qty = it.quantity || 0;
    const rate = it.price || 0;

    // Calculate tax percent from amounts if rate not available, or use gstRate if available
    let taxPercent = 0;
    if (it.gstRate) {
      taxPercent = it.gstRate;
    } else if (it.tax > 0 && it.taxableAmount && it.taxableAmount > 0) {
      taxPercent = (it.tax / it.taxableAmount) * 100;
    }

    const amount = it.totalAmount || (qty * rate) + it.tax; // Fallback

    return {
      itemName: it.itemName,
      quantity: qty,
      unit: 'pcs', // DTO doesn't satisfy unit yet, default to pcs
      rate: rate,
      taxPercent: taxPercent,
      amount: amount
    };
  });

  return {
    invoiceNumber: dto.invoiceNumber,
    date: formatDate(dto.invoiceDate),
    customerName: dto.customerName || "Cash Sale",
    customerPhone: dto.customerPhone || undefined,
    customerEmail: undefined,
    items: items,
    subtotal: dto.totalAmount, // This is taxable amount sum usually
    totalTaxAmount: dto.taxAmount,
    grandTotal: dto.grandTotal,
    paymentMode: dto.status === 'CASH' ? 'Cash' : 'Credit',
    receivedAmount: dto.paidAmount,
    balanceDue: dto.remainingAmount,
    businessName: businessName,
    businessEmail: businessEmail
  };
};

// ... existing mappers ...

export const mapInstallmentToInvoiceData = (
  installment: any, // Using any for flexibility if types slightly mismatch, ideally WalletInstallmentDTO
  loan: any, // CreditRequestDTO
  businessName: string,
  businessEmail: string
): InvoiceData => {
  // Calculate remaining balance logic if possible, or use what's provided.
  // Loan object has `installments` array. We can calculate remaining from that.

  let remaining = 0;
  if (loan.installments && Array.isArray(loan.installments)) {
    // Sum of unpaid installments
    remaining = loan.installments
      .filter((i: any) => i.status !== 'PAID')
      .reduce((sum: number, i: any) => sum + (Number(i.emiAmount) || 0), 0);
  } else {
    // Fallback or rough estimate
    remaining = (Number(loan.amount) || 0) - (Number(loan.paidAmount) || 0); // If paidAmount existed
  }

  const amount = Number(installment.amount || installment.emiAmount || 0);

  const items: InvoiceItemData[] = [
    {
      itemName: `Loan EMI Payment (Loan #${loan.id})`,
      quantity: 1,
      unit: "month",
      rate: amount,
      taxPercent: 0,
      amount: amount
    }
  ];

  const total = amount;

  return {
    invoiceNumber: `EMI-${installment.installmentNumber || installment.id}`,
    date: formatDate(installment.paidDate || installment.date || new Date().toISOString()),
    customerName: businessName, // Usually the user paying IS the business user in this context? Or "Self"?
    // The user asked for "Loan details...". 
    // "Bill To" should probably be the User.
    customerPhone: undefined,
    customerEmail: undefined,
    items: items,
    subtotal: total,
    totalTaxAmount: 0,
    grandTotal: total,
    paymentMode: 'Wallet Deduction',
    receivedAmount: total,
    balanceDue: remaining, // Show remaining loan balance here?
    businessName: "Retail Billing Credit", // Sender is the System/Admin
  };
};

export const mapQuotationToInvoiceData = (
  quotation: any,
  businessName: string,
  businessEmail: string
): InvoiceData => {
  const items = (quotation.items || []).map((it: any) => {
    const qty = Number(it.quantity || 0);
    const rate = Number(it.rate || 0);
    const amount = Number(it.amount || 0);

    return {
      itemName: it.itemName || 'Item',
      quantity: qty,
      unit: it.unit || 'Unit',
      rate: rate,
      taxPercent: 0, // Quotations typically don't show tax breakdown
      amount: amount
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const total = quotation.amount != null ? Number(quotation.amount) : subtotal;

  return {
    invoiceNumber: quotation.refNo || String(quotation.id),
    date: formatDate(quotation.date || new Date().toISOString()),
    customerName: quotation.customerName || 'N/A',
    customerPhone: undefined,
    customerEmail: undefined,
    items: items,
    subtotal: subtotal,
    totalTaxAmount: 0,
    grandTotal: total,
    paymentMode: 'Quotation',
    receivedAmount: 0,
    balanceDue: 0,
    businessName: businessName,
  };
};

export const mapSaleOrderToInvoiceData = (
  saleOrder: any,
  businessName: string,
  businessEmail: string
): InvoiceData => {
  const items = (saleOrder.items || []).map((it: any) => {
    const qty = Number(it.quantity || 0);
    const rate = Number(it.rate || 0);
    const taxPercent = Number(it.gstRate || it.taxPercent || 0);
    const itemSubtotal = qty * rate;
    const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
    const amount = itemSubtotal + itemTaxAmount;

    return {
      itemName: it.itemName || 'Item',
      quantity: qty,
      unit: it.unit || 'Unit',
      rate: rate,
      taxPercent: taxPercent,
      amount: amount
    };
  });

  const subtotal = items.reduce((sum: number, item) => sum + (item.quantity * item.rate), 0);
  const totalTaxAmount = items.reduce((sum: number, item) => {
    const itemSubtotal = item.quantity * item.rate;
    return sum + (itemSubtotal * item.taxPercent / 100);
  }, 0);
  const total = saleOrder.amount != null ? Number(saleOrder.amount) : subtotal + totalTaxAmount;
  const advance = saleOrder.advanceAmount != null ? Number(saleOrder.advanceAmount) : 0;
  const balance = saleOrder.balanceDue != null ? Number(saleOrder.balanceDue) : total - advance;

  return {
    invoiceNumber: saleOrder.refNo || String(saleOrder.id),
    date: formatDate(saleOrder.date || new Date().toISOString()),
    customerName: saleOrder.customerName || 'N/A',
    customerPhone: saleOrder.customerPhone,
    customerEmail: undefined,
    items: items,
    subtotal: subtotal,
    totalTaxAmount: totalTaxAmount,
    grandTotal: total,
    paymentMode: 'Sale Order',
    receivedAmount: advance,
    balanceDue: balance,
    businessName: businessName,
  };
};

export const mapSaleInvoiceToInvoiceData = (
  saleInvoice: any,
  businessName: string,
  businessEmail: string
): InvoiceData => {
  const items = (saleInvoice.items || []).map((it: any) => {
    const qty = Number(it.quantity || 0);
    const rate = Number(it.rate || it.price || 0);
    const taxPercent = Number(it.gstRate || it.taxPercent || 0);
    const itemSubtotal = qty * rate;
    const itemTaxAmount = (itemSubtotal * taxPercent) / 100;
    const amount = Number(it.totalAmount || it.amount || (itemSubtotal + itemTaxAmount));

    return {
      itemName: it.itemName || 'Item',
      quantity: qty,
      unit: it.unit || 'Unit',
      rate: rate,
      taxPercent: taxPercent,
      amount: amount
    };
  });

  const subtotal = items.reduce((sum: number, item) => sum + (item.quantity * item.rate), 0);
  const totalTaxAmount = items.reduce((sum: number, item) => {
    const itemSubtotal = item.quantity * item.rate;
    return sum + (itemSubtotal * item.taxPercent / 100);
  }, 0);
  const total = saleInvoice.amount != null ? Number(saleInvoice.amount) : subtotal + totalTaxAmount;
  const received = saleInvoice.receivedAmount != null ? Number(saleInvoice.receivedAmount) : 0;
  const balance = saleInvoice.balanceDue != null ? Number(saleInvoice.balanceDue) : total - received;

  return {
    invoiceNumber: saleInvoice.refNo || String(saleInvoice.id),
    date: formatDate(saleInvoice.date || new Date().toISOString()),
    customerName: saleInvoice.customerName || 'Walk-in Customer',
    customerPhone: saleInvoice.phoneNumber,
    customerEmail: undefined,
    items: items,
    subtotal: subtotal,
    totalTaxAmount: totalTaxAmount,
    grandTotal: total,
    paymentMode: saleInvoice.status === 'CASH' ? 'Cash' : 'Credit',
    receivedAmount: received,
    balanceDue: balance,
    businessName: businessName,
    businessEmail: businessEmail
  };
};

export const generateInvoiceHtml = (data: InvoiceData): string => {
  const rows = data.items.map(it => `
        <tr>
          <td style="padding: 2px 0;">
            <div style="font-weight: bold;">${it.itemName}</div>
            <div style="font-size: 10px; color: #666;">${it.quantity} ${it.unit} × ₹${it.rate.toFixed(2)}${it.taxPercent > 0 ? ` + ${it.taxPercent}%` : ''}</div>
          </td>
          <td style="text-align: right; padding: 2px 0; font-weight: bold;">₹${it.amount.toFixed(2)}</td>
        </tr>
    `).join("");

  return `<!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta charset="UTF-8" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: Arial, sans-serif; 
            padding: 16px; 
            font-size: 12px; 
            line-height: 1.4; 
            color: #000; 
            background: #fff; 
          }
          .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .business-name { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
          .business-info { font-size: 10px; color: #333; }
          .divider { border-top: 1px dashed #000; margin: 8px 0; }
          .section { margin: 6px 0; }
          .section-title { font-weight: bold; font-size: 11px; margin-bottom: 4px; }
          .invoice-info { display: flex; justify-content: space-between; margin: 4px 0; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; margin: 8px 0; }
          table td { padding: 4px 0; border-bottom: 1px dashed #ccc; }
          .totals { margin-top: 8px; border-top: 2px solid #000; padding-top: 8px; }
          .total-row { display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px; }
          .total-row.final { font-weight: bold; font-size: 14px; border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
          .payment-info { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #000; }
          .payment-row { display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px; }
          .footer { text-align: center; margin-top: 12px; font-size: 10px; border-top: 1px dashed #000; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="business-name">${data.businessName || "Retail Billing"}</div>
          <div class="business-info">${data.businessEmail || ""}</div>
        </div>
        <div class="section">
          <div class="section-title">TAX INVOICE</div>
          <div class="invoice-info">
            <span>Invoice #: ${data.invoiceNumber}</span>
            <span>Date: ${data.date}</span>
          </div>
        </div>
        <div class="divider"></div>
        <div class="section">
          <div class="section-title">Bill To:</div>
          <div style="font-size: 11px;">${data.customerName}</div>
          ${data.customerPhone ? `<div style="font-size: 10px; color: #666;">Ph: ${data.customerPhone}</div>` : ''}
          ${data.customerEmail ? `<div style="font-size: 10px; color: #666;">${data.customerEmail}</div>` : ''}
        </div>
        <div class="divider"></div>
        <table>
          <thead>
            <tr>
              <td style="font-weight: bold;">Item</td>
              <td style="text-align: right; font-weight: bold;">Amount</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${data.subtotal.toFixed(2)}</span>
          </div>
          ${data.totalTaxAmount > 0 ? `
          <div class="total-row">
            <span>Tax:</span>
            <span>₹${data.totalTaxAmount.toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row final">
            <span>Total:</span>
            <span>₹${data.grandTotal.toFixed(2)}</span>
          </div>
        </div>
        <div class="payment-info">
          ${data.paymentMode === "Credit" ? `
          <div class="payment-row">
            <span>Received:</span>
            <span>₹${data.receivedAmount.toFixed(2)}</span>
          </div>
          <div class="payment-row" style="font-weight: bold;">
            <span>Balance:</span>
            <span>₹${Math.abs(data.balanceDue).toFixed(2)}</span>
          </div>
          ` : `
          <div class="payment-row" style="font-weight: bold;">
            <span>Payment Mode:</span>
            <span>CASH</span>
          </div>
          `}
        </div>
        <div class="footer">
          <div style="margin-bottom: 4px;">Thank you for your business!</div>
          <div>${new Date().toLocaleString()}</div>
        </div>
      </body>
    </html>`;
};
