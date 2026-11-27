// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Sales Billing (POS), Real-Time Tax, FEFO Stock Deduction & Journal Entries
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// In-memory hold bills map (keyed by counterId / holdId)
const heldBills = new Map();

// Generate sequential Invoice Number
function generateInvoiceNumber() {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `INV-${yearMonth}-`;

  const lastInv = db.get(`
    SELECT invoice_number FROM sales_invoices 
    WHERE invoice_number LIKE ? 
    ORDER BY id DESC LIMIT 1
  `, [`${prefix}%`]);

  let seq = 1;
  if (lastInv && lastInv.invoice_number) {
    const parts = lastInv.invoice_number.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) {
      seq = lastSeq + 1;
    }
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
}

// Calculate Indian GST breakdown (Intra-state vs Inter-state)
function calculateGST(taxableAmount, gstRate, isInterState = false) {
  const rate = parseFloat(gstRate) || 0;
  const totalTax = Math.round((taxableAmount * rate / 100) * 100) / 100;

  if (isInterState) {
    return {
      cgstRate: 0,
      sgstRate: 0,
      igstRate: rate,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: totalTax,
      totalTax
    };
  } else {
    const halfRate = rate / 2;
    const halfTax = Math.round((totalTax / 2) * 100) / 100;
    return {
      cgstRate: halfRate,
      sgstRate: halfRate,
      igstRate: 0,
      cgstAmount: halfTax,
      sgstAmount: halfTax,
      igstAmount: 0,
      totalTax
    };
  }
}

