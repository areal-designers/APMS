// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Real Google OAuth 2.0, Drive API v3 & Sheets API v4 Sync Engine
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const { google } = require('googleapis');
const http = require('http');
const url = require('url');
const db = require('../database/db');
const { REQUIRED_GOOGLE_SHEETS } = require('../database/seed');

const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/userinfo.email'
];

const LOOPBACK_PORT = 54321;
const REDIRECT_URI = `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`;

// Header definitions for all 26 Google Sheets
const SHEET_HEADERS = {
  business_profile: ['Field', 'Value', 'Updated At'],
  medicine_master: ['ID', 'Product Name', 'Generic / Salt', 'Category', 'Packing', 'Unit', 'HSN', 'GST %', 'Purchase Rate', 'MRP', 'Sale Rate', 'Rack', 'Shelf', 'Barcode', 'Created At'],
  batch_inventory: ['Batch ID', 'Medicine ID', 'Product Name', 'Batch Number', 'Mfg Date', 'Expiry Date', 'Quantity', 'Purchase Rate', 'MRP', 'Sale Rate', 'Status', 'Updated At'],
  stock_ledger: ['Transaction ID', 'Date', 'Product Name', 'Batch No', 'Type', 'Reference No', 'Qty In', 'Qty Out', 'Balance Qty', 'Rate', 'Remarks'],
  customers: ['Customer ID', 'Name', 'Phone', 'Address', 'GSTIN', 'Opening Balance', 'Current Balance', 'Credit Limit', 'Updated At'],
  suppliers: ['Supplier ID', 'Name', 'Distributor Name', 'Phone', 'GSTIN', 'Drug License No', 'Opening Balance', 'Current Balance', 'Updated At'],
  sales_register: ['Invoice No', 'Date', 'Customer Name', 'Phone', 'Payment Mode', 'Taxable Amount', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Net Amount', 'Status'],
  sales_returns: ['Return No', 'Date', 'Invoice No', 'Customer Name', 'Credit Note No', 'Refund Amount', 'Reason'],
  purchase_register: ['Purchase No', 'Date', 'Supplier Name', 'Supplier Bill No', 'Taxable Amount', 'CGST', 'SGST', 'IGST', 'Net Amount'],
  purchase_returns: ['Return No', 'Date', 'Supplier Name', 'Debit Note No', 'Amount', 'Reason'],
  customer_ledger: ['Date', 'Customer Name', 'Voucher Type', 'Reference No', 'Debit (Dr)', 'Credit (Cr)', 'Balance', 'Narration'],
  supplier_ledger: ['Date', 'Supplier Name', 'Voucher Type', 'Reference No', 'Debit (Dr)', 'Credit (Cr)', 'Balance', 'Narration'],
  cash_book: ['Date', 'Voucher No', 'Type', 'Cash In (Debit)', 'Cash Out (Credit)', 'Running Balance', 'Narration'],
  bank_book: ['Date', 'Voucher No', 'Type', 'Deposit (Debit)', 'Withdrawal (Credit)', 'Running Balance', 'Narration'],
  expenses: ['Date', 'Voucher No', 'Expense Head', 'Payment Mode', 'Amount', 'Payee', 'Narration'],
  income: ['Date', 'Voucher No', 'Income Head', 'Amount', 'Narration'],
  gst_register: ['Month', 'HSN Code', 'Taxable Value', 'GST Rate', 'CGST', 'SGST', 'IGST', 'Total Tax'],
  accounting_ledger: ['Entry No', 'Date', 'Account Code', 'Account Name', 'Debit', 'Credit', 'Narration'],
  daily_audit: ['Business Date', 'Opening Cash', 'Cash Sales', 'Total Sales', 'Purchases', 'Expenses', 'Expected Cash', 'Physical Cash', 'Difference', 'Status'],
  day_closing: ['Business Date', 'Closed At', 'Closed By', 'Closing Cash', 'Carried Forward', 'Next Date', 'Status'],
  user_activity_log: ['Timestamp', 'Username', 'Action', 'Module', 'Details'],
  backup_history: ['Date', 'Filename', 'File Size', 'Type', 'Cloud Synced', 'Drive File ID'],
  purchase_orders: ['PO Number', 'Date', 'Supplier', 'Total Items', 'Est Amount', 'Status'],
  payment_records: ['Voucher No', 'Date', 'Party Name', 'Party Type', 'Mode', 'Amount', 'Narration'],
  opening_balances: ['Account Code', 'Account Name', 'Group', 'Balance', 'Type'],
  financial_year_records: ['Financial Year', 'Start Date', 'End Date', 'Total Sales', 'Total Purchases', 'Net Profit']
};

let activeAuthServer = null;

// Get current Google integration status from local database
function getGoogleStatus() {
  const auth = db.get('SELECT * FROM google_auth WHERE id = 1');
  const sheets = db.all('SELECT * FROM google_sheets_registry');
  const pendingSync = db.get("SELECT COUNT(*) as count FROM sync_queue WHERE status = 'PENDING'");
  const failedSync = db.get("SELECT COUNT(*) as count FROM sync_queue WHERE status = 'FAILED'");

  return {
    isConnected: !!(auth && auth.is_connected),
    connectedEmail: auth ? auth.connected_email : null,
    folderName: auth ? auth.folder_name : null,
    folderId: auth ? auth.folder_id : null,
    lastSyncAt: auth ? auth.last_sync_at : null,
    syncStatus: auth ? auth.sync_status : 'IDLE',
    lastError: auth ? auth.last_error : null,
    hasCredentialsConfigured: !!(auth && auth.client_id && auth.client_secret),
    sheetsCount: sheets.filter(s => s.status === 'READY').length,
    totalRequiredSheets: REQUIRED_GOOGLE_SHEETS.length,
    sheets,
    pendingSyncCount: pendingSync ? pendingSync.count : 0,
    failedSyncCount: failedSync ? failedSync.count : 0
  };
}

// Save Owner's OAuth 2.0 Credentials (Client ID & Client Secret)
function saveOAuthCredentials(clientId, clientSecret) {
  if (!clientId || !clientSecret) {
    throw new Error('Both Client ID and Client Secret are required');
  }

  db.run(`
    UPDATE google_auth SET
      client_id = ?, client_secret = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
  `, [clientId.trim(), clientSecret.trim()]);

  return { success: true };
}

// Create OAuth2 client
function getOAuth2Client() {
  const auth = db.get('SELECT client_id, client_secret, access_token, refresh_token FROM google_auth WHERE id = 1');
  if (!auth || !auth.client_id || !auth.client_secret) {
    throw new Error('Google OAuth credentials not configured in APMS Settings');
  }

  const oauth2Client = new google.auth.OAuth2(
    auth.client_id,
    auth.client_secret,
    REDIRECT_URI
  );

  if (auth.refresh_token) {
    oauth2Client.setCredentials({
      access_token: auth.access_token,
      refresh_token: auth.refresh_token
    });
  }

  return oauth2Client;
}

// Generate Google Auth URL and launch local loopback listener
function startGoogleOAuthFlow(onSuccessCallback, onErrorCallback) {
  const oauth2Client = getOAuth2Client();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES
  });

  // Close any existing server
  if (activeAuthServer) {
    activeAuthServer.close();
    activeAuthServer = null;
  }

  // Create temporary loopback HTTP server to receive authorization code
  activeAuthServer = http.createServer(async (req, res) => {
    try {
      const parsedUrl = url.parse(req.url, true);
      if (parsedUrl.pathname === '/oauth2callback') {
        const code = parsedUrl.query.code;
        const error = parsedUrl.query.error;

        if (error) {
          res.writeHead(400, { 'Content-Type': 'text/html' });
          res.end(`<h1>APMS Google Connection Failed</h1><p>${error}</p>`);
          if (onErrorCallback) onErrorCallback(new Error(error));
          return;
        }

        if (code) {
          const { tokens } = await oauth2Client.getToken(code);
          oauth2Client.setCredentials(tokens);

          // Get connected user email
          const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
          const userInfo = await oauth2.userinfo.get();
          const email = userInfo.data.email;

          // Update local DB
          db.run(`
            UPDATE google_auth SET
              is_connected = 1,
              access_token = ?,
              refresh_token = COALESCE(?, refresh_token),
              connected_email = ?,
              connected_at = CURRENT_TIMESTAMP,
              sync_status = 'IDLE',
              last_error = NULL
            WHERE id = 1
          `, [tokens.access_token, tokens.refresh_token, email]);

          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <html>
              <body style="font-family:sans-serif; text-align:center; padding:50px; background:#F4F5F8;">
                <div style="background:#FFF; padding:40px; border-radius:12px; display:inline-block; box-shadow:0 4px 20px rgba(0,0,0,0.1);">
                  <h1 style="color:#35205F;">AREAL PHARMACY MANAGEMENT SOFTWARE</h1>
                  <h3 style="color:#2E7D32;">Google Drive Successfully Connected!</h3>
                  <p>Connected Account: <b>${email}</b></p>
                  <p>You can close this browser tab and return to APMS.</p>
                </div>
              </body>
            </html>
          `);

          if (activeAuthServer) {
            activeAuthServer.close();
            activeAuthServer = null;
          }

          if (onSuccessCallback) onSuccessCallback({ email });
        }
      }
    } catch (err) {
      if (onErrorCallback) onErrorCallback(err);
    }
  });

  activeAuthServer.listen(LOOPBACK_PORT, () => {
    console.log(`APMS OAuth listener active on port ${LOOPBACK_PORT}`);
  });

  return { authUrl };
}

// Automatically create Google Drive Folder and all 26 Google Sheets
async function initializeGoogleWorkspace() {
  const auth = db.get('SELECT * FROM google_auth WHERE id = 1');
  if (!auth || !auth.is_connected) {
    throw new Error('Google Account is not connected. Please connect Google Drive first.');
  }

  const business = db.get('SELECT business_name FROM business_profile LIMIT 1');
  const pharmacyName = business ? business.business_name : 'APMS Pharmacy';
  const folderTitle = `APMS - ${pharmacyName.toUpperCase()}`;

  const oauth2Client = getOAuth2Client();
  const drive = google.drive({ version: 'v3', auth: oauth2Client });
  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  // 1. Check or Create Google Drive Folder
  let folderId = auth.folder_id;
  if (!folderId) {
    const fileMetadata = {
      name: folderTitle,
      mimeType: 'application/vnd.google-apps.folder'
    };
    const folderRes = await drive.files.create({
      resource: fileMetadata,
      fields: 'id, name'
    });
    folderId = folderRes.data.id;

    db.run(`
      UPDATE google_auth SET
        folder_id = ?, folder_name = ?, last_sync_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `, [folderId, folderTitle]);
  }

  // 2. Create and initialize the 26 required Google Sheets
  const registeredSheets = db.all('SELECT * FROM google_sheets_registry');

  for (const sheetEntry of registeredSheets) {
    if (sheetEntry.status === 'READY' && sheetEntry.spreadsheet_id) {
      continue; // already created
    }

    try {
      // Create new Spreadsheet inside the Drive folder
      const createRes = await sheets.spreadsheets.create({
        resource: {
          properties: {
            title: sheetEntry.sheet_name
          }
        }
      });

      const spreadsheetId = createRes.data.spreadsheetId;
      const spreadsheetUrl = createRes.data.spreadsheetUrl;

      // Move file into the APMS folder
      await drive.files.update({
        fileId: spreadsheetId,
        addParents: folderId,
        fields: 'id, parents'
      });

      // Write Header Row
      const headers = SHEET_HEADERS[sheetEntry.sheet_key] || ['ID', 'Date', 'Details', 'Created At'];
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: 'Sheet1!A1',
        valueInputOption: 'RAW',
        resource: {
          values: [headers]
        }
      });

      // Update local registry
      db.run(`
        UPDATE google_sheets_registry SET
          spreadsheet_id = ?, spreadsheet_url = ?, status = 'READY', last_sync_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [spreadsheetId, spreadsheetUrl, sheetEntry.id]);

    } catch (err) {
      console.error(`Failed to create spreadsheet ${sheetEntry.sheet_name}:`, err.message);
      db.run('UPDATE google_sheets_registry SET status = ? WHERE id = ?', [`ERROR: ${err.message}`, sheetEntry.id]);
    }
  }

  return { success: true, folderId, folderTitle };
}

// Process pending synchronization queue
async function processSyncQueue() {
  const auth = db.get('SELECT * FROM google_auth WHERE id = 1');
  if (!auth || !auth.is_connected) {
    return { synced: 0, message: 'Google Drive not connected' };
  }

  const pendingItems = db.all(`
    SELECT * FROM sync_queue 
    WHERE status IN ('PENDING', 'FAILED') AND retry_count < 5 
    ORDER BY id ASC LIMIT 20
  `);

  if (pendingItems.length === 0) {
    return { synced: 0, message: 'Sync queue is up to date' };
  }

  const oauth2Client = getOAuth2Client();
  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  db.run("UPDATE google_auth SET sync_status = 'SYNCING' WHERE id = 1");

  let syncedCount = 0;

  for (const item of pendingItems) {
    try {
      const payload = JSON.parse(item.payload_json);
      let sheetKey = null;
      let rowValues = [];

      if (item.entity_type === 'sales_invoice') {
        sheetKey = 'sales_register';
        rowValues = [
          payload.invoiceNumber,
          payload.invoiceDate,
          payload.customerName,
          payload.customerPhone || '',
          payload.paymentMode,
          payload.taxableAmount,
          payload.cgst,
          payload.sgst,
          payload.igst,
          (payload.cgst + payload.sgst + payload.igst),
          payload.netAmount,
          'COMPLETED'
        ];
      } else if (item.entity_type === 'purchase_invoice') {
        sheetKey = 'purchase_register';
        rowValues = [
          payload.purchaseNumber,
          payload.supplierInvoiceNo,
          payload.supplierName,
          payload.taxableAmount,
          payload.cgst,
          payload.sgst,
          payload.igst,
          payload.netAmount
        ];
      } else if (item.entity_type === 'day_closing') {
        sheetKey = 'day_closing';
        rowValues = [
          payload.businessDate,
          payload.closedAt,
          payload.closedBy,
          payload.closingCash,
          payload.carriedForwardCash || payload.closingCash,
          payload.nextBusinessDate,
          'LOCKED'
        ];
      } else if (item.entity_type === 'medicine') {
        sheetKey = 'medicine_master';
        rowValues = [
          payload.id,
          payload.productName,
          '',
          payload.category,
          '',
          '',
          '3004',
          '12%',
          0,
          payload.mrp,
          payload.saleRate,
          '',
          '',
          payload.barcode,
          new Date().toISOString()
        ];
      }

      if (sheetKey) {
        const sheetReg = db.get('SELECT spreadsheet_id FROM google_sheets_registry WHERE sheet_key = ?', [sheetKey]);
        if (sheetReg && sheetReg.spreadsheet_id) {
          await sheets.spreadsheets.values.append({
            spreadsheetId: sheetReg.spreadsheet_id,
            range: 'Sheet1!A1',
            valueInputOption: 'USER_ENTERED',
            resource: {
              values: [rowValues]
            }
          });
        }
      }

      // Mark item as SYNCED
      db.run("UPDATE sync_queue SET status = 'SYNCED', synced_at = CURRENT_TIMESTAMP WHERE id = ?", [item.id]);
      syncedCount++;

    } catch (err) {
      db.run("UPDATE sync_queue SET status = 'FAILED', retry_count = retry_count + 1, error_message = ? WHERE id = ?", [err.message, item.id]);
      db.run('UPDATE google_auth SET last_error = ? WHERE id = 1', [err.message]);
    }
  }

  db.run("UPDATE google_auth SET sync_status = 'IDLE', last_sync_at = CURRENT_TIMESTAMP WHERE id = 1");
  return { synced: syncedCount, message: `Successfully synchronized ${syncedCount} records` };
}

// Disconnect Google Account
function disconnectGoogle() {
  db.run(`
    UPDATE google_auth SET
      is_connected = 0, access_token = NULL, refresh_token = NULL,
      sync_status = 'IDLE', last_sync_at = CURRENT_TIMESTAMP
    WHERE id = 1
  `);
  return { success: true };
}

module.exports = {
  getGoogleStatus,
  saveOAuthCredentials,
  startGoogleOAuthFlow,
  initializeGoogleWorkspace,
  processSyncQueue,
  disconnectGoogle
};
