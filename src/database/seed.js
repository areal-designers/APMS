// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Initial Seeds for Chart of Accounts, Categories, and Default Settings
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const INITIAL_ACCOUNTS = [
  // Assets
  { code: '1010', name: 'Cash in Hand', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1020', name: 'Bank Account (Main)', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1030', name: 'Sundry Debtors (Customers)', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1040', name: 'Pharmacy Stock in Hand', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1050', name: 'Input CGST (Input Tax Credit)', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1051', name: 'Input SGST (Input Tax Credit)', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  { code: '1052', name: 'Input IGST (Input Tax Credit)', group: 'ASSETS', balance_type: 'DEBIT', is_system: 1 },
  // Liabilities
  { code: '2010', name: 'Sundry Creditors (Suppliers)', group: 'LIABILITIES', balance_type: 'CREDIT', is_system: 1 },
  { code: '2020', name: 'Output CGST (Tax Payable)', group: 'LIABILITIES', balance_type: 'CREDIT', is_system: 1 },
  { code: '2021', name: 'Output SGST (Tax Payable)', group: 'LIABILITIES', balance_type: 'CREDIT', is_system: 1 },
  { code: '2022', name: 'Output IGST (Tax Payable)', group: 'LIABILITIES', balance_type: 'CREDIT', is_system: 1 },
  { code: '2030', name: 'Owner Capital & Loans', group: 'LIABILITIES', balance_type: 'CREDIT', is_system: 1 },
  // Equity
  { code: '3010', name: 'Proprietor Capital', group: 'EQUITY', balance_type: 'CREDIT', is_system: 1 },
  { code: '3020', name: 'Retained Earnings', group: 'EQUITY', balance_type: 'CREDIT', is_system: 1 },
  // Income
  { code: '4010', name: 'Medicine & Product Sales Revenue', group: 'INCOME', balance_type: 'CREDIT', is_system: 1 },
  { code: '4020', name: 'Discounts Received', group: 'INCOME', balance_type: 'CREDIT', is_system: 0 },
  { code: '4030', name: 'Other Operating Income', group: 'INCOME', balance_type: 'CREDIT', is_system: 0 },
  // Expenses
  { code: '5010', name: 'Product Purchases', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 1 },
  { code: '5020', name: 'Discounts Allowed to Customers', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5030', name: 'Pharmacy Shop Rent', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5040', name: 'Electricity & Utilities', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5050', name: 'Staff Salaries & Wages', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5060', name: 'Freight & Courier Charges', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5070', name: 'Expired & Damaged Goods Loss', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5080', name: 'Software & Technology Fees', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 0 },
  { code: '5090', name: 'Invoice Round-Off Difference', group: 'EXPENSES', balance_type: 'DEBIT', is_system: 1 }
];

const DEFAULT_CATEGORIES = [
  { name: 'Medicines', description: 'Pharmaceutical drugs, tablets, syrups, injections, capsules' },
  { name: 'Baby Products', description: 'Baby food, diapers, wipes, baby care & hygiene' },
  { name: 'Facial Products', description: 'Face wash, facial creams, sunscreen, cleansers' },
  { name: 'Skincare', description: 'Lotions, moisturizers, dermatological treatments' },
  { name: 'Personal Care', description: 'Oral care, soaps, shampoos, feminine hygiene' },
  { name: 'Healthcare Products', description: 'Health supplements, multivitamins, protein powders' },
  { name: 'Medical Equipment', description: 'BP monitors, glucometers, thermometers, pulse oximeters, surgicals' },
  { name: 'Other Products', description: 'General health & wellness goods' }
];

const DEFAULT_SETTINGS = {
  theme: 'dark-enterprise',
  fontSize: 'comfortable',
  printerType: 'thermal-80',
  autoPrintReceipt: false,
  invoicePrefix: 'INV-',
  purchasePrefix: 'PUR-',
  returnPrefix: 'RET-',
  creditNotePrefix: 'CN-',
  debitNotePrefix: 'DN-',
  pendingPrefix: 'PND-',
  financialYear: '2026-2027',
  gstEnabled: true,
  defaultGstRate: 12,
  enableScheduleHAlert: true,
  enableNearExpiryDays: 90,
  enableNegativeStockBlock: true,
  closingReminderHour: 21,
  supportEmail: 'arealdesigners.2013@gmail.com'
};

module.exports = {
  INITIAL_ACCOUNTS,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS
};
