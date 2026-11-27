// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Indian GST Management, GSTR-1, GSTR-3B & HSN Summary
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

// HSN Summary from Sales Items
function getHsnSummary(startDate, endDate) {
  let query = `
    SELECT 
      si.hsn_code,
      COUNT(DISTINCT si.id) as total_items,
      SUM(si.quantity) as total_quantity,
      m.unit,
      SUM(si.net_total) as total_value,
      SUM(si.taxable_value) as taxable_value,
      si.gst_rate,
      SUM(si.cgst_amount) as total_cgst,
      SUM(si.sgst_amount) as total_sgst,
      SUM(si.igst_amount) as total_igst,
      SUM(si.cgst_amount + si.sgst_amount + si.igst_amount) as total_tax
    FROM sales_items si
    JOIN sales_invoices inv ON si.invoice_id = inv.id
    LEFT JOIN medicines m ON si.medicine_id = m.id
    WHERE inv.status = 'ACTIVE'
  `;
  const params = [];
  if (startDate) { query += ' AND inv.invoice_date >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND inv.invoice_date <= ?'; params.push(endDate); }

  query += ' GROUP BY si.hsn_code, si.gst_rate ORDER BY si.hsn_code ASC';

  return db.all(query, params);
}

// GSTR-1 Preparation (B2B, B2C Small, HSN)
function getGstr1Report(startDate, endDate) {
  // 1. B2B Invoices (Customers having GSTIN)
  let b2bQuery = `
    SELECT 
      inv.invoice_number,
      inv.invoice_date,
      inv.net_amount as invoice_value,
      inv.customer_name,
      inv.customer_gstin,
      inv.taxable_amount,
      inv.cgst_amount,
      inv.sgst_amount,
      inv.igst_amount,
      inv.total_tax
    FROM sales_invoices inv
    WHERE inv.status = 'ACTIVE' AND inv.customer_gstin IS NOT NULL AND LENGTH(TRIM(inv.customer_gstin)) = 15
  `;
  const b2bParams = [];
  if (startDate) { b2bQuery += ' AND inv.invoice_date >= ?'; b2bParams.push(startDate); }
  if (endDate) { b2bQuery += ' AND inv.invoice_date <= ?'; b2bParams.push(endDate); }
  const b2bInvoices = db.all(b2bQuery, b2bParams);

  // 2. B2CS Invoices (Retail Counter / Unregistered Customers)
  let b2csQuery = `
    SELECT 
      si.gst_rate,
      SUM(si.taxable_value) as taxable_value,
      SUM(si.cgst_amount) as total_cgst,
      SUM(si.sgst_amount) as total_sgst,
      SUM(si.igst_amount) as total_igst,
      SUM(si.net_total) as total_value
    FROM sales_items si
    JOIN sales_invoices inv ON si.invoice_id = inv.id
    WHERE inv.status = 'ACTIVE' AND (inv.customer_gstin IS NULL OR LENGTH(TRIM(inv.customer_gstin)) != 15)
  `;
  const b2csParams = [];
  if (startDate) { b2csQuery += ' AND inv.invoice_date >= ?'; b2csParams.push(startDate); }
  if (endDate) { b2csQuery += ' AND inv.invoice_date <= ?'; b2csParams.push(endDate); }
  b2csQuery += ' GROUP BY si.gst_rate ORDER BY si.gst_rate ASC';
  const b2csSummary = db.all(b2csQuery, b2csParams);

  // 3. HSN Summary
  const hsnSummary = getHsnSummary(startDate, endDate);

  return {
    b2bInvoices,
    b2csSummary,
    hsnSummary,
    totalB2BCount: b2bInvoices.length,
    totalB2BValue: b2bInvoices.reduce((acc, row) => acc + row.invoice_value, 0)
  };
}

// GSTR-3B Monthly Return Summary
function getGstr3bSummary(startDate, endDate) {
  // Outward Taxable Supplies (Sales)
  let outQuery = `
    SELECT 
      COALESCE(SUM(taxable_amount), 0) as taxable_value,
      COALESCE(SUM(cgst_amount), 0) as cgst,
      COALESCE(SUM(sgst_amount), 0) as sgst,
      COALESCE(SUM(igst_amount), 0) as igst,
      COALESCE(SUM(total_tax), 0) as total_tax
    FROM sales_invoices
    WHERE status = 'ACTIVE'
  `;
  const outParams = [];
  if (startDate) { outQuery += ' AND invoice_date >= ?'; outParams.push(startDate); }
  if (endDate) { outQuery += ' AND invoice_date <= ?'; outParams.push(endDate); }
  const outward = db.get(outQuery, outParams);

  // Eligible ITC (Purchases)
  let inQuery = `
    SELECT 
      COALESCE(SUM(taxable_amount), 0) as taxable_value,
      COALESCE(SUM(cgst_amount), 0) as cgst,
      COALESCE(SUM(sgst_amount), 0) as sgst,
      COALESCE(SUM(igst_amount), 0) as igst,
      COALESCE(SUM(total_tax), 0) as total_tax
    FROM purchase_invoices
    WHERE status = 'ACTIVE'
  `;
  const inParams = [];
  if (startDate) { inQuery += ' AND invoice_date >= ?'; inParams.push(startDate); }
  if (endDate) { inQuery += ' AND invoice_date <= ?'; inParams.push(endDate); }
  const inward = db.get(inQuery, inParams);

  // Net GST Payable = Outward Tax - Inward ITC
  const netCgstPayable = outward.cgst - inward.cgst;
  const netSgstPayable = outward.sgst - inward.sgst;
  const netIgstPayable = outward.igst - inward.igst;
  const netTotalPayable = outward.total_tax - inward.total_tax;

  return {
    outwardSupplies: outward,
    eligibleITC: inward,
    netTaxPayable: {
      cgst: Math.round(netCgstPayable * 100) / 100,
      sgst: Math.round(netSgstPayable * 100) / 100,
      igst: Math.round(netIgstPayable * 100) / 100,
      total: Math.round(netTotalPayable * 100) / 100
    }
  };
}

module.exports = {
  getHsnSummary,
  getGstr1Report,
  getGstr3bSummary
};
