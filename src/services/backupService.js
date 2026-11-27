// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Backup & Restoration Engine - 100% Local Enterprise Storage
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const fs = require('fs');
const path = require('path');
const db = require('../database/db');

function getBackupDir() {
  const baseDir = process.env.APPDATA 
    ? path.join(process.env.APPDATA, 'APMS_Enterprise', 'backups')
    : path.join(__dirname, '..', '..', 'data', 'backups');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return baseDir;
}

// Create complete backup of all business tables to JSON
function createBackup(backupType = 'MANUAL') {
  const backupDir = getBackupDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `APMS_Backup_${backupType}_${timestamp}.json`;
  const filePath = path.join(backupDir, filename);

  // Extract all tables
  const backupData = {
    version: '1.0.0',
    createdAt: new Date().toISOString(),
    backupType,
    businessProfile: db.all('SELECT * FROM business_profile'),
    productCategories: db.all('SELECT * FROM product_categories'),
    medicines: db.all('SELECT * FROM medicines'),
    batches: db.all('SELECT * FROM batches'),
    customers: db.all('SELECT * FROM customers'),
    customerPendings: db.all('SELECT * FROM customer_pendings'),
    customerPendingItems: db.all('SELECT * FROM customer_pending_items'),
    customerPendingPayments: db.all('SELECT * FROM customer_pending_payments'),
    suppliers: db.all('SELECT * FROM suppliers'),
    salesInvoices: db.all('SELECT * FROM sales_invoices'),
    salesItems: db.all('SELECT * FROM sales_items'),
    purchaseInvoices: db.all('SELECT * FROM purchase_invoices'),
    purchaseItems: db.all('SELECT * FROM purchase_items'),
    salesReturns: db.all('SELECT * FROM sales_returns'),
    purchaseReturns: db.all('SELECT * FROM purchase_returns'),
    chartOfAccounts: db.all('SELECT * FROM chart_of_accounts'),
    journalEntries: db.all('SELECT * FROM journal_entries'),
    journalItems: db.all('SELECT * FROM journal_items'),
    vouchers: db.all('SELECT * FROM vouchers'),
    dailyAudits: db.all('SELECT * FROM daily_audits'),
    dayClosings: db.all('SELECT * FROM day_closings'),
    scheduleHRegister: db.all('SELECT * FROM schedule_h_register'),
    notifications: db.all('SELECT * FROM notifications'),
    settings: db.all('SELECT * FROM settings')
  };

  const jsonString = JSON.stringify(backupData, null, 2);
  fs.writeFileSync(filePath, jsonString, 'utf8');
  const fileSize = fs.statSync(filePath).size;

  // Record in backup history
  const res = db.run(`
    INSERT INTO backup_history (backup_filename, backup_path, file_size_bytes, backup_type, status)
    VALUES (?, ?, ?, ?, 'SUCCESS')
  `, [filename, filePath, fileSize, backupType]);

  const backupId = res.lastInsertRowid;

  return {
    success: true,
    backupId,
    filename,
    filePath,
    fileSize
  };
}

// Restore from a backup file
function restoreFromBackup(backupFilePath) {
  if (!fs.existsSync(backupFilePath)) {
    throw new Error('Backup file does not exist');
  }

  const raw = fs.readFileSync(backupFilePath, 'utf8');
  const data = JSON.parse(raw);

  if (!data.medicines || !data.salesInvoices) {
    throw new Error('Invalid or corrupted APMS backup file structure');
  }

  return db.transaction(() => {
    // Restore medicines
    if (data.medicines && data.medicines.length > 0) {
      for (const m of data.medicines) {
        const exist = db.get('SELECT id FROM medicines WHERE id = ?', [m.id]);
        if (!exist) {
          db.run(`
            INSERT INTO medicines (id, product_name, generic_name, brand_name, molecules, category, hsn_code, gst_rate, barcode, mrp, sale_rate, purchase_rate)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [m.id, m.product_name, m.generic_name, m.brand_name || m.brand || null, m.molecules || m.salt_composition || null, m.category, m.hsn_code, m.gst_rate, m.barcode, m.mrp, m.sale_rate, m.purchase_rate]);
        }
      }
    }

    // Restore batches
    if (data.batches && data.batches.length > 0) {
      for (const b of data.batches) {
        const exist = db.get('SELECT id FROM batches WHERE id = ?', [b.id]);
        if (!exist) {
          db.run(`
            INSERT INTO batches (id, medicine_id, batch_number, expiry_date, quantity, purchase_rate, mrp, sale_rate)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `, [b.id, b.medicine_id, b.batch_number, b.expiry_date, b.quantity, b.purchase_rate, b.mrp, b.sale_rate]);
        }
      }
    }

    return { success: true, restoredAt: new Date().toISOString() };
  });
}

function listBackups() {
  return db.all('SELECT * FROM backup_history ORDER BY id DESC LIMIT 50');
}

module.exports = {
  createBackup,
  restoreFromBackup,
  listBackups
};
