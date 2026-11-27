-- AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
-- 100% Local SQLite Database Schema
-- Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

PRAGMA foreign_keys = ON;

-- 1. Business Profile
CREATE TABLE IF NOT EXISTS business_profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_name TEXT NOT NULL,
    proprietor_name TEXT NOT NULL,
    business_type TEXT NOT NULL DEFAULT 'Retail Pharmacy',
    address TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    city TEXT NOT NULL,
    pincode TEXT NOT NULL,
    gstin TEXT,
    pan TEXT,
    drug_license_no TEXT NOT NULL,
    drug_license_validity TEXT,
    mobile TEXT NOT NULL,
    email TEXT NOT NULL,
    logo_data TEXT,
    currency_symbol TEXT DEFAULT '₹',
    timezone TEXT DEFAULT 'Asia/Kolkata',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users (Owner & Staff)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL COLLATE NOCASE,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    mobile TEXT NOT NULL,
    recovery_mobile TEXT,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('OWNER', 'ADMIN', 'PHARMACIST', 'CASHIER')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login_at DATETIME
);

-- 3. User Sessions
CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token TEXT UNIQUE NOT NULL,
    device_name TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    is_active INTEGER DEFAULT 1
);

-- 4. Custom Product Categories (Unlimited custom categories)
CREATE TABLE IF NOT EXISTS product_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL COLLATE NOCASE,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. Products & Medicine Master
CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL,
    brand_name TEXT,
    molecules TEXT, -- Manually typed molecule names (free text, e.g. Paracetamol + Phenylephrine)
    generic_name TEXT,
    category TEXT NOT NULL DEFAULT 'Medicines',
    batch_number TEXT,
    barcode TEXT UNIQUE,
    sku TEXT,
    packing TEXT DEFAULT '10 Tab/Strip',
    unit TEXT DEFAULT 'Strip',
    alternate_unit TEXT,
    purchase_price REAL DEFAULT 0.0,
    purchase_rate REAL DEFAULT 0.0, -- alias for purchase_price
    selling_price REAL NOT NULL DEFAULT 0.0,
    sale_rate REAL NOT NULL DEFAULT 0.0, -- alias for selling_price
    mrp REAL NOT NULL DEFAULT 0.0,
    wholesale_rate REAL DEFAULT 0.0,
    retail_rate REAL DEFAULT 0.0,
    quantity INTEGER DEFAULT 0,
    min_stock INTEGER DEFAULT 10,
    max_stock INTEGER DEFAULT 500,
    reorder_level INTEGER DEFAULT 20,
    supplier TEXT,
    supplier_id INTEGER REFERENCES suppliers(id),
    manufacturing_date TEXT,
    expiry_date TEXT,
    rack TEXT,
    shelf TEXT,
    description TEXT,
    notes TEXT,
    hsn_code TEXT DEFAULT '3004',
    gst_rate REAL NOT NULL DEFAULT 12.0,
    prescription_type TEXT DEFAULT 'OTC' CHECK(prescription_type IN ('OTC', 'Schedule H', 'Schedule H1', 'NDPS')),
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 6. Batches & Inventory (Batch-wise stock with FEFO)
CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
    batch_number TEXT NOT NULL,
    manufacturing_date TEXT,
    expiry_date TEXT NOT NULL, -- Format: YYYY-MM or YYYY-MM-DD
    quantity INTEGER NOT NULL DEFAULT 0,
    free_quantity INTEGER DEFAULT 0,
    purchase_rate REAL NOT NULL DEFAULT 0.0,
    mrp REAL NOT NULL DEFAULT 0.0,
    sale_rate REAL NOT NULL DEFAULT 0.0,
    supplier_id INTEGER REFERENCES suppliers(id),
    supplier_name TEXT,
    gst_rate REAL DEFAULT 12.0,
    scheme TEXT,
    stock_location TEXT,
    is_blocked INTEGER DEFAULT 0, -- 1 if expired or quarantined
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(medicine_id, batch_number)
);

