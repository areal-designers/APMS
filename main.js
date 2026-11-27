// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Electron Main Process (100% Local SQLite & Offline Desktop)
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./src/database/db');

// Import services
const logoService = require('./src/services/logoService');
const authService = require('./src/services/authService');
const categoryService = require('./src/services/categoryService');
const medicineService = require('./src/services/medicineService');
const expiryTrackerService = require('./src/services/expiryTrackerService');
const customerPendingService = require('./src/services/customerPendingService');
const excelBackupService = require('./src/services/excelBackupService');
const billingService = require('./src/services/billingService');
const purchaseService = require('./src/services/purchaseService');
const returnsService = require('./src/services/returnsService');
const customerService = require('./src/services/customerService');
const supplierService = require('./src/services/supplierService');
const accountingService = require('./src/services/accountingService');
const auditService = require('./src/services/auditService');
const complianceService = require('./src/services/complianceService');
const printService = require('./src/services/printService');
const supportService = require('./src/services/supportService');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 760,
    frame: false,
    title: 'AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)',
    backgroundColor: '#002b80',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'ui', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(() => {
  db.initDb();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    db.close();
    app.quit();
  }
});

// Window controls
ipcMain.handle('app:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('app:maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  }
});

ipcMain.handle('app:close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('app:toggleFullscreen', () => {
  if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

// Logo
ipcMain.handle('logo:getDataUri', () => logoService.getLogoDataUri());

// Auth
ipcMain.handle('auth:isRegistered', () => authService.isSystemRegistered());
ipcMain.handle('auth:checkUsername', (e, u) => authService.checkUsernameAvailable(u));
ipcMain.handle('auth:register', (e, data) => authService.registerOwnerAndBusiness(data));
ipcMain.handle('auth:login', (e, u, p) => authService.loginUser(u, p));
ipcMain.handle('auth:verifySession', (e, t) => authService.verifySession(t));
ipcMain.handle('auth:logout', (e, t) => authService.logout(t));
ipcMain.handle('auth:resetPassword', (e, u, p, n) => authService.resetPassword(u, p, n));

// Custom Product Categories
ipcMain.handle('categories:list', () => categoryService.listCategories());
ipcMain.handle('categories:save', (e, d) => categoryService.saveCategory(d));
ipcMain.handle('categories:delete', (e, id) => categoryService.deleteCategory(id));
ipcMain.handle('categories:getProducts', (e, name) => categoryService.getProductsByCategory(name));

// Medicines & Products
ipcMain.handle('medicines:list', (e, s, c, l, o) => medicineService.getAllMedicines(s, c, l, o));
ipcMain.handle('medicines:searchMolecule', (e, m) => medicineService.searchByMolecule(m));
ipcMain.handle('medicines:get', (e, id) => medicineService.getMedicineById(id));
ipcMain.handle('medicines:save', (e, d) => medicineService.saveMedicine(d));
ipcMain.handle('medicines:saveBatch', (e, d) => medicineService.saveBatch(d));
ipcMain.handle('medicines:searchBilling', (e, q) => medicineService.searchMedicineForBilling(q));
ipcMain.handle('medicines:valuation', () => medicineService.getInventoryValuation());

// Expiry Tracker & Notifications
ipcMain.handle('expiry:getData', (e, f) => expiryTrackerService.getExpiryTrackerData(f));
ipcMain.handle('notifications:check', () => expiryTrackerService.checkAndGenerateExpiryNotifications());
ipcMain.handle('notifications:acknowledge', (e, id) => expiryTrackerService.acknowledgeNotification(id));
ipcMain.handle('notifications:acknowledgeAll', () => expiryTrackerService.acknowledgeAllNotifications());

// Customer Pending Payments (Udhar Khata)
ipcMain.handle('pendings:searchCustomers', (e, q) => customerPendingService.searchCustomers(q));
ipcMain.handle('pendings:getCustomer', (e, id) => customerPendingService.getCustomerDetails(id));
ipcMain.handle('pendings:registerCustomer', (e, d) => customerPendingService.registerCustomer(d));
ipcMain.handle('pendings:create', (e, d) => customerPendingService.createPendingTransaction(d));
ipcMain.handle('pendings:pay', (e, d) => customerPendingService.recordPendingPayment(d));
ipcMain.handle('pendings:getMonthlyReport', (e, id, ym) => customerPendingService.getCustomerMonthlyReport(id, ym));

// Local Excel & SQLite Backup & Restore
ipcMain.handle('backup:exportExcel', (e, t) => excelBackupService.exportToExcelBackup(t));
ipcMain.handle('backup:restoreExcel', (e, p) => excelBackupService.restoreFromExcelBackup(p));
ipcMain.handle('backup:createSqlite', () => excelBackupService.createSqliteDatabaseBackup());
ipcMain.handle('backup:restoreSqlite', (e, p) => excelBackupService.restoreSqliteDatabaseBackup(p));
ipcMain.handle('backup:list', () => excelBackupService.listAllBackups());

ipcMain.handle('backup:selectFile', async (e, filters) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: filters || [{ name: 'Excel or SQLite', extensions: ['xlsx', 'sqlite', 'db'] }]
  });
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Billing & Cash Memos
ipcMain.handle('billing:createInvoice', (e, d) => billingService.createSalesInvoice(d));
ipcMain.handle('billing:getInvoice', (e, id) => billingService.getInvoiceDetails(id));
ipcMain.handle('billing:listInvoices', (e, f) => billingService.listInvoices(f));

