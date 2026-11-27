// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Sales Returns, Purchase Returns, Credit Notes & Debit Notes
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// Sales Return (Customer returns medicine)
function createSalesReturn(returnData) {
  const {
    invoiceId,
    returnDate = new Date().toISOString().split('T')[0],
    returnType = 'PARTIAL', // FULL, PARTIAL, DAMAGED, EXPIRED
    reason = '',
    approvedBy = 'Owner',
    restockToInventory = 1,
    items = [] // array of { medicineId, batchId, quantity, rate, taxAmount, netAmount, condition }
  } = returnData;

  if (!items || items.length === 0) throw new Error('Return must contain items');

  const inv = db.get('SELECT * FROM sales_invoices WHERE id = ?', [invoiceId]);
  if (!inv) throw new Error('Sales invoice not found');

  return db.transaction(() => {
    const returnNo = `SR-${Date.now().toString().slice(-6)}`;
    const creditNoteNo = `CN-${Date.now().toString().slice(-6)}`;

    let totalRefund = 0;
    for (const it of items) {
      totalRefund += parseFloat(it.netAmount || (it.quantity * it.rate));
    }

    const retRes = db.run(`
      INSERT INTO sales_returns (
        return_no, return_date, invoice_id, invoice_number, customer_id, customer_name,
        return_type, credit_note_no, total_refund_amount, reason, approved_by, restocked_to_inventory
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      returnNo, returnDate, inv.id, inv.invoice_number, inv.customer_id, inv.customer_name,
      returnType, creditNoteNo, totalRefund, reason, approvedBy, restockToInventory ? 1 : 0
    ]);

    const returnId = retRes.lastInsertRowid;

    for (const it of items) {
      db.run(`
        INSERT INTO sales_return_items (
          return_id, medicine_id, batch_id, batch_number, quantity, rate, tax_amount, net_amount, condition
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        returnId, it.medicineId, it.batchId, it.batchNumber, it.quantity, it.rate,
        it.taxAmount || 0, it.netAmount || (it.quantity * it.rate), it.condition || 'RESALEABLE'
      ]);

      // If condition is RESALEABLE and restock requested, add back to batch
      if (restockToInventory && it.condition === 'RESALEABLE' && it.batchId) {
        db.run('UPDATE batches SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [it.quantity, it.batchId]);
        const curStock = db.get('SELECT SUM(quantity) as total FROM batches WHERE medicine_id = ?', [it.medicineId]);
        db.run(`
          INSERT INTO stock_ledger (
            medicine_id, batch_id, transaction_type, reference_id, reference_no,
            qty_in, balance_qty, rate, remarks
          ) VALUES (?, ?, 'SALE_RETURN', ?, ?, ?, ?, ?, 'Customer sales return restocked')
        `, [it.medicineId, it.batchId, returnId, returnNo, it.quantity, curStock ? curStock.total : it.quantity, it.rate]);
      }
    }

    // Adjust customer balance if credit invoice
    if (inv.customer_id && inv.balance_amount > 0) {
      db.run('UPDATE customers SET current_balance = MAX(0, current_balance - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [totalRefund, inv.customer_id]);
    }

    return { success: true, returnId, returnNo, creditNoteNo, totalRefund };
  });
}

// Purchase Return (Return to distributor)
function createPurchaseReturn(returnData) {
  const {
    purchaseId,
    returnDate = new Date().toISOString().split('T')[0],
    reason = '',
    items = [] // array of { medicineId, batchId, quantity, rate, netAmount }
  } = returnData;

  if (!items || items.length === 0) throw new Error('Return must contain items');
  const pur = db.get('SELECT * FROM purchase_invoices WHERE id = ?', [purchaseId]);
  if (!pur) throw new Error('Purchase bill not found');

  return db.transaction(() => {
    const returnNo = `PR-${Date.now().toString().slice(-6)}`;
    const debitNoteNo = `DN-${Date.now().toString().slice(-6)}`;

    let totalAmount = 0;
    for (const it of items) {
      totalAmount += parseFloat(it.netAmount || (it.quantity * it.rate));
    }

    const retRes = db.run(`
      INSERT INTO purchase_returns (
        return_no, return_date, purchase_id, supplier_invoice_no, supplier_id, supplier_name,
        debit_note_no, total_amount, reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      returnNo, returnDate, pur.id, pur.supplier_invoice_no, pur.supplier_id, pur.supplier_name,
      debitNoteNo, totalAmount, reason
    ]);

    const returnId = retRes.lastInsertRowid;

    for (const it of items) {
      db.run(`
        INSERT INTO purchase_return_items (
          return_id, medicine_id, batch_id, batch_number, quantity, rate, tax_amount, net_amount, reason
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        returnId, it.medicineId, it.batchId, it.batchNumber, it.quantity, it.rate,
        it.taxAmount || 0, it.netAmount || (it.quantity * it.rate), reason
      ]);

      // Deduct from batch
      if (it.batchId) {
        db.run('UPDATE batches SET quantity = MAX(0, quantity - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [it.quantity, it.batchId]);
        const curStock = db.get('SELECT SUM(quantity) as total FROM batches WHERE medicine_id = ?', [it.medicineId]);
        db.run(`
          INSERT INTO stock_ledger (
            medicine_id, batch_id, transaction_type, reference_id, reference_no,
            qty_out, balance_qty, rate, remarks
          ) VALUES (?, ?, 'PURCHASE_RETURN', ?, ?, ?, ?, ?, 'Return to supplier/distributor')
        `, [it.medicineId, it.batchId, returnId, returnNo, it.quantity, curStock ? curStock.total : 0, it.rate]);
      }
    }

    // Deduct supplier outstanding
    if (pur.supplier_id) {
      db.run('UPDATE suppliers SET current_balance = MAX(0, current_balance - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [totalAmount, pur.supplier_id]);
    }

    return { success: true, returnId, returnNo, debitNoteNo, totalAmount };
  });
}

function listSalesReturns() {
  return db.all('SELECT * FROM sales_returns ORDER BY id DESC LIMIT 50');
}

function listPurchaseReturns() {
  return db.all('SELECT * FROM purchase_returns ORDER BY id DESC LIMIT 50');
}

module.exports = {
  createSalesReturn,
  createPurchaseReturn,
  listSalesReturns,
  listPurchaseReturns
};
