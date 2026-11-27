// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Technical Support & Help Centre for AREAL DESIGNERS
// Contact: arealdesigners.2013@gmail.com

const os = require('os');
const fs = require('fs');
const db = require('../database/db');

function createSupportTicket(ticketData) {
  const { ownerName, pharmacyName, email, issueCategory, description } = ticketData;

  if (!email || !description || !issueCategory) {
    throw new Error('Email, Issue Category and Description are required');
  }

  const ticketNumber = `APMS-TCK-${Date.now().toString().slice(-6)}`;

  // Gather system diagnostics
  const dbPath = db.getDbPath();
  let dbSize = 0;
  if (fs.existsSync(dbPath)) {
    dbSize = fs.statSync(dbPath).size;
  }

  const diagnostics = {
    osPlatform: os.platform(),
    osRelease: os.release(),
    architecture: os.arch(),
    totalMemoryMB: Math.round(os.totalmem() / (1024 * 1024)),
    freeMemoryMB: Math.round(os.freemem() / (1024 * 1024)),
    dbSizeBytes: dbSize,
    nodeVersion: process.version,
    storageEngine: 'SQLite Local Database (100% Offline, Zero Cloud Dependencies)',
    appVersion: '1.0.0'
  };

  const res = db.run(`
    INSERT INTO support_tickets (
      ticket_number, owner_name, pharmacy_name, email, issue_category, description, diagnostics_summary, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')
  `, [
    ticketNumber,
    ownerName || 'Pharmacy Owner',
    pharmacyName || 'APMS Pharmacy',
    email.trim().toLowerCase(),
    issueCategory,
    description.trim(),
    JSON.stringify(diagnostics, null, 2)
  ]);

  return {
    success: true,
    ticketId: res.lastInsertRowid,
    ticketNumber,
    supportEmail: 'arealdesigners.2013@gmail.com',
    message: 'Your support ticket has been registered. Diagnostics have been attached.'
  };
}

function listSupportTickets() {
  return db.all('SELECT * FROM support_tickets ORDER BY id DESC LIMIT 50');
}

module.exports = {
  createSupportTicket,
  listSupportTickets
};