-- 7. Stock Ledger (Tracks all additions and deductions)
CREATE TABLE IF NOT EXISTS stock_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    batch_id INTEGER REFERENCES batches(id),
    transaction_type TEXT NOT NULL CHECK(transaction_type IN ('PURCHASE', 'SALE', 'SALE_RETURN', 'PURCHASE_RETURN', 'ADJUSTMENT', 'OPENING', 'PENDING_ISSUE')),
    reference_id INTEGER,
    reference_no TEXT,
    qty_in INTEGER DEFAULT 0,
    qty_out INTEGER DEFAULT 0,
    balance_qty INTEGER NOT NULL,
    rate REAL DEFAULT 0.0,
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. Customers
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT UNIQUE,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    state TEXT DEFAULT 'West Bengal',
    pincode TEXT,
    gstin TEXT,
    notes TEXT,
    opening_balance REAL DEFAULT 0.0,
    current_balance REAL DEFAULT 0.0,
    credit_limit REAL DEFAULT 10000.0,
    payment_terms_days INTEGER DEFAULT 30,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. Customer Pending Payments (Udhar Khata Transactions)
CREATE TABLE IF NOT EXISTS customer_pendings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pending_no TEXT UNIQUE NOT NULL,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    transaction_date DATE NOT NULL,
    transaction_time TEXT NOT NULL,
    products_summary TEXT,
    total_amount REAL NOT NULL DEFAULT 0.0,
    paid_amount REAL NOT NULL DEFAULT 0.0,
    pending_amount REAL NOT NULL DEFAULT 0.0,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'PARTIAL', 'PAID')),
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 10. Customer Pending Items Breakdown
CREATE TABLE IF NOT EXISTS customer_pending_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pending_id INTEGER NOT NULL REFERENCES customer_pendings(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES medicines(id),
    product_name TEXT NOT NULL,
    batch_number TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL DEFAULT 0.0,
    total_price REAL NOT NULL DEFAULT 0.0
);

-- 11. Customer Pending Payments History (Installment / Partial receipts)
CREATE TABLE IF NOT EXISTS customer_pending_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_no TEXT UNIQUE NOT NULL,
    pending_id INTEGER NOT NULL REFERENCES customer_pendings(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    payment_date DATE NOT NULL,
    payment_time TEXT NOT NULL,
    amount_paid REAL NOT NULL,
    payment_mode TEXT DEFAULT 'CASH' CHECK(payment_mode IN ('CASH', 'UPI', 'BANK', 'CHEQUE')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 12. Suppliers / Distributors
CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    distributor_name TEXT,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    state TEXT DEFAULT 'West Bengal',
    pincode TEXT,
    gstin TEXT,
    pan TEXT,
    drug_license_no TEXT,
    opening_balance REAL DEFAULT 0.0,
    current_balance REAL DEFAULT 0.0,
    credit_days INTEGER DEFAULT 21,
    credit_limit REAL DEFAULT 100000.0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 13. Sales Invoices & Cash Memos
CREATE TABLE IF NOT EXISTS sales_invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    invoice_time TEXT NOT NULL DEFAULT (time('now', 'localtime')),
    customer_id INTEGER REFERENCES customers(id),
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    customer_gstin TEXT,
    doctor_name TEXT,
    doctor_reg_no TEXT,
    patient_name TEXT,
    billing_type TEXT DEFAULT 'RETAIL' CHECK(billing_type IN ('RETAIL', 'WHOLESALE', 'CASH_MEMO')),
    payment_mode TEXT DEFAULT 'CASH' CHECK(payment_mode IN ('CASH', 'UPI', 'CARD', 'CREDIT', 'SPLIT')),
    payment_status TEXT DEFAULT 'PAID' CHECK(payment_status IN ('PAID', 'PARTIAL', 'UNPAID')),
    subtotal REAL NOT NULL DEFAULT 0.0,
    discount_amount REAL DEFAULT 0.0,
    taxable_amount REAL NOT NULL DEFAULT 0.0,
    cgst_amount REAL DEFAULT 0.0,
    sgst_amount REAL DEFAULT 0.0,
    igst_amount REAL DEFAULT 0.0,
    total_tax REAL DEFAULT 0.0,
    round_off REAL DEFAULT 0.0,
    net_amount REAL NOT NULL DEFAULT 0.0,
    paid_amount REAL DEFAULT 0.0,
    balance_amount REAL DEFAULT 0.0,
    cash_tendered REAL DEFAULT 0.0,
    change_returned REAL DEFAULT 0.0,
    status TEXT DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'HOLD', 'CANCELLED', 'RETURNED')),
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    is_closed_day INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 14. Sales Items (for Invoices & Cash Memos)
CREATE TABLE IF NOT EXISTS sales_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES sales_invoices(id) ON DELETE CASCADE,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    product_name TEXT NOT NULL,
    batch_id INTEGER,
    batch_number TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    free_quantity INTEGER DEFAULT 0,
    unit TEXT,
    packing TEXT,
    mrp REAL NOT NULL,
    sale_rate REAL NOT NULL,
    discount_percent REAL DEFAULT 0.0,
    discount_amount REAL DEFAULT 0.0,
    taxable_value REAL NOT NULL,
    gst_rate REAL NOT NULL DEFAULT 12.0,
    cgst_amount REAL DEFAULT 0.0,
    sgst_amount REAL DEFAULT 0.0,
    igst_amount REAL DEFAULT 0.0,
    net_total REAL NOT NULL,
    hsn_code TEXT
);

