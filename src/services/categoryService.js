// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Custom Product Categories Service
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

function listCategories() {
  const categories = db.all('SELECT * FROM product_categories ORDER BY name ASC');
  return categories.map(cat => {
    const countRes = db.get('SELECT COUNT(*) as count FROM medicines WHERE category = ? AND is_active = 1', [cat.name]);
    return {
      ...cat,
      productCount: countRes ? countRes.count : 0
    };
  });
}

function getCategoryById(id) {
  return db.get('SELECT * FROM product_categories WHERE id = ?', [id]);
}

function saveCategory(data) {
  const { id, description } = data;
  const name = data.name || data.categoryName;
  if (!name || !name.trim()) {
    throw new Error('Category name is required');
  }

  const cleanName = name.trim();

  if (id) {
    const existing = db.get('SELECT id FROM product_categories WHERE LOWER(name) = LOWER(?) AND id != ?', [cleanName, id]);
    if (existing) {
      throw new Error(`Category "${cleanName}" already exists`);
    }

    const oldCat = db.get('SELECT name FROM product_categories WHERE id = ?', [id]);
    db.transaction(() => {
      db.run('UPDATE product_categories SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [cleanName, description || '', id]);
      if (oldCat && oldCat.name !== cleanName) {
        db.run('UPDATE medicines SET category = ? WHERE category = ?', [cleanName, oldCat.name]);
      }
    });
    return { success: true, id: Number(id), categoryId: Number(id), name: cleanName };
  } else {
    const existing = db.get('SELECT id FROM product_categories WHERE LOWER(name) = LOWER(?)', [cleanName]);
    if (existing) {
      throw new Error(`Category "${cleanName}" already exists`);
    }
    const res = db.run('INSERT INTO product_categories (name, description) VALUES (?, ?)', [cleanName, description || '']);
    return { success: true, id: res.lastInsertRowid, categoryId: res.lastInsertRowid, name: cleanName };
  }
}

function deleteCategory(id) {
  const cat = db.get('SELECT * FROM product_categories WHERE id = ?', [id]);
  if (!cat) throw new Error('Category not found');

  const countRes = db.get('SELECT COUNT(*) as count FROM medicines WHERE category = ? AND is_active = 1', [cat.name]);
  if (countRes && countRes.count > 0) {
    throw new Error(`Cannot delete category "${cat.name}": ${countRes.count} products are currently assigned to this category.`);
  }

  db.run('DELETE FROM product_categories WHERE id = ?', [id]);
  return { success: true };
}

function getProductsByCategory(categoryName) {
  return db.all(`
    SELECT m.*,
      COALESCE(SUM(CASE WHEN b.is_blocked = 0 AND b.expiry_date >= strftime('%Y-%m', 'now') THEN b.quantity ELSE 0 END), 0) AS current_stock
    FROM medicines m
    LEFT JOIN batches b ON m.id = b.medicine_id
    WHERE m.category = ? AND m.is_active = 1
    GROUP BY m.id
    ORDER BY m.product_name ASC
  `, [categoryName]);
}

module.exports = {
  listCategories,
  getCategoryById,
  saveCategory,
  deleteCategory,
  getProductsByCategory
};