// Document Printing & PDF Generation
ipcMain.handle('invoices:printCashMemo', (e, invId) => {
  const invoiceDetails = billingService.getInvoiceDetails(invId);
  if (!invoiceDetails) throw new Error('Invoice not found');
  const html = printService.generateCashMemoHtml(invoiceDetails);

  const printWin = new BrowserWindow({
    show: true,
    width: 820,
    height: 600,
    title: `Cash Memo #${invoiceDetails.invoice_number}`,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  printWin.webContents.on('did-finish-load', () => {
    printWin.webContents.print({ silent: false, printBackground: true });
  });
  return { success: true };
});

ipcMain.handle('invoices:printA4', (e, invId) => {
  const invoiceDetails = billingService.getInvoiceDetails(invId);
  if (!invoiceDetails) throw new Error('Invoice not found');
  const html = printService.generateA4InvoiceHtml(invoiceDetails);

  const printWin = new BrowserWindow({
    show: true,
    width: 850,
    height: 950,
    title: `A4 Tax Invoice #${invoiceDetails.invoice_number}`,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  printWin.webContents.on('did-finish-load', () => {
    printWin.webContents.print({ silent: false, printBackground: true });
  });
  return { success: true };
});

ipcMain.handle('invoices:printThermal', (e, invId, width = '80mm') => {
  const invoiceDetails = billingService.getInvoiceDetails(invId);
  if (!invoiceDetails) throw new Error('Invoice not found');
  const html = printService.generateThermalReceiptHtml(invoiceDetails, width);

  const printWin = new BrowserWindow({
    show: true,
    width: 450,
    height: 700,
    title: `Thermal Receipt #${invoiceDetails.invoice_number}`,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });
  printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  printWin.webContents.on('did-finish-load', () => {
    printWin.webContents.print({ silent: false, printBackground: true });
  });
  return { success: true };
});

// PDF Downloader
ipcMain.handle('invoices:downloadPdf', async (e, invId, defaultName) => {
  const invoiceDetails = billingService.getInvoiceDetails(invId);
  if (!invoiceDetails) throw new Error('Invoice not found');
  const html = printService.generateA4InvoiceHtml(invoiceDetails);

  const pdfWin = new BrowserWindow({
    show: false,
    width: 800,
    height: 1100,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  });

  pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  return new Promise((resolve, reject) => {
    pdfWin.webContents.on('did-finish-load', async () => {
      try {
        const data = await pdfWin.webContents.printToPDF({
          printBackground: true,
          pageSize: 'A4',
          margins: { marginType: 'custom', top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
        });

        const saveDialog = await dialog.showSaveDialog(mainWindow, {
          title: 'Save Invoice PDF',
          defaultPath: defaultName || `Invoice_${invoiceDetails.invoice_number}.pdf`,
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        });

        if (!saveDialog.canceled && saveDialog.filePath) {
          fs.writeFileSync(saveDialog.filePath, data);
          pdfWin.close();
          resolve({ success: true, filePath: saveDialog.filePath });
        } else {
          pdfWin.close();
          resolve({ success: false, canceled: true });
        }
      } catch (err) {
        pdfWin.close();
        reject(err);
      }
    });
  });
});

// Purchases, Returns, Customers, Suppliers, Accounting, Audits
ipcMain.handle('purchases:create', (e, d) => purchaseService.createPurchaseInvoice(d));
ipcMain.handle('purchases:list', (e, f) => purchaseService.listPurchases(f));
ipcMain.handle('returns:sales', (e, d) => returnsService.createSalesReturn(d));
ipcMain.handle('returns:purchase', (e, d) => returnsService.createPurchaseReturn(d));
ipcMain.handle('returns:listSales', () => returnsService.listSalesReturns());
ipcMain.handle('returns:listPurchase', () => returnsService.listPurchaseReturns());
ipcMain.handle('customers:list', (e, s) => customerService.listCustomers(s));
ipcMain.handle('customers:save', (e, d) => customerService.saveCustomer(d));
ipcMain.handle('customers:ledger', (e, id) => customerService.getCustomerLedger(id));
ipcMain.handle('customers:pay', (e, d) => customerService.recordCustomerPayment(d));
ipcMain.handle('suppliers:list', (e, s) => supplierService.listSuppliers(s));
ipcMain.handle('suppliers:save', (e, d) => supplierService.saveSupplier(d));
ipcMain.handle('suppliers:ledger', (e, id) => supplierService.getSupplierLedger(id));
ipcMain.handle('suppliers:pay', (e, d) => supplierService.recordSupplierPayment(d));
ipcMain.handle('accounting:chart', () => accountingService.getChartOfAccounts());
ipcMain.handle('accounting:dayBook', (e, d) => accountingService.getDayBook(d));
ipcMain.handle('accounting:contra', (e, d) => accountingService.recordContraVoucher(d));
ipcMain.handle('accounting:expense', (e, d) => accountingService.recordExpenseVoucher(d));
ipcMain.handle('accounting:trialBalance', () => accountingService.getTrialBalance());
ipcMain.handle('accounting:pnl', (e, s, en) => accountingService.getProfitAndLoss(s, en));
ipcMain.handle('accounting:balanceSheet', () => accountingService.getBalanceSheet());
ipcMain.handle('audit:get', (e, d) => auditService.getDailyAudit(d));
ipcMain.handle('audit:saveDenominations', (e, id, c, n) => auditService.saveCashDenominations(id, c, n));
ipcMain.handle('audit:closeDay', (e, id, u) => auditService.completeAuditAndCloseDay(id, u));
ipcMain.handle('compliance:list', (e, f) => complianceService.listScheduleHRecords(f));
ipcMain.handle('support:createTicket', (e, d) => supportService.createSupportTicket(d));
ipcMain.handle('support:listTickets', () => supportService.listSupportTickets());
