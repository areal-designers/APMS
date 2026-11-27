// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// 100% Local Excel (.xlsx) & SQLite Database Backup and Restore Engine
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const db = require('../database/db');
const { getExpiryTrackerData } = require('./expiryTrackerService');

function getBackupDir() {
  const baseDir = process.env.APPDATA 
    ? path.join(process.env.APPDATA, 'APMS_Enterprise', 'backups')
    : path.join(__dirname, '..', '..', 'data', 'backups');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return baseDir;
}

// 1. Export Complete Application Data into Multi-Sheet Excel Workbook (.xlsx)
function exportToExcelBackup(backupType = 'MANUAL') {
  const backupDir = getBackupDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `APMS_Backup_${timestamp}.xlsx`;
  const filePath = path.join(backupDir, filename);

  const workbook = XLSX.utils.book_new();

  // Sheet 1: Products
  const products = db.all(`
    SELECT 
      id AS [Product ID],
      product_name AS [Product Name],
      COALESCE(brand_name, '') AS [Brand Name],
      COALESCE(molecules, '') AS [Molecules],
      category AS [Category],
      batch_number AS [Batch Number],
      barcode AS [Barcode],
      COALESCE(purchase_price, purchase_rate, 0) AS [Purchase Price],
      COALESCE(selling_price, sale_rate, 0) AS [Selling Price],
      mrp AS [MRP],
      quantity AS [Quantity],
      rack AS [Rack],
      shelf AS [Shelf],
      supplier AS [Supplier],
      expiry_date AS [Expiry Date],
      description AS [Description],
      notes AS [Notes]
    FROM medicines
    WHERE is_active = 1
    ORDER BY product_name ASC
  `);
  const wsProducts = XLSX.utils.json_to_sheet(products);
  XLSX.utils.book_append_sheet(workbook, wsProducts, 'Products');

  // Sheet 2: Categories
  const categories = db.all(`
    SELECT id AS [Category ID], name AS [Category Name], description AS [Description]
    FROM product_categories
    ORDER BY name ASC
  `);
  const wsCategories = XLSX.utils.json_to_sheet(categories);
  XLSX.utils.book_append_sheet(workbook, wsCategories, 'Categories');

  // Sheet 3: Customers
  const customers = db.all(`
    SELECT 
      id AS [Customer ID],
      customer_code AS [Customer Code],
      name AS [Customer Name],
      phone AS [Phone Number],
      address AS [Address],
      notes AS [Notes],
      current_balance AS [Current Outstanding Balance],
      credit_limit AS [Credit Limit]
    FROM customers
    ORDER BY name ASC
  `);
  const wsCustomers = XLSX.utils.json_to_sheet(customers);
  XLSX.utils.book_append_sheet(workbook, wsCustomers, 'Customers');

  // Sheet 4: Pending Payments
  const pendings = db.all(`
    SELECT 
      pending_no AS [Pending No],
      customer_name AS [Customer Name],
      customer_phone AS [Customer Phone],
      transaction_date AS [Date],
      transaction_time AS [Time],
      products_summary AS [Products Taken],
      total_amount AS [Total Amount],
      paid_amount AS [Amount Paid],
      pending_amount AS [Pending Balance Due],
      status AS [Status],
      notes AS [Notes]
    FROM customer_pendings
    ORDER BY id DESC
  `);
  const wsPendings = XLSX.utils.json_to_sheet(pendings);
  XLSX.utils.book_append_sheet(workbook, wsPendings, 'Pending Payments');

  // Sheet 5: Transactions (Payment History)
  const transactions = db.all(`
    SELECT 
      payment_no AS [Payment No],
      p.pending_no AS [Pending Reference],
      c.name AS [Customer Name],
      payment_date AS [Date],
      payment_time AS [Time],
      amount_paid AS [Amount Paid],
      payment_mode AS [Payment Mode],
      cpp.notes AS [Notes]
    FROM customer_pending_payments cpp
    LEFT JOIN customer_pendings p ON cpp.pending_id = p.id
    LEFT JOIN customers c ON cpp.customer_id = c.id
    ORDER BY cpp.id DESC
  `);
  const wsTransactions = XLSX.utils.json_to_sheet(transactions);
  XLSX.utils.book_append_sheet(workbook, wsTransactions, 'Transactions');

  // Sheet 6: Sales
  const sales = db.all(`
    SELECT 
      invoice_number AS [Invoice No],
      invoice_date AS [Date],
      invoice_time AS [Time],
      customer_name AS [Customer Name],
      customer_phone AS [Customer Phone],
      payment_mode AS [Payment Mode],
      taxable_amount AS [Taxable Amount],
      total_tax AS [Total Tax],
      net_amount AS [Net Amount],
      paid_amount AS [Paid Amount],
      balance_amount AS [Balance Due],
      status AS [Status]
    FROM sales_invoices
    ORDER BY id DESC
  `);
  const wsSales = XLSX.utils.json_to_sheet(sales);
  XLSX.utils.book_append_sheet(workbook, wsSales, 'Sales');

  // Sheet 7: Purchases
  const purchases = db.all(`
    SELECT 
      purchase_number AS [Purchase No],
      supplier_invoice_no AS [Supplier Invoice No],
      invoice_date AS [Date],
      supplier_name AS [Supplier / Agency Name],
      taxable_amount AS [Taxable Amount],
      total_tax AS [Total Tax],
      net_amount AS [Net Amount],
      payment_mode AS [Payment Mode],
      payment_status AS [Status]
    FROM purchase_invoices
    ORDER BY id DESC
  `);
  const wsPurchases = XLSX.utils.json_to_sheet(purchases);
  XLSX.utils.book_append_sheet(workbook, wsPurchases, 'Purchases');

  // Sheet 8: Invoices Items Breakdown
  const invoiceItems = db.all(`
    SELECT 
      inv.invoice_number AS [Invoice No],
      inv.invoice_date AS [Date],
      si.product_name AS [Product / Medicine],
      si.batch_number AS [Batch No],
      si.expiry_date AS [Expiry Date],
      si.quantity AS [Quantity],
      si.sale_rate AS [Rate],
      si.discount_percent AS [Discount %],
      si.taxable_value AS [Taxable Value],
      si.gst_rate AS [GST %],
      si.net_total AS [Total Amount]
    FROM sales_items si
    JOIN sales_invoices inv ON si.invoice_id = inv.id
    ORDER BY inv.id DESC, si.id ASC
  `);
  const wsInvoiceItems = XLSX.utils.json_to_sheet(invoiceItems);
  XLSX.utils.book_append_sheet(workbook, wsInvoiceItems, 'Invoices');

  // Sheet 9: Expiry Reports
  const expiryData = getExpiryTrackerData('ALL').items.map(it => ({
    'Product Name': it.product_name,
    'Batch Number': it.batch_number,
    'Category': it.category,
    'Stock Quantity': it.quantity,
    'Expiry Date': it.expiry_date,
    'Remaining Days': it.remainingDays,
    'Status': it.label,
    'Supplier': it.supplier_info
  }));
  const wsExpiry = XLSX.utils.json_to_sheet(expiryData);
  XLSX.utils.book_append_sheet(workbook, wsExpiry, 'Expiry Reports');

  // Write file
  XLSX.writeFile(workbook, filePath);
  const fileSize = fs.statSync(filePath).size;

  // Record in backup history
  const normalizedType = (backupType === 'DAILY' || backupType === 'CLOSING') ? backupType : 'MANUAL';
  db.run(`
    INSERT INTO backup_history (backup_filename, backup_path, file_size_bytes, backup_format, backup_type, status)
    VALUES (?, ?, ?, 'XLSX', ?, 'SUCCESS')
  `, [filename, filePath, fileSize, normalizedType]);

  return {
    success: true,
    filename,
    filePath,
    fileSize,
    sheets: workbook.SheetNames
  };
}

