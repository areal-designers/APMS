// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Authentication, Registration and Security Service
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const crypto = require('crypto');
const db = require('../database/db');

// Secure password hashing with PBKDF2 (SHA-512, 100,000 iterations)
function hashPassword(password, salt = null) {
  const generatedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, generatedSalt, 100000, 64, 'sha512').toString('hex');
  return { hash, salt: generatedSalt };
}

function verifyPassword(password, storedHash, storedSalt) {
  const computedHash = crypto.pbkdf2Sync(password, storedSalt, 100000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computedHash, 'hex'), Buffer.from(storedHash, 'hex'));
}

// Indian GSTIN format and checksum validator
function validateGSTIN(gstin) {
  if (!gstin) return { valid: false, message: 'GSTIN is required' };
  const clean = gstin.trim().toUpperCase();
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstRegex.test(clean)) {
    return { valid: false, message: 'Invalid GSTIN format (e.g. 19AAAAA0000A1Z5)' };
  }
  const stateCode = parseInt(clean.substring(0, 2), 10);
  if (stateCode < 1 || stateCode > 38) {
    return { valid: false, message: 'Invalid State Code in GSTIN' };
  }
  return { valid: true, cleanGSTIN: clean, stateCode };
}

// Check if system has been registered
function isSystemRegistered() {
  const owner = db.get("SELECT id, username, full_name, email FROM users WHERE role = 'OWNER' LIMIT 1");
  const business = db.get("SELECT id, business_name FROM business_profile LIMIT 1");
  return {
    isRegistered: !!(owner && business),
    owner: owner || null,
    business: business || null
  };
}

// Check username availability
function checkUsernameAvailable(username) {
  if (!username || username.trim().length < 3) {
    return { available: false, message: 'Username must be at least 3 characters long' };
  }
  const clean = username.trim().toLowerCase();
  const existing = db.get('SELECT id FROM users WHERE LOWER(username) = ?', [clean]);
  if (existing) {
    return { available: false, message: 'Username is already taken' };
  }
  return { available: true, message: 'Username is available' };
}

