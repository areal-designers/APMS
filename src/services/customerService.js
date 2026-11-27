// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Customer Master, Ledger, Outstanding & Payment Collection
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

function listCustomers(search = '') {
  if (search && search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`;
    return db.all(`
      SELECT * FROM customers 
      WHERE (LOWER(name) LIKE ? OR phone LIKE ? OR gstin LIKE ?)
      ORDER BY name ASC
    `, [term, term, term]);
  }
  return db.all('SELECT * FROM customers ORDER BY name ASC');
}

function getCustomerById(id) {
  return db.get('SELECT * FROM customers WHERE id = ?', [id]);
}

function saveCustomer(data) {
  const { id, name, phone, email, address, city, state = 'West Bengal', pincode, gstin, openingBalance = 0, creditLimit = 5000 } = data;
  if (!name || !name.trim()) throw new Error('Customer Name is required');

  if (id) {
    db.run(`
      UPDATE customers SET
        name = ?, phone = ?, email = ?, address = ?, city = ?, state = ?, pincode = ?,
        gstin = ?, credit_limit = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name.trim(), phone, email, address, city, state, pincode, gstin ? gstin.toUpperCase() : null, creditLimit, id]);
    return { success: true, customerId: id };
  } else {
    const res = db.run(`
      INSERT INTO customers (name, phone, email, address, city, state, pincode, gstin, opening_balance, current_balance, credit_limit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [name.trim(), phone, email, address, city, state, pincode, gstin ? gstin.toUpperCase() : null, openingBalance, openingBalance, creditLimit]);

    const newId = res.lastInsertRowid;
    return { success: true, customerId: newId };
  }
}

// Receive Customer Payment Voucher
function recordCustomerPayment(data) {
  const {
    customerId,
    amount,
    paymentMode = 'CASH', // CASH, BANK, UPI, CHEQUE
    referenceNo = '',
    chequeNo = '',
    chequeDate = '',
    narration = '',
    userId = null
  } = data;

  const cust = db.get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!cust) throw new Error('Customer not found');
  const payAmount = parseFloat(amount);
  if (isNaN(payAmount) || payAmount <= 0) throw new Error('Valid payment amount required');

  return db.transaction(() => {
    const voucherNo = `REC-${Date.now().toString().slice(-6)}`;
    const today = new Date().toISOString().split('T')[0];

    const toAccountId = paymentMode === 'CASH' ? 1 : 2; // 1 = Cash, 2 = Bank
    const fromAccountId = 3; // 3 = Sundry Debtors

    // 1. Insert Voucher
    db.run(`
      INSERT INTO vouchers (
        voucher_no, voucher_type, voucher_date, from_account_id, to_account_id,
        amount, payment_mode, reference_no, cheque_no, cheque_date, party_type,
        party_id, party_name, narration, created_by
      ) VALUES (?, 'RECEIPT', ?, ?, ?, ?, ?, ?, ?, ?, 'CUSTOMER', ?, ?, ?, ?)
    `, [
      voucherNo, today, fromAccountId, toAccountId, payAmount, paymentMode,
      referenceNo, chequeNo, chequeDate, cust.id, cust.name, narration || `Received from ${cust.name}`, userId
    ]);

    // 2. Reduce customer current_balance
    db.run('UPDATE customers SET current_balance = current_balance - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [payAmount, cust.id]);

    // 3. Double-entry Journal Entry
    const jRes = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'RECEIPT', ?, ?)
    `, [`JRN-${voucherNo}`, today, voucherNo, `Payment receipt from ${cust.name}`]);
    const jId = jRes.lastInsertRowid;

    // Dr. Cash/Bank
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, ?, 0, ?)', [
      jId, toAccountId, payAmount, `Payment received via ${paymentMode}`
    ]);
    // Cr. Sundry Debtors
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, 3, 0, ?, ?)', [
      jId, payAmount, `Customer credit clearance (${cust.name})`
    ]);

    return { success: true, voucherNo, newBalance: cust.current_balance - payAmount };
  });
}

// Complete Customer Statement / Ledger
function getCustomerLedger(customerId) {
  const customer = db.get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) return null;

  // Invoices (Dr.)
  const invoices = db.all(`
    SELECT invoice_date as date, invoice_number as ref_no, 'SALES INVOICE' as type,
      net_amount as debit, paid_amount as credit, balance_amount as balance_effect, notes as particulars
    FROM sales_invoices
    WHERE customer_id = ?
    ORDER BY invoice_date ASC
  `, [customerId]);

  // Receipts (Cr.)
  const receipts = db.all(`
    SELECT voucher_date as date, voucher_no as ref_no, 'PAYMENT RECEIPT' as type,
      0 as debit, amount as credit, -amount as balance_effect, narration as particulars
    FROM vouchers
    WHERE party_type = 'CUSTOMER' AND party_id = ?
    ORDER BY voucher_date ASC
  `, [customerId]);

  // Merge and sort chronologically
  const entries = [...invoices, ...receipts].sort((a, b) => new Date(a.date) - new Date(b.date));

  let runningBalance = customer.opening_balance;
  const statement = entries.map(e => {
    runningBalance += (e.debit - e.credit);
    return {
      ...e,
      runningBalance
    };
  });

  return {
    customer,
    openingBalance: customer.opening_balance,
    currentBalance: customer.current_balance,
    statement
  };
}

module.exports = {
  listCustomers,
  getCustomerById,
  saveCustomer,
  recordCustomerPayment,
  getCustomerLedger
};