// 2. Restore Application Data from Uploaded Excel Backup (.xlsx)
function restoreFromExcelBackup(uploadedFilePath) {
  if (!fs.existsSync(uploadedFilePath)) {
    throw new Error('Selected Excel backup file does not exist');
  }

  const workbook = XLSX.readFile(uploadedFilePath);
  const sheetNames = workbook.SheetNames;

  // Validate workbook structure
  if (!sheetNames.includes('Products') && !sheetNames.includes('Categories') && !sheetNames.includes('Customers')) {
    throw new Error('Invalid Excel backup structure: Missing required sheets (Products, Categories, or Customers)');
  }

  // 1. Create automatic safety backup of current SQLite database before restoring!
  const safetyBackup = exportToExcelBackup('CLOSING');

  // 2. Perform restoration in a single atomic transaction
  return db.transaction(() => {
    let restoredCounts = {
      categories: 0,
      products: 0,
      customers: 0
    };

    // Restore Categories
    if (sheetNames.includes('Categories')) {
      const catRows = XLSX.utils.sheet_to_json(workbook.Sheets['Categories']);
      for (const row of catRows) {
        const catName = row['Category Name'] || row['name'];
        if (catName && catName.trim()) {
          const desc = row['Description'] || row['description'] || '';
          const existing = db.get('SELECT id FROM product_categories WHERE LOWER(name) = LOWER(?)', [catName.trim()]);
          if (!existing) {
            db.run('INSERT INTO product_categories (name, description) VALUES (?, ?)', [catName.trim(), desc]);
            restoredCounts.categories++;
          }
        }
      }
    }

    // Restore Customers
    if (sheetNames.includes('Customers')) {
      const custRows = XLSX.utils.sheet_to_json(workbook.Sheets['Customers']);
      for (const row of custRows) {
        const name = row['Customer Name'] || row['name'];
        if (name && name.trim()) {
          const phone = row['Phone Number'] || row['phone'] || null;
          const addr = row['Address'] || row['address'] || null;
          const notes = row['Notes'] || row['notes'] || null;
          const limit = parseFloat(row['Credit Limit'] || row['credit_limit'] || 10000);

          const existing = phone ? db.get('SELECT id FROM customers WHERE phone = ?', [String(phone).trim()]) : null;
          if (!existing) {
            const code = row['Customer Code'] || `CUST-${Date.now().toString().slice(-5)}`;
            db.run(`
              INSERT INTO customers (customer_code, name, phone, address, notes, credit_limit, opening_balance, current_balance)
              VALUES (?, ?, ?, ?, ?, ?, 0, 0)
            `, [code, name.trim(), phone ? String(phone).trim() : null, addr, notes, limit]);
            restoredCounts.customers++;
          }
        }
      }
    }

    // Restore Products
    if (sheetNames.includes('Products')) {
      const prodRows = XLSX.utils.sheet_to_json(workbook.Sheets['Products']);
      for (const row of prodRows) {
        const pName = row['Product Name'] || row['product_name'];
        if (pName && pName.trim()) {
          const brand = row['Brand Name'] || row['brand_name'] || null;
          const molecules = row['Molecules'] || row['molecules'] || null;
          const category = row['Category'] || row['category'] || 'Medicines';
          const batch = row['Batch Number'] || row['batch_number'] || null;
          const barcode = row['Barcode'] || row['barcode'] || null;
          const prate = parseFloat(row['Purchase Price'] || row['purchase_price'] || 0);
          const srate = parseFloat(row['Selling Price'] || row['selling_price'] || 0);
          const mrp = parseFloat(row['MRP'] || row['mrp'] || srate);
          const qty = parseInt(row['Quantity'] || row['quantity'] || 0, 10);
          const exp = row['Expiry Date'] || row['expiry_date'] || null;

          const existing = barcode ? db.get('SELECT id FROM medicines WHERE barcode = ?', [String(barcode).trim()]) : null;
          if (!existing) {
            db.run(`
              INSERT INTO medicines (
                product_name, brand_name, molecules, generic_name, category, batch_number,
                barcode, purchase_price, purchase_rate, selling_price, sale_rate, mrp,
                quantity, expiry_date, is_active
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            `, [
              pName.trim(), brand, molecules, molecules, category, batch, barcode,
              prate, prate, srate, srate, mrp, qty, exp
            ]);
            restoredCounts.products++;
          }
        }
      }
    }

    return {
      success: true,
      restoredCounts,
      results: {
        productsRestored: restoredCounts.products,
        categoriesRestored: restoredCounts.categories,
        customersRestored: restoredCounts.customers
      },
      safetyBackupFile: safetyBackup.filename
    };
  });
}

