// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Customer Pending Payments (Udhar Khata), Ledger & Monthly WhatsApp Statement
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');
const { getLogoDataUri } = require('./logoService');

function generatePendingNo() {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `PND-${ym}-`;
  const lastRow = db.get("SELECT pending_no FROM customer_pendings WHERE pending_no LIKE ? ORDER BY id DESC LIMIT 1", [`${prefix}%`]);
  let seq = 1;
  if (lastRow && lastRow.pending_no) {
    const parts = lastRow.pending_no.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function generatePaymentNo() {
  const ts = Date.now().toString().slice(-6);
  return `PAY-PND-${ts}`;
}

// 1. Customer Registration & Search
function registerCustomer(data) {
  const { name, phone, address, notes, creditLimit = 10000 } = data;
  if (!name || !name.trim()) throw new Error('Customer Name is required');

  const cleanName = name.trim();
  const cleanPhone = phone ? phone.trim() : null;

  // Generate unique customer code
  const code = `CUST-${Date.now().toString().slice(-5)}`;

  const res = db.run(`
    INSERT INTO customers (customer_code, name, phone, address, notes, credit_limit, opening_balance, current_balance)
    VALUES (?, ?, ?, ?, ?, ?, 0, 0)
  `, [code, cleanName, cleanPhone, address ? address.trim() : null, notes ? notes.trim() : null, creditLimit]);

  return { success: true, customerId: res.lastInsertRowid, customerCode: code };
}

function searchCustomers(query = '') {
  if (query && query.trim()) {
    const term = `%${query.trim().toLowerCase()}%`;
    return db.all(`
      SELECT c.*,
        COALESCE((SELECT SUM(pending_amount) FROM customer_pendings WHERE customer_id = c.id AND status != 'PAID'), 0) as total_pending_amount,
        (SELECT COUNT(*) FROM customer_pendings WHERE customer_id = c.id AND status != 'PAID') as pending_count
      FROM customers c
      WHERE LOWER(c.name) LIKE ? OR c.phone LIKE ? OR LOWER(COALESCE(c.customer_code, '')) LIKE ?
      ORDER BY c.name ASC
    `, [term, term, term]);
  }
  return db.all(`
    SELECT c.*,
      COALESCE((SELECT SUM(pending_amount) FROM customer_pendings WHERE customer_id = c.id AND status != 'PAID'), 0) as total_pending_amount,
      (SELECT COUNT(*) FROM customer_pendings WHERE customer_id = c.id AND status != 'PAID') as pending_count
    FROM customers c
    ORDER BY c.name ASC
  `);
}

function getCustomerDetails(customerId) {
  const customer = db.get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) return null;

  customer.pending_balance = customer.current_balance;

  const pendings = db.all(`
    SELECT * FROM customer_pendings 
    WHERE customer_id = ? 
    ORDER BY transaction_date DESC, transaction_time DESC
  `, [customerId]);

  const detailedPendings = pendings.map(p => {
    const items = db.all('SELECT * FROM customer_pending_items WHERE pending_id = ?', [p.id]);
    return {
      ...p,
      transaction_number: p.pending_no,
      pending_balance: p.pending_amount,
      items
    };
  });

  const payments = db.all(`
    SELECT * FROM customer_pending_payments 
    WHERE customer_id = ? 
    ORDER BY payment_date DESC, payment_time DESC
  `, [customerId]);

  const detailedPayments = payments.map(pay => ({
    ...pay,
    receipt_number: pay.payment_no,
    amount: pay.amount_paid,
    payment_method: pay.payment_mode
  }));

  return {
    customer,
    pendings: detailedPendings,
    transactions: detailedPendings,
    payments: detailedPayments
  };
}

// 2. Add New Pending Transaction
function createPendingTransaction(data) {
  const {
    customerId,
    transactionDate = new Date().toISOString().split('T')[0],
    transactionTime = new Date().toLocaleTimeString('en-US', { hour12: false }),
    initialPaidAmount = 0.0,
    notes = '',
    userId = null,
    items = [] // array of { productId, productName, batchNumber, quantity, unitPrice }
  } = data;

  if (!customerId) throw new Error('Customer must be selected');
  if (!items || items.length === 0) throw new Error('Transaction must contain at least one product');

  const customer = db.get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) throw new Error('Selected customer does not exist');

  return db.transaction(() => {
    const pendingNo = generatePendingNo();

    let totalAmount = 0;
    const processedItems = [];
    const productNames = [];

    for (const it of items) {
      const qty = parseInt(it.quantity || 1, 10);
      const price = parseFloat(it.unitPrice || 0);
      const lineTotal = Math.round(qty * price * 100) / 100;
      totalAmount += lineTotal;

      processedItems.push({
        productId: it.productId || null,
        productName: it.productName.trim(),
        batchNumber: it.batchNumber ? it.batchNumber.trim() : null,
        quantity: qty,
        unitPrice: price,
        totalPrice: lineTotal
      });

      productNames.push(`${it.productName} (${qty})`);

      // Deduct stock from medicines & batches table if product matched
      if (it.productId) {
        db.run('UPDATE medicines SET quantity = MAX(0, quantity - ?) WHERE id = ?', [qty, it.productId]);
        if (it.batchNumber) {
          db.run('UPDATE batches SET quantity = MAX(0, quantity - ?) WHERE medicine_id = ? AND batch_number = ?', [qty, it.productId, it.batchNumber.trim()]);
        }
      }
    }

    const paid = parseFloat(initialPaidAmount || 0);
    const pendingAmount = Math.max(0, Math.round((totalAmount - paid) * 100) / 100);
    const status = pendingAmount === 0 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'PENDING');
    const productsSummary = productNames.join(', ');

    // 1. Insert into customer_pendings
    const pendingRes = db.run(`
      INSERT INTO customer_pendings (
        pending_no, customer_id, customer_name, customer_phone, transaction_date,
        transaction_time, products_summary, total_amount, paid_amount, pending_amount,
        status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      pendingNo, customer.id, customer.name, customer.phone, transactionDate,
      transactionTime, productsSummary, totalAmount, paid, pendingAmount,
      status, notes, userId
    ]);

    const pendingId = pendingRes.lastInsertRowid;

    // 2. Insert items
    for (const it of processedItems) {
      db.run(`
        INSERT INTO customer_pending_items (
          pending_id, product_id, product_name, batch_number, quantity, unit_price, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        pendingId, it.productId, it.productName, it.batchNumber, it.quantity, it.unitPrice, it.totalPrice
      ]);
    }

    // 3. Record initial payment if paid > 0
    if (paid > 0) {
      const payNo = generatePaymentNo();
      db.run(`
        INSERT INTO customer_pending_payments (
          payment_no, pending_id, customer_id, payment_date, payment_time, amount_paid, payment_mode, notes
        ) VALUES (?, ?, ?, ?, ?, ?, 'CASH', 'Initial spot payment')
      `, [payNo, pendingId, customer.id, transactionDate, transactionTime, paid]);
    }

    // 4. Update customer outstanding balance
    db.run('UPDATE customers SET current_balance = current_balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
      pendingAmount, customer.id
    ]);

    return {
      success: true,
      pendingId,
      pendingNo,
      totalAmount,
      paidAmount: paid,
      pendingAmount,
      pendingBalance: pendingAmount,
      status
    };
  });
}

