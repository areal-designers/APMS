// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Dedicated Expiry Tracker & Notification Engine
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// Calculate days remaining until expiry
function calculateDaysRemaining(expiryDateStr) {
  if (!expiryDateStr) return 9999;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let expDate;
  if (expiryDateStr.length === 7) { // YYYY-MM
    const [year, month] = expiryDateStr.split('-').map(Number);
    // End of that month
    expDate = new Date(year, month, 0);
  } else {
    expDate = new Date(expiryDateStr);
  }

  const diffTime = expDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Get Expiry Status and Visual Color
function getExpiryStatus(remainingDays) {
  if (remainingDays <= 0) {
    return {
      status: 'EXPIRED',
      label: 'Expired',
      severity: 'RED',
      color: '#D32F2F',
      badgeClass: 'danger'
    };
  } else if (remainingDays <= 30) {
    return {
      status: 'WITHIN_1_MONTH',
      label: 'Expiring within 1 Month',
      severity: 'ORANGE',
      color: '#E65100',
      badgeClass: 'warning'
    };
  } else if (remainingDays <= 60) {
    return {
      status: 'WITHIN_2_MONTHS',
      label: 'Expiring within 2 Months',
      severity: 'YELLOW',
      color: '#F57F17',
      badgeClass: 'yellow'
    };
  } else if (remainingDays <= 90) {
    return {
      status: 'WITHIN_3_MONTHS',
      label: 'Expiring within 3 Months',
      severity: 'NEUTRAL',
      color: '#0288D1',
      badgeClass: 'neutral'
    };
  } else {
    return {
      status: 'HEALTHY',
      label: 'Healthy Stock',
      severity: 'GREEN',
      color: '#2E7D32',
      badgeClass: 'success'
    };
  }
}

// Get all products / batches with expiry tracking info
function getExpiryTrackerData(filter = 'ALL') {
  // Query both from batches table and products directly
  const rows = db.all(`
    SELECT 
      b.id as batch_id,
      b.batch_number,
      b.expiry_date,
      b.manufacturing_date,
      b.quantity,
      b.purchase_rate,
      b.mrp,
      COALESCE(b.supplier_name, s.name, m.supplier, 'N/A') as supplier_info,
      m.id as product_id,
      m.product_name,
      COALESCE(m.brand_name, '') as brand_name,
      COALESCE(m.molecules, '') as molecules,
      m.category,
      m.rack,
      m.shelf
    FROM batches b
    JOIN medicines m ON b.medicine_id = m.id
    LEFT JOIN suppliers s ON b.supplier_id = s.id
    WHERE b.quantity > 0 AND m.is_active = 1
    ORDER BY b.expiry_date ASC
  `);

  const processed = rows.map(row => {
    const remainingDays = calculateDaysRemaining(row.expiry_date);
    const statusInfo = getExpiryStatus(remainingDays);
    return {
      ...row,
      remainingDays,
      ...statusInfo
    };
  });

  // Filter options:
  // 'EXPIRED', '1_MONTH', '2_MONTHS', '3_MONTHS', 'ALL_WARNINGS', 'ALL'
  let filtered = processed;
  if (filter === 'EXPIRED') {
    filtered = processed.filter(r => r.remainingDays <= 0);
  } else if (filter === '1_MONTH' || filter === '1M') {
    filtered = processed.filter(r => r.remainingDays > 0 && r.remainingDays <= 30);
  } else if (filter === '2_MONTHS' || filter === '2M') {
    filtered = processed.filter(r => r.remainingDays > 30 && r.remainingDays <= 60);
  } else if (filter === '3_MONTHS' || filter === '3M') {
    filtered = processed.filter(r => r.remainingDays > 60 && r.remainingDays <= 90);
  } else if (filter === 'ALL_WARNINGS' || filter === 'URGENT') {
    filtered = processed.filter(r => r.remainingDays <= 30);
  }

  // Summary counts
  const expiredCount = processed.filter(r => r.remainingDays <= 0).length;
  const oneMonthCount = processed.filter(r => r.remainingDays > 0 && r.remainingDays <= 30).length;
  const twoMonthCount = processed.filter(r => r.remainingDays > 30 && r.remainingDays <= 60).length;
  const threeMonthCount = processed.filter(r => r.remainingDays > 60 && r.remainingDays <= 90).length;

  const summary = {
    totalMonitored: processed.length,
    expiredCount,
    within1MonthCount: oneMonthCount,
    oneMonthCount,
    within2MonthsCount: twoMonthCount,
    twoMonthCount,
    within3MonthsCount: threeMonthCount,
    threeMonthCount,
    totalWarningsCount: expiredCount + oneMonthCount + twoMonthCount + threeMonthCount
  };

  return {
    items: filtered,
    summary
  };
}

// Generate & Sync Non-Duplicate Notifications
function checkAndGenerateExpiryNotifications() {
  const { items } = getExpiryTrackerData('ALL_WARNINGS');
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  let newCount = 0;

  for (const item of items) {
    let warningPeriod = '';
    if (item.remainingDays <= 0) warningPeriod = 'EXPIRED';
    else if (item.remainingDays <= 30) warningPeriod = '1M';
    else if (item.remainingDays <= 60) warningPeriod = '2M';
    else if (item.remainingDays <= 90) warningPeriod = '3M';

    // Unique reference key per product, batch, warning level, and month
    const refKey = `EXP_${item.product_id}_${item.batch_id}_${warningPeriod}_${currentMonthKey}`;

    const existing = db.get('SELECT id FROM notifications WHERE reference_key = ?', [refKey]);
    if (!existing) {
      let title = '';
      let message = '';
      if (item.remainingDays <= 0) {
        title = `CRITICAL: ${item.product_name} Expired!`;
        message = `Alert! ${item.product_name} (Batch: ${item.batch_number}) has EXPIRED on ${item.expiry_date}. Immediate quarantine required.`;
      } else {
        const monthsText = item.remainingDays <= 30 ? '1 month' : (item.remainingDays <= 60 ? '2 months' : '3 months');
        title = `Expiry Warning: ${item.product_name}`;
        message = `Warning! ${item.product_name} (Batch: ${item.batch_number}, Stock: ${item.quantity}) is approaching its expiry date in ${monthsText} (${item.remainingDays} days remaining, Exp: ${item.expiry_date}).`;
      }

      db.run(`
        INSERT INTO notifications (type, reference_id, reference_key, title, message, severity, is_acknowledged)
        VALUES ('EXPIRY_WARNING', ?, ?, ?, ?, ?, 0)
      `, [item.batch_id, refKey, title, message, item.severity]);
      newCount++;
    }
  }

  // Fetch active unacknowledged notifications
  const notifs = db.all(`
    SELECT * FROM notifications 
    WHERE is_acknowledged = 0 
    ORDER BY 
      CASE severity 
        WHEN 'RED' THEN 1 
        WHEN 'ORANGE' THEN 2 
        WHEN 'YELLOW' THEN 3 
        ELSE 4 
      END, 
      id DESC
    LIMIT 20
  `);

  return {
    success: true,
    newCount,
    count: notifs.length,
    notifications: notifs
  };
}

function acknowledgeNotification(notificationId) {
  db.run('UPDATE notifications SET is_acknowledged = 1, acknowledged_at = CURRENT_TIMESTAMP WHERE id = ?', [notificationId]);
  return { success: true };
}

function acknowledgeAllNotifications() {
  const res = db.run('UPDATE notifications SET is_acknowledged = 1, acknowledged_at = CURRENT_TIMESTAMP WHERE is_acknowledged = 0');
  return { success: true, acknowledgedCount: res.changes || 1 };
}

module.exports = {
  calculateDaysRemaining,
  getExpiryStatus,
  getExpiryTrackerData,
  checkAndGenerateExpiryNotifications,
  acknowledgeNotification,
  acknowledgeAllNotifications
};
