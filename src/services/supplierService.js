// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Supplier Master, Ledger, Outstanding & Payment Vouchers
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

function listSuppliers(search = '') {
  if (search && search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`;
    return db.all(`
      SELECT * FROM suppliers 
      WHERE (LOWER(name) LIKE ? OR LOWER(distributor_name) LIKE ? OR phone LIKE ? OR gstin LIKE ?)
      ORDER BY name ASC
    `, [term, term, term, term]);
  }
  return db.all('SELECT * FROM suppliers ORDER BY name ASC');
}

function getSupplierById(id) {
  return db.get('SELECT * FROM suppliers WHERE id = ?', [id]);
}

function saveSupplier(data) {
  const { id, name, distributorName, contactPerson, phone, email, address, city, state = 'West Bengal', pincode, gstin, pan, drugLicenseNo, openingBalance = 0, creditDays = 21, creditLimit = 100000 } = data;
  if (!name || !name.trim()) throw new Error('Supplier / Agency Name is required');

  if (id) {
    db.run(`
      UPDATE suppliers SET
        name = ?, distributor_name = ?, contact_person = ?, phone = ?, email = ?,
        address = ?, city = ?, state = ?, pincode = ?, gstin = ?, pan = ?,
        drug_license_no = ?, credit_days = ?, credit_limit = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name.trim(), distributorName, contactPerson, phone, email, address, city, state, pincode, gstin ? gstin.toUpperCase() : null, pan ? pan.toUpperCase() : null, drugLicenseNo, creditDays, creditLimit, id]);
    return { success: true, supplierId: id };
  } else {
    const res = db.run(`
      INSERT INTO suppliers (
        name, distributor_name, contact_person, phone, email, address, city, state, pincode,
        gstin, pan, drug_license_no, opening_balance, current_balance, credit_days, credit_limit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name.trim(), distributorName, contactPerson, phone, email, address, city, state, pincode,
      gstin ? gstin.toUpperCase() : null, pan ? pan.toUpperCase() : null, drugLicenseNo,
      openingBalance, openingBalance, creditDays, creditLimit
    ]);

    const newId = res.lastInsertRowid;
    return { success: true, supplierId: newId };
  }
}

// Record Supplier Payment Voucher
function recordSupplierPayment(data) {
  const {
    supplierId,
    amount,
    paymentMode = 'BANK', // CASH, BANK, CHEQUE, UPI
    referenceNo = '',
    chequeNo = '',
    chequeDate = '',
    narration = '',
    userId = null
  } = data;

  const supp = db.get('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
  if (!supp) throw new Error('Supplier not found');
  const payAmount = parseFloat(amount);
  if (isNaN(payAmount) || payAmount <= 0) throw new Error('Valid payment amount required');

  return db.transaction(() => {
    const voucherNo = `PAY-${Date.now().toString().slice(-6)}`;
    const today = new Date().toISOString().split('T')[0];

    const fromAccountId = paymentMode === 'CASH' ? 1 : 2; // 1 = Cash, 2 = Bank
    const toAccountId = 8; // 8 = Sundry Creditors (2010)

    // 1. Insert Voucher
    db.run(`
      INSERT INTO vouchers (
        voucher_no, voucher_type, voucher_date, from_account_id, to_account_id,
        amount, payment_mode, reference_no, cheque_no, cheque_date, party_type,
        party_id, party_name, narration, created_by
      ) VALUES (?, 'PAYMENT', ?, ?, ?, ?, ?, ?, ?, ?, 'SUPPLIER', ?, ?, ?, ?)
    `, [
      voucherNo, today, fromAccountId, toAccountId, payAmount, paymentMode,
      referenceNo, chequeNo, chequeDate, supp.id, supp.name, narration || `Payment to ${supp.name}`, userId
    ]);

    // 2. Reduce supplier outstanding balance
    db.run('UPDATE suppliers SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [payAmount, supp.id]);

    // 3. Double-entry Journal Entry
    const jRes = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'PAYMENT', ?, ?)
    `, [`JRN-${voucherNo}`, today, voucherNo, `Payment made to supplier ${supp.name}`]);
    const jId = jRes.lastInsertRowid;

    // Dr. Sundry Creditors (reducing liability)
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, 8, ?, 0, ?)', [
      jId, payAmount, `Payment to supplier ${supp.name}`
    ]);
    // Cr. Cash/Bank
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, 0, ?, ?)', [
      jId, fromAccountId, payAmount, `Disbursed via ${paymentMode}`
    ]);

    return { success: true, voucherNo, newBalance: supp.current_balance - payAmount };
  });
}

// Supplier Ledger / Statement
function getSupplierLedger(supplierId) {
  const supplier = db.get('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
  if (!supplier) return null;

  // Purchase Bills (Cr.)
  const bills = db.all(`
    SELECT invoice_date as date, purchase_number as ref_no, 'PURCHASE BILL' as type,
      0 as debit, net_amount as credit, net_amount as balance_effect, notes as particulars
    FROM purchase_invoices
    WHERE supplier_id = ?
    ORDER BY invoice_date ASC
  `, [supplierId]);

  // Payments (Dr.)
  const payments = db.all(`
    SELECT voucher_date as date, voucher_no as ref_no, 'PAYMENT' as type,
      amount as debit, 0 as credit, -amount as balance_effect, narration as particulars
    FROM vouchers
    WHERE party_type = 'SUPPLIER' AND party_id = ?
    ORDER BY voucher_date ASC
  `, [supplierId]);

  const entries = [...bills, ...payments].sort((a, b) => new Date(a.date) - new Date(b.date));

  let runningBalance = supplier.opening_balance;
  const statement = entries.map(e => {
    runningBalance += (e.credit - e.debit);
    return {
      ...e,
      runningBalance
    };
  });

  return {
    supplier,
    openingBalance: supplier.opening_balance,
    currentBalance: supplier.current_balance,
    statement
  };
}

module.exports = {
  listSuppliers,
  getSupplierById,
  saveSupplier,
  recordSupplierPayment,
  getSupplierLedger
};
