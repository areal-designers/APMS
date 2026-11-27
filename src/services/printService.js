// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Digital Invoice & Traditional Cash Memo Document Generator with Official Logo
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const { getLogoDataUri } = require('./logoService');

function numberToWords(num) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n) {
    if ((n = n.toString()).length > 9) return 'overflow';
    const n_arr = ('000000000' + n).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n_arr) return '';
    let str = '';
    str += (n_arr[1] != 0) ? (a[Number(n_arr[1])] || b[n_arr[1][0]] + ' ' + a[n_arr[1][1]]) + ' Crore ' : '';
    str += (n_arr[2] != 0) ? (a[Number(n_arr[2])] || b[n_arr[2][0]] + ' ' + a[n_arr[2][1]]) + ' Lakh ' : '';
    str += (n_arr[3] != 0) ? (a[Number(n_arr[3])] || b[n_arr[3][0]] + ' ' + a[n_arr[3][1]]) + ' Thousand ' : '';
    str += (n_arr[4] != 0) ? (a[Number(n_arr[4])] || b[n_arr[4][0]] + ' ' + a[n_arr[4][1]]) + ' Hundred ' : '';
    str += (n_arr[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n_arr[5])] || b[n_arr[5][0]] + ' ' + a[n_arr[5][1]]) : '';
    return str.trim();
  }

  const rounded = Math.round(num);
  return `Rupees ${inWords(rounded)} Only`;
}

