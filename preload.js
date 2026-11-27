// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Secure Context Bridge (preload.js)
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Window Controls
  minimize: () => ipcRenderer.invoke('app:minimize'),
  maximize: () => ipcRenderer.invoke('app:maximize'),
  close: () => ipcRenderer.invoke('app:close'),
  toggleFullscreen: () => ipcRenderer.invoke('app:toggleFullscreen'),

  // Logo
  getLogoDataUri: () => ipcRenderer.invoke('logo:getDataUri'),

  // Auth & Onboarding (100% Local SQLite)
  isRegistered: () => ipcRenderer.invoke('auth:isRegistered'),
  checkUsername: (username) => ipcRenderer.invoke('auth:checkUsername', username),
  register: (data) => ipcRenderer.invoke('auth:register', data),
  login: (user, pass) => ipcRenderer.invoke('auth:login', user, pass),
  verifySession: (token) => ipcRenderer.invoke('auth:verifySession', token),
  logout: (token) => ipcRenderer.invoke('auth:logout', token),
  resetPassword: (user, phone, newPass) => ipcRenderer.invoke('auth:resetPassword', user, phone, newPass),

  // Custom Product Categories
  listCategories: () => ipcRenderer.invoke('categories:list'),
  saveCategory: (data) => ipcRenderer.invoke('categories:save', data),
  deleteCategory: (id) => ipcRenderer.invoke('categories:delete', id),
  getCategoryProducts: (name) => ipcRenderer.invoke('categories:getProducts', name),

  // Medicines & Products
  listMedicines: (search, cat, limit, offset) => ipcRenderer.invoke('medicines:list', search, cat, limit, offset),
  searchByMolecule: (molecule) => ipcRenderer.invoke('medicines:searchMolecule', molecule),
  getMedicine: (id) => ipcRenderer.invoke('medicines:get', id),
  saveMedicine: (data) => ipcRenderer.invoke('medicines:save', data),
  saveBatch: (data) => ipcRenderer.invoke('medicines:saveBatch', data),
  searchBilling: (q) => ipcRenderer.invoke('medicines:searchBilling', q),
  getValuation: () => ipcRenderer.invoke('medicines:valuation'),

  // Expiry Tracker & Notifications
  getExpiryTracker: (filter) => ipcRenderer.invoke('expiry:getData', filter),
  checkNotifications: () => ipcRenderer.invoke('notifications:check'),
  acknowledgeNotification: (id) => ipcRenderer.invoke('notifications:acknowledge', id),
  acknowledgeAllNotifications: () => ipcRenderer.invoke('notifications:acknowledgeAll'),

  // Customer Pending Payments (Udhar Khata)
  searchPendingCustomers: (q) => ipcRenderer.invoke('pendings:searchCustomers', q),
  getPendingCustomer: (id) => ipcRenderer.invoke('pendings:getCustomer', id),
  registerPendingCustomer: (data) => ipcRenderer.invoke('pendings:registerCustomer', data),
  createPendingTransaction: (data) => ipcRenderer.invoke('pendings:create', data),
  recordPendingPayment: (data) => ipcRenderer.invoke('pendings:pay', data),
  getCustomerMonthlyReport: (customerId, ym) => ipcRenderer.invoke('pendings:getMonthlyReport', customerId, ym),

  // Local Excel & SQLite Backup and Restore
  exportExcelBackup: (type) => ipcRenderer.invoke('backup:exportExcel', type),
  restoreExcelBackup: (filePath) => ipcRenderer.invoke('backup:restoreExcel', filePath),
  createSqliteBackup: () => ipcRenderer.invoke('backup:createSqlite'),
  restoreSqliteBackup: (filePath) => ipcRenderer.invoke('backup:restoreSqlite', filePath),
  listBackups: () => ipcRenderer.invoke('backup:list'),
  selectBackupFile: (filters) => ipcRenderer.invoke('backup:selectFile', filters),

  // Invoices & Cash Memos
  createInvoice: (data) => ipcRenderer.invoke('billing:createInvoice', data),
  getInvoice: (id) => ipcRenderer.invoke('billing:getInvoice', id),
  listInvoices: (filters) => ipcRenderer.invoke('billing:listInvoices', filters),
  printCashMemo: (id) => ipcRenderer.invoke('invoices:printCashMemo', id),
  printA4Invoice: (id) => ipcRenderer.invoke('invoices:printA4', id),
  printThermalReceipt: (id, width) => ipcRenderer.invoke('invoices:printThermal', id, width),
  downloadInvoicePdf: (id, defaultName) => ipcRenderer.invoke('invoices:downloadPdf', id, defaultName),

  // Purchases
  createPurchase: (data) => ipcRenderer.invoke('purchases:create', data),
  listPurchases: (filters) => ipcRenderer.invoke('purchases:list', filters),

  // Returns
  createSalesReturn: (data) => ipcRenderer.invoke('returns:sales', data),
  createPurchaseReturn: (data) => ipcRenderer.invoke('returns:purchase', data),
  listSalesReturns: () => ipcRenderer.invoke('returns:listSales'),
  listPurchaseReturns: () => ipcRenderer.invoke('returns:listPurchase'),

  // Customers & Suppliers
  listCustomers: (search) => ipcRenderer.invoke('customers:list', search),
  saveCustomer: (data) => ipcRenderer.invoke('customers:save', data),
  getCustomerLedger: (id) => ipcRenderer.invoke('customers:ledger', id),
  recordCustomerPayment: (data) => ipcRenderer.invoke('customers:pay', data),
  listSuppliers: (search) => ipcRenderer.invoke('suppliers:list', search),
  saveSupplier: (data) => ipcRenderer.invoke('suppliers:save', data),
  getSupplierLedger: (id) => ipcRenderer.invoke('suppliers:ledger', id),
  recordSupplierPayment: (data) => ipcRenderer.invoke('suppliers:pay', data),

  // Accounting
  getChartOfAccounts: () => ipcRenderer.invoke('accounting:chart'),
  getDayBook: (date) => ipcRenderer.invoke('accounting:dayBook', date),
  recordContra: (data) => ipcRenderer.invoke('accounting:contra', data),
  recordExpense: (data) => ipcRenderer.invoke('accounting:expense', data),
  getTrialBalance: () => ipcRenderer.invoke('accounting:trialBalance'),
  getProfitAndLoss: (s, e) => ipcRenderer.invoke('accounting:pnl', s, e),
  getBalanceSheet: () => ipcRenderer.invoke('accounting:balanceSheet'),

  // Daily Audit & Day Closing
  getDailyAudit: (date) => ipcRenderer.invoke('audit:get', date),
  saveDenominations: (id, counts, note) => ipcRenderer.invoke('audit:saveDenominations', id, counts, note),
  closeDay: (id, user) => ipcRenderer.invoke('audit:closeDay', id, user),

  // Compliance
  listScheduleH: (filters) => ipcRenderer.invoke('compliance:list', filters),

  // Support
  createTicket: (data) => ipcRenderer.invoke('support:createTicket', data),
  listTickets: () => ipcRenderer.invoke('support:listTickets')
});
