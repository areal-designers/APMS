// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Pharmacy Compliance (Schedule H/H1 Registers, NDPS, Restricted Drugs)
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const db = require('../database/db');

function listScheduleHRecords(filters = {}) {
  const { scheduleType, startDate, endDate, search, limit = 50, offset = 0 } = filters;
  let query = 'SELECT * FROM schedule_h_register WHERE 1=1';
  const params = [];

  if (scheduleType && scheduleType !== 'ALL') {
    query += ' AND schedule_type = ?';
    params.push(scheduleType);
  }
  if (startDate) {
    query += ' AND dispensing_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    query += ' AND dispensing_date <= ?';
    params.push(endDate);
  }
  if (search) {
    const term = `%${search.trim().toLowerCase()}%`;
    query += ' AND (LOWER(drug_name) LIKE ? OR LOWER(patient_name) LIKE ? OR LOWER(doctor_name) LIKE ? OR batch_number LIKE ?)';
    params.push(term, term, term, term);
  }

  query += ' ORDER BY dispensing_date DESC, id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.all(query, params);
}

function verifyScheduleRecord(recordId, pharmacistName) {
  db.run(`
    UPDATE schedule_h_register SET
      pharmacist_name = ?, verified = 1
    WHERE id = ?
  `, [pharmacistName, recordId]);
  return { success: true };
}

module.exports = {
  listScheduleHRecords,
  verifyScheduleRecord
};
