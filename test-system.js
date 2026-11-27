// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Complete 16-Workflow End-to-End System Integration Test Suite
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

// Core services
const db = require('./src/database/db');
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
const gstService = require('./src/services/gstService');
const auditService = require('./src/services/auditService');
const printService = require('./src/services/printService');
const supportService = require('./src/services/supportService');

console.log('================================================================');
console.log('   AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)                   ');
console.log('   16-WORKFLOW FULL SYSTEM VERIFICATION SUITE                  ');
console.log('   Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)');
console.log('================================================================\n');

// Clean test database setup
const testDbPath = path.join(__dirname, 'test_apms_suite.sqlite');
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
db.initDb(testDbPath);

let totalPassed = 0;
let totalFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    totalPassed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    totalFailed++;
  }
}

async function runAll16Workflows() {
  try {
    // -------------------------------------------------------------
    // WORKFLOW 1: Official Logo Integration & Asset Resolution
    // -------------------------------------------------------------
    console.log('>>> WORKFLOW 1: Official Logo Integration & Asset Resolution');
    const logoPath = logoService.getLogoPath();
    assert(fs.existsSync(logoPath), `Official logo exists on disk at ${logoPath}`);
    const logoDataUri = logoService.getLogoDataUri();
    assert(logoDataUri.startsWith('data:image/jpeg;base64,'), 'Logo loads as valid JPEG Base64 Data URI');
    assert(logoDataUri.length > 50000, `Logo Base64 payload is intact (${logoDataUri.length} chars)`);

    // -------------------------------------------------------------
    // WORKFLOW 2: Zero Google Dependencies & 100% Offline SQLite
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 2: Zero Google Dependencies & Local Storage');
    let googleApisLoaded = false;
    try {
      require('googleapis');
      googleApisLoaded = true;
    } catch (e) {
      googleApisLoaded = false;
    }
    assert(!googleApisLoaded, 'Google APIs package is completely uninstalled & zero cloud dependencies');
    const dbPath = db.getDbPath();
    assert(fs.existsSync(dbPath), `Application data stored 100% locally in SQLite (${dbPath})`);

    // -------------------------------------------------------------
    // WORKFLOW 3: Owner Registration & Authentication
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 3: Owner Registration & Secure Authentication');
    const regRes = authService.registerOwnerAndBusiness({
      fullName: 'Dr. Debabrata Roy',
      username: 'debabrata_owner',
      email: 'owner@arealpharma.com',
      mobile: '9876543210',
      recoveryMobile: '9123456789',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      businessName: 'AREAL CARES PHARMACY',
      businessType: 'Retail & Wholesale Combined',
      address: '128 Medical College Road',
      state: 'West Bengal',
      district: 'Kolkata',
      city: 'Kolkata',
      pincode: '700012',
      gstin: '19AAAAA0000A1Z5',
      drugLicenseNo: 'WB/KOL/20B/2026/894'
    });
    assert(regRes.success === true, 'Owner and Pharmacy Business registered locally');
    const loginRes = authService.loginUser('debabrata_owner', 'SecurePassword123!');
    assert(loginRes.success === true && loginRes.user.role === 'OWNER', 'Owner login succeeds with verified hash');

    // -------------------------------------------------------------
    // WORKFLOW 4: Custom Product Categories Management (CRUD)
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 4: Custom Product Categories (CRUD)');
    const initialCats = categoryService.listCategories();
    assert(initialCats.length >= 8, `Default categories auto-seeded (found ${initialCats.length})`);
    
    // Add custom category
    const addCatRes = categoryService.saveCategory({
      categoryName: 'Ayurvedic & Herbal',
      description: 'Traditional herbal formulations and extracts'
    });
    assert(addCatRes.success === true, 'Custom category "Ayurvedic & Herbal" created');

    // Edit category
    const editCatRes = categoryService.saveCategory({
      id: addCatRes.id,
      categoryName: 'Ayurvedic Remedies',
      description: 'Herbal extracts and remedies'
    });
    assert(editCatRes.success === true, 'Category renamed to "Ayurvedic Remedies"');

    // Delete unused category
    const delRes = categoryService.deleteCategory(addCatRes.id);
    assert(delRes.success === true, 'Unused category deleted successfully');

    // -------------------------------------------------------------
    // WORKFLOW 5: Medicine & Product Entry with Free-Text MOLECULES
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 5: Product Entry with Free-Text MOLECULES & Full Fields');
    const med1 = medicineService.saveMedicine({
      productName: 'Combiflam Plus Tablets',
      brandName: 'Sanofi India',
      molecules: 'Ibuprofen 400mg, Paracetamol 325mg, Caffeine 30mg',
      category: 'Medicines',
      packing: '10 Tablets/Strip',
      unit: 'Strip',
      hsnCode: '3004',
      gstRate: 12,
      purchasePrice: 28.50,
      saleRate: 42.00,
      mrp: 45.00,
      batchNumber: 'CBF-2026-X',
      quantity: 50,
      expiryDate: '2027-08-31',
      mfgDate: '2025-08-01',
      supplierName: 'Bengal Distributors',
      rack: 'Rack B-1',
      shelf: 'Shelf 3',
      barcode: '8901234567890',
      prescriptionType: 'OTC',
      notes: 'Store below 25C'
    });
    assert(med1.success === true, 'Product with multiple molecules saved');
    assert(med1.medicineId > 0, `Medicine ID generated: ${med1.medicineId}`);

    const med2 = medicineService.saveMedicine({
      productName: 'Calpol 650 Suspension',
      brandName: 'GSK Pharma',
      molecules: 'Paracetamol 650mg',
      category: 'Medicines',
      packing: '60ml Bottle',
      unit: 'Bottle',
      hsnCode: '3004',
      gstRate: 12,
      purchasePrice: 35.00,
      saleRate: 55.00,
      mrp: 60.00,
      batchNumber: 'CAL-650-B',
      quantity: 40,
      expiryDate: '2027-11-30',
      barcode: '8909876543210'
    });
    assert(med2.success === true, 'Second product with single molecule saved');

    const med1Details = medicineService.getMedicineById(med1.medicineId);
    assert(med1Details.molecules === 'Ibuprofen 400mg, Paracetamol 325mg, Caffeine 30mg', 'MOLECULES field is intact and editable');
    assert(med1Details.brand_name === 'Sanofi India', 'Brand name is correctly stored');
    assert(med1Details.purchase_price === 28.50, 'Purchase price is accurately stored');

    // -------------------------------------------------------------
    // WORKFLOW 6: Advanced Multi-Attribute & Molecule Search
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 6: Advanced Multi-Attribute & Molecule Search');
    // Search by product name
    const searchByName = medicineService.getAllMedicines('Combiflam');
    assert(searchByName.length === 1 && searchByName[0].product_name.includes('Combiflam'), 'Found by product name');

    // Search by brand name
    const searchByBrand = medicineService.getAllMedicines('Sanofi');
    assert(searchByBrand.length === 1, 'Found by brand name');

    // Search by barcode
    const searchByBarcode = medicineService.getAllMedicines('8901234567890');
    assert(searchByBarcode.length === 1, 'Found by barcode');

    // Dedicated Molecule Search
    const searchPara = medicineService.searchByMolecule('Paracetamol');
    assert(searchPara.length === 2, `Molecule search for "Paracetamol" returns both medicines (${searchPara.length})`);

    const searchIbu = medicineService.searchByMolecule('Ibuprofen');
    assert(searchIbu.length === 1 && searchIbu[0].product_name === 'Combiflam Plus Tablets', 'Molecule search for "Ibuprofen" returns exact match');

    const searchCaffeine = medicineService.searchByMolecule('Caffeine');
    assert(searchCaffeine.length === 1, 'Molecule search for "Caffeine" returns exact match');

    // -------------------------------------------------------------
    // WORKFLOW 7: Expiry Tracker with Visual Warning Badges
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 7: Expiry Tracker with 1M, 2M, 3M & Expired Warnings');
    const today = new Date();
    
    // Create dates
    const expiredDate = new Date(today);
    expiredDate.setDate(today.getDate() - 15); // 15 days ago
    const expDateStr = expiredDate.toISOString().split('T')[0];

    const oneMonthDate = new Date(today);
    oneMonthDate.setDate(today.getDate() + 20); // 20 days left
    const oneMonthDateStr = oneMonthDate.toISOString().split('T')[0];

    const twoMonthDate = new Date(today);
    twoMonthDate.setDate(today.getDate() + 50); // 50 days left
    const twoMonthDateStr = twoMonthDate.toISOString().split('T')[0];

    const threeMonthDate = new Date(today);
    threeMonthDate.setDate(today.getDate() + 80); // 80 days left
    const threeMonthDateStr = threeMonthDate.toISOString().split('T')[0];

    // Inward test batches for med1
    medicineService.saveBatch({
      medicineId: med1.medicineId,
      batchNumber: 'EXP-PAST-01',
      expiryDate: expDateStr,
      quantity: 5,
      purchaseRate: 25.00,
      saleRate: 40.00
    });

    medicineService.saveBatch({
      medicineId: med1.medicineId,
      batchNumber: 'EXP-1M-02',
      expiryDate: oneMonthDateStr,
      quantity: 8,
      purchaseRate: 25.00,
      saleRate: 40.00
    });

    medicineService.saveBatch({
      medicineId: med1.medicineId,
      batchNumber: 'EXP-2M-03',
      expiryDate: twoMonthDateStr,
      quantity: 12,
      purchaseRate: 25.00,
      saleRate: 40.00
    });

    medicineService.saveBatch({
      medicineId: med1.medicineId,
      batchNumber: 'EXP-3M-04',
      expiryDate: threeMonthDateStr,
      quantity: 15,
      purchaseRate: 25.00,
      saleRate: 40.00
    });

    const trackerAll = expiryTrackerService.getExpiryTrackerData('ALL');
    assert(trackerAll.summary.expiredCount >= 1, `Expired warning count: ${trackerAll.summary.expiredCount}`);
    assert(trackerAll.summary.oneMonthCount >= 1, `1 Month warning count (Orange): ${trackerAll.summary.oneMonthCount}`);
    assert(trackerAll.summary.twoMonthCount >= 1, `2 Months warning count (Yellow): ${trackerAll.summary.twoMonthCount}`);
    assert(trackerAll.summary.threeMonthCount >= 1, `3 Months warning count (Neutral): ${trackerAll.summary.threeMonthCount}`);

    const expiredFilter = expiryTrackerService.getExpiryTrackerData('EXPIRED');
    assert(expiredFilter.items.some(i => i.batch_number === 'EXP-PAST-01'), 'Expired filter correctly isolates expired batches');

    const oneMFilter = expiryTrackerService.getExpiryTrackerData('1M');
    assert(oneMFilter.items.some(i => i.batch_number === 'EXP-1M-02'), '1M filter correctly isolates 1-month batches');

    // -------------------------------------------------------------
    // WORKFLOW 8: Expiry Notification System (De-duplicated & Stored)
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 8: Expiry Notification Generation in SQLite');
    const notifs1 = expiryTrackerService.checkAndGenerateExpiryNotifications();
    assert(notifs1.newCount > 0, `Generated ${notifs1.newCount} new expiry notifications in SQLite`);

    // Verify de-duplication: calling again should not generate duplicates
    const notifs2 = expiryTrackerService.checkAndGenerateExpiryNotifications();
    assert(notifs2.newCount === 0, 'Notifications are not repeated unnecessarily (de-duplicated)');

    // Acknowledge all notifications
    const ackRes = expiryTrackerService.acknowledgeAllNotifications();
    assert(ackRes.acknowledgedCount > 0, 'All notifications successfully marked acknowledged');

    // -------------------------------------------------------------
    // WORKFLOW 9: Customer Registration for Udhar Khata
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 9: Customer Registration (Udhar Khata)');
    const custRes = customerPendingService.registerCustomer({
      name: 'Ramesh Chandra Gupta',
      phone: '9831122334',
      email: 'ramesh.gupta@example.com',
      address: 'Plot 45, Sector 1, Salt Lake, Kolkata',
      creditLimit: 10000
    });
    assert(custRes.success === true, 'Customer registered in pending management');
    const customerId = custRes.customerId;

    const searchedCust = customerPendingService.searchCustomers('Ramesh');
    assert(searchedCust.length === 1 && searchedCust[0].phone === '9831122334', 'Customer found via phone/name search');

    // -------------------------------------------------------------
    // WORKFLOW 10: Customer Pending Product Transaction (Credit Sale)
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 10: Record Pending Product Transaction (Udhar)');
    const ptxRes = customerPendingService.createPendingTransaction({
      customerId,
      items: [
        {
          productName: 'Combiflam Plus Tablets',
          batchNumber: 'CBF-2026-X',
          quantity: 2,
          unitPrice: 42.00,
          totalPrice: 84.00
        },
        {
          productName: 'Calpol 650 Suspension',
          batchNumber: 'CAL-650-B',
          quantity: 1,
          unitPrice: 55.00,
          totalPrice: 55.00
        }
      ],
      totalAmount: 139.00,
      initialPaidAmount: 39.00, // Customer paid ₹39 on the spot
      notes: 'Will clear remaining ₹100 on Friday'
    });
    assert(ptxRes.success === true, 'Pending transaction recorded with product details');
    assert(ptxRes.pendingBalance === 100.00, 'Remaining pending balance calculated accurately: ₹100.00');

    const custAfterPtx = customerPendingService.getCustomerDetails(customerId);
    assert(custAfterPtx.customer.pending_balance === 100.00, 'Customer running pending balance is ₹100.00');
    assert(custAfterPtx.transactions.length === 1, 'Transaction history logged with date and time');

    // -------------------------------------------------------------
    // WORKFLOW 11: Partial & Full Payment Recording
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 11: Partial & Full Payment Processing');
    // Pay ₹40 partial payment
    const pay1 = customerPendingService.recordPendingPayment({
      customerId,
      amount: 40.00,
      paymentMethod: 'UPI',
      notes: 'Received via PhonePe'
    });
    assert(pay1.success === true && pay1.newPendingBalance === 60.00, 'Partial payment of ₹40 reduces balance to ₹60.00');

    // Pay remaining ₹60
    const pay2 = customerPendingService.recordPendingPayment({
      customerId,
      amount: 60.00,
      paymentMethod: 'CASH',
      notes: 'Cash received at pharmacy counter'
    });
    assert(pay2.success === true && pay2.newPendingBalance === 0.00, 'Full payment of ₹60 clears balance to ₹0.00');

    const custFinal = customerPendingService.getCustomerDetails(customerId);
    assert(custFinal.customer.pending_balance === 0.00, 'Customer account is fully cleared');
    assert(custFinal.transactions[0].status === 'PAID', 'Pending transaction marked as completed PAID');

    // -------------------------------------------------------------
    // WORKFLOW 12: Customer Monthly Report & WhatsApp Sharing
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 12: Monthly Statement & WhatsApp Sharing Link');
    const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const monthlyReport = customerPendingService.getCustomerMonthlyReport(customerId, ym);
    
    assert(monthlyReport.customer.name === 'Ramesh Chandra Gupta', 'Monthly report customer details verified');
    assert(monthlyReport.transactions.length === 1, 'Transactions in billing month listed');
    assert(monthlyReport.whatsAppShareUrl.startsWith('https://wa.me/919831122334?text='), 'WhatsApp direct URL generated with Indian phone format');
    
    // Check message contents in WhatsApp URL
    const decodedMessage = decodeURIComponent(monthlyReport.whatsAppShareUrl.split('?text=')[1]);
    assert(decodedMessage.includes('AREAL CARES PHARMACY'), 'WhatsApp message contains pharmacy name');
    assert(decodedMessage.includes('Ramesh Chandra Gupta'), 'WhatsApp message contains customer name');
    assert(decodedMessage.includes('Combiflam Plus Tablets'), 'WhatsApp message contains products list');

    // -------------------------------------------------------------
    // WORKFLOW 13: Local Multi-Sheet Excel Backup (.xlsx)
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 13: Multi-Sheet Excel Export (.xlsx)');
    const excelRes = excelBackupService.exportToExcelBackup('FULL');
    assert(excelRes.success === true, `Excel backup exported to ${excelRes.filename}`);
    assert(fs.existsSync(excelRes.filePath), 'Excel file exists on disk');
    assert(excelRes.fileSize > 1000, `Excel file has valid size (${excelRes.fileSize} bytes)`);

    // Verify Excel internal sheets with SheetJS
    const workbook = XLSX.readFile(excelRes.filePath);
    const requiredSheets = [
      'Products',
      'Categories',
      'Customers',
      'Pending Payments',
      'Transactions',
      'Sales',
      'Purchases',
      'Invoices',
      'Expiry Reports'
    ];
    for (const sheet of requiredSheets) {
      assert(workbook.SheetNames.includes(sheet), `Excel workbook contains sheet "${sheet}"`);
    }

    // -------------------------------------------------------------
    // WORKFLOW 14: Local Excel Backup Restoration
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 14: Local Excel Restoration & Validation');
    db.run("DELETE FROM medicines WHERE product_name = 'Calpol 650 Suspension'");
    const restoreRes = excelBackupService.restoreFromExcelBackup(excelRes.filePath);
    assert(restoreRes.success === true, 'Excel restore succeeded with validation');
    assert(restoreRes.results.productsRestored >= 1, `Restored missing product from Excel (${restoreRes.results.productsRestored})`);
    assert(fs.existsSync(path.join(path.dirname(excelRes.filePath), restoreRes.safetyBackupFile)), 'Automatic safety backup created before restore');

    // -------------------------------------------------------------
    // WORKFLOW 15: Digital Cash Memo Generation with Official Logo
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 15: Digital Cash Memo with Official Logo');
    // First record a normal sales invoice
    const invRes = billingService.createSalesInvoice({
      customerName: 'Ananya Sen',
      customerPhone: '9830099887',
      customerAddress: 'Lake Gardens, Kolkata',
      doctorName: 'Dr. S. K. Roy, MBBS',
      paymentMode: 'CASH',
      items: [
        {
          medicineId: med1.medicineId,
          batchId: 1,
          quantity: 2,
          saleRate: 42.00,
          mrp: 45.00,
          discountPercent: 5,
          gstRate: 12
        }
      ]
    });
    assert(invRes.success === true, `Invoice #${invRes.invoiceNumber} created`);

    const invoiceDetails = billingService.getInvoiceDetails(invRes.invoiceId);
    const cashMemoHtml = printService.generateCashMemoHtml(invoiceDetails);
    assert(cashMemoHtml.includes('data:image/jpeg;base64,'), 'Digital Cash Memo HTML embeds official AREAL logo');
    assert(cashMemoHtml.includes('AREAL CARES PHARMACY'), 'Digital Cash Memo contains pharmacy name');
    assert(cashMemoHtml.includes('WB/KOL/20B/2026/894'), 'Digital Cash Memo contains Drug License number');
    assert(cashMemoHtml.includes('19AAAAA0000A1Z5'), 'Digital Cash Memo contains GSTIN');
    assert(cashMemoHtml.includes('CASH / CREDIT MEMO'), 'Traditional Cash Memo title present');

    const a4Html = printService.generateA4InvoiceHtml(invoiceDetails);
    assert(a4Html.includes('data:image/jpeg;base64,'), 'A4 Tax Invoice HTML embeds official AREAL logo');

    const thermalHtml = printService.generateThermalReceiptHtml(invoiceDetails);
    assert(thermalHtml.includes('data:image/jpeg;base64,'), 'Thermal Receipt HTML embeds official AREAL logo');

    // -------------------------------------------------------------
    // WORKFLOW 16: Financial Day Closing & Database Persistence
    // -------------------------------------------------------------
    console.log('\n>>> WORKFLOW 16: Financial Day Closing & Native Persistence');
    const trialBalance = accountingService.getTrialBalance();
    assert(trialBalance.isBalanced === true, `Trial balance is balanced (Debits: ₹${trialBalance.totalDebit}, Credits: ₹${trialBalance.totalCredit})`);

    const curAudit = auditService.getDailyAudit(today.toISOString().split('T')[0]);
    assert(curAudit.audit !== null, 'Daily audit initialized');

    // Save physical denominations
    auditService.saveCashDenominations(curAudit.audit.id, {
      count500: 2,
      count200: 5,
      count100: 10,
      count50: 10,
      count20: 0,
      count10: 0
    }, 'Audit matched by cashier');

    // Close day
    const closeDayRes = auditService.completeAuditAndCloseDay(curAudit.audit.id, 'Dr. Debabrata Roy');
    assert(closeDayRes.success === true, `Day closed. Next business date initialized: ${closeDayRes.nextBusinessDate}`);

    // Test database persistence: close and reopen SQLite connection
    db.close();
    db.initDb(testDbPath);
    const reopenedAuth = authService.isSystemRegistered();
    assert(reopenedAuth.isRegistered === true, 'Data fully persists after database restart');
    const reopenedMeds = medicineService.getAllMedicines('Combiflam');
    assert(reopenedMeds.length === 1 && reopenedMeds[0].molecules.includes('Paracetamol'), 'Medicine and MOLECULES persist cleanly across database reload');

    // Clean up test DB file
    db.close();
    if (fs.existsSync(testDbPath)) {
      try { fs.unlinkSync(testDbPath); } catch (e) {}
    }

    console.log('\n================================================================');
    console.log(`   ALL 16 WORKFLOWS VERIFIED: ${totalPassed} PASSED, ${totalFailed} FAILED`);
    console.log('================================================================');

    if (totalFailed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }

  } catch (err) {
    console.error('\n[FATAL ERROR IN TEST SUITE]:', err);
    process.exit(1);
  }
}

runAll16Workflows();