// 3. Record Payment for Pending Transaction
function recordPendingPayment(data) {
  let {
    pendingId,
    customerId,
    amount,
    paymentMode = 'CASH',
    paymentMethod,
    paymentDate = new Date().toISOString().split('T')[0],
    paymentTime = new Date().toLocaleTimeString('en-US', { hour12: false }),
    notes = ''
  } = data;

  const mode = paymentMethod || paymentMode || 'CASH';

  let pending = null;
  if (pendingId) {
    pending = db.get('SELECT * FROM customer_pendings WHERE id = ?', [pendingId]);
  } else if (customerId) {
    pending = db.get('SELECT * FROM customer_pendings WHERE customer_id = ? AND pending_amount > 0 ORDER BY transaction_date ASC, transaction_time ASC LIMIT 1', [customerId]);
  }

  if (!pending) throw new Error('Pending transaction record not found');
  if (pending.status === 'PAID') throw new Error('This transaction is already fully paid');

  const payAmt = parseFloat(amount);
  if (isNaN(payAmt) || payAmt <= 0) throw new Error('Valid payment amount is required');

  return db.transaction(() => {
    const paymentNo = generatePaymentNo();
    const actualPay = Math.min(payAmt, pending.pending_amount);
    const newPaidTotal = pending.paid_amount + actualPay;
    const newPendingAmt = Math.round((pending.total_amount - newPaidTotal) * 100) / 100;
    const newStatus = newPendingAmt <= 0 ? 'PAID' : 'PARTIAL';

    // 1. Insert Payment Record
    db.run(`
      INSERT INTO customer_pending_payments (
        payment_no, pending_id, customer_id, payment_date, payment_time, amount_paid, payment_mode, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      paymentNo, pending.id, pending.customer_id, paymentDate, paymentTime, actualPay, mode, notes
    ]);

    // 2. Update Pending Record
    db.run(`
      UPDATE customer_pendings SET
        paid_amount = ?, pending_amount = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [newPaidTotal, newPendingAmt, newStatus, pending.id]);

    // 3. Reduce Customer Total Outstanding Balance
    db.run('UPDATE customers SET current_balance = MAX(0, current_balance - ?), updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
      actualPay, pending.customer_id
    ]);

    const updatedCust = db.get('SELECT current_balance FROM customers WHERE id = ?', [pending.customer_id]);
    const newPendingBalance = updatedCust ? updatedCust.current_balance : newPendingAmt;

    return {
      success: true,
      paymentNo,
      amountPaid: actualPay,
      newPendingBalance,
      remainingPending: newPendingAmt,
      status: newStatus
    };
  });
}