-- 15. Purchase Invoices
CREATE TABLE IF NOT EXISTS purchase_invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_number TEXT UNIQUE NOT NULL,
    supplier_invoice_no TEXT NOT NULL,
    invoice_date DATE NOT NULL,
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    supplier_name TEXT NOT NULL,
    supplier_gstin TEXT,
    payment_mode TEXT DEFAULT 'CREDIT',
    payment_status TEXT DEFAULT 'UNPAID',
    subtotal REAL NOT NULL DEFAULT 0.0,
    discount_amount REAL DEFAULT 0.0,
    taxable_amount REAL NOT NULL DEFAULT 0.0,
    cgst_amount REAL DEFAULT 0.0,
    sgst_amount REAL DEFAULT 0.0,
    igst_amount REAL DEFAULT 0.0,
    total_tax REAL DEFAULT 0.0,
    freight_charges REAL DEFAULT 0.0,
    other_charges REAL DEFAULT 0.0,
    round_off REAL DEFAULT 0.0,
    net_amount REAL NOT NULL DEFAULT 0.0,
    paid_amount REAL DEFAULT 0.0,
    balance_amount REAL DEFAULT 0.0,
    status TEXT DEFAULT 'ACTIVE',
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    is_closed_day INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 16. Purchase Items
CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL REFERENCES purchase_invoices(id) ON DELETE CASCADE,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    product_name TEXT NOT NULL,
    batch_number TEXT NOT NULL,
    manufacturing_date TEXT,
    expiry_date TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    free_quantity INTEGER DEFAULT 0,
    unit TEXT,
    packing TEXT,
    purchase_rate REAL NOT NULL,
    mrp REAL NOT NULL,
    sale_rate REAL NOT NULL,
    discount_percent REAL DEFAULT 0.0,
    discount_amount REAL DEFAULT 0.0,
    taxable_value REAL NOT NULL,
    gst_rate REAL NOT NULL DEFAULT 12.0,
    cgst_amount REAL DEFAULT 0.0,
    sgst_amount REAL DEFAULT 0.0,
    igst_amount REAL DEFAULT 0.0,
    net_total REAL NOT NULL,
    hsn_code TEXT
);

-- 17. Returns
CREATE TABLE IF NOT EXISTS sales_returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_no TEXT UNIQUE NOT NULL,
    return_date DATE NOT NULL,
    invoice_id INTEGER REFERENCES sales_invoices(id),
    invoice_number TEXT,
    customer_id INTEGER REFERENCES customers(id),
    customer_name TEXT,
    return_type TEXT DEFAULT 'PARTIAL',
    credit_note_no TEXT,
    total_refund_amount REAL NOT NULL DEFAULT 0.0,
    reason TEXT,
    approved_by TEXT,
    restocked_to_inventory INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales_return_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_id INTEGER NOT NULL REFERENCES sales_returns(id) ON DELETE CASCADE,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    batch_id INTEGER REFERENCES batches(id),
    batch_number TEXT,
    quantity INTEGER NOT NULL,
    rate REAL NOT NULL,
    tax_amount REAL DEFAULT 0.0,
    net_amount REAL NOT NULL,
    condition TEXT DEFAULT 'RESALEABLE' CHECK(condition IN ('RESALEABLE', 'DAMAGED', 'EXPIRED'))
);

