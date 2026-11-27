# AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
**Enterprise Pharmacy ERP for Windows Desktop (Windows 10 / Windows 11)**  
Developed by: **AREAL DESIGNERS**  
Support Contact: **arealdesigners.2013@gmail.com**

---

## 🌟 Executive Overview
**AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)** is a complete, production-ready, enterprise-grade pharmacy management ERP built exclusively for Windows desktop computers. Combining the speed and keyboard workflow of **MARG ERP** with the depth and audit accuracy of **Unisolve**, APMS manages all operational, financial, clinical, and compliance requirements of modern pharmacies.

### Core Architecture
- **Desktop Platform:** Windows 10 & Windows 11 (64-bit desktop & laptop PCs).
- **Local Relational Database:** High-performance local SQLite database (`apms.sqlite`) running with Write-Ahead Logging (`WAL`), strict foreign keys, and ACID compliance for zero-latency counter billing and offline reliability.
- **Google Cloud Database Integration:** Built-in Google OAuth 2.0, Google Drive API v3, and Google Sheets API v4 integration that automatically provisions a root folder `APMS - [PHARMACY NAME]` and 26 synchronized business spreadsheets.
- **24/7 Digital Clock:** Desktop-only header and dashboard digital clock running continuously in local 24-hour time format with date and day of week.
- **Packaging:** Native Windows 64-bit portable executable (`.exe`).

---

## 🚀 Executables Location

The compiled Windows executables are located at:
1. **Single-File Portable Executable:**  
   `C:\Users\Piklu\.gemini\antigravity\scratch\apms-desktop\dist\AREAL PHARMACY MANAGEMENT SOFTWARE 1.0.0.exe`  
   *(Double-click to run anywhere without installation)*
2. **Unpacked Application Directory:**  
   `C:\Users\Piklu\.gemini\antigravity\scratch\apms-desktop\dist\win-unpacked\AREAL PHARMACY MANAGEMENT SOFTWARE.exe`  
   *(Direct instant-launch directory)*

---

## 🔑 Key Features & Modules

### 1. Owner & Business Registration Wizard
- **First-Run Onboarding:** App opens directly into owner registration. No hardcoded or default owner account exists.
- **Owner Credentials:** Full name, unique username availability checking, mobile, recovery mobile, PBKDF2 password hashing (SHA-512, 100,000 iterations with cryptographically random salt).
- **Business Identity:** Pharmacy name, proprietor name, business type, complete address, state, city, PIN code, 15-character GSTIN format validation, PAN, and Drug Licence (DL) number.
- **Google Drive Prompt:** Onboarding prompt guides the owner to connect their Google account.

### 2. Google Drive & 26 Google Sheets Database System
Automatically provisions the root Google Drive folder:
`APMS - [PHARMACY NAME]`
Inside this folder, APMS initializes and maintains the 26 required operational spreadsheets:
1. `APMS Business Profile`
2. `Medicine Master`
3. `Batch Inventory`
4. `Stock Ledger`
5. `Customers`
6. `Suppliers`
7. `Sales Register`
8. `Sales Returns`
9. `Purchase Register`
10. `Purchase Returns`
11. `Customer Ledger`
12. `Supplier Ledger`
13. `Cash Book`
14. `Bank Book`
15. `Expenses`
16. `Income`
17. `GST Register`
18. `Accounting Ledger`
19. `Daily Audit`
20. `Day Closing`
21. `User Activity Log`
22. `Backup History`
23. `Purchase Orders`
24. `Payment Records`
25. `Opening Balances`
26. `Financial Year Records`

- **Sync Engine:** Automatic asynchronous sync queue (`sync_queue` table) captures every transaction, updates Google Sheets rows, tracks sync status (`PENDING`, `SYNCED`, `FAILED`), and maintains retry handling.

### 3. Fast Counter Billing (POS)
- **Keyboard Workflow:** Designed for rapid counter dispensing with shortcut keys (`F2` to open, `F7` to hold bill, `F8` to resume, `F12` to complete sale).
- **Search Capabilities:** Instant search across medicine brand name, generic name, salt composition, and barcode scanner wedge inputs.
- **FEFO Engine:** Automatically selects and recommends the earliest expiring active batch.
- **Expired Stock Blocking:** Hard protection blocking expired or quarantined batches from ordinary sale.
- **Indian GST Engine:** Real-time automatic split into CGST + SGST (Intra-state) or IGST (Inter-state).
- **Payment Modes:** Cash, UPI (with bank UPI QR code), Card, Credit (on-account), Split payment.
- **Document Output:** Dual printing engine supporting:
  - **80mm & 58mm Thermal Receipts**
  - **Standard A4 Tax Invoices** with Indian Rupees in words conversion.