// 3. Complete SQLite Database Snapshot Backup & Restore
function createSqliteDatabaseBackup() {
  const backupDir = getBackupDir();
  const dbPath = db.getDbPath();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupFileName = `APMS_Database_${timestamp}.sqlite`;
  const backupPath = path.join(backupDir, backupFileName);

  fs.copyFileSync(dbPath, backupPath);
  const fileSize = fs.statSync(backupPath).size;

  db.run(`
    INSERT INTO backup_history (backup_filename, backup_path, file_size_bytes, backup_format, backup_type, status)
    VALUES (?, ?, ?, 'SQLITE', 'MANUAL', 'SUCCESS')
  `, [backupFileName, backupPath, fileSize]);

  return {
    success: true,
    filename: backupFileName,
    filePath: backupPath,
    fileSize
  };
}

function restoreSqliteDatabaseBackup(backupSqlitePath) {
  if (!fs.existsSync(backupSqlitePath)) {
    throw new Error('Database backup file does not exist');
  }

  const currentDbPath = db.getDbPath();
  // Close database first
  db.close();

  // Create immediate safety copy
  const safetyCopy = `${currentDbPath}.pre_restore.bak`;
  fs.copyFileSync(currentDbPath, safetyCopy);

  // Restore file
  fs.copyFileSync(backupSqlitePath, currentDbPath);

  // Re-open DB
  db.initDb(currentDbPath);

  return {
    success: true,
    message: 'Database restored successfully'
  };
}

function listAllBackups() {
  return db.all('SELECT * FROM backup_history ORDER BY id DESC LIMIT 50');
}

module.exports = {
  exportToExcelBackup,
  restoreFromExcelBackup,
  createSqliteDatabaseBackup,
  restoreSqliteDatabaseBackup,
  listAllBackups
};