CREATE TABLE IF NOT EXISTS purchase_returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_no TEXT UNIQUE NOT NULL,
    return_date DATE NOT NULL,
    purchase_id INTEGER REFERENCES purchase_invoices(id),
    supplier_invoice_no TEXT,
    supplier_id INTEGER REFERENCES suppliers(id),
    supplier_name TEXT,
    debit_note_no TEXT,
    total_amount REAL NOT NULL DEFAULT 0.0,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchase_return_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    return_id INTEGER NOT NULL REFERENCES purchase_returns(id) ON DELETE CASCADE,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    batch_id INTEGER REFERENCES batches(id),
    batch_number TEXT,
    quantity INTEGER NOT NULL,
    rate REAL NOT NULL,
    tax_amount REAL DEFAULT 0.0,
    net_amount REAL NOT NULL,
    reason TEXT
);

-- 18. Double-Entry Accounting
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_code TEXT UNIQUE NOT NULL,
    account_name TEXT NOT NULL,
    account_group TEXT NOT NULL CHECK(account_group IN ('ASSETS', 'LIABILITIES', 'EQUITY', 'INCOME', 'EXPENSES')),
    parent_id INTEGER REFERENCES chart_of_accounts(id),
    opening_balance REAL DEFAULT 0.0,
    current_balance REAL DEFAULT 0.0,
    balance_type TEXT NOT NULL CHECK(balance_type IN ('DEBIT', 'CREDIT')),
    is_system_account INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_number TEXT UNIQUE NOT NULL,
    entry_date DATE NOT NULL,
    voucher_type TEXT NOT NULL CHECK(voucher_type IN ('SALES', 'PURCHASE', 'PAYMENT', 'RECEIPT', 'CONTRA', 'JOURNAL', 'CREDIT_NOTE', 'DEBIT_NOTE')),
    reference_no TEXT,
    narration TEXT,
    is_closed_day INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS journal_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    journal_id INTEGER NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id INTEGER NOT NULL REFERENCES chart_of_accounts(id),
    debit_amount REAL DEFAULT 0.0,
    credit_amount REAL DEFAULT 0.0,
    particulars TEXT
);

CREATE TABLE IF NOT EXISTS vouchers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    voucher_no TEXT UNIQUE NOT NULL,
    voucher_type TEXT NOT NULL CHECK(voucher_type IN ('PAYMENT', 'RECEIPT', 'CONTRA', 'EXPENSE')),
    voucher_date DATE NOT NULL,
    from_account_id INTEGER REFERENCES chart_of_accounts(id),
    to_account_id INTEGER REFERENCES chart_of_accounts(id),
    amount REAL NOT NULL,
    payment_mode TEXT DEFAULT 'CASH' CHECK(payment_mode IN ('CASH', 'BANK', 'UPI', 'CHEQUE')),
    reference_no TEXT,
    cheque_no TEXT,
    cheque_date TEXT,
    party_type TEXT CHECK(party_type IN ('CUSTOMER', 'SUPPLIER', 'OTHER')),
    party_id INTEGER,
    party_name TEXT,
    narration TEXT,
    is_closed_day INTEGER DEFAULT 0,
    created_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 19. Daily Audits & Cash Denominations