### 4. Dedicated Daily Audit & Day Closing System
Accessible from the sidebar and shortcut `F6`:
- **Daily Audit Dashboard:** Real-time calculation of opening cash balance, today's cash sales, credit sales, UPI payments, card payments, bank payments, gross sales, purchases, customer collections, supplier payments, cash received, cash paid, and system expected closing cash.
- **Physical Cash Denomination Counter:** Note and coin denomination calculator (₹2000, ₹500, ₹200, ₹100, ₹50, ₹20, ₹10, and coins). Computes physical cash total and exact cash difference with an explanation note.
- **Day Closing Lock:** Button **"COMPLETE DAILY AUDIT & CLOSE DAY"** locks the closed business day against ordinary modification (`is_closed_day = 1`), records closing timestamp and snapshot, and queues sync to Google Sheets.
- **Automatic Next-Day Opening:** Advances the business date, carries forward physical closing cash as the next day's opening cash, and presents a clean daily transaction view while locking past history.

### 5. Double-Entry Accounting
- **Chart of Accounts:** Seeded with 26 standard pharmacy accounts across Assets, Liabilities, Equity, Revenue, and Expenses.
- **Ledgers & Books:** Cash Book, Bank Book, Day Book, General Ledger.
- **Vouchers:** Receipt Vouchers, Payment Vouchers, Contra Vouchers (Cash to Bank / Bank to Cash), and Expense Vouchers.
- **Financial Statements:** Live **Trial Balance** (Dr = Cr validation), **Profit & Loss Statement** (Gross Profit, Operating Expenses, Net Profit), and **Balance Sheet** (Assets = Liabilities + Equity).

### 6. Indian GST (GSTR-1 & GSTR-3B)
- **GSTR-1:** B2B registered invoices, B2CS retail counter sales, and HSN Table 12 summary.
- **GSTR-3B:** Outward taxable supplies, eligible Input Tax Credit (ITC) from distributor inward bills, and net GST payable / refund calculations.
- **Export:** Exportable to JSON and CSV formats for GST offline tools.

### 7. Regulatory Compliance (Schedule H / H1 / NDPS)
- **Controlled Drugs Register:** Automatically records dispensing of Schedule H, Schedule H1, and NDPS narcotics.
- **Details Captured:** Dispensing date, patient name, patient address, drug name, batch number, quantity, doctor name, doctor registration number, and pharmacist verification.
- **Audit Ready:** Inspection-ready printable and exportable reports.

### 8. Expiry & Reorder Management
- **Near-Expiry Alerts:** Categorized filtering for batches expiring within 30, 60, and 90 days.
- **Shortage List:** Displays items at or below reorder level with shortage quantity calculation for purchase orders.

### 9. Backup & Disaster Recovery
- **Database Snapshots:** Full JSON and SQLite backup creation.
- **Cloud Upload:** Automatically uploads backups to the pharmacy's Google Drive backup folder.
- **Restoration:** Built-in restoration engine with transaction safety and data validation.

### 10. Technical Support Centre
- **Brand:** AREAL DESIGNERS
- **Email:** `arealdesigners.2013@gmail.com`
- **Ticket Submission:** Integrated support ticket generator with automated system diagnostics export (OS, memory, database size, sync status).

---

## ⌨️ Desktop Keyboard Shortcuts

| Shortcut | Function |
|---|---|
| `F1` | Open AREAL DESIGNERS Help & Support |
| `F2` | Open Fast Counter Billing (POS) |
| `F3` | Open Purchase Entry & Distributor Inwards |
| `F4` | Open Medicine Master & Batches |
| `F5` | Open Customers & Debtors Ledger |
| `F6` | Open Daily Audit & Day Closing |
| `F7` | Park / Hold Active Billing Cart |
| `F8` | Resume Parked Billing Cart |
| `F9` | Open Quick Desktop Calculator |
| `F10` | Open Accounting Books & Day Book |
| `F11` | Toggle Full Screen Mode |
| `F12` | Complete Sale & Print Invoice |
| `Esc` | Close Active Modal / Dialog |

---

## 🛠️ Verification & Test Suite
The codebase includes an automated end-to-end integration test suite (`test-system.js`) validating all 35 operational steps:
```bash
node test-system.js
```
**Results:** `35 PASSED, 0 FAILED`

---

© 2026 **AREAL DESIGNERS**. All Rights Reserved.  
Software: **AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)**
