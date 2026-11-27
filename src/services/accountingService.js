// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Double-Entry Accounting Engine, Books, Trial Balance, P&L, Balance Sheet
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// Get Chart of Accounts with calculated balances
function getChartOfAccounts() {
  const accounts = db.all('SELECT * FROM chart_of_accounts ORDER BY account_code ASC');

  // Calculate live balance for each account from journal items
  return accounts.map(acc => {
    const totals = db.get(`
      SELECT 
        COALESCE(SUM(debit_amount), 0) as total_debit,
        COALESCE(SUM(credit_amount), 0) as total_credit
      FROM journal_items
      WHERE account_id = ?
    `, [acc.id]);

    let netBalance = acc.opening_balance;
    if (acc.balance_type === 'DEBIT') {
      netBalance += (totals.total_debit - totals.total_credit);
    } else {
      netBalance += (totals.total_credit - totals.total_debit);
    }

    return {
      ...acc,
      total_debit: totals.total_debit,
      total_credit: totals.total_credit,
      current_balance: Math.round(netBalance * 100) / 100
    };
  });
}

// Cash Book (All Cash Receipts and Payments)
function getCashBook(startDate, endDate) {
  const cashAccId = 1; // 1010 = Cash in Hand
  let query = `
    SELECT 
      j.entry_date as date,
      j.entry_number as voucher_no,
      j.voucher_type,
      j.narration,
      ji.debit_amount as cash_in,
      ji.credit_amount as cash_out
    FROM journal_items ji
    JOIN journal_entries j ON ji.journal_id = j.id
    WHERE ji.account_id = ?
  `;
  const params = [cashAccId];

  if (startDate) { query += ' AND j.entry_date >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND j.entry_date <= ?'; params.push(endDate); }
  query += ' ORDER BY j.entry_date ASC, j.id ASC';

  const rows = db.all(query, params);
  let running = 0;
  return rows.map(r => {
    running += (r.cash_in - r.cash_out);
    return {
      ...r,
      running_balance: Math.round(running * 100) / 100
    };
  });
}

// Bank Book (All Bank/UPI Transactions)
function getBankBook(startDate, endDate) {
  const bankAccId = 2; // 1020 = Bank Account
  let query = `
    SELECT 
      j.entry_date as date,
      j.entry_number as voucher_no,
      j.voucher_type,
      j.narration,
      ji.debit_amount as deposit_in,
      ji.credit_amount as withdrawal_out
    FROM journal_items ji
    JOIN journal_entries j ON ji.journal_id = j.id
    WHERE ji.account_id = ?
  `;
  const params = [bankAccId];

  if (startDate) { query += ' AND j.entry_date >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND j.entry_date <= ?'; params.push(endDate); }
  query += ' ORDER BY j.entry_date ASC, j.id ASC';

  const rows = db.all(query, params);
  let running = 0;
  return rows.map(r => {
    running += (r.deposit_in - r.withdrawal_out);
    return {
      ...r,
      running_balance: Math.round(running * 100) / 100
    };
  });
}

// Day Book (All Financial Activities of a specific date)
function getDayBook(date) {
  const targetDate = date || new Date().toISOString().split('T')[0];
  const entries = db.all(`
    SELECT 
      j.id, j.entry_number, j.entry_date, j.voucher_type, j.reference_no, j.narration
    FROM journal_entries j
    WHERE j.entry_date = ?
    ORDER BY j.id ASC
  `, [targetDate]);

  return entries.map(entry => {
    const items = db.all(`
      SELECT ji.*, ca.account_code, ca.account_name
      FROM journal_items ji
      JOIN chart_of_accounts ca ON ji.account_id = ca.id
      WHERE ji.journal_id = ?
    `, [entry.id]);
    return {
      ...entry,
      items
    };
  });
}

