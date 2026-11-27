// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Medicine & Product Master, Batch Inventory, Molecules & FEFO Engine
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

function isExpired(expiryDate) {
  if (!expiryDate) return false;
  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return expiryDate.slice(0, 7) < currentYearMonth;
}

function generateBarcode() {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.floor(Math.random() * 90 + 10);
  return `890${ts}${rand}`;
}

// Advanced search across name, brand, molecules, category, batch, barcode
function getAllMedicines(search = '', category = '', limit = 100, offset = 0) {
  let query = `
    SELECT 
      m.*,
      COALESCE(m.brand_name, '') AS brand_name,
      COALESCE(m.molecules, '') AS molecules,
      COALESCE(m.purchase_price, m.purchase_rate) AS purchase_price,
      COALESCE(m.selling_price, m.sale_rate) AS selling_price,
      COALESCE(SUM(CASE WHEN b.is_blocked = 0 AND b.expiry_date >= strftime('%Y-%m', 'now') THEN b.quantity ELSE 0 END), m.quantity, 0) AS current_stock,
      COALESCE(SUM(CASE WHEN b.expiry_date < strftime('%Y-%m', 'now') THEN b.quantity ELSE 0 END), 0) AS expired_stock,
      COUNT(b.id) AS batch_count
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    WHERE m.is_active = 1
  `;
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`;
    query += ` AND (
      LOWER(m.product_name) LIKE ? OR 
      LOWER(COALESCE(m.brand_name, '')) LIKE ? OR 
      LOWER(COALESCE(m.molecules, '')) LIKE ? OR 
      LOWER(COALESCE(m.generic_name, '')) LIKE ? OR 
      LOWER(COALESCE(m.category, '')) LIKE ? OR 
      LOWER(COALESCE(m.batch_number, '')) LIKE ? OR 
      m.barcode LIKE ? OR
      EXISTS (SELECT 1 FROM batches b2 WHERE b2.medicine_id = m.id AND LOWER(b2.batch_number) LIKE ?)
    )`;
    params.push(term, term, term, term, term, term, term, term);
  }

  if (category && category !== 'ALL') {
    query += ` AND m.category = ?`;
    params.push(category);
  }

  query += ` GROUP BY m.id ORDER BY m.product_name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  return db.all(query, params);
}

// Molecule-specific search: search all products containing a specific molecule
function searchByMolecule(moleculeQuery) {
  if (!moleculeQuery || !moleculeQuery.trim()) return [];
  const term = `%${moleculeQuery.trim().toLowerCase()}%`;
  return db.all(`
    SELECT m.*,
      COALESCE(m.brand_name, '') AS brand_name,
      COALESCE(m.molecules, '') AS molecules,
      COALESCE(m.selling_price, m.sale_rate) AS selling_price,
      COALESCE(SUM(CASE WHEN b.is_blocked = 0 AND b.expiry_date >= strftime('%Y-%m', 'now') THEN b.quantity ELSE 0 END), m.quantity, 0) AS current_stock
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    WHERE LOWER(COALESCE(m.molecules, '')) LIKE ?
      AND m.is_active = 1
    GROUP BY m.id
    ORDER BY current_stock DESC, m.product_name ASC
    LIMIT 50
  `, [term]);
}

function getMedicineById(id) {
  const medicine = db.get(`
    SELECT m.*,
      COALESCE(m.brand_name, '') AS brand_name,
      COALESCE(m.molecules, '') AS molecules,
      COALESCE(m.purchase_price, m.purchase_rate) AS purchase_price,
      COALESCE(m.selling_price, m.sale_rate) AS selling_price
    FROM medicines m WHERE m.id = ?
  `, [id]);
  if (!medicine) return null;

  const batches = db.all(`
    SELECT b.*, s.name as supplier_name 
    FROM batches b
    LEFT JOIN suppliers s ON b.supplier_id = s.id
    WHERE b.medicine_id = ?
    ORDER BY b.expiry_date ASC
  `, [id]);

  return {
    ...medicine,
    batches
  };
}

// Search for POS counter billing with FEFO batches
function searchMedicineForBilling(query) {
  if (!query || !query.trim()) return [];
  const term = `%${query.trim().toLowerCase()}%`;
  const barcode = query.trim();

  const medicines = db.all(`
    SELECT m.*,
      COALESCE(m.brand_name, '') AS brand_name,
      COALESCE(m.molecules, '') AS molecules,
      COALESCE(m.purchase_price, m.purchase_rate) AS purchase_price,
      COALESCE(m.selling_price, m.sale_rate) AS selling_price,
      COALESCE(SUM(CASE WHEN b.is_blocked = 0 AND b.expiry_date >= strftime('%Y-%m', 'now') THEN b.quantity ELSE 0 END), m.quantity, 0) AS total_available_stock
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    WHERE (
      m.barcode = ? OR 
      LOWER(m.product_name) LIKE ? OR 
      LOWER(COALESCE(m.brand_name, '')) LIKE ? OR 
      LOWER(COALESCE(m.molecules, '')) LIKE ? OR
      LOWER(COALESCE(m.generic_name, '')) LIKE ?
    ) AND m.is_active = 1
    GROUP BY m.id
    ORDER BY 
      CASE WHEN m.barcode = ? THEN 0 ELSE 1 END,
      m.product_name ASC
    LIMIT 25
  `, [barcode, term, term, term, term, barcode]);

  return medicines.map(med => {
    const batches = db.all(`
      SELECT * FROM batches 
      WHERE medicine_id = ? AND quantity > 0 AND is_blocked = 0 AND expiry_date >= strftime('%Y-%m', 'now')
      ORDER BY expiry_date ASC
    `, [med.id]);

    return {
      ...med,
      available_batches: batches
    };
  });
}