// Create and complete a Sales Invoice
function createSalesInvoice(invoiceData) {
  const {
    invoiceDate = new Date().toISOString().split('T')[0],
    customerId = null,
    customerName = 'Counter Customer',
    customerPhone = '',
    customerGstin = '',
    doctorName = '',
    doctorRegNo = '',
    patientName = '',
    billingType = 'RETAIL',
    paymentMode = 'CASH', // CASH, UPI, CARD, CREDIT, SPLIT
    paidAmount = 0.0,
    cashTendered = 0.0,
    discountAmount = 0.0,
    notes = '',
    userId = null,
    items = [] // array of { medicineId, batchId, quantity, saleRate, discountPercent, ... }
  } = invoiceData;

  if (!items || items.length === 0) {
    throw new Error('Invoice must contain at least one medicine item');
  }

  // 1. Check if the business day is already closed
  const closedDay = db.get('SELECT id FROM day_closings WHERE business_date = ?', [invoiceDate]);
  if (closedDay) {
    throw new Error(`The business day ${invoiceDate} is already CLOSED and LOCKED. No new invoices can be created.`);
  }

  // Determine Inter-state vs Intra-state from business state and customer GSTIN
  const business = db.get('SELECT state, gstin FROM business_profile LIMIT 1');
  const bizStateCode = business && business.gstin ? business.gstin.substring(0, 2) : '19';
  let isInterState = false;
  if (customerGstin && customerGstin.trim().length >= 2) {
    const custStateCode = customerGstin.trim().substring(0, 2);
    if (custStateCode !== bizStateCode) {
      isInterState = true;
    }
  }

  return db.transaction(() => {
    const invoiceNumber = generateInvoiceNumber();

    let calculatedSubtotal = 0;
    let calculatedTaxable = 0;
    let calculatedCGST = 0;
    let calculatedSGST = 0;
    let calculatedIGST = 0;
    let processedItems = [];

    // 2. Validate and process each item
    for (const item of items) {
      const med = db.get('SELECT * FROM medicines WHERE id = ?', [item.medicineId]);
      if (!med) throw new Error(`Medicine ID ${item.medicineId} not found`);

      const batch = db.get('SELECT * FROM batches WHERE id = ? AND medicine_id = ?', [item.batchId, item.medicineId]);
      if (!batch) throw new Error(`Batch ID ${item.batchId} for ${med.product_name} not found`);

      // Expired stock block check
      const currentYM = new Date().toISOString().slice(0, 7);
      if (batch.is_blocked || batch.expiry_date < currentYM) {
        throw new Error(`Batch ${batch.batch_number} of ${med.product_name} is EXPIRED or BLOCKED from sale.`);
      }

      const qty = parseInt(item.quantity, 10);
      if (qty <= 0) throw new Error(`Invalid quantity for ${med.product_name}`);
      if (batch.quantity < qty) {
        throw new Error(`Insufficient stock for ${med.product_name} (Batch: ${batch.batch_number}). Available: ${batch.quantity}, Requested: ${qty}`);
      }

      const rate = parseFloat(item.saleRate || batch.sale_rate || med.sale_rate || batch.mrp);
      const discPercent = parseFloat(item.discountPercent || 0);
      const gross = rate * qty;
      const itemDisc = Math.round((gross * discPercent / 100) * 100) / 100;
      const itemTaxable = gross - itemDisc;

      const gst = calculateGST(itemTaxable, med.gst_rate, isInterState);
      const itemNet = Math.round((itemTaxable + gst.totalTax) * 100) / 100;

      calculatedSubtotal += gross;
      calculatedTaxable += itemTaxable;
      calculatedCGST += gst.cgstAmount;
      calculatedSGST += gst.sgstAmount;
      calculatedIGST += gst.igstAmount;

      processedItems.push({
        medicineId: med.id,
        productName: med.product_name,
        batchId: batch.id,
        batchNumber: batch.batch_number,
        expiryDate: batch.expiry_date,
        quantity: qty,
        freeQuantity: item.freeQuantity || 0,
        unit: med.unit,
        packing: med.packing,
        mrp: batch.mrp,
        saleRate: rate,
        discountPercent: discPercent,
        discountAmount: itemDisc,
        taxableValue: itemTaxable,
        gstRate: med.gst_rate,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        netTotal: itemNet,
        hsnCode: med.hsn_code,
        prescriptionType: med.prescription_type
      });
    }

    const totalTax = calculatedCGST + calculatedSGST + calculatedIGST;
    const rawNet = calculatedTaxable + totalTax - discountAmount;
    const roundedNet = Math.round(rawNet);
    const roundOff = Math.round((roundedNet - rawNet) * 100) / 100;

    let finalPaid = parseFloat(paidAmount);
    if (paymentMode === 'CASH' || paymentMode === 'UPI' || paymentMode === 'CARD') {
      finalPaid = roundedNet;
    }
    const balanceAmount = roundedNet - finalPaid;
    const paymentStatus = balanceAmount <= 0 ? 'PAID' : (finalPaid > 0 ? 'PARTIAL' : 'UNPAID');
    const changeReturned = cashTendered > finalPaid ? cashTendered - finalPaid : 0.0;

    // 3. Insert Sales Invoice
    const invoiceResult = db.run(`
      INSERT INTO sales_invoices (
        invoice_number, invoice_date, customer_id, customer_name, customer_phone, customer_gstin,
        doctor_name, doctor_reg_no, patient_name, billing_type, payment_mode, payment_status,
        subtotal, discount_amount, taxable_amount, cgst_amount, sgst_amount, igst_amount,
        total_tax, round_off, net_amount, paid_amount, balance_amount, cash_tendered,
        change_returned, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `, [
      invoiceNumber, invoiceDate, customerId, customerName, customerPhone, customerGstin,
      doctorName, doctorRegNo, patientName, billingType, paymentMode, paymentStatus,
      calculatedSubtotal, discountAmount, calculatedTaxable, calculatedCGST, calculatedSGST,
      calculatedIGST, totalTax, roundOff, roundedNet, finalPaid, balanceAmount,
      cashTendered, changeReturned, notes, userId
    ]);

    const invoiceId = invoiceResult.lastInsertRowid;

    // 4. Insert Sales Items and deduct stock (FEFO)
    for (const item of processedItems) {
      db.run(`
        INSERT INTO sales_items (
          invoice_id, medicine_id, product_name, batch_id, batch_number, expiry_date,
          quantity, free_quantity, unit, packing, mrp, sale_rate, discount_percent,
          discount_amount, taxable_value, gst_rate, cgst_amount, sgst_amount, igst_amount,
          net_total, hsn_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        invoiceId, item.medicineId, item.productName, item.batchId, item.batchNumber, item.expiryDate,
        item.quantity, item.freeQuantity, item.unit, item.packing, item.mrp, item.saleRate,
        item.discountPercent, item.discountAmount, item.taxableValue, item.gstRate,
        item.cgstAmount, item.sgstAmount, item.igstAmount, item.netTotal, item.hsnCode
      ]);

      // Deduct stock from batch
      db.run('UPDATE batches SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [item.quantity, item.batchId]);

      // Add to Stock Ledger
      const currentStock = db.get('SELECT SUM(quantity) as total FROM batches WHERE medicine_id = ?', [item.medicineId]);
      db.run(`
        INSERT INTO stock_ledger (
          medicine_id, batch_id, transaction_type, reference_id, reference_no,
          qty_out, balance_qty, rate, remarks
        ) VALUES (?, ?, 'SALE', ?, ?, ?, ?, ?, 'Sales invoice created')
      `, [
        item.medicineId, item.batchId, invoiceId, invoiceNumber,
        item.quantity, currentStock ? currentStock.total : 0, item.saleRate
      ]);

      // Schedule H / H1 / NDPS Compliance recording
      if (item.prescriptionType === 'Schedule H' || item.prescriptionType === 'Schedule H1' || item.prescriptionType === 'NDPS') {
        db.run(`
          INSERT INTO schedule_h_register (
            dispensing_date, invoice_id, invoice_number, medicine_id, drug_name,
            schedule_type, batch_number, quantity, patient_name, doctor_name, doctor_reg_no
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          invoiceDate, invoiceId, invoiceNumber, item.medicineId, item.productName,
          item.prescriptionType, item.batchNumber, item.quantity,
          patientName || customerName, doctorName || 'Registered Medical Practitioner', doctorRegNo
        ]);
      }
    }

    // 5. Customer Balance Update if Credit/Partial
    if (customerId && balanceAmount > 0) {
      db.run('UPDATE customers SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [balanceAmount, customerId]);
    }

    // 6. Double-Entry Accounting Journal Entry
    const journalNo = `JRN-SL-${invoiceId}`;
    const journalResult = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'SALES', ?, ?)
    `, [journalNo, invoiceDate, invoiceNumber, `Sales Revenue for Bill #${invoiceNumber}`]);
    const journalId = journalResult.lastInsertRowid;

    // Dr. Cash / Bank / Debtors Account
    if (finalPaid > 0) {
      const debitAccountId = paymentMode === 'CASH' ? 1 : 2; // 1 = Cash, 2 = Bank
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, ?, ?, 0, ?)
      `, [journalId, debitAccountId, finalPaid, `Payment received via ${paymentMode}`]);
    }
    if (balanceAmount > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 3, ?, 0, ?)
      `, [journalId, balanceAmount, `Customer balance due for Bill #${invoiceNumber}`]); // 3 = Sundry Debtors
    }

    // Cr. Medicine Sales Revenue
    db.run(`
      INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
      VALUES (?, 15, 0, ?, 'Net medicine sales revenue')
    `, [journalId, calculatedTaxable]); // 15 = Medicine Sales Revenue (4010)

    // Cr. Output CGST / SGST / IGST
    if (calculatedCGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 9, 0, ?, 'Output CGST')
      `, [journalId, calculatedCGST]); // 9 = Output CGST (2020)
    }
    if (calculatedSGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 10, 0, ?, 'Output SGST')
      `, [journalId, calculatedSGST]); // 10 = Output SGST (2021)
    }
    if (calculatedIGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 11, 0, ?, 'Output IGST')
      `, [journalId, calculatedIGST]); // 11 = Output IGST (2022)
    }

    // Round-off adjustment to ensure double-entry equality
    if (roundOff !== 0) {
      const roundAcc = db.get("SELECT id FROM chart_of_accounts WHERE account_code = '5090'") || { id: 24 };
      if (roundOff < 0) {
        db.run(`
          INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
          VALUES (?, ?, ?, 0, 'Round off discount')
        `, [journalId, roundAcc.id, Math.abs(roundOff)]);
      } else {
        db.run(`
          INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
          VALUES (?, ?, 0, ?, 'Round off addition')
        `, [journalId, roundAcc.id, roundOff]);
      }
    }

    return {
      success: true,
      invoiceId,
      invoiceNumber,
      netAmount: roundedNet,
      paidAmount: finalPaid,
      balanceAmount,
      items: processedItems
    };
  });
}

// Get invoice by ID with items and business details for Printing / Viewing
function getInvoiceDetails(invoiceId) {
  const invoice = db.get(`
    SELECT i.*, u.full_name as created_by_name
    FROM sales_invoices i
    LEFT JOIN users u ON i.created_by = u.id
    WHERE i.id = ?
  `, [invoiceId]);

  if (!invoice) return null;

  const items = db.all('SELECT * FROM sales_items WHERE invoice_id = ?', [invoiceId]);
  const business = db.get('SELECT * FROM business_profile LIMIT 1');

  return {
    ...invoice,
    items,
    business
  };
}

// Get invoice list with filtering
function listInvoices(filters = {}) {
  const { startDate, endDate, customerId, paymentMode, search, limit = 50, offset = 0 } = filters;
  let query = 'SELECT * FROM sales_invoices WHERE 1=1';
  const params = [];

  if (startDate) {
    query += ' AND invoice_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND invoice_date <= ?';
    params.push(endDate);
  }
  if (customerId) {
    query += ' AND customer_id = ?';
    params.push(customerId);
  }
  if (paymentMode) {
    query += ' AND payment_mode = ?';
    params.push(paymentMode);
  }
  if (search) {
    query += ' AND (invoice_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)';
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.all(query, params);
}

// Hold a bill
function holdBill(counterKey, billData) {
  const key = counterKey || `hold_${Date.now()}`;
  heldBills.set(key, {
    key,
    savedAt: new Date().toISOString(),
    ...billData
  });
  return { success: true, key };
}

// Get all held bills
function getHeldBills() {
  return Array.from(heldBills.values());
}

// Resume/delete a held bill
function resumeBill(key) {
  const bill = heldBills.get(key);
  if (bill) {
    heldBills.delete(key);
    return bill;
  }
  return null;
}

function cancelHeldBill(key) {
  heldBills.delete(key);
  return { success: true };
}

module.exports = {
  generateInvoiceNumber,
  calculateGST,
  createSalesInvoice,
  getInvoiceDetails,
  listInvoices,
  holdBill,
  getHeldBills,
  resumeBill,
  cancelHeldBill
};