// Record Contra Voucher (Cash Deposit or Withdrawal)
function recordContraVoucher(data) {
  const { contraType, amount, date = new Date().toISOString().split('T')[0], narration, userId } = data;
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) throw new Error('Valid amount required');

  return db.transaction(() => {
    const voucherNo = `CON-${Date.now().toString().slice(-6)}`;
    const fromAcc = contraType === 'DEPOSIT' ? 1 : 2; // DEPOSIT: from Cash to Bank
    const toAcc = contraType === 'DEPOSIT' ? 2 : 1;   // WITHDRAWAL: from Bank to Cash

    db.run(`
      INSERT INTO vouchers (voucher_no, voucher_type, voucher_date, from_account_id, to_account_id, amount, payment_mode, narration, created_by)
      VALUES (?, 'CONTRA', ?, ?, ?, ?, 'BANK', ?, ?)
    `, [voucherNo, date, fromAcc, toAcc, numAmount, narration || `Contra: ${contraType}`, userId]);

    const jRes = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'CONTRA', ?, ?)
    `, [`JRN-${voucherNo}`, date, voucherNo, narration || `Contra transfer ${contraType}`]);
    const jId = jRes.lastInsertRowid;

    // Dr. Destination
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, ?, 0, ?)', [
      jId, toAcc, numAmount, `Contra ${contraType}`
    ]);
    // Cr. Source
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, 0, ?, ?)', [
      jId, fromAcc, numAmount, `Contra ${contraType}`
    ]);

    return { success: true, voucherNo };
  });
}

// Record Expense Voucher
function recordExpenseVoucher(data) {
  const { expenseAccountId, paymentMode = 'CASH', amount, date = new Date().toISOString().split('T')[0], narration, payeeName, userId } = data;
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) throw new Error('Valid amount required');

  return db.transaction(() => {
    const voucherNo = `EXP-${Date.now().toString().slice(-6)}`;
    const fromAcc = paymentMode === 'CASH' ? 1 : 2;
    const toAcc = parseInt(expenseAccountId, 10);

    db.run(`
      INSERT INTO vouchers (voucher_no, voucher_type, voucher_date, from_account_id, to_account_id, amount, payment_mode, party_type, party_name, narration, created_by)
      VALUES (?, 'EXPENSE', ?, ?, ?, ?, ?, 'OTHER', ?, ?, ?)
    `, [voucherNo, date, fromAcc, toAcc, numAmount, paymentMode, payeeName, narration || 'Shop Expense', userId]);

    const jRes = db.run(`
      INSERT INTO journal_entries (entry_number, entry_date, voucher_type, reference_no, narration)
      VALUES (?, ?, 'PAYMENT', ?, ?)
    `, [`JRN-${voucherNo}`, date, voucherNo, narration || `Expense: ${payeeName || 'Shop Expense'}`]);
    const jId = jRes.lastInsertRowid;

    // Dr. Expense Account
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, ?, 0, ?)', [
      jId, toAcc, numAmount, narration || 'Shop Expense'
    ]);
    // Cr. Cash/Bank
    db.run('INSERT INTO journal_items (journal_id, account_id, debit_amount, credit_amount, particulars) VALUES (?, ?, 0, ?, ?)', [
      jId, fromAcc, numAmount, `Paid via ${paymentMode}`
    ]);

    return { success: true, voucherNo };
  });
}

// Trial Balance (Must satisfy Total Debit == Total Credit)
function getTrialBalance() {
  const accounts = getChartOfAccounts();
  let totalDebit = 0;
  let totalCredit = 0;

  const rows = accounts.map(acc => {
    let debit = 0;
    let credit = 0;

    if (acc.balance_type === 'DEBIT') {
      if (acc.current_balance >= 0) {
        debit = acc.current_balance;
      } else {
        credit = Math.abs(acc.current_balance);
      }
    } else {
      if (acc.current_balance >= 0) {
        credit = acc.current_balance;
      } else {
        debit = Math.abs(acc.current_balance);
      }
    }

    totalDebit += debit;
    totalCredit += credit;

    return {
      code: acc.account_code,
      name: acc.account_name,
      group: acc.account_group,
      debit: Math.round(debit * 100) / 100,
      credit: Math.round(credit * 100) / 100
    };
  });

  return {
    rows,
    totalDebit: Math.round(totalDebit * 100) / 100,
    totalCredit: Math.round(totalCredit * 100) / 100,
    isBalanced: Math.abs(totalDebit - totalCredit) < 0.05
  };
}

// Profit & Loss Statement
function getProfitAndLoss(startDate, endDate) {
  // Income accounts
  const salesRev = db.get(`
    SELECT COALESCE(SUM(credit_amount - debit_amount), 0) as total 
    FROM journal_items WHERE account_id = 15
  `).total;

  const otherIncome = db.get(`
    SELECT COALESCE(SUM(credit_amount - debit_amount), 0) as total 
    FROM journal_items WHERE account_id IN (16, 17)
  `).total;

  // Expense accounts
  const purchases = db.get(`
    SELECT COALESCE(SUM(debit_amount - credit_amount), 0) as total 
    FROM journal_items WHERE account_id = 18
  `).total;

  // Operating Expenses
  const operatingExpenses = db.all(`
    SELECT ca.account_name, COALESCE(SUM(ji.debit_amount - ji.credit_amount), 0) as amount
    FROM chart_of_accounts ca
    LEFT JOIN journal_items ji ON ca.id = ji.account_id
    WHERE ca.account_group = 'EXPENSES' AND ca.id != 18
    GROUP BY ca.id
  `);

  let totalOperatingExp = 0;
  for (const op of operatingExpenses) {
    totalOperatingExp += op.amount;
  }

  const grossProfit = salesRev - purchases;
  const netProfit = grossProfit + otherIncome - totalOperatingExp;

  return {
    salesRevenue: Math.round(salesRev * 100) / 100,
    otherIncome: Math.round(otherIncome * 100) / 100,
    totalIncome: Math.round((salesRev + otherIncome) * 100) / 100,
    purchases: Math.round(purchases * 100) / 100,
    grossProfit: Math.round(grossProfit * 100) / 100,
    operatingExpenses,
    totalOperatingExpenses: Math.round(totalOperatingExp * 100) / 100,
    netProfit: Math.round(netProfit * 100) / 100
  };
}

// Balance Sheet (Assets, Liabilities, Equity)
function getBalanceSheet() {
  const accounts = getChartOfAccounts();
  const assets = [];
  const liabilities = [];
  const equity = [];

  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;

  for (const acc of accounts) {
    if (acc.account_group === 'ASSETS') {
      assets.push(acc);
      totalAssets += acc.current_balance;
    } else if (acc.account_group === 'LIABILITIES') {
      liabilities.push(acc);
      totalLiabilities += acc.current_balance;
    } else if (acc.account_group === 'EQUITY') {
      equity.push(acc);
      totalEquity += acc.current_balance;
    }
  }

  // Include current year net profit in equity
  const pnl = getProfitAndLoss();
  const currentNetProfit = pnl.netProfit;
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity + currentNetProfit;

  return {
    assets,
    liabilities,
    equity,
    currentNetProfit,
    totalAssets: Math.round(totalAssets * 100) / 100,
    totalLiabilities: Math.round(totalLiabilities * 100) / 100,
    totalEquity: Math.round(totalEquity * 100) / 100,
    totalLiabilitiesAndEquity: Math.round(totalLiabilitiesAndEquity * 100) / 100,
    isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) < 1.0
  };
}

module.exports = {
  getChartOfAccounts,
  getCashBook,
  getBankBook,
  getDayBook,
  recordContraVoucher,
  recordExpenseVoucher,
  getTrialBalance,
  getProfitAndLoss,
  getBalanceSheet
};
