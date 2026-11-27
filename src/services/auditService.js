// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Dedicated Daily Audit, Cash Denominations & Day Closing Engine
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// Get active business date (if today's date exists or last unclosed date)
function getActiveBusinessDate() {
  const openAudit = db.get(`
    SELECT business_date FROM daily_audits 
    WHERE is_closed = 0 
    ORDER BY business_date DESC LIMIT 1
  `);

  if (openAudit) {
    return openAudit.business_date;
  }

  // If no open audit exists, check the last closed audit
  const lastClosed = db.get(`
    SELECT next_business_date FROM day_closings 
    ORDER BY id DESC LIMIT 1
  `);

  if (lastClosed && lastClosed.next_business_date) {
    return lastClosed.next_business_date;
  }

  // Default to today
  return new Date().toISOString().split('T')[0];
}

// Calculate or fetch live Daily Audit for a given business date
function getDailyAudit(businessDate = null) {
  const date = businessDate || getActiveBusinessDate();

  // 1. Fetch or create the daily audit record
  let audit = db.get('SELECT * FROM daily_audits WHERE business_date = ?', [date]);

  if (!audit) {
    // Determine opening cash: either from previous day's closing cash or cash account balance
    let openingCash = 0;
    const lastClosing = db.get('SELECT closing_cash FROM day_closings ORDER BY id DESC LIMIT 1');
    if (lastClosing) {
      openingCash = lastClosing.closing_cash;
    } else {
      // Get current Cash in Hand balance from accounting
      const cashAcc = db.get('SELECT current_balance FROM chart_of_accounts WHERE id = 1');
      openingCash = cashAcc ? cashAcc.current_balance : 0;
    }

    db.run(`
      INSERT INTO daily_audits (business_date, opening_cash, expected_closing_cash, is_closed, audit_status)
      VALUES (?, ?, ?, 0, 'DRAFT')
    `, [date, openingCash, openingCash]);

    const newAudit = db.get('SELECT * FROM daily_audits WHERE business_date = ?', [date]);
    // Create empty denominations
    db.run('INSERT INTO cash_denominations (audit_id) VALUES (?)', [newAudit.id]);
    audit = newAudit;
  }

  // 2. Compute LIVE figures from actual saved transactions for this date
  const salesSummary = db.get(`
    SELECT 
      COUNT(*) as count,
      COALESCE(SUM(net_amount), 0) as total_sales,
      COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN net_amount ELSE 0 END), 0) as cash_sales,
      COALESCE(SUM(CASE WHEN payment_mode = 'CREDIT' THEN balance_amount ELSE 0 END), 0) as credit_sales,
      COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN net_amount ELSE 0 END), 0) as upi_sales,
      COALESCE(SUM(CASE WHEN payment_mode = 'CARD' THEN net_amount ELSE 0 END), 0) as card_sales,
      COALESCE(SUM(CASE WHEN payment_mode NOT IN ('CASH', 'CREDIT', 'UPI', 'CARD') THEN net_amount ELSE 0 END), 0) as bank_sales
    FROM sales_invoices
    WHERE invoice_date = ? AND status = 'ACTIVE'
  `, [date]);

  const purchaseSummary = db.get(`
    SELECT 
      COUNT(*) as count,
      COALESCE(SUM(net_amount), 0) as total_purchases,
      COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN paid_amount ELSE 0 END), 0) as cash_purchases
    FROM purchase_invoices
    WHERE invoice_date = ? AND status = 'ACTIVE'
  `, [date]);

  const salesReturns = db.get(`
    SELECT COALESCE(SUM(total_refund_amount), 0) as total 
    FROM sales_returns WHERE return_date = ?
  `, [date]).total;

  const purchaseReturns = db.get(`
    SELECT COALESCE(SUM(total_amount), 0) as total 
    FROM purchase_returns WHERE return_date = ?
  `, [date]).total;

  const collections = db.get(`
    SELECT 
      COALESCE(SUM(amount), 0) as total_collections,
      COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) as cash_collections
    FROM vouchers
    WHERE voucher_date = ? AND voucher_type = 'RECEIPT' AND party_type = 'CUSTOMER'
  `, [date]);

  const supplierPayments = db.get(`
    SELECT 
      COALESCE(SUM(amount), 0) as total_payments,
      COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) as cash_payments
    FROM vouchers
    WHERE voucher_date = ? AND voucher_type = 'PAYMENT' AND party_type = 'SUPPLIER'
  `, [date]);

  const expenses = db.get(`
    SELECT 
      COALESCE(SUM(amount), 0) as total_expenses,
      COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) as cash_expenses
    FROM vouchers
    WHERE voucher_date = ? AND voucher_type = 'EXPENSE'
  `, [date]);

  // Outstanding balances overall
  const custOutstanding = db.get('SELECT COALESCE(SUM(current_balance), 0) as total FROM customers').total;
  const suppOutstanding = db.get('SELECT COALESCE(SUM(current_balance), 0) as total FROM suppliers').total;

  // Real-time cash arithmetic
  const cashReceived = salesSummary.cash_sales + collections.cash_collections;
  const cashPaid = purchaseSummary.cash_purchases + supplierPayments.cash_payments + expenses.cash_expenses + salesReturns;
  const expectedClosingCash = Math.round((audit.opening_cash + cashReceived - cashPaid) * 100) / 100;

  // Fetch denominations
  let denominations = db.get('SELECT * FROM cash_denominations WHERE audit_id = ?', [audit.id]);
  if (!denominations) {
    db.run('INSERT INTO cash_denominations (audit_id) VALUES (?)', [audit.id]);
    denominations = db.get('SELECT * FROM cash_denominations WHERE audit_id = ?', [audit.id]);
  }

  const actualPhysicalCash = denominations ? denominations.total_physical_cash : 0;
  const cashDiff = Math.round((actualPhysicalCash - expectedClosingCash) * 100) / 100;
  const totalTxCount = salesSummary.count + purchaseSummary.count;

  // Update audit record with latest calculated values if not closed
  if (!audit.is_closed) {
    db.run(`
      UPDATE daily_audits SET
        cash_sales = ?, credit_sales = ?, upi_sales = ?, card_sales = ?, bank_sales = ?,
        total_sales = ?, purchase_amount = ?, sales_returns = ?, purchase_returns = ?,
        expenses = ?, customer_collections = ?, supplier_payments = ?,
        total_cash_received = ?, total_cash_paid = ?, expected_closing_cash = ?,
        actual_physical_cash = ?, cash_difference = ?, total_transactions_count = ?,
        outstanding_customers = ?, outstanding_suppliers = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      salesSummary.cash_sales, salesSummary.credit_sales, salesSummary.upi_sales, salesSummary.card_sales,
      salesSummary.bank_sales, salesSummary.total_sales, purchaseSummary.total_purchases, salesReturns,
      purchaseReturns, expenses.total_expenses, collections.total_collections, supplierPayments.total_payments,
      cashReceived, cashPaid, expectedClosingCash, actualPhysicalCash, cashDiff, totalTxCount,
      custOutstanding, suppOutstanding, audit.id
    ]);
  }

  const updatedAudit = db.get('SELECT * FROM daily_audits WHERE id = ?', [audit.id]);

  return {
    audit: updatedAudit,
    denominations,
    breakdown: {
      salesCount: salesSummary.count,
      purchasesCount: purchaseSummary.count,
      totalSales: salesSummary.total_sales,
      cashSales: salesSummary.cash_sales,
      creditSales: salesSummary.credit_sales,
      upiSales: salesSummary.upi_sales,
      cardSales: salesSummary.card_sales,
      totalPurchases: purchaseSummary.total_purchases,
      customerCollections: collections.total_collections,
      supplierPayments: supplierPayments.total_payments,
      expenses: expenses.total_expenses,
      cashReceived,
      cashPaid,
      expectedClosingCash,
      actualPhysicalCash,
      cashDifference: cashDiff
    }
  };
}

// Save Physical Cash Denomination Breakdown
function saveCashDenominations(auditId, counts, explanation = '') {
  const {
    c2000 = 0, c500 = 0, c200 = 0, c100 = 0, c50 = 0,
    c20 = 0, c10 = 0, c5 = 0, c2 = 0, c1 = 0
  } = counts;

  const total = (c2000 * 2000) + (c500 * 500) + (c200 * 200) + (c100 * 100) +
                (c50 * 50) + (c20 * 20) + (c10 * 10) + (c5 * 5) + (c2 * 2) + (c1 * 1);

  db.transaction(() => {
    db.run(`
      UPDATE cash_denominations SET
        count_2000 = ?, count_500 = ?, count_200 = ?, count_100 = ?, count_50 = ?,
        count_20 = ?, count_10 = ?, count_5 = ?, count_2 = ?, count_1 = ?,
        total_physical_cash = ?, updated_at = CURRENT_TIMESTAMP
      WHERE audit_id = ?
    `, [c2000, c500, c200, c100, c50, c20, c10, c5, c2, c1, total, auditId]);

    const audit = db.get('SELECT expected_closing_cash FROM daily_audits WHERE id = ?', [auditId]);
    const diff = audit ? Math.round((total - audit.expected_closing_cash) * 100) / 100 : 0;

    db.run(`
      UPDATE daily_audits SET
        actual_physical_cash = ?, cash_difference = ?, difference_explanation = ?,
        audit_status = 'AUDITED', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [total, diff, explanation, auditId]);
  });

  return { success: true, totalPhysicalCash: total };
}

