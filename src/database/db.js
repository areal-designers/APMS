// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// SQLite Database Manager using built-in node:sqlite
// Developed by AREAL DESIGNERS

const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const { INITIAL_ACCOUNTS, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } = require('./seed');
const { getLogoDataUri } = require('../services/logoService');

let dbInstance = null;

function getDbPath() {
  if (process.env.APMS_DB_PATH) {
    return process.env.APMS_DB_PATH;
  }
  const baseDir = process.env.APPDATA 
    ? path.join(process.env.APPDATA, 'APMS_Enterprise')
    : path.join(__dirname, '..', '..', 'data');
    
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return path.join(baseDir, 'apms.sqlite');
}

function initDb(customPath = null) {
  const dbPath = customPath || getDbPath();
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  dbInstance = new DatabaseSync(dbPath);

  // Enable WAL mode and foreign keys for high performance and integrity
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  dbInstance.exec('PRAGMA busy_timeout = 5000;');

  // Read and execute schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  dbInstance.exec(schemaSql);

  // Run schema column migrations if needed on existing database
  runMigrations(dbInstance);

  // Seed default chart of accounts if empty
  const accountCount = dbInstance.prepare('SELECT COUNT(*) as count FROM chart_of_accounts').get();
  if (accountCount.count === 0) {
    const insertAccount = dbInstance.prepare(`
      INSERT INTO chart_of_accounts (account_code, account_name, account_group, balance_type, is_system_account)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const acc of INITIAL_ACCOUNTS) {
      insertAccount.run(acc.code, acc.name, acc.group, acc.balance_type, acc.is_system);
    }
  }

  // Seed default categories if empty
  const categoryCount = dbInstance.prepare('SELECT COUNT(*) as count FROM product_categories').get();
  if (categoryCount.count === 0) {
    const insertCat = dbInstance.prepare(`
      INSERT INTO product_categories (name, description)
      VALUES (?, ?)
    `);
    for (const cat of DEFAULT_CATEGORIES) {
      insertCat.run(cat.name, cat.description);
    }
  }

  // Seed default settings if empty
  const settingsCount = dbInstance.prepare('SELECT COUNT(*) as count FROM settings').get();
  if (settingsCount.count === 0) {
    const insertSetting = dbInstance.prepare(`
      INSERT INTO settings (key, value_json)
      VALUES (?, ?)
    `);
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(k, JSON.stringify(v));
    }
  }

  // Update business profile logo_data if not set
  try {
    const biz = dbInstance.prepare('SELECT id, logo_data FROM business_profile LIMIT 1').get();
    if (biz && !biz.logo_data) {
      const logoUri = getLogoDataUri();
      if (logoUri) {
        dbInstance.prepare('UPDATE business_profile SET logo_data = ? WHERE id = ?').run(logoUri, biz.id);
      }
    }
  } catch (e) {
    // Ignore if business profile does not exist yet
  }

  return dbInstance;
}

function runMigrations(db) {
  // Check and add columns to medicines table if missing
  try {
    const cols = db.prepare("PRAGMA table_info(medicines)").all().map(c => c.name);
    if (!cols.includes('brand_name')) {
      db.exec("ALTER TABLE medicines ADD COLUMN brand_name TEXT;");
    }
    if (!cols.includes('molecules')) {
      db.exec("ALTER TABLE medicines ADD COLUMN molecules TEXT;");
    }
    if (!cols.includes('purchase_price')) {
      db.exec("ALTER TABLE medicines ADD COLUMN purchase_price REAL DEFAULT 0.0;");
    }
    if (!cols.includes('selling_price')) {
      db.exec("ALTER TABLE medicines ADD COLUMN selling_price REAL DEFAULT 0.0;");
    }
    if (!cols.includes('supplier')) {
      db.exec("ALTER TABLE medicines ADD COLUMN supplier TEXT;");
    }
    if (!cols.includes('manufacturing_date')) {
      db.exec("ALTER TABLE medicines ADD COLUMN manufacturing_date TEXT;");
    }
    if (!cols.includes('expiry_date')) {
      db.exec("ALTER TABLE medicines ADD COLUMN expiry_date TEXT;");
    }
    if (!cols.includes('description')) {
      db.exec("ALTER TABLE medicines ADD COLUMN description TEXT;");
    }
    if (!cols.includes('notes')) {
      db.exec("ALTER TABLE medicines ADD COLUMN notes TEXT;");
    }
  } catch (err) {
    console.error('Migration warning (medicines):', err.message);
  }

  // Check sales_invoices for invoice_time
  try {
    const invCols = db.prepare("PRAGMA table_info(sales_invoices)").all().map(c => c.name);
    if (!invCols.includes('invoice_time')) {
      db.exec("ALTER TABLE sales_invoices ADD COLUMN invoice_time TEXT DEFAULT '12:00:00';");
    }
  } catch (err) {
    // Ignore
  }

  // Check customers for customer_code
  try {
    const custCols = db.prepare("PRAGMA table_info(customers)").all().map(c => c.name);
    if (!custCols.includes('customer_code')) {
      db.exec("ALTER TABLE customers ADD COLUMN customer_code TEXT;");
    }
    if (!custCols.includes('notes')) {
      db.exec("ALTER TABLE customers ADD COLUMN notes TEXT;");
    }
  } catch (err) {
    // Ignore
  }
}

function getDb() {
  if (!dbInstance) {
    return initDb();
  }
  return dbInstance;
}

function run(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  return stmt.run(...params);
}

function get(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  return stmt.get(...params);
}

function all(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

function transaction(callback) {
  const db = getDb();
  db.exec('BEGIN TRANSACTION;');
  try {
    const result = callback(db);
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

function close() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  getDb,
  initDb,
  run,
  get,
  all,
  transaction,
  close,
  getDbPath
};