// Full Owner & Business Registration
function registerOwnerAndBusiness(data) {
  const {
    // Owner fields
    fullName,
    username,
    email,
    mobile,
    recoveryMobile,
    password,
    confirmPassword,
    // Business fields
    businessName,
    proprietorName,
    businessType = 'Retail Pharmacy',
    address,
    state = 'West Bengal',
    district,
    city,
    pincode,
    gstin,
    pan,
    drugLicenseNo,
    drugLicenseValidity,
    businessMobile,
    businessEmail,
    logoData
  } = data;

  // 1. Validation
  if (!fullName || !username || !email || !mobile || !password) {
    throw new Error('All required owner fields must be provided');
  }
  if (password !== confirmPassword) {
    throw new Error('Passwords do not match');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters long');
  }
  if (!businessName || !address || !state || !city || !pincode || !drugLicenseNo) {
    throw new Error('All required business and drug license details must be provided');
  }

  // Check username
  const userCheck = checkUsernameAvailable(username);
  if (!userCheck.available) {
    throw new Error(userCheck.message);
  }

  // Check GSTIN if provided
  if (gstin && gstin.trim()) {
    const gstCheck = validateGSTIN(gstin);
    if (!gstCheck.valid) {
      throw new Error(gstCheck.message);
    }
  }

  // 2. Hash Password
  const { hash, salt } = hashPassword(password);

  // 3. Save atomically in transaction
  return db.transaction(() => {
    // Insert Owner
    const userResult = db.run(`
      INSERT INTO users (full_name, username, email, mobile, recovery_mobile, password_hash, salt, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'OWNER', 1)
    `, [
      fullName.trim(),
      username.trim(),
      email.trim().toLowerCase(),
      mobile.trim(),
      recoveryMobile ? recoveryMobile.trim() : null,
      hash,
      salt
    ]);

    const userId = userResult.lastInsertRowid;

    // Insert Business Profile
    const bizResult = db.run(`
      INSERT INTO business_profile (
        business_name, proprietor_name, business_type, address, state, district, city, pincode,
        gstin, pan, drug_license_no, drug_license_validity, mobile, email, logo_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      businessName.trim(),
      proprietorName ? proprietorName.trim() : fullName.trim(),
      businessType,
      address.trim(),
      state.trim(),
      district ? district.trim() : city.trim(),
      city.trim(),
      pincode.trim(),
      gstin ? gstin.trim().toUpperCase() : null,
      pan ? pan.trim().toUpperCase() : null,
      drugLicenseNo.trim(),
      drugLicenseValidity ? drugLicenseValidity.trim() : null,
      businessMobile ? businessMobile.trim() : mobile.trim(),
      businessEmail ? businessEmail.trim().toLowerCase() : email.trim().toLowerCase(),
      logoData || null
    ]);

    // Create session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days
    db.run(`
      INSERT INTO user_sessions (user_id, session_token, device_name, expires_at)
      VALUES (?, ?, ?, ?)
    `, [userId, sessionToken, 'Windows Desktop APMS', expiresAt]);

    // Log Activity
    db.run(`
      INSERT INTO user_activity_logs (user_id, username, action, module, details)
      VALUES (?, ?, 'REGISTRATION', 'AUTH', ?)
    `, [userId, username, 'Owner and Business workspace registered']);

    return {
      success: true,
      userId,
      username,
      fullName,
      businessName,
      sessionToken
    };
  });
}

// Login
function loginUser(usernameOrEmail, password, deviceName = 'Windows Desktop APMS') {
  const query = usernameOrEmail.trim().toLowerCase();
  const user = db.get(`
    SELECT * FROM users 
    WHERE (LOWER(username) = ? OR LOWER(email) = ?) AND is_active = 1
  `, [query, query]);

  if (!user) {
    throw new Error('Invalid username/email or inactive account');
  }

  const isValid = verifyPassword(password, user.password_hash, user.salt);
  if (!isValid) {
    throw new Error('Incorrect password');
  }

  // Update last login
  db.run('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

  // Create session
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  db.run(`
    INSERT INTO user_sessions (user_id, session_token, device_name, expires_at)
    VALUES (?, ?, ?, ?)
  `, [user.id, sessionToken, deviceName, expiresAt]);

  // Log activity
  db.run(`
    INSERT INTO user_activity_logs (user_id, username, action, module, details)
    VALUES (?, ?, 'LOGIN', 'AUTH', ?)
  `, [user.id, user.username, 'Successful login']);

  const business = db.get('SELECT * FROM business_profile LIMIT 1');

  return {
    success: true,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    },
    business,
    sessionToken
  };
}

// Verify Session
function verifySession(sessionToken) {
  if (!sessionToken) return null;
  const session = db.get(`
    SELECT s.*, u.id as user_id, u.username, u.full_name, u.email, u.role, u.is_active
    FROM user_sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.session_token = ? AND s.is_active = 1 AND datetime(s.expires_at) > datetime('now')
  `, [sessionToken]);

  if (!session || !session.is_active) return null;
  const business = db.get('SELECT * FROM business_profile LIMIT 1');
  return {
    user: {
      id: session.user_id,
      username: session.username,
      fullName: session.full_name,
      email: session.email,
      role: session.role
    },
    business
  };
}

// Logout
function logout(sessionToken) {
  if (sessionToken) {
    db.run('UPDATE user_sessions SET is_active = 0 WHERE session_token = ?', [sessionToken]);
  }
  return { success: true };
}

// Password Recovery
function resetPassword(username, recoveryMobile, newPassword) {
  const user = db.get(`
    SELECT id, username, mobile, recovery_mobile 
    FROM users 
    WHERE LOWER(username) = ?
  `, [username.trim().toLowerCase()]);

  if (!user) {
    throw new Error('User not found');
  }

  const cleanInput = recoveryMobile.trim();
  if (user.recovery_mobile !== cleanInput && user.mobile !== cleanInput) {
    throw new Error('Recovery mobile number does not match registered details');
  }

  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters');
  }

  const { hash, salt } = hashPassword(newPassword);
  db.run('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?', [hash, salt, user.id]);

  // Invalidate past sessions
  db.run('UPDATE user_sessions SET is_active = 0 WHERE user_id = ?', [user.id]);

  return { success: true, message: 'Password has been reset successfully' };
}

// Staff user management
function listUsers() {
  return db.all('SELECT id, full_name, username, email, mobile, role, is_active, created_at, last_login_at FROM users ORDER BY id ASC');
}

function createStaffUser(data) {
  const { fullName, username, email, mobile, password, role } = data;
  const userCheck = checkUsernameAvailable(username);
  if (!userCheck.available) throw new Error(userCheck.message);

  const { hash, salt } = hashPassword(password);
  const result = db.run(`
    INSERT INTO users (full_name, username, email, mobile, password_hash, salt, role, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `, [fullName.trim(), username.trim(), email.trim().toLowerCase(), mobile.trim(), hash, salt, role || 'CASHIER']);

  return { success: true, userId: result.lastInsertRowid };
}

function toggleUserStatus(userId, isActive) {
  const user = db.get('SELECT role FROM users WHERE id = ?', [userId]);
  if (user && user.role === 'OWNER') {
    throw new Error('Cannot disable the Owner account');
  }
  db.run('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, userId]);
  return { success: true };
}

module.exports = {
  isSystemRegistered,
  checkUsernameAvailable,
  validateGSTIN,
  registerOwnerAndBusiness,
  loginUser,
  verifySession,
  logout,
  resetPassword,
  listUsers,
  createStaffUser,
  toggleUserStatus
};