// Complete Daily Audit & Close the Business Day
function completeAuditAndCloseDay(auditId, closedBy = 'Owner') {
  const audit = db.get('SELECT * FROM daily_audits WHERE id = ?', [auditId]);
  if (!audit) throw new Error('Daily audit record not found');
  if (audit.is_closed) throw new Error('This business day is ALREADY CLOSED and locked.');

  return db.transaction(() => {
    const closingTime = new Date().toISOString();
    const curDate = new Date(audit.business_date);
    const nextDateObj = new Date(curDate);
    nextDateObj.setDate(curDate.getDate() + 1);
    const nextBusinessDate = nextDateObj.toISOString().split('T')[0];

    const closingCash = audit.actual_physical_cash > 0 ? audit.actual_physical_cash : audit.expected_closing_cash;

    // Full snapshot JSON of the day's financial report
    const snapshot = {
      businessDate: audit.business_date,
      closedAt: closingTime,
      closedBy,
      openingCash: audit.opening_cash,
      totalSales: audit.total_sales,
      cashSales: audit.cash_sales,
      creditSales: audit.credit_sales,
      purchases: audit.purchase_amount,
      expenses: audit.expenses,
      expectedClosingCash: audit.expected_closing_cash,
      actualPhysicalCash: audit.actual_physical_cash,
      cashDifference: audit.cash_difference,
      explanation: audit.difference_explanation,
      nextBusinessDate
    };

    // 1. Mark Day Closings
    const closeRes = db.run(`
      INSERT INTO day_closings (
        audit_id, business_date, closing_timestamp, closed_by, opening_cash,
        closing_cash, carried_forward_cash, next_business_date, status, report_snapshot_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'LOCKED', ?)
    `, [
      audit.id, audit.business_date, closingTime, closedBy, audit.opening_cash,
      closingCash, closingCash, nextBusinessDate, JSON.stringify(snapshot)
    ]);

    // 2. Lock Daily Audit
    db.run(`
      UPDATE daily_audits SET
        is_closed = 1, closed_at = ?, closed_by = ?, audit_status = 'CLOSED', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [closingTime, closedBy, audit.id]);

    // 3. Lock all Sales Invoices & Purchases for this day against ordinary editing
    db.run('UPDATE sales_invoices SET is_closed_day = 1 WHERE invoice_date = ?', [audit.business_date]);
    db.run('UPDATE purchase_invoices SET is_closed_day = 1 WHERE invoice_date = ?', [audit.business_date]);
    db.run('UPDATE vouchers SET is_closed_day = 1 WHERE voucher_date = ?', [audit.business_date]);
    db.run('UPDATE journal_entries SET is_closed_day = 1 WHERE entry_date = ?', [audit.business_date]);

    // 4. Automatically Initialize Next Business Day with Carried Forward Opening Cash
    db.run(`
      INSERT INTO daily_audits (business_date, opening_cash, expected_closing_cash, is_closed, audit_status)
      VALUES (?, ?, ?, 0, 'DRAFT')
    `, [nextBusinessDate, closingCash, closingCash]);
    const nextAudit = db.get('SELECT id FROM daily_audits WHERE business_date = ?', [nextBusinessDate]);
    if (nextAudit) {
      db.run('INSERT INTO cash_denominations (audit_id) VALUES (?)', [nextAudit.id]);
    }

    return {
      success: true,
      closedDate: audit.business_date,
      nextBusinessDate,
      closingCash,
      snapshot
    };
  });
}

// List historical day closings
function getHistoricalClosings() {
  return db.all('SELECT * FROM day_closings ORDER BY business_date DESC LIMIT 30');
}

module.exports = {
  getActiveBusinessDate,
  getDailyAudit,
  saveCashDenominations,
  completeAuditAndCloseDay,
  getHistoricalClosings
};