// Traditional Pharmacy Cash Memo (Clean, printable digital cash memo)
function generateCashMemoHtml(invoiceDetails) {
  const { business, items, ...inv } = invoiceDetails;
  const logoUri = getLogoDataUri();

  let itemsHtml = '';
  items.forEach((item, index) => {
    itemsHtml += `
      <tr>
        <td style="text-align:center; padding:6px 4px; border-bottom:1px solid #ddd;">${index + 1}</td>
        <td style="text-align:left; padding:6px 8px; border-bottom:1px solid #ddd;">
          <b>${item.product_name}</b>
          ${item.batch_number ? `<span style="font-size:10px; color:#555; margin-left:6px;">[Batch: ${item.batch_number}]</span>` : ''}
          ${item.expiry_date ? `<span style="font-size:10px; color:#888; margin-left:4px;">Exp: ${item.expiry_date}</span>` : ''}
        </td>
        <td style="text-align:center; padding:6px 4px; border-bottom:1px solid #ddd; font-weight:bold;">${item.quantity}</td>
        <td style="text-align:right; padding:6px 8px; border-bottom:1px solid #ddd;">₹${parseFloat(item.sale_rate || 0).toFixed(2)}</td>
        <td style="text-align:right; padding:6px 8px; border-bottom:1px solid #ddd;">${item.discount_percent > 0 ? item.discount_percent + '%' : '-'}</td>
        <td style="text-align:right; padding:6px 8px; border-bottom:1px solid #ddd; font-weight:bold;">₹${parseFloat(item.net_total || (item.quantity * item.sale_rate)).toFixed(2)}</td>
      </tr>
    `;
  });

  const amountInWords = numberToWords(inv.net_amount || 0);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Cash Memo #${inv.invoice_number}</title>
      <style>
        @page { size: A5 landscape; margin: 8mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        body {
          font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
          font-size: 11px;
          color: #1a1a1a;
          margin: 0;
          padding: 12px;
          background: #fff;
        }
        .memo-box {
          border: 2px solid #002b80;
          border-radius: 8px;
          padding: 14px;
          max-width: 780px;
          margin: 0 auto;
        }
        .memo-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 2px solid #002b80;
          padding-bottom: 10px;
          margin-bottom: 10px;
        }
        .logo-img {
          max-height: 70px;
          max-width: 140px;
          object-fit: contain;
        }
        .biz-info {
          text-align: center;
          flex: 1;
          padding: 0 10px;
        }
        .biz-title {
          font-size: 18px;
          font-weight: 800;
          color: #002b80;
          letter-spacing: 0.5px;
          margin-bottom: 3px;
        }
        .memo-meta {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          background: #f0f5ff;
          border-radius: 6px;
          padding: 8px 12px;
          margin-bottom: 10px;
          border: 1px solid #cce0ff;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        .items-table th {
          background: #002b80;
          color: #fff;
          font-weight: 700;
          padding: 6px 8px;
          font-size: 10.5px;
        }
        .totals-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-top: 1px solid #002b80;
          padding-top: 8px;
        }
      </style>
    </head>
    <body>
      <div class="memo-box">
        
        <!-- Header with Official Logo -->
        <div class="memo-header">
          ${logoUri ? `<img src="${logoUri}" alt="APMS Logo" class="logo-img" />` : '<div style="font-size:24px; font-weight:bold; color:#002b80;">APMS</div>'}
          <div class="biz-info">
            <div class="biz-title">${business ? business.business_name : 'AREAL PHARMACY'}</div>
            <div>${business ? business.address : 'Pharmacy Address'}</div>
            <div>Phone: <b>${business ? business.mobile : ''}</b> | DL No: <b>${business ? business.drug_license_no : ''}</b></div>
            ${business && business.gstin ? `<div>GSTIN: <b>${business.gstin}</b></div>` : ''}
          </div>
          <div style="text-align:right;">
            <div style="display:inline-block; border:2px solid #002b80; padding:4px 10px; border-radius:4px; font-weight:800; font-size:13px; color:#002b80; background:#f0f5ff;">
              CASH MEMO
            </div>
          </div>
        </div>

        <!-- Memo Metadata -->
        <div class="memo-meta">
          <div>
            <div><b>Memo / Inv No:</b> <span style="font-size:12px; font-weight:bold; color:#002b80;">${inv.invoice_number}</span></div>
            <div><b>Date:</b> ${inv.invoice_date} &nbsp; <b>Time:</b> ${inv.invoice_time || new Date().toLocaleTimeString()}</div>
            ${inv.doctor_name ? `<div><b>Doctor:</b> Dr. ${inv.doctor_name}</div>` : ''}
          </div>
          <div>
            <div><b>Customer:</b> <span style="font-weight:bold;">${inv.customer_name || 'Counter Customer'}</span></div>
            <div><b>Phone:</b> ${inv.customer_phone || '-'}</div>
            <div><b>Payment:</b> ${inv.payment_mode || 'CASH'}</div>
          </div>
        </div>

        <!-- Items Table -->
        <table class="items-table">
          <thead>
            <tr>
              <th style="width:5%; text-align:center;">#</th>
              <th style="width:45%; text-align:left;">Description / Medicine</th>
              <th style="width:10%; text-align:center;">Qty</th>
              <th style="width:12%; text-align:right;">Rate</th>
              <th style="width:10%; text-align:right;">Disc</th>
              <th style="width:18%; text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <!-- Totals & Signatures -->
        <div class="totals-section">
          <div style="width:55%;">
            <div><b>Amount in Words:</b><br/><em>${amountInWords}</em></div>
            <div style="margin-top:14px; font-size:10px; color:#555;">
              * Goods once sold can be exchanged within 7 days in original packing.<br/>
              * Keep medicines in cool & dry place.
            </div>
          </div>
          <div style="width:40%;">
            <table style="width:100%; font-size:12px; line-height:1.6;">
              <tr>
                <td>Subtotal:</td>
                <td style="text-align:right;">₹${parseFloat(inv.taxable_amount || inv.subtotal || 0).toFixed(2)}</td>
              </tr>
              ${inv.total_tax > 0 ? `
              <tr>
                <td>GST (CGST+SGST):</td>
                <td style="text-align:right;">₹${parseFloat(inv.total_tax).toFixed(2)}</td>
              </tr>` : ''}
              ${inv.discount_amount > 0 ? `
              <tr>
                <td>Discount:</td>
                <td style="text-align:right;">-₹${parseFloat(inv.discount_amount).toFixed(2)}</td>
              </tr>` : ''}
              <tr style="font-size:15px; font-weight:900; color:#002b80; border-top:1px solid #002b80; border-bottom:1px solid #002b80;">
                <td style="padding:4px 0;">NET AMOUNT:</td>
                <td style="text-align:right; padding:4px 0;">₹${parseFloat(inv.net_amount || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Paid Amount:</td>
                <td style="text-align:right; font-weight:bold;">₹${parseFloat(inv.paid_amount || inv.net_amount || 0).toFixed(2)}</td>
              </tr>
              ${inv.balance_amount > 0 ? `
              <tr style="color:#d32f2f; font-weight:bold;">
                <td>Balance Due:</td>
                <td style="text-align:right;">₹${parseFloat(inv.balance_amount).toFixed(2)}</td>
              </tr>` : ''}
            </table>
            <div style="margin-top:22px; text-align:right; font-weight:bold; font-size:10.5px;">
              For ${business ? business.business_name : 'AREAL PHARMACY'}<br/>
              <span style="display:inline-block; margin-top:20px; border-top:1px dashed #333; padding-top:2px;">Pharmacist / Cashier</span>
            </div>
          </div>
        </div>

      </div>
    </body>
    </html>
  `;
}

// Thermal 80mm / 58mm Receipt
function generateThermalReceiptHtml(invoiceDetails, paperWidth = '80mm') {
  const { business, items, ...inv } = invoiceDetails;
  const is58 = paperWidth === '58mm';
  const logoUri = getLogoDataUri();

  let itemsHtml = '';
  items.forEach((item) => {
    itemsHtml += `
      <tr>
        <td style="text-align:left; padding:2px 0;">
          <b>${item.product_name}</b><br/>
          <small>B:${item.batch_number || '-'} Exp:${item.expiry_date || '-'}</small>
        </td>
        <td style="text-align:center; padding:2px 0;">${item.quantity}</td>
        <td style="text-align:right; padding:2px 0;">₹${parseFloat(item.sale_rate || 0).toFixed(2)}</td>
        <td style="text-align:right; padding:2px 0;">₹${parseFloat(item.net_total || (item.quantity * item.sale_rate)).toFixed(2)}</td>
      </tr>
    `;
  });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Receipt #${inv.invoice_number}</title>
      <style>
        @page { size: ${paperWidth} auto; margin: 0; }
        body {
          font-family: 'Consolas', 'Courier New', monospace;
          font-size: ${is58 ? '10px' : '12px'};
          margin: 0;
          padding: 8px;
          color: #000;
          line-height: 1.25;
          background: #fff;
        }
        .center { text-align: center; }
        .dashed { border-top: 1px dashed #000; margin: 5px 0; }
        table { width: 100%; border-collapse: collapse; }
        .logo-thermal { max-height: 48px; max-width: 100px; margin-bottom: 4px; }
      </style>
    </head>
    <body>
      <div class="center">
        ${logoUri ? `<img src="${logoUri}" alt="APMS Logo" class="logo-thermal" /><br/>` : ''}
        <div style="font-size:14px; font-weight:bold;">${business ? business.business_name : 'APMS PHARMACY'}</div>
        <div>${business ? business.address : ''}</div>
        <div>Phone: ${business ? business.mobile : ''} | DL: ${business ? business.drug_license_no : ''}</div>
      </div>

      <div class="dashed"></div>
      <div><b>Bill No:</b> ${inv.invoice_number}</div>
      <div><b>Date:</b> ${inv.invoice_date} &nbsp; <b>Time:</b> ${inv.invoice_time || new Date().toLocaleTimeString()}</div>
      <div><b>Customer:</b> ${inv.customer_name || 'Counter Customer'} ${inv.customer_phone ? '(' + inv.customer_phone + ')' : ''}</div>
      ${inv.doctor_name ? `<div><b>Doctor:</b> Dr. ${inv.doctor_name}</div>` : ''}
      <div class="dashed"></div>

      <table>
        <thead>
          <tr style="border-bottom:1px dashed #000;">
            <th style="text-align:left;">Item</th>
            <th style="text-align:center;">Qty</th>
            <th style="text-align:right;">Rate</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="dashed"></div>
      <table>
        <tr>
          <td>Subtotal:</td>
          <td style="text-align:right;">₹${parseFloat(inv.taxable_amount || inv.subtotal || 0).toFixed(2)}</td>
        </tr>
        ${inv.total_tax > 0 ? `
        <tr>
          <td>GST:</td>
          <td style="text-align:right;">₹${parseFloat(inv.total_tax).toFixed(2)}</td>
        </tr>` : ''}
        ${inv.discount_amount > 0 ? `
        <tr>
          <td>Discount:</td>
          <td style="text-align:right;">-₹${parseFloat(inv.discount_amount).toFixed(2)}</td>
        </tr>` : ''}
        <tr style="font-size:14px; font-weight:bold;">
          <td>TOTAL:</td>
          <td style="text-align:right;">₹${parseFloat(inv.net_amount || 0).toFixed(2)}</td>
        </tr>
        <tr>
          <td>Paid:</td>
          <td style="text-align:right;">₹${parseFloat(inv.paid_amount || inv.net_amount || 0).toFixed(2)}</td>
        </tr>
        ${inv.balance_amount > 0 ? `
        <tr style="color:red; font-weight:bold;">
          <td>Balance Due:</td>
          <td style="text-align:right;">₹${parseFloat(inv.balance_amount).toFixed(2)}</td>
        </tr>` : ''}
      </table>

      <div class="dashed"></div>
      <div class="center" style="font-size:10px; margin-top:6px;">
        <div>Thank you! Work freely with APMS.</div>
        <div style="margin-top:2px; font-weight:bold;">AREAL PHARMACY MANAGEMENT SOFTWARE</div>
      </div>
    </body>
    </html>
  `;
}

// A4 Standard GST Tax Invoice
function generateA4InvoiceHtml(invoiceDetails) {
  const { business, items, ...inv } = invoiceDetails;
  const logoUri = getLogoDataUri();

  let itemsHtml = '';
  items.forEach((item, index) => {
    itemsHtml += `
      <tr>
        <td style="text-align:center;">${index + 1}</td>
        <td style="text-align:left;">
          <b>${item.product_name}</b>
          ${item.packing ? `<br/><small style="color:#666;">Packing: ${item.packing}</small>` : ''}
        </td>
        <td style="text-align:center;">${item.hsn_code || '3004'}</td>
        <td style="text-align:center;">${item.batch_number || '-'}</td>
        <td style="text-align:center;">${item.expiry_date || '-'}</td>
        <td style="text-align:center; font-weight:bold;">${item.quantity}</td>
        <td style="text-align:right;">₹${parseFloat(item.mrp || item.sale_rate || 0).toFixed(2)}</td>
        <td style="text-align:right;">₹${parseFloat(item.sale_rate || 0).toFixed(2)}</td>
        <td style="text-align:right;">${item.discount_percent > 0 ? item.discount_percent + '%' : '-'}</td>
        <td style="text-align:right;">₹${parseFloat(item.taxable_value || (item.quantity * item.sale_rate)).toFixed(2)}</td>
        <td style="text-align:center;">${item.gst_rate || 12}%</td>
        <td style="text-align:right; font-weight:bold;">₹${parseFloat(item.net_total || (item.quantity * item.sale_rate)).toFixed(2)}</td>
      </tr>
    `;
  });

  const amountInWords = numberToWords(inv.net_amount || 0);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Tax Invoice #${inv.invoice_number}</title>
      <style>
        @page { size: A4; margin: 10mm; }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          font-size: 11px;
          color: #222;
          margin: 0;
          padding: 0;
        }
        .invoice-border {
          border: 2px solid #002b80;
          border-radius: 6px;
          overflow: hidden;
        }
        .header-table {
          width: 100%;
          border-bottom: 2px solid #002b80;
          border-collapse: collapse;
        }
        .logo-img-a4 {
          max-height: 80px;
          max-width: 160px;
          object-fit: contain;
        }
        .meta-table, .items-table, .totals-table {
          width: 100%;
          border-collapse: collapse;
        }
        .items-table th {
          background: #002b80;
          color: #fff;
          padding: 6px;
          font-size: 10.5px;
        }
        .items-table td {
          padding: 6px 4px;
          border-bottom: 1px solid #ddd;
        }
      </style>
    </head>
    <body>
      <div class="invoice-border">
        
        <!-- Header -->
        <table class="header-table">
          <tr>
            <td style="width:25%; padding:10px; text-align:center; vertical-align:middle;">
              ${logoUri ? `<img src="${logoUri}" alt="APMS Logo" class="logo-img-a4" />` : '<div style="font-size:24px; font-weight:bold; color:#002b80;">APMS</div>'}
            </td>
            <td style="width:50%; padding:10px; text-align:center;">
              <h2 style="color:#002b80; margin:0 0 4px 0; font-size:18px;">${business ? business.business_name : 'AREAL PHARMACY'}</h2>
              <div>${business ? business.address : ''}, ${business ? business.city : ''} - ${business ? business.pincode : ''}</div>
              <div><b>DL No:</b> ${business ? business.drug_license_no : ''} &nbsp;|&nbsp; <b>GSTIN:</b> ${business ? business.gstin : 'UNREGISTERED'}</div>
              <div><b>Phone:</b> ${business ? business.mobile : ''} &nbsp;|&nbsp; <b>Email:</b> ${business ? business.email : ''}</div>
            </td>
            <td style="width:25%; padding:10px; text-align:right; vertical-align:top;">
              <div style="display:inline-block; background:#002b80; color:#fff; font-weight:bold; padding:4px 10px; border-radius:4px; font-size:12px;">TAX INVOICE</div>
              <div style="margin-top:6px;"><b>Inv No:</b> <span style="color:#002b80; font-weight:bold;">${inv.invoice_number}</span></div>
              <div><b>Date:</b> ${inv.invoice_date}</div>
              <div><b>Time:</b> ${inv.invoice_time || new Date().toLocaleTimeString()}</div>
            </td>
          </tr>
        </table>

        <!-- Buyer Details -->
        <table class="meta-table" style="background:#f4f8ff; border-bottom:1px solid #002b80;">
          <tr>
            <td style="padding:8px 12px; width:50%; vertical-align:top; border-right:1px solid #cce0ff;">
              <div><b>Billed To:</b> ${inv.customer_name || 'Counter Customer'}</div>
              <div><b>Phone:</b> ${inv.customer_phone || '-'}</div>
              <div><b>GSTIN:</b> ${inv.customer_gstin || 'Unregistered'}</div>
            </td>
            <td style="padding:8px 12px; width:50%; vertical-align:top;">
              <div><b>Doctor:</b> ${inv.doctor_name ? 'Dr. ' + inv.doctor_name : 'Registered Practitioner'}</div>
              <div><b>Doctor Reg No:</b> ${inv.doctor_reg_no || '-'}</div>
              <div><b>Payment Mode:</b> ${inv.payment_mode || 'CASH'}</div>
            </td>
          </tr>
        </table>

        <!-- Items Table -->
        <table class="items-table">
          <thead>
            <tr>
              <th style="width:4%;">#</th>
              <th style="width:34%; text-align:left;">Medicine / Product</th>
              <th style="width:8%;">HSN</th>
              <th style="width:10%;">Batch</th>
              <th style="width:9%;">Expiry</th>
              <th style="width:6%;">Qty</th>
              <th style="width:8%; text-align:right;">MRP</th>
              <th style="width:8%; text-align:right;">Rate</th>
              <th style="width:5%; text-align:right;">Disc%</th>
              <th style="width:8%; text-align:right;">Taxable</th>
              <th style="width:5%;">GST%</th>
              <th style="width:11%; text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <!-- Totals & Footer -->
        <table class="totals-table" style="padding:10px;">
          <tr>
            <td style="width:60%; padding:10px; vertical-align:top; border-right:1px solid #002b80;">
              <div><b>Amount in Words:</b><br/><em>${amountInWords}</em></div>
              <div style="margin-top:16px; font-size:10px; color:#555;">
                <b>Terms & Conditions:</b><br/>
                1. Goods once sold will be taken back or exchanged within 7 days with bill.<br/>
                2. Medicines must be stored under manufacturer specified temperatures.<br/>
                3. Subject to local state jurisdiction.
              </div>
            </td>
            <td style="width:40%; padding:10px; vertical-align:top;">
              <table style="width:100%; font-size:12px; line-height:1.7;">
                <tr>
                  <td>Taxable Value:</td>
                  <td style="text-align:right;">₹${parseFloat(inv.taxable_amount || 0).toFixed(2)}</td>
                </tr>
                <tr>
                  <td>CGST + SGST:</td>
                  <td style="text-align:right;">₹${parseFloat(inv.total_tax || 0).toFixed(2)}</td>
                </tr>
                ${inv.discount_amount > 0 ? `
                <tr>
                  <td>Discount:</td>
                  <td style="text-align:right;">-₹${parseFloat(inv.discount_amount).toFixed(2)}</td>
                </tr>` : ''}
                <tr style="font-size:15px; font-weight:bold; background:#e6f0ff; color:#002b80;">
                  <td style="padding:4px;">GRAND TOTAL:</td>
                  <td style="text-align:right; padding:4px;">₹${parseFloat(inv.net_amount || 0).toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Paid Amount:</td>
                  <td style="text-align:right; font-weight:bold;">₹${parseFloat(inv.paid_amount || inv.net_amount || 0).toFixed(2)}</td>
                </tr>
                ${inv.balance_amount > 0 ? `
                <tr style="color:#d32f2f; font-weight:bold;">
                  <td>Balance Due:</td>
                  <td style="text-align:right;">₹${parseFloat(inv.balance_amount).toFixed(2)}</td>
                </tr>` : ''}
              </table>

              <div style="margin-top:28px; text-align:right;">
                <div>For <b>${business ? business.business_name : 'AREAL PHARMACY'}</b></div>
                <div style="margin-top:24px; font-weight:bold;">Authorized Signatory</div>
              </div>
            </td>
          </tr>
        </table>

      </div>
    </body>
    </html>
  `;
}

module.exports = {
  numberToWords,
  generateCashMemoHtml,
  generateThermalReceiptHtml,
  generateA4InvoiceHtml
};