CREATE TABLE IF NOT EXISTS daily_audits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_date DATE UNIQUE NOT NULL,
    opening_cash REAL NOT NULL DEFAULT 0.0,
    cash_sales REAL DEFAULT 0.0,
    credit_sales REAL DEFAULT 0.0,
    upi_sales REAL DEFAULT 0.0,
    card_sales REAL DEFAULT 0.0,
    bank_sales REAL DEFAULT 0.0,
    total_sales REAL DEFAULT 0.0,
    purchase_amount REAL DEFAULT 0.0,
    sales_returns REAL DEFAULT 0.0,
    purchase_returns REAL DEFAULT 0.0,
    expenses REAL DEFAULT 0.0,
    customer_collections REAL DEFAULT 0.0,
    supplier_payments REAL DEFAULT 0.0,
    total_cash_received REAL DEFAULT 0.0,
    total_cash_paid REAL DEFAULT 0.0,
    expected_closing_cash REAL NOT NULL DEFAULT 0.0,
    actual_physical_cash REAL DEFAULT 0.0,
    cash_difference REAL DEFAULT 0.0,
    difference_explanation TEXT,
    total_transactions_count INTEGER DEFAULT 0,
    outstanding_customers REAL DEFAULT 0.0,
    outstanding_suppliers REAL DEFAULT 0.0,
    is_closed INTEGER DEFAULT 0,
    closed_at DATETIME,
    closed_by TEXT,
    audit_status TEXT DEFAULT 'DRAFT' CHECK(audit_status IN ('DRAFT', 'AUDITED', 'CLOSED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cash_denominations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audit_id INTEGER UNIQUE NOT NULL REFERENCES daily_audits(id) ON DELETE CASCADE,
    count_2000 INTEGER DEFAULT 0,
    count_500 INTEGER DEFAULT 0,
    count_200 INTEGER DEFAULT 0,
    count_100 INTEGER DEFAULT 0,
    count_50 INTEGER DEFAULT 0,
    count_20 INTEGER DEFAULT 0,
    count_10 INTEGER DEFAULT 0,
    count_5 INTEGER DEFAULT 0,
    count_2 INTEGER DEFAULT 0,
    count_1 INTEGER DEFAULT 0,
    total_physical_cash REAL DEFAULT 0.0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS day_closings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    audit_id INTEGER UNIQUE NOT NULL REFERENCES daily_audits(id),
    business_date DATE UNIQUE NOT NULL,
    closing_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    closed_by TEXT NOT NULL,
    opening_cash REAL NOT NULL,
    closing_cash REAL NOT NULL,
    carried_forward_cash REAL NOT NULL,
    next_business_date DATE NOT NULL,
    status TEXT DEFAULT 'LOCKED',
    report_snapshot_json TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 20. Expiry & Notification Alerts
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK(type IN ('EXPIRY_WARNING', 'EXPIRED', 'LOW_STOCK', 'PENDING_PAYMENT')),
    reference_id INTEGER,
    reference_key TEXT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('RED', 'ORANGE', 'YELLOW', 'NEUTRAL')),
    is_acknowledged INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at DATETIME
);

-- 21. Pharmacy Compliance
CREATE TABLE IF NOT EXISTS schedule_h_register (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dispensing_date DATE NOT NULL,
    invoice_id INTEGER REFERENCES sales_invoices(id),
    invoice_number TEXT NOT NULL,
    medicine_id INTEGER NOT NULL REFERENCES medicines(id),
    drug_name TEXT NOT NULL,
    schedule_type TEXT NOT NULL CHECK(schedule_type IN ('Schedule H', 'Schedule H1', 'NDPS')),
    batch_number TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    patient_name TEXT NOT NULL,
    patient_age INTEGER,
    patient_address TEXT,
    patient_contact TEXT,
    doctor_name TEXT NOT NULL,
    doctor_address TEXT,
    doctor_reg_no TEXT,
    pharmacist_name TEXT,
    verified INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 22. User Activity Log
CREATE TABLE IF NOT EXISTS user_activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    username TEXT NOT NULL,
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    details TEXT,
    ip_address TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 23. Local Backup History (Excel & SQLite)
CREATE TABLE IF NOT EXISTS backup_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    backup_filename TEXT NOT NULL,
    backup_path TEXT NOT NULL,
    file_size_bytes INTEGER DEFAULT 0,
    backup_format TEXT DEFAULT 'XLSX' CHECK(backup_format IN ('XLSX', 'SQLITE', 'JSON')),
    backup_type TEXT DEFAULT 'MANUAL' CHECK(backup_type IN ('MANUAL', 'DAILY', 'CLOSING')),
    status TEXT DEFAULT 'SUCCESS',
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 24. Support Tickets
CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number TEXT UNIQUE NOT NULL,
    owner_name TEXT NOT NULL,
    pharmacy_name TEXT NOT NULL,
    email TEXT NOT NULL,
    issue_category TEXT NOT NULL,
    description TEXT NOT NULL,
    diagnostics_summary TEXT,
    status TEXT DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 25. Settings KV Store
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_medicines_name ON medicines(product_name);
CREATE INDEX IF NOT EXISTS idx_medicines_brand ON medicines(brand_name);
CREATE INDEX IF NOT EXISTS idx_medicines_molecules ON medicines(molecules);
CREATE INDEX IF NOT EXISTS idx_medicines_category ON medicines(category);
CREATE INDEX IF NOT EXISTS idx_medicines_barcode ON medicines(barcode);
CREATE INDEX IF NOT EXISTS idx_batches_expiry ON batches(expiry_date);
CREATE INDEX IF NOT EXISTS idx_batches_med ON batches(medicine_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales_invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchase_invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_customer_pendings_cust ON customer_pendings(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_pendings_status ON customer_pendings(status);
CREATE INDEX IF NOT EXISTS idx_notifications_ack ON notifications(is_acknowledged);