// 4. Customer Monthly Report & WhatsApp Link Generator
function getCustomerMonthlyReport(customerId, yearMonth) {
  const customer = db.get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) throw new Error('Customer not found');

  const targetYM = yearMonth || new Date().toISOString().slice(0, 7); // e.g. "2026-11"

  const transactions = db.all(`
    SELECT * FROM customer_pendings 
    WHERE customer_id = ? AND strftime('%Y-%m', transaction_date) = ?
    ORDER BY transaction_date ASC, transaction_time ASC
  `, [customerId, targetYM]);

  // Items for each transaction
  const detailedTransactions = transactions.map(tx => {
    const items = db.all('SELECT * FROM customer_pending_items WHERE pending_id = ?', [tx.id]);
    return {
      ...tx,
      items
    };
  });

  const payments = db.all(`
    SELECT * FROM customer_pending_payments 
    WHERE customer_id = ? AND strftime('%Y-%m', payment_date) = ?
    ORDER BY payment_date ASC, payment_time ASC
  `, [customerId, targetYM]);

  let totalPurchases = 0;
  let totalPendingInMonth = 0;
  for (const t of transactions) {
    totalPurchases += t.total_amount;
    totalPendingInMonth += t.pending_amount;
  }

  let totalPaidInMonth = 0;
  for (const p of payments) {
    totalPaidInMonth += p.amount_paid;
  }

  const business = db.get('SELECT business_name, mobile, address, gstin FROM business_profile LIMIT 1');
  const pharmacyName = business ? business.business_name : 'AREAL PHARMACY';

  // Format WhatsApp Message
  const [year, month] = targetYM.split('-');
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthLabel = `${monthNames[parseInt(month, 10) - 1]} ${year}`;

  let waText = `*STATEMENT OF ACCOUNT - ${pharmacyName.toUpperCase()}*\n`;
  waText += `Month: ${monthLabel}\n`;
  waText += `Customer: ${customer.name}\n`;
  if (customer.phone) waText += `Phone: ${customer.phone}\n`;
  waText += `--------------------------------\n`;
  waText += `*Pending Purchases Summary:*\n`;

  if (transactions.length === 0) {
    waText += `No pending purchases recorded for ${monthLabel}.\n`;
  } else {
    transactions.forEach((tx, idx) => {
      waText += `${idx + 1}. ${tx.transaction_date} (${tx.transaction_time})\n`;
      waText += `   Items: ${tx.products_summary || 'Products'}\n`;
      waText += `   Total: Rs.${tx.total_amount.toFixed(2)} | Due: Rs.${tx.pending_amount.toFixed(2)}\n`;
    });
  }

  waText += `--------------------------------\n`;
  waText += `Total Purchases: Rs.${totalPurchases.toFixed(2)}\n`;
  waText += `Payments Received: Rs.${totalPaidInMonth.toFixed(2)}\n`;
  waText += `*TOTAL CURRENT OUTSTANDING: Rs.${customer.current_balance.toFixed(2)}*\n`;
  waText += `--------------------------------\n`;
  waText += `Thank you for choosing ${pharmacyName}!\n`;
  waText += `Support: arealdesigners.2013@gmail.com`;

  // WhatsApp share URL
  const cleanPhone = customer.phone ? customer.phone.replace(/[^0-9]/g, '') : '';
  const waUrl = cleanPhone.length >= 10
    ? `https://wa.me/91${cleanPhone.slice(-10)}?text=${encodeURIComponent(waText)}`
    : `https://wa.me/?text=${encodeURIComponent(waText)}`;

  return {
    customer,
    reportingMonth: targetYM,
    period: monthLabel,
    monthLabel,
    transactions: detailedTransactions,
    payments,
    totalCredit: totalPurchases,
    totalPurchases,
    totalPaid: totalPaidInMonth,
    totalPaidInMonth,
    currentPendingBalance: customer.current_balance,
    currentOutstanding: customer.current_balance,
    pharmacy: business,
    pharmacyName: business ? business.business_name : 'AREAL PHARMACY',
    pharmacyAddress: business ? business.address : '',
    pharmacyPhone: business ? business.mobile : '',
    whatsAppText: waText,
    whatsAppUrl: waUrl,
    whatsAppShareUrl: waUrl,
    logoDataUri: getLogoDataUri()
  };
}

module.exports = {
  registerCustomer,
  searchCustomers,
  getCustomerDetails,
  createPendingTransaction,
  recordPendingPayment,
  getCustomerMonthlyReport
};