// Save or Update Product / Medicine
function saveMedicine(data) {
  const {
    id,
    productName,
    brandName,
    molecules, // Manually typed molecules (free text)
    genericName,
    category = 'Medicines',
    batchNumber,
    barcode,
    sku,
    packing = '10 Tab/Strip',
    unit = 'Strip',
    purchasePrice = 0.0,
    sellingPrice = 0.0,
    mrp = 0.0,
    quantity = 0,
    supplier,
    manufacturingDate,
    expiryDate,
    rack,
    shelf,
    description,
    notes,
    hsnCode = '3004',
    gstRate = 12.0,
    minStock = 10,
    reorderLevel = 20,
    prescriptionType = 'OTC',
    isActive = 1
  } = data;

  if (!productName || !productName.trim()) {
    throw new Error('Product / Medicine Name is required');
  }

  const finalBarcode = barcode && barcode.trim() ? barcode.trim() : generateBarcode();
  const finalPurchase = parseFloat(purchasePrice || 0);
  const finalSelling = parseFloat(sellingPrice || mrp || 0);
  const finalMrp = parseFloat(mrp || finalSelling || 0);
  const finalMolecules = molecules ? molecules.trim() : '';

  return db.transaction(() => {
    let medicineId = id;

    if (id) {
      db.run(`
        UPDATE medicines SET
          product_name = ?, brand_name = ?, molecules = ?, generic_name = ?,
          category = ?, batch_number = ?, barcode = ?, sku = ?,
          packing = ?, unit = ?, purchase_price = ?, purchase_rate = ?, selling_price = ?,
          sale_rate = ?, mrp = ?, quantity = ?, supplier = ?, manufacturing_date = ?,
          expiry_date = ?, rack = ?, shelf = ?, description = ?, notes = ?,
          hsn_code = ?, gst_rate = ?, min_stock = ?, reorder_level = ?,
          prescription_type = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        productName.trim(), brandName || null, finalMolecules,
        genericName || null, category, batchNumber || null, finalBarcode, sku || null,
        packing, unit, finalPurchase, finalPurchase, finalSelling,
        finalSelling, finalMrp, parseInt(quantity || 0, 10), supplier || null, manufacturingDate || null,
        expiryDate || null, rack || null, shelf || null, description || null, notes || null,
        hsnCode, gstRate, minStock, reorderLevel,
        prescriptionType, isActive ? 1 : 0, id
      ]);
    } else {
      const res = db.run(`
        INSERT INTO medicines (
          product_name, brand_name, molecules, generic_name,
          category, batch_number, barcode, sku, packing, unit, purchase_price,
          purchase_rate, selling_price, sale_rate, mrp, quantity, supplier,
          manufacturing_date, expiry_date, rack, shelf, description, notes,
          hsn_code, gst_rate, min_stock, reorder_level, prescription_type, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        productName.trim(), brandName || null, finalMolecules, genericName || null,
        category, batchNumber || null, finalBarcode, sku || null, packing, unit, finalPurchase,
        finalPurchase, finalSelling, finalSelling, finalMrp, parseInt(quantity || 0, 10), supplier || null,
        manufacturingDate || null, expiryDate || null, rack || null, shelf || null, description || null, notes || null,
        hsnCode, gstRate, minStock, reorderLevel, prescriptionType, isActive ? 1 : 0
      ]);
      medicineId = res.lastInsertRowid;
    }

    // If batch number and quantity provided, auto-sync with batches table
    if (batchNumber && batchNumber.trim() && expiryDate) {
      const bNum = batchNumber.trim().toUpperCase();
      const existingBatch = db.get('SELECT id FROM batches WHERE medicine_id = ? AND batch_number = ?', [medicineId, bNum]);
      const initialQty = parseInt(quantity || 0, 10);
      const finalBlocked = isExpired(expiryDate) ? 1 : 0;

      if (existingBatch) {
        db.run(`
          UPDATE batches SET
            expiry_date = ?, quantity = ?, purchase_rate = ?, mrp = ?, sale_rate = ?,
            is_blocked = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [expiryDate, initialQty, finalPurchase, finalMrp, finalSelling, finalBlocked, existingBatch.id]);
      } else {
        db.run(`
          INSERT INTO batches (
            medicine_id, batch_number, manufacturing_date, expiry_date, quantity,
            purchase_rate, mrp, sale_rate, supplier_name, gst_rate, is_blocked
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          medicineId, bNum, manufacturingDate || null, expiryDate, initialQty,
          finalPurchase, finalMrp, finalSelling, supplier || null, gstRate, finalBlocked
        ]);
      }
    }

    return { success: true, medicineId, barcode: finalBarcode };
  });
}

