// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Purchase Entry, Batch Inwarding, Supplier Ledgers & Import
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');
const { calculateGST } = require('./billingService');

// Generate unique Purchase voucher number
function generatePurchaseNumber() {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `PUR-${yearMonth}-`;

  const lastPur = db.get(`
    SELECT purchase_number FROM purchase_invoices 
    WHERE purchase_number LIKE ? 
    ORDER BY id DESC LIMIT 1
  `, [`${prefix}%`]);

  let seq = 1;
  if (lastPur && lastPur.purchase_number) {
    const parts = lastPur.purchase_number.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  return `${prefix}${String(seq).padStart(4, '0')}`;
}

// Record a complete Purchase Invoice
function createPurchaseInvoice(purchaseData) {
  const {
    supplierInvoiceNo,
    invoiceDate = new Date().toISOString().split('T')[0],
    supplierId,
    paymentMode = 'CREDIT',
    freightCharges = 0.0,
    otherCharges = 0.0,
    discountAmount = 0.0,
    paidAmount = 0.0,
    notes = '',
    userId = null,
    items = [] // array of { medicineId, batchNumber, manufacturingDate, expiryDate, quantity, freeQuantity, purchaseRate, mrp, saleRate, discountPercent, ... }
  } = purchaseData;

  if (!supplierId) throw new Error('Supplier must be selected');
  if (!supplierInvoiceNo || !supplierInvoiceNo.trim()) throw new Error('Supplier Invoice Number is required');
  if (!items || items.length === 0) throw new Error('Purchase bill must have at least one item');

  // Check if business day is closed
  const closedDay = db.get('SELECT id FROM day_closings WHERE business_date = ?', [invoiceDate]);
  if (closedDay) {
    throw new Error(`The business day ${invoiceDate} is already CLOSED and LOCKED.`);
  }

  const supplier = db.get('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
  if (!supplier) throw new Error('Selected supplier does not exist');

  // Check duplicate supplier invoice
  const dupCheck = db.get('SELECT id FROM purchase_invoices WHERE supplier_id = ? AND supplier_invoice_no = ?', [supplierId, supplierInvoiceNo.trim()]);
  if (dupCheck) {
    throw new Error(`Invoice #${supplierInvoiceNo} for supplier ${supplier.name} has already been entered!`);
  }

  // Determine inter-state
  const business = db.get('SELECT state, gstin FROM business_profile LIMIT 1');
  const bizStateCode = business && business.gstin ? business.gstin.substring(0, 2) : '19';
  let isInterState = false;
  if (supplier.gstin && supplier.gstin.trim().length >= 2) {
    const supStateCode = supplier.gstin.trim().substring(0, 2);
    if (supStateCode !== bizStateCode) isInterState = true;
  }

  return db.transaction(() => {
    const purchaseNumber = generatePurchaseNumber();

    let calculatedSubtotal = 0;
    let calculatedTaxable = 0;
    let calculatedCGST = 0;
    let calculatedSGST = 0;
    let calculatedIGST = 0;
    let processedItems = [];

    for (const item of items) {
      let med = null;
      if (item.medicineId) {
        med = db.get('SELECT * FROM medicines WHERE id = ?', [item.medicineId]);
      } else if (item.productName) {
        med = db.get('SELECT * FROM medicines WHERE LOWER(product_name) = ?', [item.productName.trim().toLowerCase()]);
      }
      if (!med) throw new Error(`Medicine "${item.productName || item.medicineId}" not found in medicine master`);

      const qty = parseInt(item.quantity, 10);
      const freeQty = parseInt(item.freeQuantity || 0, 10);
      const prate = parseFloat(item.purchaseRate || 0);
      const mrp = parseFloat(item.mrp || prate * 1.3);
      const srate = parseFloat(item.saleRate || mrp * 0.9);
      const discPct = parseFloat(item.discountPercent || 0);

      const gross = qty * prate;
      const itemDisc = Math.round((gross * discPct / 100) * 100) / 100;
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
        batchNumber: item.batchNumber.trim().toUpperCase(),
        manufacturingDate: item.manufacturingDate || null,
        expiryDate: item.expiryDate.trim(),
        quantity: qty,
        freeQuantity: freeQty,
        unit: med.unit,
        packing: med.packing,
        purchaseRate: prate,
        mrp,
        saleRate: srate,
        discountPercent: discPct,
        discountAmount: itemDisc,
        taxableValue: itemTaxable,
        gstRate: med.gst_rate,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        netTotal: itemNet,
        hsnCode: med.hsn_code
      });
    }

    const totalTax = calculatedCGST + calculatedSGST + calculatedIGST;
    const rawNet = calculatedTaxable + totalTax + parseFloat(freightCharges) + parseFloat(otherCharges) - discountAmount;
    const roundedNet = Math.round(rawNet);
    const roundOff = Math.round((roundedNet - rawNet) * 100) / 100;

    const finalPaid = parseFloat(paidAmount || 0);
    const balanceAmount = roundedNet - finalPaid;
    const paymentStatus = balanceAmount <= 0 ? 'PAID' : (finalPaid > 0 ? 'PARTIAL' : 'UNPAID');

    // 1. Insert Purchase Invoice
    const purResult = db.run(`
      INSERT INTO purchase_invoices (
        purchase_number, supplier_invoice_no, invoice_date, supplier_id, supplier_name,
        supplier_gstin, payment_mode, payment_status, subtotal, discount_amount, taxable_amount,
        cgst_amount, sgst_amount, igst_amount, total_tax, freight_charges, other_charges,
        round_off, net_amount, paid_amount, balance_amount, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `, [
      purchaseNumber, supplierInvoiceNo.trim(), invoiceDate, supplier.id, supplier.name,
      supplier.gstin, paymentMode, paymentStatus, calculatedSubtotal, discountAmount,
      calculatedTaxable, calculatedCGST, calculatedSGST, calculatedIGST, totalTax,
      freightCharges, otherCharges, roundOff, roundedNet, finalPaid, balanceAmount, notes, userId
    ]);

    const purchaseId = purResult.lastInsertRowid;

    // 2. Inward batches & update stock
    for (const item of processedItems) {
      db.run(`
        INSERT INTO purchase_items (
          purchase_id, medicine_id, product_name, batch_number, manufacturing_date,
          expiry_date, quantity, free_quantity, unit, packing, purchase_rate, mrp,
          sale_rate, discount_percent, discount_amount, taxable_value, gst_rate,
          cgst_amount, sgst_amount, igst_amount, net_total, hsn_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        purchaseId, item.medicineId, item.productName, item.batchNumber, item.manufacturingDate,
        item.expiryDate, item.quantity, item.freeQuantity, item.unit, item.packing,
        item.purchaseRate, item.mrp, item.saleRate, item.discountPercent, item.discountAmount,
        item.taxableValue, item.gstRate, item.cgstAmount, item.sgstAmount, item.igstAmount,
        item.netTotal, item.hsnCode
      ]);

      // Add to Batches table
      const totalInwardQty = item.quantity + item.freeQuantity;
      const existingBatch = db.get('SELECT id, quantity FROM batches WHERE medicine_id = ? AND batch_number = ?', [item.medicineId, item.batchNumber]);

      let batchId = null;
      if (existingBatch) {
        db.run(`
          UPDATE batches SET
            quantity = quantity + ?, purchase_rate = ?, mrp = ?, sale_rate = ?, expiry_date = ?,
            supplier_id = ?, is_blocked = 0, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [totalInwardQty, item.purchaseRate, item.mrp, item.saleRate, item.expiryDate, supplier.id, existingBatch.id]);
        batchId = existingBatch.id;
      } else {
        const batchRes = db.run(`
          INSERT INTO batches (
            medicine_id, batch_number, manufacturing_date, expiry_date, quantity, free_quantity,
            purchase_rate, mrp, sale_rate, supplier_id, gst_rate, is_blocked
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
        `, [
          item.medicineId, item.batchNumber, item.manufacturingDate, item.expiryDate,
          totalInwardQty, item.freeQuantity, item.purchaseRate, item.mrp, item.saleRate,
          supplier.id, item.gstRate
        ]);
        batchId = batchRes.lastInsertRowid;
      }

      // Update medicine master purchase_rate, mrp, sale_rate
      db.run('UPDATE medicines SET purchase_rate = ?, mrp = ?, sale_rate = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        item.purchaseRate, item.mrp, item.saleRate, item.medicineId
      ]);

      // Stock Ledger entry
      const totalStock = db.get('SELECT SUM(quantity) as total FROM batches WHERE medicine_id = ?', [item.medicineId]);
      db.run(`
        INSERT INTO stock_ledger (
          medicine_id, batch_id, transaction_type, reference_id, reference_no,
          qty_in, balance_qty, rate, remarks
        ) VALUES (?, ?, 'PURCHASE', ?, ?, ?, ?, ?, 'Purchase inward from supplier')
      `, [
        item.medicineId, batchId, purchaseId, purchaseNumber,
        totalInwardQty, totalStock ? totalStock.total : totalInwardQty, item.purchaseRate
      ]);
    }

    // 3. Update Supplier Outstanding Balance
    if (balanceAmount > 0) {
      db.run('UPDATE suppliers SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [balanceAmount, supplier.id]);
    }

    // 4. Double-Entry Accounting Journal Entry
    const journalNo = `JRN-PUR-${purchaseId}`;
    const jResult = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'PURCHASE', ?, ?)
    `, [journalNo, invoiceDate, supplierInvoiceNo, `Purchase Bill #${supplierInvoiceNo} from ${supplier.name}`]);
    const journalId = jResult.lastInsertRowid;

    // Dr. Medicine Purchases (5010)
    db.run(`
      INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
      VALUES (?, 18, ?, 0, 'Medicine purchase cost')
    `, [journalId, calculatedTaxable]); // 18 = Medicine Purchases (5010)

    // Dr. Input Tax Credit (CGST / SGST / IGST)
    if (calculatedCGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 5, ?, 0, 'Input CGST')
      `, [journalId, calculatedCGST]); // 5 = Input CGST (1050)
    }
    if (calculatedSGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 6, ?, 0, 'Input SGST')
      `, [journalId, calculatedSGST]); // 6 = Input SGST (1051)
    }
    if (calculatedIGST > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 7, ?, 0, 'Input IGST')
      `, [journalId, calculatedIGST]); // 7 = Input IGST (1052)
    }

    // Cr. Supplier Account or Cash/Bank
    if (balanceAmount > 0) {
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, 8, 0, ?, 'Sundry Creditors balance due')
      `, [journalId, balanceAmount]); // 8 = Sundry Creditors (2010)
    }
    if (finalPaid > 0) {
      const creditAccountId = paymentMode === 'CASH' ? 1 : 2;
      db.run(`
        INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
        VALUES (?, ?, 0, ?, 'Cash/Bank paid to supplier')
      `, [journalId, creditAccountId, finalPaid]);
    }

    // Round-off adjustment
    if (roundOff !== 0) {
      const roundAcc = db.get("SELECT id FROM chart_of_accounts WHERE account_code = '5090'") || { id: 24 };
      if (roundOff > 0) {
        db.run(`
          INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
          VALUES (?, ?, ?, 0, 'Round off adjustment')
        `, [journalId, roundAcc.id, roundOff]);
      } else {
        db.run(`
          INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars)
          VALUES (?, ?, 0, ?, 'Round off adjustment')
        `, [journalId, roundAcc.id, Math.abs(roundOff)]);
      }
    }

    return {
      success: true,
      purchaseId,
      purchaseNumber,
      netAmount: roundedNet,
      balanceAmount
    };
  });
}

// List Purchases
function listPurchases(filters = {}) {
  const { startDate, endDate, supplierId, search, limit = 50, offset = 0 } = filters;
  let query = 'SELECT * FROM purchase_invoices WHERE 1=1';
  const params = [];

  if (startDate) { query += ' AND invoice_date >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND invoice_date <= ?'; params.push(endDate); }
  if (supplierId) { query += ' AND supplier_id = ?'; params.push(supplierId); }
  if (search) {
    query += ' AND (purchase_number LIKE ? OR supplier_invoice_no LIKE ? OR supplier_name LIKE ?)';
    const term = `%${search.trim()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.all(query, params);
}

// Get Purchase Details
function getPurchaseDetails(purchaseId) {
  const purchase = db.get('SELECT * FROM purchase_invoices WHERE id = ?', [purchaseId]);
  if (!purchase) return null;
  const items = db.all('SELECT * FROM purchase_items WHERE purchase_id = ?', [purchaseId]);
  const supplier = db.get('SELECT * FROM suppliers WHERE id = ?', [purchase.supplier_id]);
  return {
    ...purchase,
    items,
    supplier
  };
}

module.exports = {
  generatePurchaseNumber,
  createPurchaseInvoice,
  listPurchases,
  getPurchaseDetails
};