function saveBatch(data) {
  const {
    id,
    medicineId,
    batchNumber,
    manufacturingDate,
    expiryDate,
    quantity,
    freeQuantity = 0,
    purchaseRate,
    mrp,
    saleRate,
    supplierId,
    supplierName,
    gstRate = 12.0,
    scheme,
    stockLocation,
    isBlocked = 0
  } = data;

  if (!medicineId || !batchNumber || !expiryDate || quantity === undefined) {
    throw new Error('Medicine, Batch Number, Expiry Date and Quantity are required');
  }

  const finalMrp = mrp != null ? Number(mrp) : (saleRate != null ? Number(saleRate) : 0.0);
  const finalSaleRate = saleRate != null ? Number(saleRate) : finalMrp;
  const finalPurchaseRate = purchaseRate != null ? Number(purchaseRate) : 0.0;

  const expired = isExpired(expiryDate);
  const finalBlocked = expired ? 1 : (isBlocked ? 1 : 0);

  return db.transaction(() => {
    let batchId = id;
    if (id) {
      db.run(`
        UPDATE batches SET
          batch_number = ?, manufacturing_date = ?, expiry_date = ?, quantity = ?,
          free_quantity = ?, purchase_rate = ?, mrp = ?, sale_rate = ?, supplier_id = ?,
          supplier_name = ?, gst_rate = ?, scheme = ?, stock_location = ?, is_blocked = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        batchNumber.trim().toUpperCase(), manufacturingDate, expiryDate, quantity,
        freeQuantity, finalPurchaseRate, finalMrp, finalSaleRate, supplierId, supplierName, gstRate, scheme,
        stockLocation, finalBlocked, id
      ]);
    } else {
      const existing = db.get('SELECT id, quantity FROM batches WHERE medicine_id = ? AND batch_number = ?', [medicineId, batchNumber.trim().toUpperCase()]);
      if (existing) {
        db.run(`
          UPDATE batches SET
            quantity = quantity + ?, purchase_rate = ?, mrp = ?, sale_rate = ?, expiry_date = ?,
            supplier_name = COALESCE(?, supplier_name), is_blocked = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [quantity, finalPurchaseRate, finalMrp, finalSaleRate, expiryDate, supplierName, finalBlocked, existing.id]);
        batchId = existing.id;
      } else {
        const res = db.run(`
          INSERT INTO batches (
            medicine_id, batch_number, manufacturing_date, expiry_date, quantity, free_quantity,
            purchase_rate, mrp, sale_rate, supplier_id, supplier_name, gst_rate, scheme, stock_location, is_blocked
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          medicineId, batchNumber.trim().toUpperCase(), manufacturingDate, expiryDate, quantity,
          freeQuantity, finalPurchaseRate, finalMrp, finalSaleRate, supplierId, supplierName, gstRate, scheme, stockLocation, finalBlocked
        ]);
        batchId = res.lastInsertRowid;
      }
    }

    // Update medicine master quantity sum and expiry
    const stockTotal = db.get('SELECT SUM(quantity) as total FROM batches WHERE medicine_id = ?', [medicineId]);
    db.run('UPDATE medicines SET quantity = ?, batch_number = ?, expiry_date = ? WHERE id = ?', [
      stockTotal ? stockTotal.total : quantity, batchNumber.trim().toUpperCase(), expiryDate, medicineId
    ]);

    return { success: true, batchId, isBlocked: finalBlocked };
  });
}

function getInventoryValuation() {
  const result = db.get(`
    SELECT 
      COALESCE(SUM(b.quantity), 0) as total_units,
      COALESCE(SUM(b.quantity * b.purchase_rate), 0) as total_cost_valuation,
      COALESCE(SUM(b.quantity * b.mrp), 0) as total_mrp_valuation,
      COUNT(DISTINCT m.id) as total_medicines,
      COUNT(DISTINCT b.id) as total_batches
    FROM medicines m
    JOIN batches b ON m.id = b.medicine_id
    WHERE b.quantity > 0 AND b.is_blocked = 0 AND b.expiry_date >= strftime('%Y-%m', 'now')
  `);
  return result;
}

module.exports = {
  isExpired,
  generateBarcode,
  getAllMedicines,
  searchByMolecule,
  getMedicineById,
  searchMedicineForBilling,
  saveMedicine,
  saveBatch,
  getInventoryValuation
};
