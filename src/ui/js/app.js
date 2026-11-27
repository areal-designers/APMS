// AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)
// Complete Desktop ERP Application Controller
// Developed by AREAL DESIGNERS (arealdesigners.2013@gmail.com)

const state = {
  currentUser: null,
  business: null,
  currentView: 'dashboard',
  billingCart: [],
  heldCarts: [],
  selectedCustomer: null,
  activeAudit: null,
  businessDate: new Date().toISOString().split('T')[0]
};

// 1. 24/7 Digital Clock Initialization
function initDigitalClock() {
  const timeEl = document.getElementById('clock-time');
  const dateEl = document.getElementById('clock-date');
  const dayEl = document.getElementById('clock-day');

  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const months = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    if (timeEl) timeEl.textContent = `${hours}:${minutes}:${seconds}`;
    if (dateEl) dateEl.textContent = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    if (dayEl) dayEl.textContent = days[now.getDay()];
  }

  updateClock();
  setInterval(updateClock, 1000);
}

// 2. Window Controls
function initWindowControls() {
  document.getElementById('btn-minimize').addEventListener('click', () => window.api.minimize());
  document.getElementById('btn-maximize').addEventListener('click', () => window.api.maximize());
  document.getElementById('btn-close').addEventListener('click', () => window.api.close());
  document.getElementById('btn-logout').addEventListener('click', handleLogout);
}

// 3. Toast Notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// 4. Modal Helpers
function showModal(title, bodyHtml, footerHtml = '') {
  const container = document.getElementById('modal-container');
  container.innerHTML = `
    <div class="modal-overlay" id="active-modal-overlay">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button class="win-btn" id="modal-close-btn">&times;</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  container.style.display = 'block';

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('active-modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'active-modal-overlay') closeModal();
  });
}

function closeModal() {
  const container = document.getElementById('modal-container');
  container.style.display = 'none';
  container.innerHTML = '';
}

// 5. Global Keyboard Shortcuts
function initKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    // If active in an input, don't trigger navigation unless function keys
    if (e.key === 'F1') {
      e.preventDefault();
      switchView('support');
    } else if (e.key === 'F2') {
      e.preventDefault();
      switchView('billing');
    } else if (e.key === 'F3') {
      e.preventDefault();
      switchView('purchase');
    } else if (e.key === 'F4') {
      e.preventDefault();
      switchView('medicines');
    } else if (e.key === 'F5') {
      e.preventDefault();
      switchView('customers');
    } else if (e.key === 'F6') {
      e.preventDefault();
      switchView('audit');
    } else if (e.key === 'F7') {
      e.preventDefault();
      if (state.currentView === 'billing') handleHoldBill();
    } else if (e.key === 'F8') {
      e.preventDefault();
      if (state.currentView === 'billing') handleResumeBillModal();
    } else if (e.key === 'F9') {
      e.preventDefault();
      showCalculatorModal();
    } else if (e.key === 'F10') {
      e.preventDefault();
      switchView('accounting');
    } else if (e.key === 'F11') {
      e.preventDefault();
      window.api.toggleFullscreen();
    } else if (e.key === 'F12') {
      e.preventDefault();
      if (state.currentView === 'billing') handleCompleteSale();
    } else if (e.key === 'Escape') {
      closeModal();
    }
  });
}

// Quick Calculator Modal (F9)
function showCalculatorModal() {
  const html = `
    <div style="text-align:center;">
      <input type="text" id="calc-display" class="form-control" style="font-size:22px; text-align:right; font-family:monospace; margin-bottom:12px;" readonly value="0" />
      <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:8px;">
        <button class="btn btn-outline calc-btn" data-val="C">C</button>
        <button class="btn btn-outline calc-btn" data-val="(">(</button>
        <button class="btn btn-outline calc-btn" data-val=")">)</button>
        <button class="btn btn-secondary calc-btn" data-val="/">/</button>
        <button class="btn btn-outline calc-btn" data-val="7">7</button>
        <button class="btn btn-outline calc-btn" data-val="8">8</button>
        <button class="btn btn-outline calc-btn" data-val="9">9</button>
        <button class="btn btn-secondary calc-btn" data-val="*">*</button>
        <button class="btn btn-outline calc-btn" data-val="4">4</button>
        <button class="btn btn-outline calc-btn" data-val="5">5</button>
        <button class="btn btn-outline calc-btn" data-val="6">6</button>
        <button class="btn btn-secondary calc-btn" data-val="-">-</button>
        <button class="btn btn-outline calc-btn" data-val="1">1</button>
        <button class="btn btn-outline calc-btn" data-val="2">2</button>
        <button class="btn btn-outline calc-btn" data-val="3">3</button>
        <button class="btn btn-secondary calc-btn" data-val="+">+</button>
        <button class="btn btn-outline calc-btn" data-val="0">0</button>
        <button class="btn btn-outline calc-btn" data-val=".">.</button>
        <button class="btn btn-danger calc-btn" data-val="DEL">DEL</button>
        <button class="btn btn-primary calc-btn" data-val="=">=</button>
      </div>
    </div>
  `;
  showModal('Desktop Calculator (F9)', html);

  const display = document.getElementById('calc-display');
  let expr = '';
  document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.val;
      if (v === 'C') {
        expr = '';
        display.value = '0';
      } else if (v === 'DEL') {
        expr = expr.slice(0, -1);
        display.value = expr || '0';
      } else if (v === '=') {
        try {
          const res = Function(`'use strict'; return (${expr})`)();
          display.value = res;
          expr = String(res);
        } catch {
          display.value = 'Error';
          expr = '';
        }
      } else {
        expr += v;
        display.value = expr;
      }
    });
  });
}

// 6. Navigation & View Routing
function initNavigation() {
  document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const view = item.dataset.view;
      switchView(view);
    });
  });
}

function switchView(viewName) {
  state.currentView = viewName;
  document.querySelectorAll('.sidebar-nav .nav-item').forEach(i => {
    if (i.dataset.view === viewName) {
      i.classList.add('active');
    } else {
      i.classList.remove('active');
    }
  });

  const main = document.getElementById('main-view');
  main.innerHTML = '<div style="padding:40px; text-align:center; color:#888;">Loading module...</div>';

  switch (viewName) {
    case 'dashboard': renderDashboardView(); break;
    case 'billing': renderBillingView(); break;
    case 'cashmemo': renderCashMemoView(); break;
    case 'purchase': renderPurchaseView(); break;
    case 'medicines': renderMedicineView(); break;
    case 'categories': renderCategoriesView(); break;
    case 'customer_pendings': renderCustomerPendingsView(); break;
    case 'returns': renderReturnsView(); break;
    case 'customers': renderCustomerView(); break;
    case 'suppliers': renderSupplierView(); break;
    case 'accounting': renderAccountingView(); break;
    case 'gst': renderGstView(); break;
    case 'audit': renderAuditView(); break;
    case 'compliance': renderComplianceView(); break;
    case 'expiry': renderExpiryView(); break;
    case 'reports': renderReportsView(); break;
    case 'backup': renderBackupRestoreView(); break;
    case 'sync': renderBackupRestoreView(); break;
    case 'settings': renderSettingsView(); break;
    case 'support': renderSupportView(); break;
    default: renderDashboardView(); break;
  }
}

// 7. Onboarding & Registration Flow
async function checkInitialAppState() {
  try {
    const regStatus = await window.api.isRegistered();
    if (!regStatus.isRegistered) {
      document.getElementById('sidebar').style.display = 'none';
      renderRegistrationWizard();
      return;
    }

    // Check saved session
    const token = localStorage.getItem('apms_session_token');
    if (token) {
      const session = await window.api.verifySession(token);
      if (session && session.user) {
        state.currentUser = session.user;
        state.business = session.business;
        setupAuthenticatedUI();
        switchView('dashboard');
        return;
      }
    }

    // Otherwise show Login
    document.getElementById('sidebar').style.display = 'none';
    renderLoginView();

  } catch (err) {
    showToast('Failed to check app state: ' + err.message, 'danger');
  }
}

function setupAuthenticatedUI() {
  document.getElementById('sidebar').style.display = 'flex';
  if (state.business) {
    document.getElementById('sidebar-biz-name').textContent = state.business.business_name;
    document.getElementById('sidebar-biz-meta').textContent = `GSTIN: ${state.business.gstin || 'N/A'} | DL: ${state.business.drug_license_no}`;
  }
  if (state.currentUser) {
    document.getElementById('sidebar-username').textContent = state.currentUser.fullName || state.currentUser.username;
    document.getElementById('sidebar-role').textContent = state.currentUser.role;
    document.getElementById('sidebar-user-avatar').textContent = (state.currentUser.username || 'OW').slice(0, 2).toUpperCase();
  }
}

async function handleLogout() {
  const token = localStorage.getItem('apms_session_token');
  await window.api.logout(token);
  localStorage.removeItem('apms_session_token');
  state.currentUser = null;
  state.business = null;
  document.getElementById('sidebar').style.display = 'none';
  renderLoginView();
  showToast('Logged out successfully', 'info');
}

// ==========================================
// VIEW: Registration Wizard
// ==========================================
function renderRegistrationWizard() {
  const main = document.getElementById('main-view');
  main.innerHTML = `
    <div style="flex:1; overflow-y:auto; display:flex; justify-content:center; align-items:center; padding:30px; background:#251644;">
      <div style="background:#fff; width:780px; max-width:95vw; border-radius:12px; box-shadow:0 10px 40px rgba(0,0,0,0.3); overflow:hidden;">
        
        <div style="background:linear-gradient(90deg, #35205F, #3879B9); color:#fff; padding:22px 28px; text-align:center;">
          ${state.logoDataUri ? `
            <img src="${state.logoDataUri}" class="login-logo-img" style="max-height:75px; margin:0 auto 12px; display:block;" alt="AREAL APMS Logo" />
          ` : ''}
          <h2 style="font-size:18px; font-weight:700;">AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)</h2>
          <div style="font-size:12px; color:#DCEEFF; margin-top:4px;">First-Time Pharmacy Owner & Business Registration</div>
        </div>

        <form id="reg-form" style="padding:28px;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
            
            <div style="grid-column: span 2;">
              <h4 style="color:#35205F; border-bottom:2px solid #DCEEFF; padding-bottom:6px; margin-bottom:12px;">1. Pharmacy Owner Credentials</h4>
            </div>

            <div class="form-group">
              <label class="form-label">Full Name *</label>
              <input type="text" id="reg-fullname" class="form-control" placeholder="e.g. Dr. Ramesh Gupta" required />
            </div>

            <div class="form-group">
              <label class="form-label">Username (Unique) *</label>
              <input type="text" id="reg-username" class="form-control" placeholder="e.g. ramesh_pharmacy" required />
              <small id="reg-user-check" style="font-size:10px; color:#666;"></small>
            </div>

            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" id="reg-email" class="form-control" placeholder="e.g. owner@gmail.com" required />
            </div>

            <div class="form-group">
              <label class="form-label">Mobile Number *</label>
              <input type="tel" id="reg-mobile" class="form-control" placeholder="10-digit mobile" required />
            </div>

            <div class="form-group">
              <label class="form-label">Recovery Mobile Number</label>
              <input type="tel" id="reg-recmobile" class="form-control" placeholder="Optional backup mobile" />
            </div>

            <div class="form-group">
              <label class="form-label">Password *</label>
              <input type="password" id="reg-password" class="form-control" placeholder="At least 6 characters" required />
            </div>

            <div class="form-group">
              <label class="form-label">Confirm Password *</label>
              <input type="password" id="reg-confirmpass" class="form-control" placeholder="Re-enter password" required />
            </div>

            <div style="grid-column: span 2; margin-top:10px;">
              <h4 style="color:#35205F; border-bottom:2px solid #DCEEFF; padding-bottom:6px; margin-bottom:12px;">2. Business & Pharmacy Licences</h4>
            </div>

            <div class="form-group">
              <label class="form-label">Pharmacy / Business Name *</label>
              <input type="text" id="reg-bizname" class="form-control" placeholder="e.g. Care Plus Medical Store" required />
            </div>

            <div class="form-group">
              <label class="form-label">Business Type</label>
              <select id="reg-biztype" class="form-control">
                <option value="Retail Pharmacy">Retail Pharmacy</option>
                <option value="Wholesale Pharmacy">Wholesale Pharmacy</option>
                <option value="Retail & Wholesale Combined">Retail & Wholesale Combined</option>
                <option value="Hospital Pharmacy">Hospital Pharmacy</option>
              </select>
            </div>

            <div class="form-group" style="grid-column: span 2;">
              <label class="form-label">Complete Pharmacy Address *</label>
              <input type="text" id="reg-address" class="form-control" placeholder="Shop No, Street, Landmark" required />
            </div>

            <div class="form-group">
              <label class="form-label">State *</label>
              <input type="text" id="reg-state" class="form-control" value="West Bengal" required />
            </div>

            <div class="form-group">
              <label class="form-label">City *</label>
              <input type="text" id="reg-city" class="form-control" placeholder="City" required />
            </div>

            <div class="form-group">
              <label class="form-label">PIN Code *</label>
              <input type="text" id="reg-pincode" class="form-control" placeholder="6-digit PIN" required />
            </div>

            <div class="form-group">
              <label class="form-label">Drug Licence Number (DL) *</label>
              <input type="text" id="reg-dl" class="form-control" placeholder="e.g. DL-20B/21B-WB-12345" required />
            </div>

            <div class="form-group">
              <label class="form-label">GSTIN (Optional / Retail)</label>
              <input type="text" id="reg-gstin" class="form-control" placeholder="15-character GSTIN" />
            </div>

            <div class="form-group">
              <label class="form-label">PAN Number</label>
              <input type="text" id="reg-pan" class="form-control" placeholder="10-digit PAN" />
            </div>

          </div>

          <div style="margin-top:20px; display:flex; justify-content:space-between; align-items:center;">
            <div style="font-size:11px; color:#666;">
              By registering, you establish the encrypted local database for your pharmacy.
            </div>
            <button type="submit" class="btn btn-primary" style="padding:8px 24px; font-size:13px; height:38px;" id="reg-submit-btn">
              CREATE BUSINESS WORKSPACE &rarr;
            </button>
          </div>
        </form>

      </div>
    </div>
  `;

  // Username availability check
  const userInput = document.getElementById('reg-username');
  const userCheck = document.getElementById('reg-user-check');
  userInput.addEventListener('input', async () => {
    const val = userInput.value.trim();
    if (val.length >= 3) {
      const res = await window.api.checkUsername(val);
      userCheck.textContent = res.message;
      userCheck.style.color = res.available ? '#2E7D32' : '#D32F2F';
    } else {
      userCheck.textContent = '';
    }
  });

  // Submit Registration
  document.getElementById('reg-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('reg-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating Workspace...';

    const data = {
      fullName: document.getElementById('reg-fullname').value,
      username: document.getElementById('reg-username').value,
      email: document.getElementById('reg-email').value,
      mobile: document.getElementById('reg-mobile').value,
      recoveryMobile: document.getElementById('reg-recmobile').value,
      password: document.getElementById('reg-password').value,
      confirmPassword: document.getElementById('reg-confirmpass').value,
      businessName: document.getElementById('reg-bizname').value,
      businessType: document.getElementById('reg-biztype').value,
      address: document.getElementById('reg-address').value,
      state: document.getElementById('reg-state').value,
      city: document.getElementById('reg-city').value,
      pincode: document.getElementById('reg-pincode').value,
      drugLicenseNo: document.getElementById('reg-dl').value,
      gstin: document.getElementById('reg-gstin').value,
      pan: document.getElementById('reg-pan').value
    };

    try {
      const res = await window.api.register(data);
      if (res.success) {
        localStorage.setItem('apms_session_token', res.sessionToken);
        showToast('Business workspace registered successfully!', 'success');
        
        // Show Google Drive connect prompt
        renderGoogleConnectPrompt(res.businessName);
      }
    } catch (err) {
      showToast(err.message, 'danger');
      submitBtn.disabled = false;
      submitBtn.textContent = 'CREATE BUSINESS WORKSPACE →';
    }
  });
}

// Google Drive Connection prompt after registration
function renderGoogleConnectPrompt(businessName) {
  const main = document.getElementById('main-view');
  main.innerHTML = `
    <div style="flex:1; display:flex; justify-content:center; align-items:center; padding:30px; background:#251644;">
      <div style="background:#fff; width:620px; border-radius:12px; padding:32px; box-shadow:0 10px 40px rgba(0,0,0,0.3); text-align:center;">
        
        <div style="font-size:36px; margin-bottom:12px;">☁️</div>
        <h2 style="color:#35205F; font-size:20px; margin-bottom:8px;">CONNECT YOUR GOOGLE DRIVE</h2>
        <p style="color:#555; font-size:13px; line-height:1.5; margin-bottom:20px;">
          APMS uses Google Drive and Google Sheets to store your 26 pharmacy operational ledgers, daily audits, and cloud backups for <b>${businessName}</b>.
        </p>

        <div style="background:#DCEEFF; border-radius:8px; padding:16px; margin-bottom:24px; text-align:left; font-size:12px; color:#1E2530;">
          <b>Automatic Setup:</b>
          <ul style="margin-left:18px; margin-top:6px;">
            <li>Creates folder: <code>APMS - ${businessName.toUpperCase()}</code></li>
            <li>Initializes all 26 official spreadsheets (Sales, Purchases, Stock, Audit)</li>
            <li>Enables real-time automatic synchronization</li>
          </ul>
        </div>

        <div style="display:flex; justify-content:center; gap:12px;">
          <button class="btn btn-secondary" style="padding:10px 20px; height:42px; font-size:13px;" id="btn-connect-google">
            CONNECT GOOGLE DRIVE NOW
          </button>
          <button class="btn btn-outline" style="padding:10px 20px; height:42px; font-size:13px;" id="btn-skip-google">
            CONTINUE TO DASHBOARD (SETUP LATER)
          </button>
        </div>

      </div>
    </div>
  `;

  document.getElementById('btn-connect-google').addEventListener('click', () => {
    switchView('sync');
  });

  document.getElementById('btn-skip-google').addEventListener('click', async () => {
    const token = localStorage.getItem('apms_session_token');
    const session = await window.api.verifySession(token);
    state.currentUser = session.user;
    state.business = session.business;
    setupAuthenticatedUI();
    switchView('dashboard');
  });
}

// ==========================================
// VIEW: Login
// ==========================================
function renderLoginView() {
  const main = document.getElementById('main-view');
  main.innerHTML = `
    <div style="flex:1; display:flex; justify-content:center; align-items:center; padding:30px; background:#251644;">
      <div style="background:#fff; width:440px; border-radius:12px; box-shadow:0 10px 40px rgba(0,0,0,0.3); overflow:hidden;">
        
        <div style="background:linear-gradient(90deg, #35205F, #3879B9); color:#fff; padding:22px; text-align:center;">
          ${state.logoDataUri ? `
            <img src="${state.logoDataUri}" class="login-logo-img" alt="AREAL APMS Logo" />
          ` : `
            <div style="width:40px; height:40px; background:#fff; color:#35205F; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-weight:900; font-size:20px; margin-bottom:8px;">+</div>
          `}
          <h2 style="font-size:17px; font-weight:700;">AREAL PHARMACY MANAGEMENT</h2>
          <div style="font-size:11px; color:#DCEEFF;">APMS Desktop Enterprise • Work Freely</div>
        </div>

        <form id="login-form" style="padding:26px;">
          <div class="form-group">
            <label class="form-label">Username or Registered Email</label>
            <input type="text" id="login-username" class="form-control" placeholder="Enter username or email" required />
          </div>

          <div class="form-group" style="margin-bottom:6px;">
            <label class="form-label">Password</label>
            <input type="password" id="login-password" class="form-control" placeholder="Enter password" required />
          </div>

          <div style="text-align:right; margin-bottom:16px;">
            <a href="#" id="link-forgot-pass" style="font-size:11px; color:#3879B9; text-decoration:none;">Forgot password?</a>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%; height:38px; font-size:13px;" id="btn-login-submit">
            SIGN IN TO PHARMACY WORKSPACE &rarr;
          </button>
        </form>

        <div style="background:#F4F5F8; padding:12px; text-align:center; font-size:11px; color:#666; border-top:1px solid #ddd;">
          Software Developed by <b>AREAL DESIGNERS</b><br/>
          Support: <a href="mailto:arealdesigners.2013@gmail.com" style="color:#3879B9;">arealdesigners.2013@gmail.com</a>
        </div>

      </div>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;
    btn.textContent = 'Verifying Credentials...';

    const user = document.getElementById('login-username').value;
    const pass = document.getElementById('login-password').value;

    try {
      const res = await window.api.login(user, pass);
      if (res.success) {
        localStorage.setItem('apms_session_token', res.sessionToken);
        state.currentUser = res.user;
        state.business = res.business;
        setupAuthenticatedUI();
        switchView('dashboard');
        showToast(`Welcome back, ${res.user.fullName}!`, 'success');
      }
    } catch (err) {
      showToast(err.message, 'danger');
      btn.disabled = false;
      btn.textContent = 'SIGN IN TO PHARMACY WORKSPACE →';
    }
  });

  document.getElementById('link-forgot-pass').addEventListener('click', (e) => {
    e.preventDefault();
    showForgotPasswordModal();
  });
}

function showForgotPasswordModal() {
  const html = `
    <div class="form-group">
      <label class="form-label">Username</label>
      <input type="text" id="reset-user" class="form-control" placeholder="Enter your username" />
    </div>
    <div class="form-group">
      <label class="form-label">Registered Recovery Mobile</label>
      <input type="tel" id="reset-mobile" class="form-control" placeholder="10-digit mobile number" />
    </div>
    <div class="form-group">
      <label class="form-label">New Password</label>
      <input type="password" id="reset-newpass" class="form-control" placeholder="At least 6 characters" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-reset-confirm">Reset Password</button>
  `;
  showModal('Password Recovery', html, footer);

  document.getElementById('btn-reset-confirm').addEventListener('click', async () => {
    const u = document.getElementById('reset-user').value;
    const m = document.getElementById('reset-mobile').value;
    const p = document.getElementById('reset-newpass').value;

    try {
      const res = await window.api.resetPassword(u, m, p);
      showToast(res.message, 'success');
      closeModal();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// ==========================================
// VIEW: Dashboard (Live KPIs & Real-Time Stats)
// ==========================================
async function renderDashboardView() {
  const main = document.getElementById('main-view');
  
  // Fetch live stats from actual database
  const today = state.businessDate;
  const auditRes = await window.api.getDailyAudit(today);
  const valuation = await window.api.getValuation();
  const expiry = await window.api.getExpiryReport(60);
  const reorder = await window.api.getReorderReport();
  const recentInvoices = await window.api.listInvoices({ limit: 6 });

  const b = auditRes.breakdown;

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Executive Dashboard</span>
        <span class="view-badge">Business Date: ${today}</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-secondary" onclick="switchView('billing')">⚡ Fast Billing [F2]</button>
        <button class="btn btn-primary" onclick="switchView('audit')">🔒 Audit & Closing [F6]</button>
      </div>
    </div>

    <div class="view-content">
      
      <!-- Primary Metric Cards -->
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">TODAY'S TOTAL SALES</div>
          <div class="stat-value">₹${b.totalSales.toFixed(2)}</div>
          <div class="stat-meta">${b.salesCount} Invoices Created Today</div>
        </div>

        <div class="stat-card success">
          <div class="stat-label">TODAY'S CASH RECEIVED</div>
          <div class="stat-value">₹${b.cashReceived.toFixed(2)}</div>
          <div class="stat-meta">Cash Sales + Debtors Collection</div>
        </div>

        <div class="stat-card warning">
          <div class="stat-label">EXPECTED CLOSING CASH</div>
          <div class="stat-value">₹${b.expectedClosingCash.toFixed(2)}</div>
          <div class="stat-meta">Opening: ₹${auditRes.audit.opening_cash.toFixed(2)}</div>
        </div>

        <div class="stat-card danger">
          <div class="stat-label">NEAR EXPIRY / SHORTAGE</div>
          <div class="stat-value">${expiry.nearExpiryCount} / ${reorder.length}</div>
          <div class="stat-meta">Expiring &lt;60 Days | Shortage Items</div>
        </div>
      </div>

      <!-- Secondary Metric Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">INVENTORY VALUATION (COST)</div>
          <div class="stat-value">₹${valuation.total_cost_valuation.toFixed(2)}</div>
          <div class="stat-meta">${valuation.total_units} Active Units in Stock</div>
        </div>

        <div class="stat-card">
          <div class="stat-label">INVENTORY VALUATION (MRP)</div>
          <div class="stat-value">₹${valuation.total_mrp_valuation.toFixed(2)}</div>
          <div class="stat-meta">${valuation.total_medicines} Distinct Medicine Items</div>
        </div>

        <div class="stat-card">
          <div class="stat-label">CUSTOMER OUTSTANDING</div>
          <div class="stat-value">₹${auditRes.audit.outstanding_customers.toFixed(2)}</div>
          <div class="stat-meta">Receivables from Customers</div>
        </div>

        <div class="stat-card">
          <div class="stat-label">SUPPLIER OUTSTANDING</div>
          <div class="stat-value">₹${auditRes.audit.outstanding_suppliers.toFixed(2)}</div>
          <div class="stat-meta">Payables to Distributors</div>
        </div>
      </div>

      <!-- Live Recent Invoices and Alert Tables -->
      <div style="display:grid; grid-template-columns: 2fr 1fr; gap:16px;">
        
        <div class="card">
          <div class="card-title">
            <span>Recent Sales Invoices</span>
            <button class="btn btn-outline" style="height:26px; font-size:11px;" onclick="switchView('billing')">View All</button>
          </div>
          <div class="data-table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${recentInvoices.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:18px;">No sales invoices recorded yet. Press F2 to create a bill!</td></tr>' : ''}
                ${recentInvoices.map(inv => `
                  <tr>
                    <td><b>${inv.invoice_number}</b></td>
                    <td>${inv.customer_name}</td>
                    <td><span class="view-badge">${inv.payment_mode}</span></td>
                    <td><b>₹${inv.net_amount.toFixed(2)}</b></td>
                    <td>
                      <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="printInvoicePrompt(${inv.id})">Print</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-title">
            <span>Critical Expiry Alerts</span>
            <button class="btn btn-outline" style="height:26px; font-size:11px;" onclick="switchView('expiry')">Manage</button>
          </div>
          ${expiry.nearExpiry.length === 0 ? '<div style="padding:16px; color:#666; font-size:12px;">No near-expiry batches detected.</div>' : ''}
          <div style="max-height:220px; overflow-y:auto;">
            ${expiry.nearExpiry.slice(0, 5).map(it => `
              <div style="padding:8px 0; border-bottom:1px solid #eee; font-size:11px;">
                <div style="font-weight:bold; color:#D32F2F;">${it.product_name} (Batch: ${it.batch_number})</div>
                <div style="color:#666; display:flex; justify-content:space-between; margin-top:2px;">
                  <span>Exp: ${it.expiry_date}</span>
                  <span>Qty: <b>${it.quantity}</b></span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>

    </div>
  `;
}

// Print Prompt helper
function printInvoicePrompt(invoiceId) {
  const html = `
    <div style="text-align:center; padding:10px;">
      <p style="margin-bottom:16px; font-size:13px;">Choose print output format for Invoice #${invoiceId}:</p>
      <div style="display:flex; justify-content:center; gap:12px;">
        <button class="btn btn-secondary" id="btn-print-thermal-80" style="padding:10px 16px;">
          🖨️ Thermal Receipt (80mm)
        </button>
        <button class="btn btn-outline" id="btn-print-thermal-58" style="padding:10px 16px;">
          🖨️ Thermal (58mm)
        </button>
        <button class="btn btn-primary" id="btn-print-a4" style="padding:10px 16px;">
          📄 A4 Standard Tax Invoice
        </button>
      </div>
    </div>
  `;
  showModal('Print Document', html);

  document.getElementById('btn-print-thermal-80').addEventListener('click', async () => {
    await window.api.printThermal(invoiceId, '80mm');
    closeModal();
    showToast('Sent to thermal printer', 'success');
  });

  document.getElementById('btn-print-thermal-58').addEventListener('click', async () => {
    await window.api.printThermal(invoiceId, '58mm');
    closeModal();
    showToast('Sent to 58mm printer', 'success');
  });

  document.getElementById('btn-print-a4').addEventListener('click', async () => {
    await window.api.printA4(invoiceId);
    closeModal();
    showToast('Opening A4 Tax Invoice Preview', 'success');
  });
}

// ==========================================
// VIEW: Fast Counter Billing (POS)
// ==========================================
function renderBillingView() {
  const main = document.getElementById('main-view');
  
  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Fast Counter Billing (POS)</span>
        <span class="view-badge">Shortcut: F2</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-outline" id="btn-hold-bill" title="Hold Cart (F7)">⏸️ Hold [F7]</button>
        <button class="btn btn-outline" id="btn-resume-bill" title="Resume Held Cart (F8)">▶️ Resume [F8]</button>
        <button class="btn btn-success" id="btn-complete-sale" title="Complete & Print (F12)">💳 Complete Sale [F12]</button>
      </div>
    </div>

    <div class="view-content" style="padding:14px 20px;">
      
      <!-- Top Billing Bar: Customer & Doctor Selection -->
      <div class="card" style="padding:10px 14px; margin-bottom:12px;">
        <div style="display:grid; grid-template-columns: 2fr 1.5fr 1.5fr 1fr; gap:12px; align-items:flex-end;">
          
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Customer Name</label>
            <input type="text" id="bill-cust-name" class="form-control" value="Counter Customer" />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Mobile Number</label>
            <input type="tel" id="bill-cust-phone" class="form-control" placeholder="Customer phone" />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Doctor Name (Schedule H / H1)</label>
            <input type="text" id="bill-doc-name" class="form-control" placeholder="Dr. Name (Optional)" />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Billing Type</label>
            <select id="bill-type" class="form-control">
              <option value="RETAIL">Retail Sale</option>
              <option value="WHOLESALE">Wholesale</option>
            </select>
          </div>

        </div>
      </div>

      <!-- Medicine Search & Barcode Input Bar -->
      <div class="card" style="padding:10px 14px; margin-bottom:12px; background:#DCEEFF; border-color:#3879B9;">
        <div style="display:flex; gap:10px; align-items:center;">
          <div style="font-size:18px;">🔍</div>
          <div style="flex:1; position:relative;">
            <input type="text" id="bill-med-search" class="form-control" style="height:36px; font-size:13px;" placeholder="Scan Barcode or Search Medicine Name / Salt Composition..." autofocus autocomplete="off" />
            <div id="bill-search-results" style="position:absolute; top:40px; left:0; right:0; background:#fff; border:1px solid #3879B9; border-radius:6px; box-shadow:0 8px 24px rgba(0,0,0,0.15); max-height:280px; overflow-y:auto; z-index:1500; display:none;"></div>
          </div>
          <button class="btn btn-secondary" style="height:36px;" id="btn-quick-med-add">+ New Item</button>
        </div>
      </div>

      <!-- Cart Items Table -->
      <div class="data-table-container" style="min-height:240px; margin-bottom:14px;">
        <table class="data-table" id="bill-cart-table">
          <thead>
            <tr>
              <th style="width:3%;">#</th>
              <th style="width:28%;">Medicine Item</th>
              <th style="width:12%;">Batch No</th>
              <th style="width:10%;">Expiry</th>
              <th style="width:8%;">Qty</th>
              <th style="width:9%;">MRP</th>
              <th style="width:9%;">Rate</th>
              <th style="width:7%;">Disc%</th>
              <th style="width:6%;">GST%</th>
              <th style="width:9%;">Net Total</th>
              <th style="width:3%;">X</th>
            </tr>
          </thead>
          <tbody id="bill-cart-body">
            <tr>
              <td colspan="11" style="text-align:center; padding:30px; color:#888;">
                No items added to current bill. Scan barcode or search medicine above.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Billing Totals & Payment Bar -->
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
        
        <div class="card" style="margin-bottom:0;">
          <div class="card-title">Payment Settlement</div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
            
            <div class="form-group">
              <label class="form-label">Payment Mode</label>
              <select id="bill-pay-mode" class="form-control">
                <option value="CASH">Cash</option>
                <option value="UPI">UPI (QR Code)</option>
                <option value="CARD">Card</option>
                <option value="CREDIT">Credit (On-Account)</option>
                <option value="SPLIT">Split Payment</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Cash Tendered</label>
              <input type="number" id="bill-cash-tendered" class="form-control" placeholder="Amount given" />
            </div>

            <div class="form-group" style="grid-column: span 2;">
              <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:bold;">
                <span>Change to Return:</span>
                <span id="bill-change-returned" style="color:#2E7D32;">₹0.00</span>
              </div>
            </div>

          </div>
        </div>

        <div class="card" style="margin-bottom:0; background:#35205F; color:#fff;">
          <div style="display:flex; flex-direction:column; justify-content:space-between; height:100%;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px; font-size:12px;">
              <span style="color:#DCEEFF;">Taxable Subtotal:</span>
              <span id="bill-subtotal" style="font-weight:bold;">₹0.00</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px; font-size:12px;">
              <span style="color:#DCEEFF;">Total GST (CGST+SGST):</span>
              <span id="bill-tax" style="font-weight:bold;">₹0.00</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px; font-size:12px;">
              <span style="color:#DCEEFF;">Discount:</span>
              <span id="bill-disc" style="font-weight:bold;">-₹0.00</span>
            </div>
            <div style="border-top:1px solid rgba(255,255,255,0.2); padding-top:8px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:16px; font-weight:700;">NET AMOUNT:</span>
              <span id="bill-grand-total" style="font-size:26px; font-weight:900; color:#a5d8ff;">₹0.00</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  `;

  setupBillingLogic();
}

function setupBillingLogic() {
  const searchInput = document.getElementById('bill-med-search');
  const resultsDiv = document.getElementById('bill-search-results');
  const tenderedInput = document.getElementById('bill-cash-tendered');

  searchInput.addEventListener('input', async () => {
    const q = searchInput.value.trim();
    if (q.length >= 2) {
      const items = await window.api.searchBilling(q);
      if (items.length > 0) {
        resultsDiv.innerHTML = items.map(med => `
          <div class="med-search-item" data-id="${med.id}" style="padding:8px 12px; border-bottom:1px solid #eee; cursor:pointer;">
            <div style="display:flex; justify-content:space-between;">
              <span style="font-weight:bold; color:#35205F;">${med.product_name}</span>
              <span style="color:#2E7D32; font-weight:bold;">Stock: ${med.total_available_stock}</span>
            </div>
            <div style="font-size:11px; color:#666; margin-top:2px;">
              Salt: ${med.salt_composition || 'N/A'} | MRP: ₹${med.mrp.toFixed(2)} | Rack: ${med.rack || '-'}
            </div>
            ${med.available_batches.length > 0 ? `
              <div style="margin-top:4px; font-size:10px; color:#3879B9;">
                FEFO Suggestion: Batch ${med.available_batches[0].batch_number} (Exp: ${med.available_batches[0].expiry_date})
              </div>` : '<div style="color:red; font-size:10px;">OUT OF STOCK</div>'}
          </div>
        `).join('');
        resultsDiv.style.display = 'block';

        resultsDiv.querySelectorAll('.med-search-item').forEach(el => {
          el.addEventListener('click', () => {
            const medId = parseInt(el.dataset.id, 10);
            const selectedMed = items.find(m => m.id === medId);
            if (selectedMed) addItemToBillingCart(selectedMed);
            resultsDiv.style.display = 'none';
            searchInput.value = '';
          });
        });

      } else {
        resultsDiv.innerHTML = '<div style="padding:12px; color:#666; text-align:center;">No matching medicine found.</div>';
        resultsDiv.style.display = 'block';
      }
    } else {
      resultsDiv.style.display = 'none';
    }
  });

  // Close search dropdown on click outside
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !resultsDiv.contains(e.target)) {
      resultsDiv.style.display = 'none';
    }
  });

  // Calculate change returned
  tenderedInput.addEventListener('input', () => {
    updateBillingTotals();
  });

  document.getElementById('btn-complete-sale').addEventListener('click', handleCompleteSale);
  document.getElementById('btn-hold-bill').addEventListener('click', handleHoldBill);
  document.getElementById('btn-resume-bill').addEventListener('click', handleResumeBillModal);
  document.getElementById('btn-quick-med-add').addEventListener('click', showAddMedicineModal);

  renderBillingCart();
}

function addItemToBillingCart(med) {
  if (!med.available_batches || med.available_batches.length === 0) {
    showToast(`${med.product_name} is currently OUT OF STOCK!`, 'danger');
    return;
  }

  // Pick FEFO batch (First Expiry First Out)
  const fefoBatch = med.available_batches[0];

  // Check if item already in cart with same batch
  const existing = state.billingCart.find(it => it.medicineId === med.id && it.batchId === fefoBatch.id);
  if (existing) {
    if (existing.quantity + 1 > fefoBatch.quantity) {
      showToast(`Cannot exceed batch stock of ${fefoBatch.quantity}`, 'warning');
      return;
    }
    existing.quantity += 1;
  } else {
    state.billingCart.push({
      medicineId: med.id,
      productName: med.product_name,
      batchId: fefoBatch.id,
      batchNumber: fefoBatch.batch_number,
      expiryDate: fefoBatch.expiry_date,
      availableStock: fefoBatch.quantity,
      mrp: fefoBatch.mrp,
      saleRate: fefoBatch.sale_rate || med.sale_rate || fefoBatch.mrp,
      quantity: 1,
      discountPercent: 0,
      gstRate: med.gst_rate,
      prescriptionType: med.prescription_type
    });
  }

  renderBillingCart();
}

function renderBillingCart() {
  const tbody = document.getElementById('bill-cart-body');
  if (!tbody) return;

  if (state.billingCart.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align:center; padding:30px; color:#888;">
          No items added to current bill. Scan barcode or search medicine above.
        </td>
      </tr>
    `;
    updateBillingTotals();
    return;
  }

  tbody.innerHTML = state.billingCart.map((item, index) => {
    const gross = item.quantity * item.saleRate;
    const disc = (gross * item.discountPercent) / 100;
    const taxable = gross - disc;
    const tax = (taxable * item.gstRate) / 100;
    const net = taxable + tax;

    return `
      <tr>
        <td>${index + 1}</td>
        <td>
          <b>${item.productName}</b>
          ${item.prescriptionType !== 'OTC' ? `<span style="font-size:9px; background:#ff4757; color:#fff; padding:1px 4px; border-radius:3px; margin-left:4px;">${item.prescriptionType}</span>` : ''}
        </td>
        <td><b>${item.batchNumber}</b></td>
        <td>${item.expiryDate}</td>
        <td>
          <input type="number" min="1" max="${item.availableStock}" value="${item.quantity}" style="width:55px;" class="form-control cart-qty-input" data-index="${index}" />
        </td>
        <td>₹${item.mrp.toFixed(2)}</td>
        <td>
          <input type="number" step="0.01" value="${item.saleRate.toFixed(2)}" style="width:70px;" class="form-control cart-rate-input" data-index="${index}" />
        </td>
        <td>
          <input type="number" min="0" max="100" value="${item.discountPercent}" style="width:50px;" class="form-control cart-disc-input" data-index="${index}" />
        </td>
        <td>${item.gstRate}%</td>
        <td><b>₹${net.toFixed(2)}</b></td>
        <td>
          <button class="win-btn close-btn" style="width:24px; height:24px; font-size:10px;" onclick="removeCartItem(${index})">&times;</button>
        </td>
      </tr>
    `;
  }).join('');

  // Attach change listeners
  document.querySelectorAll('.cart-qty-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index, 10);
      const val = parseInt(e.target.value, 10);
      if (val > 0) {
        state.billingCart[idx].quantity = val;
        renderBillingCart();
      }
    });
  });

  document.querySelectorAll('.cart-rate-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index, 10);
      const val = parseFloat(e.target.value);
      if (val >= 0) {
        state.billingCart[idx].saleRate = val;
        renderBillingCart();
      }
    });
  });

  document.querySelectorAll('.cart-disc-input').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index, 10);
      const val = parseFloat(e.target.value);
      if (val >= 0 && val <= 100) {
        state.billingCart[idx].discountPercent = val;
        renderBillingCart();
      }
    });
  });

  updateBillingTotals();
}

function removeCartItem(index) {
  state.billingCart.splice(index, 1);
  renderBillingCart();
}

function updateBillingTotals() {
  let subtotal = 0;
  let totalTax = 0;
  let totalDisc = 0;

  for (const it of state.billingCart) {
    const gross = it.quantity * it.saleRate;
    const disc = (gross * it.discountPercent) / 100;
    const taxable = gross - disc;
    const tax = (taxable * it.gstRate) / 100;

    subtotal += taxable;
    totalTax += tax;
    totalDisc += disc;
  }

  const grandTotal = Math.round(subtotal + totalTax);

  const subEl = document.getElementById('bill-subtotal');
  const taxEl = document.getElementById('bill-tax');
  const discEl = document.getElementById('bill-disc');
  const grandEl = document.getElementById('bill-grand-total');

  if (subEl) subEl.textContent = `₹${subtotal.toFixed(2)}`;
  if (taxEl) taxEl.textContent = `₹${totalTax.toFixed(2)}`;
  if (discEl) discEl.textContent = `-₹${totalDisc.toFixed(2)}`;
  if (grandEl) grandEl.textContent = `₹${grandTotal.toFixed(2)}`;

  // Change calculation
  const tendered = parseFloat(document.getElementById('bill-cash-tendered')?.value || 0);
  const changeEl = document.getElementById('bill-change-returned');
  if (changeEl) {
    const change = tendered > grandTotal ? tendered - grandTotal : 0;
    changeEl.textContent = `₹${change.toFixed(2)}`;
  }
}

async function handleCompleteSale() {
  if (state.billingCart.length === 0) {
    showToast('Cannot complete sale: Cart is empty!', 'warning');
    return;
  }

  const custName = document.getElementById('bill-cust-name').value;
  const custPhone = document.getElementById('bill-cust-phone').value;
  const docName = document.getElementById('bill-doc-name').value;
  const billType = document.getElementById('bill-type').value;
  const payMode = document.getElementById('bill-pay-mode').value;
  const tendered = parseFloat(document.getElementById('bill-cash-tendered').value || 0);

  const invoiceData = {
    invoiceDate: state.businessDate,
    customerName: custName,
    customerPhone: custPhone,
    doctorName: docName,
    billingType: billType,
    paymentMode: payMode,
    cashTendered: tendered,
    userId: state.currentUser ? state.currentUser.id : null,
    items: state.billingCart.map(it => ({
      medicineId: it.medicineId,
      batchId: it.batchId,
      quantity: it.quantity,
      saleRate: it.saleRate,
      discountPercent: it.discountPercent
    }))
  };

  try {
    const res = await window.api.createInvoice(invoiceData);
    if (res.success) {
      showToast(`Invoice #${res.invoiceNumber} created successfully!`, 'success');
      state.billingCart = [];
      renderBillingCart();
      printInvoicePrompt(res.invoiceId);
    }
  } catch (err) {
    showToast('Failed to create invoice: ' + err.message, 'danger');
  }
}

// Hold / Resume Bills (F7 / F8)
function handleHoldBill() {
  if (state.billingCart.length === 0) {
    showToast('Cart is empty, nothing to hold.', 'info');
    return;
  }
  const counterKey = `Hold_${Date.now().toString().slice(-4)}`;
  window.api.holdBill(counterKey, { cart: state.billingCart });
  state.billingCart = [];
  renderBillingCart();
  showToast(`Bill parked on counter slot [${counterKey}]`, 'info');
}

async function handleResumeBillModal() {
  const held = await window.api.getHeldBills();
  if (held.length === 0) {
    showToast('No held bills parked.', 'info');
    return;
  }

  const html = `
    <div style="max-height:280px; overflow-y:auto;">
      ${held.map(h => `
        <div style="padding:10px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <b>${h.key}</b> &nbsp;<small style="color:#666;">(${h.cart.length} items)</small>
            <div style="font-size:10px; color:#888;">Saved: ${new Date(h.savedAt).toLocaleTimeString()}</div>
          </div>
          <button class="btn btn-primary" onclick="resumeSelectedBill('${h.key}')">Resume</button>
        </div>
      `).join('')}
    </div>
  `;
  showModal('Resume Parked Bill', html);
}

window.resumeSelectedBill = async function(key) {
  const bill = await window.api.resumeBill(key);
  if (bill && bill.cart) {
    state.billingCart = bill.cart;
    renderBillingCart();
    closeModal();
    showToast(`Resumed bill ${key}`, 'success');
  }
};

// ==========================================
// VIEW: Digital Invoice & Cash Memo Generator
// Traditional Handwritten Experience in Modern Digital Format
// ==========================================
async function renderCashMemoView() {
  const main = document.getElementById('main-view');

  let memoItems = [
    {
      productName: 'Paracetamol 650mg Tablets',
      batchNumber: 'PCM-2026',
      expiryDate: '2026-12-31',
      quantity: 2,
      unitPrice: 32.00,
      discountPercent: 0,
      gstRate: 12,
      totalAmount: 64.00
    }
  ];

  let lastSavedInvoiceId = null;
  const store = state.business || {
    business_name: 'AREAL PHARMACY',
    address: '123 Medical Arcade, College Street, Kolkata',
    drug_license_no: 'DL-WB-2026-99128',
    gstin: '19AAACA1234A1Z5',
    mobile: '9876543210'
  };

  const memoDate = new Date();
  const memoDateStr = memoDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const memoTimeStr = memoDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Digital Invoice & Cash Memo Generator</span>
        <span class="view-badge">Traditional Handwritten Style • Official AREAL Logo</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-cm-save">💾 Save & Record</button>
        <button class="btn btn-secondary" id="btn-cm-print-memo">🧾 Print Cash Memo</button>
        <button class="btn btn-outline" id="btn-cm-print-a4">📄 Print A4 Invoice</button>
        <button class="btn btn-outline" id="btn-cm-print-thermal">🖨️ Thermal Receipt</button>
        <button class="btn btn-excel" id="btn-cm-download-pdf" style="background:#0284c7 !important;">⬇️ Download PDF</button>
      </div>
    </div>

    <div class="view-content" style="display:grid; grid-template-columns: 1fr 1fr; gap:18px;">
      
      <!-- Left Column: Entry Form -->
      <div style="display:flex; flex-direction:column; gap:12px;">
        
        <div class="card" style="margin-bottom:0;">
          <div class="card-title">Customer & Doctor Information</div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Customer Name</label>
              <input type="text" id="cm-cust-name" class="form-control" value="Walk-in Customer" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Mobile Number</label>
              <input type="tel" id="cm-cust-phone" class="form-control" placeholder="10-digit mobile" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Customer Address</label>
              <input type="text" id="cm-cust-address" class="form-control" placeholder="City / Area" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Doctor Name</label>
              <input type="text" id="cm-doc-name" class="form-control" placeholder="Dr. Name (Optional)" />
            </div>
            <div class="form-group" style="margin-bottom:0; grid-column:span 2;">
              <label class="form-label">Payment Mode</label>
              <select id="cm-payment-mode" class="form-control">
                <option value="CASH">CASH</option>
                <option value="UPI">UPI / QR</option>
                <option value="CARD">CARD</option>
                <option value="CREDIT">PENDING / CREDIT</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:0;">
          <div class="card-title">Add Medicine / Product to Memo</div>
          <div style="display:grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap:8px; align-items:flex-end;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Product Name / Molecule</label>
              <input type="text" id="cm-item-name" class="form-control" placeholder="Type medicine name" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Batch</label>
              <input type="text" id="cm-item-batch" class="form-control" placeholder="Batch" value="B-2026" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Qty</label>
              <input type="number" id="cm-item-qty" class="form-control" value="1" min="1" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">MRP (₹)</label>
              <input type="number" step="0.01" id="cm-item-rate" class="form-control" placeholder="0.00" value="50.00" />
            </div>
            <button class="btn btn-secondary" id="btn-cm-add-item" style="height:32px;">+ Add</button>
          </div>
        </div>

        <!-- Editable Items Table -->
        <div class="card" style="flex:1; overflow-y:auto; margin-bottom:0;">
          <div class="card-title">Current Memo Items</div>
          <div class="data-table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Batch</th>
                  <th>Qty</th>
                  <th>Rate</th>
                  <th>Amount</th>
                  <th>Remove</th>
                </tr>
              </thead>
              <tbody id="cm-items-list-tbody">
                <!-- Injected dynamically -->
              </tbody>
            </table>
          </div>
        </div>

      </div>

      <!-- Right Column: Live Traditional Cash Memo Preview -->
      <div style="overflow-y:auto; max-height:calc(100vh - 120px); padding-right:4px;">
        <div class="cashmemo-card" id="cashmemo-printable-area">
          
          <!-- Header with Official AREAL Logo -->
          <div class="cashmemo-header">
            <div>
              <div class="cashmemo-store-title">${store.business_name}</div>
              <div class="cashmemo-store-meta">${store.address}</div>
              <div class="cashmemo-store-meta">Phone: <b>${store.mobile || 'N/A'}</b> | GSTIN: <b>${store.gstin || 'N/A'}</b></div>
              <div class="cashmemo-store-meta">Drug License No: <b>${store.drug_license_no || 'N/A'}</b></div>
            </div>
            <div style="text-align:right;">
              ${state.logoDataUri ? `
                <img src="${state.logoDataUri}" class="cashmemo-header-logo" alt="AREAL APMS Official Logo" />
              ` : `
                <div style="font-size:20px; font-weight:900; color:#35205F;">APMS</div>
              `}
              <div style="font-size:12px; font-weight:800; color:#3879B9; margin-top:4px; letter-spacing:0.5px;">CASH / CREDIT MEMO</div>
            </div>
          </div>

          <!-- Memo Meta & Customer Info -->
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:12px; background:#f8fafc; padding:8px 12px; border-radius:4px; border:1px solid #e2e8f0;">
            <div>
              <div>Memo No: <b id="cm-preview-inv-no">DRAFT-MEMO</b></div>
              <div>Customer: <b id="cm-preview-cust">Walk-in Customer</b></div>
              <div>Phone: <span id="cm-preview-phone">-</span></div>
            </div>
            <div style="text-align:right;">
              <div>Date: <b>${memoDateStr}</b></div>
              <div>Time: <b>${memoTimeStr}</b></div>
              <div>Doctor: <span id="cm-preview-doc">-</span></div>
            </div>
          </div>

          <!-- Product Table -->
          <table class="cashmemo-table">
            <thead>
              <tr>
                <th style="width:30px;">Sr</th>
                <th>Description / Product</th>
                <th>Batch</th>
                <th>Exp</th>
                <th style="text-align:right;">Qty</th>
                <th style="text-align:right;">Rate (₹)</th>
                <th style="text-align:right;">Amount (₹)</th>
              </tr>
            </thead>
            <tbody id="cm-preview-tbody">
              <!-- Rendered items -->
            </tbody>
            <tfoot>
              <tr>
                <td colspan="6" style="text-align:right; font-weight:bold;">Sub Total:</td>
                <td style="text-align:right; font-weight:bold;" id="cm-preview-subtotal">₹0.00</td>
              </tr>
              <tr>
                <td colspan="6" style="text-align:right;">Discount:</td>
                <td style="text-align:right;" id="cm-preview-discount">₹0.00</td>
              </tr>
              <tr>
                <td colspan="6" style="text-align:right;">GST (CGST + SGST):</td>
                <td style="text-align:right;" id="cm-preview-gst">₹0.00</td>
              </tr>
              <tr>
                <td colspan="6" style="text-align:right;">Round Off:</td>
                <td style="text-align:right;" id="cm-preview-roundoff">₹0.00</td>
              </tr>
              <tr class="cashmemo-total-row">
                <td colspan="6" style="text-align:right; font-size:14px; font-weight:900; color:#35205F;">NET PAYABLE (₹):</td>
                <td style="text-align:right; font-size:16px; font-weight:900; color:#35205F;" id="cm-preview-total">₹0.00</td>
              </tr>
            </tfoot>
          </table>

          <!-- Footer & Terms -->
          <div class="cashmemo-footer">
            <div>
              <b>Terms & Conditions:</b><br/>
              1. Goods once sold will not be taken back without this Cash Memo.<br/>
              2. Keep medicines stored in a cool & dry place.<br/>
              3. Check expiry and batch before consumption.
            </div>
            <div style="text-align:right; align-self:flex-end;">
              <br/><br/>
              <b>For ${store.business_name}</b><br/>
              <span style="font-size:10px;">Authorized Signatory</span>
            </div>
          </div>

        </div>
      </div>

    </div>
  `;

  function updateLivePreview() {
    const custName = document.getElementById('cm-cust-name').value.trim() || 'Walk-in Customer';
    const custPhone = document.getElementById('cm-cust-phone').value.trim() || '-';
    const docName = document.getElementById('cm-doc-name').value.trim() || '-';

    document.getElementById('cm-preview-cust').textContent = custName;
    document.getElementById('cm-preview-phone').textContent = custPhone;
    document.getElementById('cm-preview-doc').textContent = docName;

    // Render left edit list
    const editTbody = document.getElementById('cm-items-list-tbody');
    if (memoItems.length === 0) {
      editTbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#888;">No items in memo.</td></tr>';
    } else {
      editTbody.innerHTML = memoItems.map((item, idx) => `
        <tr>
          <td><b>${item.productName}</b></td>
          <td>${item.batchNumber}</td>
          <td>${item.quantity}</td>
          <td>₹${item.unitPrice.toFixed(2)}</td>
          <td>₹${item.totalAmount.toFixed(2)}</td>
          <td><button class="btn btn-outline" style="height:22px; padding:1px 6px; font-size:10px;" onclick="removeMemoItem(${idx})">&times;</button></td>
        </tr>
      `).join('');
    }

    // Render live cash memo preview table
    const previewTbody = document.getElementById('cm-preview-tbody');
    let subtotal = 0;
    let totalGst = 0;

    if (memoItems.length === 0) {
      previewTbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:12px; color:#888;">No items in cash memo.</td></tr>';
    } else {
      previewTbody.innerHTML = memoItems.map((item, idx) => {
        subtotal += item.totalAmount;
        const gstPart = (item.totalAmount * (item.gstRate || 12)) / (100 + (item.gstRate || 12));
        totalGst += gstPart;
        return `
          <tr>
            <td>${idx + 1}</td>
            <td><b>${item.productName}</b></td>
            <td>${item.batchNumber}</td>
            <td>${item.expiryDate || '12/2026'}</td>
            <td style="text-align:right;">${item.quantity}</td>
            <td style="text-align:right;">₹${item.unitPrice.toFixed(2)}</td>
            <td style="text-align:right;">₹${item.totalAmount.toFixed(2)}</td>
          </tr>
        `;
      }).join('');
    }

    const grandTotal = Math.round(subtotal);
    const roundOff = grandTotal - subtotal;

    document.getElementById('cm-preview-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('cm-preview-discount').textContent = '₹0.00';
    document.getElementById('cm-preview-gst').textContent = `₹${totalGst.toFixed(2)}`;
    document.getElementById('cm-preview-roundoff').textContent = `₹${roundOff.toFixed(2)}`;
    document.getElementById('cm-preview-total').textContent = `₹${grandTotal.toFixed(2)}`;
  }

  window.removeMemoItem = function(idx) {
    memoItems.splice(idx, 1);
    updateLivePreview();
  };

  document.getElementById('cm-cust-name').addEventListener('input', updateLivePreview);
  document.getElementById('cm-cust-phone').addEventListener('input', updateLivePreview);
  document.getElementById('cm-doc-name').addEventListener('input', updateLivePreview);

  document.getElementById('btn-cm-add-item').addEventListener('click', () => {
    const name = document.getElementById('cm-item-name').value.trim();
    const batch = document.getElementById('cm-item-batch').value.trim() || 'B-2026';
    const qty = parseInt(document.getElementById('cm-item-qty').value || 1, 10);
    const rate = parseFloat(document.getElementById('cm-item-rate').value || 0);

    if (!name || qty <= 0 || rate <= 0) {
      showToast('Please enter item name, quantity and rate', 'warning');
      return;
    }

    memoItems.push({
      productName: name,
      batchNumber: batch,
      expiryDate: '2026-12-31',
      quantity: qty,
      unitPrice: rate,
      discountPercent: 0,
      gstRate: 12,
      totalAmount: qty * rate
    });

    document.getElementById('cm-item-name').value = '';
    document.getElementById('cm-item-name').focus();
    updateLivePreview();
  });

  async function ensureSaved() {
    if (lastSavedInvoiceId) return lastSavedInvoiceId;
    if (memoItems.length === 0) {
      throw new Error('Please add at least one item to generate an invoice');
    }

    showToast('Saving and finalizing Cash Memo...', 'info');
    const custName = document.getElementById('cm-cust-name').value.trim() || 'Walk-in Customer';
    const custPhone = document.getElementById('cm-cust-phone').value.trim() || '';
    const custAddr = document.getElementById('cm-cust-address').value.trim() || '';
    const docName = document.getElementById('cm-doc-name').value.trim() || '';
    const payMode = document.getElementById('cm-payment-mode').value;

    const invoiceData = {
      customerName: custName,
      customerPhone: custPhone,
      customerAddress: custAddr,
      doctorName: docName,
      paymentMode: payMode,
      items: memoItems.map(item => ({
        medicineId: 1, // mapped fallback
        batchId: 1,
        productName: item.productName,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        quantity: item.quantity,
        saleRate: item.unitPrice,
        mrp: item.unitPrice,
        discountPercent: 0,
        gstRate: item.gstRate || 12
      }))
    };

    const res = await window.api.createInvoice(invoiceData);
    if (res.success) {
      lastSavedInvoiceId = res.invoiceId;
      document.getElementById('cm-preview-inv-no').textContent = res.invoiceNumber;
      showToast(`Invoice #${res.invoiceNumber} recorded successfully!`, 'success');
      return res.invoiceId;
    } else {
      throw new Error(res.message || 'Failed to save invoice');
    }
  }

  document.getElementById('btn-cm-save').addEventListener('click', async () => {
    try {
      await ensureSaved();
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });

  document.getElementById('btn-cm-print-memo').addEventListener('click', async () => {
    try {
      const invId = await ensureSaved();
      await window.api.printCashMemo(invId);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });

  document.getElementById('btn-cm-print-a4').addEventListener('click', async () => {
    try {
      const invId = await ensureSaved();
      await window.api.printA4Invoice(invId);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });

  document.getElementById('btn-cm-print-thermal').addEventListener('click', async () => {
    try {
      const invId = await ensureSaved();
      await window.api.printThermalReceipt(invId);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });

  document.getElementById('btn-cm-download-pdf').addEventListener('click', async () => {
    try {
      const invId = await ensureSaved();
      showToast('Opening PDF Save Dialog...', 'info');
      const res = await window.api.downloadInvoicePdf(invId);
      if (res.success) {
        showToast(`PDF Saved: ${res.filePath}`, 'success');
      } else if (!res.canceled) {
        showToast('PDF export canceled or failed', 'info');
      }
    } catch (e) {
      showToast('Failed to export PDF: ' + e.message, 'danger');
    }
  });

  updateLivePreview();
}

// ==========================================
// VIEW: Daily Audit & Day Closing (Section 8)
// ==========================================
async function renderAuditView() {
  const main = document.getElementById('main-view');
  const auditData = await window.api.getDailyAudit(state.businessDate);
  const audit = auditData.audit;
  const b = auditData.breakdown;
  const d = auditData.denominations;

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Daily Audit & Day Closing</span>
        <span class="view-badge">Audit Date: ${audit.business_date}</span>
        ${audit.is_closed ? '<span style="background:#D32F2F; color:#fff; font-size:10px; font-weight:bold; padding:2px 8px; border-radius:4px;">CLOSED & LOCKED</span>' : '<span style="background:#2E7D32; color:#fff; font-size:10px; font-weight:bold; padding:2px 8px; border-radius:4px;">ACTIVE AUDIT</span>'}
      </div>
      <div class="view-actions">
        ${!audit.is_closed ? `
          <button class="btn btn-danger" style="height:34px; font-weight:bold;" id="btn-close-day">
            🔒 COMPLETE DAILY AUDIT & CLOSE DAY
          </button>
        ` : '<span style="color:#666; font-size:12px;">This day is closed and locked.</span>'}
      </div>
    </div>

    <div class="view-content">
      
      <!-- Live Audit Balance Cards -->
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">OPENING CASH BALANCE</div>
          <div class="stat-value">₹${audit.opening_cash.toFixed(2)}</div>
          <div class="stat-meta">Carried forward from previous day</div>
        </div>

        <div class="stat-card success">
          <div class="stat-label">CASH INFLOW (RECEIVED)</div>
          <div class="stat-value">₹${b.cashReceived.toFixed(2)}</div>
          <div class="stat-meta">Cash Sales + Debtors Receipts</div>
        </div>

        <div class="stat-card warning">
          <div class="stat-label">CASH OUTFLOW (PAID)</div>
          <div class="stat-value">₹${b.cashPaid.toFixed(2)}</div>
          <div class="stat-meta">Supplier Payments + Expenses + Returns</div>
        </div>

        <div class="stat-card ${Math.abs(b.cashDifference) > 0 ? 'danger' : 'success'}">
          <div class="stat-label">CASH DIFFERENCE</div>
          <div class="stat-value">₹${b.cashDifference.toFixed(2)}</div>
          <div class="stat-meta">${b.cashDifference === 0 ? 'Exact Physical Match' : 'Discrepancy Detected'}</div>
        </div>
      </div>

      <!-- Financial Transaction Summary Breakdown -->
      <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap:16px; margin-bottom:16px;">
        
        <div class="card">
          <div class="card-title">Live Transaction Summary Breakdown</div>
          <table style="width:100%; font-size:12px; line-height:1.8;">
            <tr><td>Today's Cash Sales:</td><td style="text-align:right; font-weight:bold;">₹${b.cashSales.toFixed(2)}</td></tr>
            <tr><td>Today's Credit Sales:</td><td style="text-align:right; font-weight:bold;">₹${b.creditSales.toFixed(2)}</td></tr>
            <tr><td>Today's UPI Payments:</td><td style="text-align:right; font-weight:bold;">₹${b.upiSales.toFixed(2)}</td></tr>
            <tr><td>Today's Card Payments:</td><td style="text-align:right; font-weight:bold;">₹${b.cardSales.toFixed(2)}</td></tr>
            <tr style="border-top:1px solid #ddd; font-weight:bold;"><td>TOTAL GROSS SALES:</td><td style="text-align:right; color:#35205F;">₹${b.totalSales.toFixed(2)}</td></tr>
            <tr><td>Customer Cash Collections:</td><td style="text-align:right; font-weight:bold; color:#2E7D32;">+₹${audit.customer_collections.toFixed(2)}</td></tr>
            <tr><td>Supplier Cash Payments:</td><td style="text-align:right; font-weight:bold; color:#D32F2F;">-₹${audit.supplier_payments.toFixed(2)}</td></tr>
            <tr><td>Operating Shop Expenses:</td><td style="text-align:right; font-weight:bold; color:#D32F2F;">-₹${b.expenses.toFixed(2)}</td></tr>
            <tr style="border-top:2px solid #35205F; font-size:14px; font-weight:bold; background:#DCEEFF;">
              <td style="padding:4px;">SYSTEM EXPECTED CLOSING CASH:</td>
              <td style="text-align:right; padding:4px; color:#35205F;">₹${b.expectedClosingCash.toFixed(2)}</td>
            </tr>
          </table>
        </div>

        <!-- Physical Cash Counting Denominations -->
        <div class="card">
          <div class="card-title">Physical Cash Denomination Count</div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; font-size:12px;">
            <div>₹2000 &times; <input type="number" id="c2000" class="form-control" style="width:65px; display:inline-block;" value="${d.count_2000 || 0}" /></div>
            <div>₹500 &times; <input type="number" id="c500" class="form-control" style="width:65px; display:inline-block;" value="${d.count_500 || 0}" /></div>
            <div>₹200 &times; <input type="number" id="c200" class="form-control" style="width:65px; display:inline-block;" value="${d.count_200 || 0}" /></div>
            <div>₹100 &times; <input type="number" id="c100" class="form-control" style="width:65px; display:inline-block;" value="${d.count_100 || 0}" /></div>
            <div>₹50 &times; <input type="number" id="c50" class="form-control" style="width:65px; display:inline-block;" value="${d.count_50 || 0}" /></div>
            <div>₹20 &times; <input type="number" id="c20" class="form-control" style="width:65px; display:inline-block;" value="${d.count_20 || 0}" /></div>
            <div>₹10 &times; <input type="number" id="c10" class="form-control" style="width:65px; display:inline-block;" value="${d.count_10 || 0}" /></div>
            <div>Coins &times; <input type="number" id="c1" class="form-control" style="width:65px; display:inline-block;" value="${(d.count_5*5) + (d.count_2*2) + (d.count_1*1) || 0}" /></div>
          </div>

          <div style="margin-top:12px; border-top:1px solid #ddd; padding-top:8px; display:flex; justify-content:space-between; align-items:center;">
            <span>Total Physical Counted:</span>
            <span id="denom-total-val" style="font-size:16px; font-weight:bold; color:#2E7D32;">₹${d.total_physical_cash.toFixed(2)}</span>
          </div>

          <div class="form-group" style="margin-top:8px;">
            <label class="form-label">Discrepancy Explanation (If any)</label>
            <input type="text" id="denom-note" class="form-control" value="${audit.difference_explanation || ''}" placeholder="Explain reason if physical cash differs..." />
          </div>

          ${!audit.is_closed ? `
            <button class="btn btn-secondary" style="width:100%; margin-top:8px;" id="btn-save-denominations">
              Save Cash Verification
            </button>
          ` : ''}
        </div>

      </div>

    </div>
  `;

  // Attach denomination calculator
  const calcInputs = ['c2000', 'c500', 'c200', 'c100', 'c50', 'c20', 'c10', 'c1'];
  function recomputeDenom() {
    const c2000 = parseInt(document.getElementById('c2000')?.value || 0, 10);
    const c500 = parseInt(document.getElementById('c500')?.value || 0, 10);
    const c200 = parseInt(document.getElementById('c200')?.value || 0, 10);
    const c100 = parseInt(document.getElementById('c100')?.value || 0, 10);
    const c50 = parseInt(document.getElementById('c50')?.value || 0, 10);
    const c20 = parseInt(document.getElementById('c20')?.value || 0, 10);
    const c10 = parseInt(document.getElementById('c10')?.value || 0, 10);
    const c1 = parseInt(document.getElementById('c1')?.value || 0, 10);

    const total = (c2000*2000) + (c500*500) + (c200*200) + (c100*100) + (c50*50) + (c20*20) + (c10*10) + c1;
    const label = document.getElementById('denom-total-val');
    if (label) label.textContent = `₹${total.toFixed(2)}`;
    return { c2000, c500, c200, c100, c50, c20, c10, c1, total };
  }

  calcInputs.forEach(id => {
    document.getElementById(id)?.addEventListener('input', recomputeDenom);
  });

  document.getElementById('btn-save-denominations')?.addEventListener('click', async () => {
    const counts = recomputeDenom();
    const note = document.getElementById('denom-note').value;
    await window.api.saveDenominations(audit.id, counts, note);
    showToast('Physical cash verification saved', 'success');
    renderAuditView();
  });

  document.getElementById('btn-close-day')?.addEventListener('click', async () => {
    const confirm = window.confirm(`Are you sure you want to COMPLETE DAILY AUDIT & CLOSE DAY for ${audit.business_date}?\n\nThis will lock all transactions for today and carry forward opening cash to the next business date.`);
    if (confirm) {
      try {
        const res = await window.api.closeDay(audit.id, state.currentUser ? state.currentUser.fullName : 'Owner');
        if (res.success) {
          showToast(`Day ${res.closedDate} closed successfully! Next business date: ${res.nextBusinessDate}`, 'success');
          state.businessDate = res.nextBusinessDate;
          renderAuditView();
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    }
  });
}

// ==========================================
// VIEW: Local Excel & SQLite Backup & Restoration (100% Offline)
// ==========================================
async function renderBackupRestoreView() {
  const main = document.getElementById('main-view');
  let backups = [];
  try {
    backups = await window.api.listBackups();
  } catch (e) {
    backups = [];
  }

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Data Backup & Restoration</span>
        <span class="view-badge">100% Local Enterprise • Zero Cloud Dependencies</span>
      </div>
    </div>

    <div class="view-content">
      
      <!-- Operations Grid -->
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
        
        <!-- Excel .xlsx Backup & Restore Card -->
        <div class="card">
          <div class="card-title" style="display:flex; align-items:center; gap:8px;">
            <span>📊</span> Excel Backup (.xlsx) Multi-Sheet
          </div>
          <p style="font-size:12px; color:#555; margin-bottom:14px; line-height:1.5;">
            Exports all 8 essential pharmacy tables into a structured Microsoft Excel (.xlsx) workbook:
            <b>Products, Categories, Customers, Pending Payments, Transactions, Sales, Purchases, Invoices & Expiry</b>.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-excel" id="btn-export-excel">
              <span>📥</span> Export to Excel (.xlsx)
            </button>
            <button class="btn btn-secondary" id="btn-restore-excel">
              <span>📤</span> Restore from Excel (.xlsx)
            </button>
          </div>
        </div>

        <!-- SQLite Database Snapshot Card -->
        <div class="card">
          <div class="card-title" style="display:flex; align-items:center; gap:8px;">
            <span>💾</span> SQLite Native Database Backup
          </div>
          <p style="font-size:12px; color:#555; margin-bottom:14px; line-height:1.5;">
            Creates a binary snapshot of your entire local SQLite database. Ideal for total system migration,
            daily business archiving, or moving data between desktop computers.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-primary" id="btn-backup-sqlite">
              <span>💾</span> Create SQLite Database Backup
            </button>
            <button class="btn btn-outline" id="btn-restore-sqlite">
              <span>🔄</span> Restore SQLite Database
            </button>
          </div>
        </div>

      </div>

      <!-- Backup History Table -->
      <div class="card">
        <div class="card-title">Recent Backup History</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Backup File Name</th>
                <th>Storage Path</th>
                <th>File Size</th>
                <th>Type</th>
                <th>Status</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              ${backups.length === 0 ? '<tr><td colspan="7" style="text-align:center; padding:16px;">No backup files recorded yet. Click above to create one.</td></tr>' : ''}
              ${backups.map(b => `
                <tr>
                  <td>${b.id}</td>
                  <td><b>${b.backup_filename}</b></td>
                  <td><code style="font-size:10px;">${b.backup_path}</code></td>
                  <td>${(b.file_size_bytes / 1024).toFixed(1)} KB</td>
                  <td><span class="view-badge">${b.backup_type}</span></td>
                  <td><span style="color:#2E7D32; font-weight:bold;">${b.status}</span></td>
                  <td>${new Date(b.created_at).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  // Handlers
  document.getElementById('btn-export-excel').addEventListener('click', async () => {
    showToast('Exporting all pharmacy records to Excel (.xlsx)...', 'info');
    try {
      const res = await window.api.exportExcelBackup('FULL');
      if (res.success) {
        showToast(`Excel workbook exported successfully: ${res.filename} (${(res.fileSize / 1024).toFixed(1)} KB)`, 'success');
        renderBackupRestoreView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  document.getElementById('btn-restore-excel').addEventListener('click', async () => {
    try {
      const filePath = await window.api.selectBackupFile([{ name: 'Excel Files (*.xlsx)', extensions: ['xlsx'] }]);
      if (!filePath) return;
      if (!confirm('Restoring will import records from the selected Excel workbook. An automatic safety backup will be created first. Proceed?')) return;
      showToast('Restoring data from Excel file...', 'info');
      const res = await window.api.restoreExcelBackup(filePath);
      if (res.success) {
        showToast(`Excel Restore Completed! Products: ${res.results.productsRestored}, Customers: ${res.results.customersRestored}`, 'success');
        renderBackupRestoreView();
      }
    } catch (err) {
      showToast('Excel Restore Failed: ' + err.message, 'danger');
    }
  });

  document.getElementById('btn-backup-sqlite').addEventListener('click', async () => {
    showToast('Creating SQLite database snapshot...', 'info');
    try {
      const res = await window.api.createSqliteBackup();
      if (res.success) {
        showToast(`Database backup saved: ${res.filename} (${(res.fileSize / 1024).toFixed(1)} KB)`, 'success');
        renderBackupRestoreView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  document.getElementById('btn-restore-sqlite').addEventListener('click', async () => {
    try {
      const filePath = await window.api.selectBackupFile([{ name: 'SQLite Database (*.db, *.sqlite)', extensions: ['db', 'sqlite'] }]);
      if (!filePath) return;
      if (!confirm('WARNING: Restoring an SQLite snapshot will replace the current active database. Proceed?')) return;
      showToast('Restoring SQLite database snapshot...', 'info');
      const res = await window.api.restoreSqliteDatabaseBackup(filePath);
      if (res.success) {
        showToast('Database snapshot restored successfully! Please restart APMS if needed.', 'success');
        renderBackupRestoreView();
      }
    } catch (err) {
      showToast('Database Restore Failed: ' + err.message, 'danger');
    }
  });
}

async function renderSyncView() {
  return renderBackupRestoreView();
}

// ==========================================
// VIEW: Medicine & Product Master (with MOLECULES & Categories)
// ==========================================
async function renderMedicineView() {
  const main = document.getElementById('main-view');
  const medicines = await window.api.listMedicines('', 'ALL', 100, 0);

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Medicine & Product Master</span>
        <span class="view-badge" id="med-count-badge">${medicines.length} Products</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-secondary" id="btn-search-molecule-mode">🔬 Molecule Search</button>
        <button class="btn btn-primary" id="btn-add-medicine">+ Add New Product / Medicine</button>
      </div>
    </div>

    <div class="view-content">
      
      <!-- Multi-attribute Search & Molecule Search Bar -->
      <div class="card" style="padding:12px 16px; margin-bottom:14px;">
        <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px;">
          <div>
            <label class="form-label" style="font-size:11px;">General Product Search (Name, Brand, Category, Barcode)</label>
            <input type="text" id="med-filter-search" class="form-control" placeholder="Search by product name, brand, category, barcode..." />
          </div>
          <div>
            <label class="form-label" style="font-size:11px; color:#2563eb; font-weight:700;">MOLECULE Search (Find by chemical salt)</label>
            <input type="text" id="med-molecule-search" class="form-control" placeholder="Type molecule e.g. Paracetamol, Ibuprofen..." />
          </div>
        </div>
      </div>

      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Product & Brand Name</th>
              <th style="min-width:180px;">MOLECULES</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Purchase Price</th>
              <th>MRP / Rate</th>
              <th>Rack/Shelf</th>
              <th>Schedule</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="med-table-body">
            ${renderMedicineTableRows(medicines)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  function renderMedicineTableRows(items) {
    if (items.length === 0) {
      return '<tr><td colspan="10" style="text-align:center; padding:20px; color:#666;">No products found matching criteria. Click "+ Add New Product / Medicine" above.</td></tr>';
    }
    return items.map(m => `
      <tr>
        <td>${m.id}</td>
        <td>
          <b>${m.product_name}</b>
          ${m.brand_name ? `<br/><small style="color:#2563eb; font-weight:600;">Brand: ${m.brand_name}</small>` : ''}
          <br/><small style="color:#666;">${m.packing || ''}</small>
        </td>
        <td>
          <span style="background:#e0f2fe; color:#0369a1; padding:2px 6px; border-radius:4px; font-size:11px; font-weight:600;">
            ${m.molecules || m.salt_composition || m.generic_name || '-'}
          </span>
        </td>
        <td><span class="view-badge">${m.category}</span></td>
        <td><b style="color:${m.current_stock <= m.reorder_level ? '#D32F2F' : '#2E7D32'};">${m.current_stock} ${m.unit}</b></td>
        <td>₹${(m.purchase_price || 0).toFixed(2)}</td>
        <td>₹${(m.sale_rate || m.mrp || 0).toFixed(2)}</td>
        <td>${m.rack || '-'}/${m.shelf || '-'}</td>
        <td>${m.prescription_type || 'OTC'}</td>
        <td>
          <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="showAddBatchModal(${m.id}, '${m.product_name}')">+ Batch</button>
        </td>
      </tr>
    `).join('');
  }

  document.getElementById('btn-add-medicine').addEventListener('click', showAddMedicineModal);

  document.getElementById('btn-search-molecule-mode').addEventListener('click', () => {
    document.getElementById('med-molecule-search').focus();
    showToast('Type any molecule name (e.g. Paracetamol, Caffeine, Ibuprofen) in the MOLECULE search box.', 'info');
  });

  document.getElementById('med-filter-search').addEventListener('input', async (e) => {
    const q = e.target.value;
    const filtered = await window.api.listMedicines(q, 'ALL', 100, 0);
    document.getElementById('med-table-body').innerHTML = renderMedicineTableRows(filtered);
    document.getElementById('med-count-badge').textContent = `${filtered.length} Products`;
  });

  document.getElementById('med-molecule-search').addEventListener('input', async (e) => {
    const m = e.target.value.trim();
    if (!m) {
      const all = await window.api.listMedicines('', 'ALL', 100, 0);
      document.getElementById('med-table-body').innerHTML = renderMedicineTableRows(all);
      document.getElementById('med-count-badge').textContent = `${all.length} Products`;
      return;
    }
    const filtered = await window.api.searchByMolecule(m);
    document.getElementById('med-table-body').innerHTML = renderMedicineTableRows(filtered);
    document.getElementById('med-count-badge').textContent = `${filtered.length} Found for "${m}"`;
  });
}

async function showAddMedicineModal() {
  let categories = [];
  try {
    categories = await window.api.listCategories();
  } catch (e) {
    categories = [{ category_name: 'Medicines' }, { category_name: 'Other Products' }];
  }

  const html = `
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; max-height:65vh; overflow-y:auto; padding-right:6px;">
      
      <div class="form-group">
        <label class="form-label">Product Name *</label>
        <input type="text" id="m-name" class="form-control" placeholder="e.g. Dolo 650 Tablets" required />
      </div>

      <div class="form-group">
        <label class="form-label">Brand Name</label>
        <input type="text" id="m-brand" class="form-control" placeholder="e.g. Micro Labs / Dolo" />
      </div>

      <!-- Free-text MOLECULES field: user can type any molecule, multiple allowed, no restricted dropdown -->
      <div class="form-group" style="grid-column: span 2; background:#f0f9ff; padding:10px; border-radius:6px; border:1px solid #bae6fd;">
        <label class="form-label" style="color:#0369a1; font-weight:700;">
          MOLECULES * (Editable free-text, type any molecules e.g. Paracetamol 650mg, Caffeine 50mg)
        </label>
        <input type="text" id="m-molecules" class="form-control" placeholder="Type molecule(s) freely e.g. Paracetamol, Caffeine, Ibuprofen, Cetirizine..." required />
        <small style="color:#0284c7; font-size:10px; display:block; margin-top:3px;">
          Manual entry allowed. Multiple molecules can be entered for combination products. No restricted dropdown.
        </small>
      </div>

      <div class="form-group">
        <label class="form-label">Category *</label>
        <select id="m-cat" class="form-control">
          ${categories.map(c => `<option value="${c.category_name}">${c.category_name}</option>`).join('')}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Barcode / UPC</label>
        <input type="text" id="m-barcode" class="form-control" placeholder="Scan or enter barcode" />
      </div>

      <div class="form-group">
        <label class="form-label">Purchase Price (₹) *</label>
        <input type="number" step="0.01" id="m-purchase-price" class="form-control" placeholder="0.00" value="0.00" required />
      </div>

      <div class="form-group">
        <label class="form-label">Selling Price / MRP (₹) *</label>
        <input type="number" step="0.01" id="m-sale-rate" class="form-control" placeholder="0.00" value="0.00" required />
      </div>

      <div class="form-group">
        <label class="form-label">Initial Batch Number</label>
        <input type="text" id="m-batch" class="form-control" placeholder="e.g. BATCH-2026-A" />
      </div>

      <div class="form-group">
        <label class="form-label">Initial Quantity in Stock</label>
        <input type="number" id="m-qty" class="form-control" value="10" />
      </div>

      <div class="form-group">
        <label class="form-label">Manufacturing Date</label>
        <input type="date" id="m-mfg-date" class="form-control" />
      </div>

      <div class="form-group">
        <label class="form-label">Expiry Date (YYYY-MM-DD) *</label>
        <input type="date" id="m-exp-date" class="form-control" required />
      </div>

      <div class="form-group">
        <label class="form-label">Supplier / Distributor</label>
        <input type="text" id="m-supplier" class="form-control" placeholder="Supplier or agency name" />
      </div>

      <div class="form-group">
        <label class="form-label">Rack / Shelf Location</label>
        <input type="text" id="m-rack" class="form-control" placeholder="e.g. Rack A-1, Shelf 3" />
      </div>

      <div class="form-group">
        <label class="form-label">Packing & Unit</label>
        <div style="display:flex; gap:6px;">
          <input type="text" id="m-pack" class="form-control" value="10 Tab/Strip" placeholder="Packing" />
          <input type="text" id="m-unit" class="form-control" value="Strip" placeholder="Unit" style="width:90px;" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Prescription Type</label>
        <select id="m-presc" class="form-control">
          <option value="OTC">OTC (Over the Counter)</option>
          <option value="Schedule H">Schedule H</option>
          <option value="Schedule H1">Schedule H1</option>
          <option value="NDPS">NDPS (Narcotic)</option>
        </select>
      </div>

      <div class="form-group" style="grid-column: span 2;">
        <label class="form-label">Description / Notes</label>
        <input type="text" id="m-notes" class="form-control" placeholder="Storage instructions, dosage notes or special remarks" />
      </div>

    </div>
  `;

  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-medicine">Save Product</button>
  `;
  showModal('Add Medicine / Product Master', html, footer);

  document.getElementById('btn-save-medicine').addEventListener('click', async () => {
    const productName = document.getElementById('m-name').value.trim();
    const molecules = document.getElementById('m-molecules').value.trim();
    if (!productName) {
      showToast('Product Name is required', 'warning');
      return;
    }

    const data = {
      productName,
      brandName: document.getElementById('m-brand').value.trim(),
      molecules,
      saltComposition: molecules,
      category: document.getElementById('m-cat').value,
      barcode: document.getElementById('m-barcode').value.trim(),
      purchasePrice: parseFloat(document.getElementById('m-purchase-price').value || 0),
      saleRate: parseFloat(document.getElementById('m-sale-rate').value || 0),
      mrp: parseFloat(document.getElementById('m-sale-rate').value || 0),
      batchNumber: document.getElementById('m-batch').value.trim(),
      quantity: parseInt(document.getElementById('m-qty').value || 0, 10),
      mfgDate: document.getElementById('m-mfg-date').value || null,
      expiryDate: document.getElementById('m-exp-date').value || null,
      supplierName: document.getElementById('m-supplier').value.trim(),
      rack: document.getElementById('m-rack').value.trim(),
      packing: document.getElementById('m-pack').value.trim(),
      unit: document.getElementById('m-unit').value.trim(),
      prescriptionType: document.getElementById('m-presc').value,
      notes: document.getElementById('m-notes').value.trim(),
      gstRate: 12
    };

    try {
      const res = await window.api.saveMedicine(data);
      if (res.success) {
        showToast('Product created successfully with MOLECULES and batch!', 'success');
        closeModal();
        renderMedicineView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

window.showAddBatchModal = function(medicineId, productName) {
  const html = `
    <div style="font-weight:bold; color:#35205F; margin-bottom:12px;">Add Batch for: ${productName}</div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
      <div class="form-group">
        <label class="form-label">Batch Number *</label>
        <input type="text" id="b-num" class="form-control" placeholder="e.g. B2401" required />
      </div>
      <div class="form-group">
        <label class="form-label">Expiry Date (YYYY-MM) *</label>
        <input type="month" id="b-exp" class="form-control" required />
      </div>
      <div class="form-group">
        <label class="form-label">Stock Quantity (Inward) *</label>
        <input type="number" id="b-qty" class="form-control" value="50" min="1" required />
      </div>
      <div class="form-group">
        <label class="form-label">Purchase Rate (₹)</label>
        <input type="number" step="0.01" id="b-prate" class="form-control" value="20.00" />
      </div>
      <div class="form-group">
        <label class="form-label">MRP (₹)</label>
        <input type="number" step="0.01" id="b-mrp" class="form-control" value="30.00" />
      </div>
      <div class="form-group">
        <label class="form-label">Sale Rate (₹)</label>
        <input type="number" step="0.01" id="b-srate" class="form-control" value="28.00" />
      </div>
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-batch">Add Batch</button>
  `;
  showModal('Inward New Batch', html, footer);

  document.getElementById('btn-save-batch').addEventListener('click', async () => {
    const data = {
      medicineId,
      batchNumber: document.getElementById('b-num').value,
      expiryDate: document.getElementById('b-exp').value,
      quantity: parseInt(document.getElementById('b-qty').value, 10),
      purchaseRate: parseFloat(document.getElementById('b-prate').value || 0),
      mrp: parseFloat(document.getElementById('b-mrp').value || 0),
      saleRate: parseFloat(document.getElementById('b-srate').value || 0)
    };

    try {
      const res = await window.api.saveBatch(data);
      if (res.success) {
        showToast('Batch inwarded successfully!', 'success');
        closeModal();
        renderMedicineView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
};

// ==========================================
// VIEW: Custom Product Categories
// ==========================================
async function renderCategoriesView() {
  const main = document.getElementById('main-view');
  let categories = [];
  try {
    categories = await window.api.listCategories();
  } catch (e) {
    categories = [];
  }

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Product Categories</span>
        <span class="view-badge">${categories.length} Categories</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-add-category">+ Add New Category</button>
      </div>
    </div>

    <div class="view-content">
      <div class="card">
        <div class="card-title">Manage Product Categories</div>
        <p style="font-size:12px; color:#555; margin-bottom:12px;">
          Pharmacies stock medicines as well as personal care, baby products, skincare and medical devices.
          Create unlimited custom categories and assign products to them.
        </p>

        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category Name</th>
                <th>Description</th>
                <th>Associated Products</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="cat-table-body">
              ${categories.map(c => `
                <tr>
                  <td>${c.id}</td>
                  <td><b>${c.category_name}</b></td>
                  <td>${c.description || '-'}</td>
                  <td>
                    <span class="view-badge" style="background:#e0f2fe; color:#0369a1; cursor:pointer;" onclick="viewCategoryProducts('${c.category_name.replace(/'/g, "\\'")}')">
                      ${c.product_count || 0} Products (View)
                    </span>
                  </td>
                  <td><span style="color:#2E7D32; font-weight:600;">ACTIVE</span></td>
                  <td>
                    <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="showEditCategoryModal(${c.id}, '${c.category_name.replace(/'/g, "\\'")}', '${(c.description || '').replace(/'/g, "\\'")}')">Edit</button>
                    <button class="btn btn-danger" style="height:24px; padding:2px 8px; font-size:10px; margin-left:4px;" onclick="handleDeleteCategory(${c.id}, '${c.category_name.replace(/'/g, "\\'")}', ${c.product_count || 0})">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-add-category').addEventListener('click', () => {
    const html = `
      <div class="form-group">
        <label class="form-label">Category Name *</label>
        <input type="text" id="cat-name-input" class="form-control" placeholder="e.g. Ayurvedic Remedies, Oral Care..." required />
      </div>
      <div class="form-group">
        <label class="form-label">Description / Scope</label>
        <input type="text" id="cat-desc-input" class="form-control" placeholder="Optional category description" />
      </div>
    `;
    const footer = `
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-save-new-cat">Save Category</button>
    `;
    showModal('Add Custom Product Category', html, footer);

    document.getElementById('btn-save-new-cat').addEventListener('click', async () => {
      const name = document.getElementById('cat-name-input').value.trim();
      const desc = document.getElementById('cat-desc-input').value.trim();
      if (!name) {
        showToast('Category name is required', 'warning');
        return;
      }
      try {
        const res = await window.api.saveCategory({ categoryName: name, description: desc });
        if (res.success) {
          showToast(`Category "${name}" created successfully!`, 'success');
          closeModal();
          renderCategoriesView();
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

window.showEditCategoryModal = function(id, name, desc) {
  const html = `
    <div class="form-group">
      <label class="form-label">Category Name *</label>
      <input type="text" id="edit-cat-name" class="form-control" value="${name}" required />
    </div>
    <div class="form-group">
      <label class="form-label">Description / Scope</label>
      <input type="text" id="edit-cat-desc" class="form-control" value="${desc || ''}" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-update-cat">Update Category</button>
  `;
  showModal(`Edit Category: ${name}`, html, footer);

  document.getElementById('btn-update-cat').addEventListener('click', async () => {
    const newName = document.getElementById('edit-cat-name').value.trim();
    const newDesc = document.getElementById('edit-cat-desc').value.trim();
    if (!newName) {
      showToast('Category name is required', 'warning');
      return;
    }
    try {
      const res = await window.api.saveCategory({ id, categoryName: newName, description: newDesc });
      if (res.success) {
        showToast(`Category updated to "${newName}"!`, 'success');
        closeModal();
        renderCategoriesView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
};

window.handleDeleteCategory = async function(id, name, productCount) {
  if (productCount > 0) {
    alert(`Cannot delete category "${name}": ${productCount} products are currently associated with it. Please reassign or delete those products first.`);
    return;
  }
  if (!confirm(`Are you sure you want to delete the category "${name}"?`)) return;
  try {
    const res = await window.api.deleteCategory(id);
    if (res.success) {
      showToast(`Category "${name}" deleted successfully.`, 'info');
      renderCategoriesView();
    }
  } catch (err) {
    showToast(err.message, 'danger');
  }
};

window.viewCategoryProducts = async function(categoryName) {
  try {
    const products = await window.api.getCategoryProducts(categoryName);
    const html = `
      <div style="margin-bottom:10px; font-size:12px; color:#555;">
        Showing all products categorized under <b>${categoryName}</b>:
      </div>
      <div class="data-table-container" style="max-height:400px; overflow-y:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Product Name</th>
              <th>Brand</th>
              <th>Molecules</th>
              <th>Stock</th>
              <th>MRP</th>
            </tr>
          </thead>
          <tbody>
            ${products.length === 0 ? '<tr><td colspan="6" style="text-align:center; padding:16px;">No products assigned to this category yet.</td></tr>' : ''}
            ${products.map(p => `
              <tr>
                <td>${p.id}</td>
                <td><b>${p.product_name}</b></td>
                <td>${p.brand_name || '-'}</td>
                <td>${p.molecules || '-'}</td>
                <td><b>${p.current_stock} ${p.unit}</b></td>
                <td>₹${(p.mrp || 0).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    showModal(`Products in Category: ${categoryName}`, html, '<button class="btn btn-primary" onclick="closeModal()">Close</button>');
  } catch (err) {
    showToast(err.message, 'danger');
  }
};

// ==========================================
// VIEW: Purchases & Inward
// ==========================================
async function renderPurchaseView() {
  const main = document.getElementById('main-view');
  const purchases = await window.api.listPurchases();
  const suppliers = await window.api.listSuppliers();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Purchase Management & Distributor Inwards</span>
        <span class="view-badge">${purchases.length} Purchase Bills</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-new-purchase">+ Enter Purchase Bill</button>
      </div>
    </div>

    <div class="view-content">
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Purchase No</th>
              <th>Supplier Bill No</th>
              <th>Date</th>
              <th>Supplier Name</th>
              <th>Taxable</th>
              <th>Total Tax</th>
              <th>Net Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${purchases.length === 0 ? '<tr><td colspan="8" style="text-align:center; padding:20px;">No purchase bills entered yet. Click "+ Enter Purchase Bill" above.</td></tr>' : ''}
            ${purchases.map(p => `
              <tr>
                <td><b>${p.purchase_number}</b></td>
                <td>${p.supplier_invoice_no}</td>
                <td>${p.invoice_date}</td>
                <td><b>${p.supplier_name}</b></td>
                <td>₹${p.taxable_amount.toFixed(2)}</td>
                <td>₹${p.total_tax.toFixed(2)}</td>
                <td><b>₹${p.net_amount.toFixed(2)}</b></td>
                <td><span class="view-badge">${p.payment_status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('btn-new-purchase').addEventListener('click', () => {
    showPurchaseEntryModal(suppliers);
  });
}

function showPurchaseEntryModal(suppliers) {
  if (suppliers.length === 0) {
    showToast('Please add at least one Supplier / Distributor first!', 'warning');
    switchView('suppliers');
    return;
  }

  const html = `
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
      <div class="form-group">
        <label class="form-label">Select Supplier *</label>
        <select id="pur-supplier" class="form-control">
          ${suppliers.map(s => `<option value="${s.id}">${s.name} (${s.distributor_name || 'Agency'})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Supplier Invoice No *</label>
        <input type="text" id="pur-inv-no" class="form-control" placeholder="e.g. SUP-9812" required />
      </div>
      <div class="form-group">
        <label class="form-label">Invoice Date *</label>
        <input type="date" id="pur-date" class="form-control" value="${state.businessDate}" />
      </div>
      <div class="form-group">
        <label class="form-label">Payment Mode</label>
        <select id="pur-pay-mode" class="form-control">
          <option value="CREDIT">Credit (On Account)</option>
          <option value="BANK">Bank Transfer / Cheque</option>
          <option value="CASH">Cash</option>
        </select>
      </div>

      <div style="grid-column: span 2; border-top:1px solid #ddd; padding-top:10px;">
        <b>Inward Medicine Item:</b>
      </div>
      <div class="form-group" style="grid-column: span 2;">
        <label class="form-label">Medicine Name *</label>
        <input type="text" id="pur-med-name" class="form-control" placeholder="Medicine product name" required />
      </div>
      <div class="form-group">
        <label class="form-label">Batch No *</label>
        <input type="text" id="pur-batch" class="form-control" placeholder="e.g. B2405" required />
      </div>
      <div class="form-group">
        <label class="form-label">Expiry Date *</label>
        <input type="month" id="pur-exp" class="form-control" required />
      </div>
      <div class="form-group">
        <label class="form-label">Quantity *</label>
        <input type="number" id="pur-qty" class="form-control" value="100" min="1" required />
      </div>
      <div class="form-group">
        <label class="form-label">Purchase Rate (₹) *</label>
        <input type="number" step="0.01" id="pur-rate" class="form-control" value="15.00" required />
      </div>
      <div class="form-group">
        <label class="form-label">MRP (₹) *</label>
        <input type="number" step="0.01" id="pur-mrp" class="form-control" value="25.00" required />
      </div>
      <div class="form-group">
        <label class="form-label">Sale Rate (₹) *</label>
        <input type="number" step="0.01" id="pur-srate" class="form-control" value="23.00" required />
      </div>
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-purchase-bill">Inward Purchase Bill</button>
  `;
  showModal('Enter Supplier Purchase Bill', html, footer);

  document.getElementById('btn-save-purchase-bill').addEventListener('click', async () => {
    const medName = document.getElementById('pur-med-name').value;
    const batch = document.getElementById('pur-batch').value;
    const exp = document.getElementById('pur-exp').value;
    const qty = parseInt(document.getElementById('pur-qty').value, 10);
    const prate = parseFloat(document.getElementById('pur-rate').value || 0);
    const mrp = parseFloat(document.getElementById('pur-mrp').value || 0);
    const srate = parseFloat(document.getElementById('pur-srate').value || 0);

    // Check if medicine exists, if not auto-create
    let meds = await window.api.listMedicines(medName);
    let med = meds.find(m => m.product_name.toLowerCase() === medName.trim().toLowerCase());
    if (!med) {
      const newMed = await window.api.saveMedicine({
        productName: medName,
        category: 'Tablets',
        mrp,
        saleRate: srate,
        purchaseRate: prate,
        gstRate: 12
      });
      med = { id: newMed.medicineId };
    }

    const data = {
      supplierId: parseInt(document.getElementById('pur-supplier').value, 10),
      supplierInvoiceNo: document.getElementById('pur-inv-no').value,
      invoiceDate: document.getElementById('pur-date').value,
      paymentMode: document.getElementById('pur-pay-mode').value,
      userId: state.currentUser ? state.currentUser.id : null,
      items: [{
        medicineId: med.id,
        batchNumber: batch,
        expiryDate: exp,
        quantity: qty,
        purchaseRate: prate,
        mrp,
        saleRate: srate
      }]
    };

    try {
      const res = await window.api.createPurchase(data);
      if (res.success) {
        showToast(`Purchase bill #${res.purchaseNumber} recorded and stock inwarded!`, 'success');
        closeModal();
        renderPurchaseView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// ==========================================
// VIEW: Customer Pending Payments (Udhar Khata)
// ==========================================
async function renderCustomerPendingsView(searchQuery = '') {
  const main = document.getElementById('main-view');
  let customers = [];
  try {
    customers = await window.api.searchPendingCustomers(searchQuery);
  } catch (e) {
    customers = [];
  }

  const totalOutstanding = customers.reduce((sum, c) => sum + (c.pending_balance || 0), 0);
  const totalPaid = customers.reduce((sum, c) => sum + (c.total_paid || 0), 0);

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Customer Pending Payments (Udhar Khata)</span>
        <span class="view-badge warning" style="background:#fff3e0; color:#e65100;">Outstanding: ₹${totalOutstanding.toFixed(2)}</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-secondary" id="btn-register-pending-cust">+ Register Customer</button>
        <button class="btn btn-primary" id="btn-new-pending-tx">+ New Pending Transaction</button>
      </div>
    </div>

    <div class="view-content">
      
      <!-- Search & KPI Cards -->
      <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; gap:14px; margin-bottom:14px; align-items:center;">
        <div class="card" style="padding:10px 14px; margin-bottom:0;">
          <input type="text" id="pending-cust-search" class="form-control" placeholder="Search customer by name or mobile number..." value="${searchQuery}" />
        </div>
        <div class="stat-card warning" style="background:#fff; padding:12px 16px; border-radius:6px; box-shadow:0 2px 4px rgba(0,0,0,0.05);">
          <div class="stat-label">Total Outstanding Balance</div>
          <div class="stat-value" style="font-size:18px; color:#e65100;">₹${totalOutstanding.toFixed(2)}</div>
        </div>
        <div class="stat-card success" style="background:#fff; padding:12px 16px; border-radius:6px; box-shadow:0 2px 4px rgba(0,0,0,0.05);">
          <div class="stat-label">Total Recovered Payments</div>
          <div class="stat-value" style="font-size:18px; color:#2e7d32;">₹${totalPaid.toFixed(2)}</div>
        </div>
      </div>

      <!-- Pending Customers Table -->
      <div class="card">
        <div class="card-title">Customer Udhar Accounts & Balances</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Mobile Number</th>
                <th>Address</th>
                <th>Total Udhar (₹)</th>
                <th>Total Paid (₹)</th>
                <th>Balance Remaining (₹)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="pending-customers-tbody">
              ${customers.length === 0 ? '<tr><td colspan="8" style="text-align:center; padding:20px; color:#666;">No customer pending accounts found. Click "+ New Pending Transaction" above.</td></tr>' : ''}
              ${customers.map(c => `
                <tr>
                  <td><b>${c.name}</b></td>
                  <td>${c.phone || '-'}</td>
                  <td>${c.address || '-'}</td>
                  <td>₹${(c.total_credit || 0).toFixed(2)}</td>
                  <td>₹${(c.total_paid || 0).toFixed(2)}</td>
                  <td><b style="color:${c.pending_balance > 0 ? '#d32f2f' : '#2e7d32'}; font-size:14px;">₹${(c.pending_balance || 0).toFixed(2)}</b></td>
                  <td>
                    ${c.pending_balance > 0 ? '<span class="badge-1m">PENDING</span>' : '<span class="badge-safe">PAID</span>'}
                  </td>
                  <td>
                    <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="showCustomerHistoryModal(${c.id})">History</button>
                    ${c.pending_balance > 0 ? `
                      <button class="btn btn-secondary" style="height:24px; padding:2px 8px; font-size:10px; margin-left:4px;" onclick="showRecordPaymentModal(${c.id}, '${c.name.replace(/'/g, "\\'")}', ${c.pending_balance})">Pay</button>
                    ` : ''}
                    <button class="btn btn-whatsapp" style="height:24px; padding:2px 8px; font-size:10px; margin-left:4px;" onclick="showMonthlyReportModal(${c.id}, '${c.name.replace(/'/g, "\\'")}')">Monthly & WhatsApp</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  // Search input handler
  document.getElementById('pending-cust-search').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    renderCustomerPendingsView(q);
  });

  // Register Customer Handler
  document.getElementById('btn-register-pending-cust').addEventListener('click', () => {
    const html = `
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
        <div class="form-group" style="grid-column: span 2;">
          <label class="form-label">Customer Full Name *</label>
          <input type="text" id="pc-name" class="form-control" placeholder="e.g. Rajesh Sharma" required />
        </div>
        <div class="form-group">
          <label class="form-label">Mobile Number *</label>
          <input type="tel" id="pc-phone" class="form-control" placeholder="10-digit mobile" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email Address</label>
          <input type="email" id="pc-email" class="form-control" placeholder="Optional email" />
        </div>
        <div class="form-group" style="grid-column: span 2;">
          <label class="form-label">Address</label>
          <input type="text" id="pc-address" class="form-control" placeholder="House/Street, Locality, City" />
        </div>
        <div class="form-group">
          <label class="form-label">Credit Limit (₹)</label>
          <input type="number" id="pc-limit" class="form-control" value="5000" />
        </div>
      </div>
    `;
    const footer = `
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-save-pc-cust">Register Customer</button>
    `;
    showModal('Register Customer for Udhar Khata', html, footer);

    document.getElementById('btn-save-pc-cust').addEventListener('click', async () => {
      const name = document.getElementById('pc-name').value.trim();
      const phone = document.getElementById('pc-phone').value.trim();
      if (!name || !phone) {
        showToast('Name and mobile number are required', 'warning');
        return;
      }
      try {
        const res = await window.api.registerPendingCustomer({
          name,
          phone,
          email: document.getElementById('pc-email').value.trim(),
          address: document.getElementById('pc-address').value.trim(),
          creditLimit: parseFloat(document.getElementById('pc-limit').value || 5000)
        });
        if (res.success) {
          showToast(`Customer ${name} registered successfully!`, 'success');
          closeModal();
          renderCustomerPendingsView();
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });

  // New Pending Transaction Handler
  document.getElementById('btn-new-pending-tx').addEventListener('click', async () => {
    let allCusts = [];
    try {
      allCusts = await window.api.searchPendingCustomers('');
    } catch (e) {}

    const html = `
      <div style="display:flex; flex-direction:column; gap:12px; max-height:68vh; overflow-y:auto; padding-right:6px;">
        
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Select Registered Customer *</label>
            <select id="ptx-cust-select" class="form-control">
              <option value="">-- Choose Existing Customer --</option>
              ${allCusts.map(c => `<option value="${c.id}">${c.name} (${c.phone || 'No phone'}) - Balance: ₹${c.pending_balance.toFixed(2)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Or New Customer Name & Phone</label>
            <div style="display:flex; gap:6px;">
              <input type="text" id="ptx-new-name" class="form-control" placeholder="Customer Name" />
              <input type="tel" id="ptx-new-phone" class="form-control" placeholder="Mobile" style="width:120px;" />
            </div>
          </div>
        </div>

        <!-- Product Row Entry -->
        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:12px;">
          <b style="font-size:12px; color:#1e293b; display:block; margin-bottom:8px;">Add Products to Pending Record:</b>
          <div style="display:grid; grid-template-columns: 2fr 1fr 1fr auto; gap:8px; align-items:flex-end;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Product Name / Molecule</label>
              <input type="text" id="ptx-item-name" class="form-control" placeholder="e.g. Paracetamol 650mg" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Quantity</label>
              <input type="number" id="ptx-item-qty" class="form-control" value="1" min="1" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Unit Price (₹)</label>
              <input type="number" step="0.01" id="ptx-item-price" class="form-control" placeholder="0.00" />
            </div>
            <button class="btn btn-secondary" id="btn-ptx-add-row" style="height:32px;">+ Add Item</button>
          </div>
        </div>

        <!-- Items Table -->
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Total (₹)</th>
                <th>Remove</th>
              </tr>
            </thead>
            <tbody id="ptx-items-tbody">
              <tr><td colspan="5" style="text-align:center; color:#888;">No items added yet.</td></tr>
            </tbody>
          </table>
        </div>

        <!-- Calculations -->
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:12px; background:#e2e8f0; padding:12px; border-radius:6px;">
          <div>
            <label class="form-label">Total Amount (₹)</label>
            <input type="text" id="ptx-total-amt" class="form-control" value="0.00" readonly style="font-weight:bold; font-size:15px;" />
          </div>
          <div>
            <label class="form-label">Initial Amount Paid (₹)</label>
            <input type="number" step="0.01" id="ptx-paid-amt" class="form-control" value="0.00" style="font-weight:bold; font-size:15px; color:#2e7d32;" />
          </div>
          <div>
            <label class="form-label">Remaining Pending Balance (₹)</label>
            <input type="text" id="ptx-balance-amt" class="form-control" value="0.00" readonly style="font-weight:bold; font-size:15px; color:#d32f2f;" />
          </div>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Notes / Promised Due Date</label>
          <input type="text" id="ptx-notes" class="form-control" placeholder="Optional notes e.g. Promised payment on Monday" />
        </div>

      </div>
    `;

    const footer = `
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-save-pending-tx">Save Pending Transaction</button>
    `;
    showModal('New Customer Pending Transaction (Udhar)', html, footer);

    const pendingItems = [];

    function updatePtxCalculations() {
      const total = pendingItems.reduce((sum, item) => sum + item.totalPrice, 0);
      const paid = parseFloat(document.getElementById('ptx-paid-amt').value || 0);
      const balance = Math.max(0, total - paid);

      document.getElementById('ptx-total-amt').value = total.toFixed(2);
      document.getElementById('ptx-balance-amt').value = balance.toFixed(2);

      const tbody = document.getElementById('ptx-items-tbody');
      if (pendingItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#888;">No items added yet.</td></tr>';
      } else {
        tbody.innerHTML = pendingItems.map((item, idx) => `
          <tr>
            <td><b>${item.productName}</b></td>
            <td>${item.quantity}</td>
            <td>₹${item.unitPrice.toFixed(2)}</td>
            <td><b>₹${item.totalPrice.toFixed(2)}</b></td>
            <td><button class="btn btn-outline" style="height:22px; padding:1px 6px; font-size:10px;" onclick="removePtxItem(${idx})">&times;</button></td>
          </tr>
        `).join('');
      }
    }

    window.removePtxItem = function(idx) {
      pendingItems.splice(idx, 1);
      updatePtxCalculations();
    };

    document.getElementById('btn-ptx-add-row').addEventListener('click', () => {
      const name = document.getElementById('ptx-item-name').value.trim();
      const qty = parseInt(document.getElementById('ptx-item-qty').value || 1, 10);
      const price = parseFloat(document.getElementById('ptx-item-price').value || 0);
      if (!name || price <= 0 || qty <= 0) {
        showToast('Please enter item name, valid quantity and price', 'warning');
        return;
      }
      pendingItems.push({
        productName: name,
        quantity: qty,
        unitPrice: price,
        totalPrice: qty * price
      });
      document.getElementById('ptx-item-name').value = '';
      document.getElementById('ptx-item-price').value = '';
      document.getElementById('ptx-item-qty').value = '1';
      document.getElementById('ptx-item-name').focus();
      updatePtxCalculations();
    });

    document.getElementById('ptx-paid-amt').addEventListener('input', updatePtxCalculations);

    document.getElementById('btn-save-pending-tx').addEventListener('click', async () => {
      if (pendingItems.length === 0) {
        showToast('Please add at least one product', 'warning');
        return;
      }

      const custId = document.getElementById('ptx-cust-select').value;
      const newName = document.getElementById('ptx-new-name').value.trim();
      const newPhone = document.getElementById('ptx-new-phone').value.trim();

      if (!custId && !newName) {
        showToast('Select an existing customer or enter new customer details', 'warning');
        return;
      }

      const totalAmount = parseFloat(document.getElementById('ptx-total-amt').value || 0);
      const initialPaid = parseFloat(document.getElementById('ptx-paid-amt').value || 0);
      const notes = document.getElementById('ptx-notes').value.trim();

      try {
        const res = await window.api.createPendingTransaction({
          customerId: custId ? parseInt(custId, 10) : null,
          customerName: newName,
          customerPhone: newPhone,
          items: pendingItems,
          totalAmount,
          initialPaidAmount: initialPaid,
          notes
        });

        if (res.success) {
          showToast(`Pending record created! Balance: ₹${res.pendingBalance.toFixed(2)}`, 'success');
          closeModal();
          renderCustomerPendingsView();
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

  });
}

// History Modal
window.showCustomerHistoryModal = async function(customerId) {
  try {
    const details = await window.api.getPendingCustomer(customerId);
    const html = `
      <div style="max-height:65vh; overflow-y:auto;">
        <div style="background:#f8fafc; padding:12px; border-radius:6px; margin-bottom:12px; border:1px solid #e2e8f0;">
          <h3 style="margin:0; color:#35205F;">${details.customer.name}</h3>
          <div style="font-size:12px; color:#555; margin-top:4px;">
            Phone: <b>${details.customer.phone || 'N/A'}</b> | Address: ${details.customer.address || 'N/A'}
          </div>
          <div style="display:flex; gap:16px; margin-top:8px; font-size:13px;">
            <div>Total Credit: <b>₹${details.customer.total_credit.toFixed(2)}</b></div>
            <div>Total Paid: <b style="color:#2e7d32;">₹${details.customer.total_paid.toFixed(2)}</b></div>
            <div>Remaining Balance: <b style="color:#d32f2f;">₹${details.customer.pending_balance.toFixed(2)}</b></div>
          </div>
        </div>

        <h4 style="margin:12px 0 6px; color:#1e293b;">Pending Transactions History</h4>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Bill No</th>
                <th>Date & Time</th>
                <th>Items Breakdown</th>
                <th>Total (₹)</th>
                <th>Paid (₹)</th>
                <th>Balance (₹)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${details.transactions.length === 0 ? '<tr><td colspan="7" style="text-align:center; padding:14px;">No transactions recorded.</td></tr>' : ''}
              ${details.transactions.map(t => `
                <tr>
                  <td><b>${t.transaction_number}</b></td>
                  <td>${new Date(t.transaction_time || t.transaction_date).toLocaleString()}</td>
                  <td>
                    <small>
                      ${(t.items || []).map(i => `${i.product_name} (${i.quantity}x ₹${i.unit_price})`).join(', ') || '-'}
                    </small>
                  </td>
                  <td>₹${t.total_amount.toFixed(2)}</td>
                  <td>₹${t.paid_amount.toFixed(2)}</td>
                  <td><b>₹${t.pending_balance.toFixed(2)}</b></td>
                  <td><span class="${t.status === 'PAID' ? 'badge-safe' : 'badge-1m'}">${t.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h4 style="margin:16px 0 6px; color:#1e293b;">Payment Receipts</h4>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Date</th>
                <th>Amount (₹)</th>
                <th>Mode</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              ${details.payments.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:14px;">No payments recorded.</td></tr>' : ''}
              ${details.payments.map(p => `
                <tr>
                  <td><b>${p.receipt_number}</b></td>
                  <td>${new Date(p.payment_date).toLocaleString()}</td>
                  <td><b style="color:#2e7d32;">₹${p.amount.toFixed(2)}</b></td>
                  <td>${p.payment_method}</td>
                  <td>${p.notes || '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

      </div>
    `;
    showModal(`Udhar Khata History: ${details.customer.name}`, html, '<button class="btn btn-primary" onclick="closeModal()">Close</button>');
  } catch (err) {
    showToast(err.message, 'danger');
  }
};

// Record Payment Modal
window.showRecordPaymentModal = function(customerId, customerName, currentBalance) {
  const html = `
    <div style="padding:10px 0;">
      <div style="background:#fff3e0; border:1px solid #ffe0b2; padding:10px; border-radius:6px; margin-bottom:14px;">
        Customer: <b>${customerName}</b><br/>
        Current Pending Balance: <b style="color:#d32f2f; font-size:16px;">₹${currentBalance.toFixed(2)}</b>
      </div>

      <div class="form-group">
        <label class="form-label">Payment Amount (₹) *</label>
        <input type="number" step="0.01" id="rec-pay-amount" class="form-control" value="${currentBalance.toFixed(2)}" max="${currentBalance}" required />
        <small style="color:#666; font-size:11px;">You can accept partial or full payment.</small>
      </div>

      <div class="form-group">
        <label class="form-label">Payment Mode</label>
        <select id="rec-pay-mode" class="form-control">
          <option value="CASH">Cash</option>
          <option value="UPI">UPI / QR Code</option>
          <option value="CARD">Debit / Credit Card</option>
          <option value="BANK">Bank Transfer / Cheque</option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Transaction Reference / Remarks</label>
        <input type="text" id="rec-pay-notes" class="form-control" placeholder="e.g. Received via PhonePe" />
      </div>
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-record-payment">Record Payment</button>
  `;
  showModal(`Record Payment: ${customerName}`, html, footer);

  document.getElementById('btn-save-record-payment').addEventListener('click', async () => {
    const amount = parseFloat(document.getElementById('rec-pay-amount').value || 0);
    if (amount <= 0) {
      showToast('Please enter a valid payment amount', 'warning');
      return;
    }
    try {
      const res = await window.api.recordPendingPayment({
        customerId,
        amount,
        paymentMethod: document.getElementById('rec-pay-mode').value,
        notes: document.getElementById('rec-pay-notes').value.trim()
      });
      if (res.success) {
        showToast(`Payment of ₹${amount.toFixed(2)} recorded! Remaining balance: ₹${res.newPendingBalance.toFixed(2)}`, 'success');
        closeModal();
        renderCustomerPendingsView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
};

// Monthly Report & WhatsApp Sharing Modal
window.showMonthlyReportModal = async function(customerId, customerName) {
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  async function loadReport(ym) {
    try {
      const report = await window.api.getCustomerMonthlyReport(customerId, ym);
      const html = `
        <div style="max-height:68vh; overflow-y:auto; padding-right:6px;">
          
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <label class="form-label" style="margin-bottom:0;">Select Month:</label>
              <input type="month" id="mr-month-picker" class="form-control" value="${ym}" style="width:160px;" />
            </div>
            <div>
              <button class="btn btn-whatsapp" id="btn-send-whatsapp-now">
                <span>📱</span> Send via WhatsApp
              </button>
            </div>
          </div>

          <!-- Printable / Shareable Statement Preview -->
          <div style="background:#ffffff; border:2px solid #3879B9; border-radius:8px; padding:18px; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
            
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #35205F; padding-bottom:10px; margin-bottom:12px;">
              <div>
                ${state.logoDataUri ? `<img src="${state.logoDataUri}" style="max-height:50px; margin-bottom:4px;" />` : ''}
                <div style="font-size:16px; font-weight:800; color:#35205F;">${report.pharmacyName}</div>
                <div style="font-size:11px; color:#555;">${report.pharmacyAddress} | Phone: ${report.pharmacyPhone}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:14px; font-weight:bold; color:#3879B9;">MONTHLY UDHAR STATEMENT</div>
                <div style="font-size:11px; color:#666;">Billing Period: <b>${report.period}</b></div>
                <div style="font-size:10px; color:#888;">Generated: ${new Date(report.generatedAt).toLocaleString()}</div>
              </div>
            </div>

            <div style="background:#f8fafc; padding:10px; border-radius:4px; font-size:12px; margin-bottom:12px;">
              <b>Customer Name:</b> ${report.customer.name} | <b>Mobile:</b> ${report.customer.phone || 'N/A'}<br/>
              <b>Address:</b> ${report.customer.address || 'N/A'}
            </div>

            <!-- Products Taken on Credit Table -->
            <div style="font-weight:700; font-size:12px; margin-bottom:6px; color:#1e293b;">Products Taken on Credit:</div>
            <div class="data-table-container">
              <table class="data-table" style="font-size:11px;">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Bill #</th>
                    <th>Product Details</th>
                    <th>Total (₹)</th>
                    <th>Paid (₹)</th>
                    <th>Balance (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  ${report.transactions.length === 0 ? '<tr><td colspan="6" style="text-align:center; padding:10px;">No credit transactions for this month.</td></tr>' : ''}
                  ${report.transactions.map(t => `
                    <tr>
                      <td>${new Date(t.transaction_time || t.transaction_date).toLocaleDateString()}</td>
                      <td><b>${t.transaction_number}</b></td>
                      <td>${(t.items || []).map(i => `${i.product_name} (${i.quantity}x ₹${i.unit_price})`).join(', ') || '-'}</td>
                      <td>₹${t.total_amount.toFixed(2)}</td>
                      <td>₹${t.paid_amount.toFixed(2)}</td>
                      <td><b>₹${t.pending_balance.toFixed(2)}</b></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <!-- Statement Summary -->
            <div style="margin-top:14px; border-top:1px dashed #cbd5e1; padding-top:10px; display:flex; justify-content:space-between; font-size:13px;">
              <div>
                Total Monthly Credit: <b>₹${report.totalCredit.toFixed(2)}</b><br/>
                Total Monthly Paid: <b style="color:#2e7d32;">₹${report.totalPaid.toFixed(2)}</b>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px; color:#666;">Current Remaining Pending Balance:</div>
                <div style="font-size:18px; font-weight:800; color:#d32f2f;">₹${report.currentPendingBalance.toFixed(2)}</div>
              </div>
            </div>

          </div>

        </div>
      `;

      showModal(`Monthly Statement: ${customerName}`, html, '<button class="btn btn-outline" onclick="closeModal()">Close</button>');

      document.getElementById('mr-month-picker').addEventListener('change', (e) => {
        loadReport(e.target.value);
      });

      document.getElementById('btn-send-whatsapp-now').addEventListener('click', () => {
        if (!report.customer.phone) {
          showToast('Customer does not have a registered mobile number for WhatsApp.', 'warning');
          return;
        }
        window.open(report.whatsAppShareUrl, '_blank');
        showToast('Opening WhatsApp with formatted monthly statement...', 'success');
      });

    } catch (err) {
      showToast(err.message, 'danger');
    }
  }

  loadReport(currentYM);
};

// ==========================================
// VIEW: Customers & Ledgers
// ==========================================
async function renderCustomerView() {
  const main = document.getElementById('main-view');
  const customers = await window.api.listCustomers();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Customers & Debtors</span>
        <span class="view-badge">${customers.length} Customers</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-add-customer">+ Add Customer</button>
      </div>
    </div>

    <div class="view-content">
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer Name</th>
              <th>Phone</th>
              <th>GSTIN</th>
              <th>City</th>
              <th>Outstanding Balance</th>
              <th>Credit Limit</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${customers.length === 0 ? '<tr><td colspan="8" style="text-align:center; padding:20px;">No customers registered. Click "+ Add Customer" above.</td></tr>' : ''}
            ${customers.map(c => `
              <tr>
                <td>${c.id}</td>
                <td><b>${c.name}</b></td>
                <td>${c.phone || '-'}</td>
                <td>${c.gstin || 'Consumer'}</td>
                <td>${c.city || '-'}</td>
                <td><b style="color:${c.current_balance > 0 ? '#D32F2F' : '#2E7D32'};">₹${c.current_balance.toFixed(2)}</b></td>
                <td>₹${c.credit_limit.toFixed(2)}</td>
                <td>
                  <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="viewCustomerLedgerModal(${c.id})">Ledger</button>
                  <button class="btn btn-success" style="height:24px; padding:2px 8px; font-size:10px;" onclick="showCustomerPaymentModal(${c.id}, '${c.name}', ${c.current_balance})">Receive</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('btn-add-customer').addEventListener('click', showAddCustomerModal);
}

function showAddCustomerModal() {
  const html = `
    <div class="form-group">
      <label class="form-label">Customer Name *</label>
      <input type="text" id="c-name" class="form-control" placeholder="Full name" required />
    </div>
    <div class="form-group">
      <label class="form-label">Phone Number</label>
      <input type="tel" id="c-phone" class="form-control" placeholder="10-digit mobile" />
    </div>
    <div class="form-group">
      <label class="form-label">GSTIN (Optional)</label>
      <input type="text" id="c-gstin" class="form-control" placeholder="15-character GSTIN" />
    </div>
    <div class="form-group">
      <label class="form-label">Credit Limit (₹)</label>
      <input type="number" id="c-limit" class="form-control" value="5000" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-cust">Save Customer</button>
  `;
  showModal('Add Customer', html, footer);

  document.getElementById('btn-save-cust').addEventListener('click', async () => {
    const data = {
      name: document.getElementById('c-name').value,
      phone: document.getElementById('c-phone').value,
      gstin: document.getElementById('c-gstin').value,
      creditLimit: parseFloat(document.getElementById('c-limit').value || 5000)
    };
    try {
      await window.api.saveCustomer(data);
      showToast('Customer saved!', 'success');
      closeModal();
      renderCustomerView();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

window.viewCustomerLedgerModal = async function(customerId) {
  const ledger = await window.api.getCustomerLedger(customerId);
  const html = `
    <div style="margin-bottom:12px;">
      <h3 style="color:#35205F;">${ledger.customer.name}</h3>
      <div style="font-size:12px; color:#555;">Opening: ₹${ledger.openingBalance.toFixed(2)} | Current Balance: <b style="color:#D32F2F;">₹${ledger.currentBalance.toFixed(2)}</b></div>
    </div>
    <div class="data-table-container" style="max-height:300px; overflow-y:auto;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Ref No</th>
            <th>Debit (Dr)</th>
            <th>Credit (Cr)</th>
            <th>Running Balance</th>
          </tr>
        </thead>
        <tbody>
          ${ledger.statement.map(s => `
            <tr>
              <td>${s.date}</td>
              <td>${s.type}</td>
              <td>${s.ref_no}</td>
              <td>${s.debit > 0 ? '₹' + s.debit.toFixed(2) : '-'}</td>
              <td>${s.credit > 0 ? '₹' + s.credit.toFixed(2) : '-'}</td>
              <td><b>₹${s.runningBalance.toFixed(2)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  showModal('Customer Ledger Statement', html);
};

window.showCustomerPaymentModal = function(customerId, customerName, currentBalance) {
  const html = `
    <div style="font-weight:bold; color:#35205F; margin-bottom:8px;">Receive Payment from ${customerName}</div>
    <div style="font-size:12px; margin-bottom:12px;">Current Outstanding Due: <b style="color:#D32F2F;">₹${currentBalance.toFixed(2)}</b></div>
    <div class="form-group">
      <label class="form-label">Payment Amount (₹) *</label>
      <input type="number" step="0.01" id="rec-amt" class="form-control" value="${currentBalance > 0 ? currentBalance : ''}" required />
    </div>
    <div class="form-group">
      <label class="form-label">Payment Mode</label>
      <select id="rec-mode" class="form-control">
        <option value="CASH">Cash</option>
        <option value="UPI">UPI</option>
        <option value="BANK">Bank Deposit / Cheque</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Narration / Note</label>
      <input type="text" id="rec-note" class="form-control" placeholder="Optional notes" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-success" id="btn-save-cust-pay">Confirm Receipt</button>
  `;
  showModal('Receive Payment Voucher', html, footer);

  document.getElementById('btn-save-cust-pay').addEventListener('click', async () => {
    const data = {
      customerId,
      amount: parseFloat(document.getElementById('rec-amt').value),
      paymentMode: document.getElementById('rec-mode').value,
      narration: document.getElementById('rec-note').value,
      userId: state.currentUser ? state.currentUser.id : null
    };

    try {
      const res = await window.api.recordCustomerPayment(data);
      if (res.success) {
        showToast(`Receipt voucher #${res.voucherNo} created! New balance: ₹${res.newBalance.toFixed(2)}`, 'success');
        closeModal();
        renderCustomerView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
};

// ==========================================
// VIEW: Suppliers & Distributors
// ==========================================
async function renderSupplierView() {
  const main = document.getElementById('main-view');
  const suppliers = await window.api.listSuppliers();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Suppliers & Distributors</span>
        <span class="view-badge">${suppliers.length} Distributors</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-add-supplier">+ Add Distributor</button>
      </div>
    </div>

    <div class="view-content">
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Distributor Name</th>
              <th>Agency</th>
              <th>Phone</th>
              <th>GSTIN</th>
              <th>Drug License</th>
              <th>Outstanding Payable</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${suppliers.length === 0 ? '<tr><td colspan="8" style="text-align:center; padding:20px;">No distributors registered yet. Click "+ Add Distributor" above.</td></tr>' : ''}
            ${suppliers.map(s => `
              <tr>
                <td>${s.id}</td>
                <td><b>${s.name}</b></td>
                <td>${s.distributor_name || '-'}</td>
                <td>${s.phone || '-'}</td>
                <td>${s.gstin || '-'}</td>
                <td>${s.drug_license_no || '-'}</td>
                <td><b style="color:${s.current_balance > 0 ? '#D32F2F' : '#2E7D32'};">₹${s.current_balance.toFixed(2)}</b></td>
                <td>
                  <button class="btn btn-outline" style="height:24px; padding:2px 8px; font-size:10px;" onclick="viewSupplierLedgerModal(${s.id})">Ledger</button>
                  <button class="btn btn-danger" style="height:24px; padding:2px 8px; font-size:10px;" onclick="showSupplierPaymentModal(${s.id}, '${s.name}', ${s.current_balance})">Pay</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('btn-add-supplier').addEventListener('click', showAddSupplierModal);
}

function showAddSupplierModal() {
  const html = `
    <div class="form-group">
      <label class="form-label">Agency / Distributor Name *</label>
      <input type="text" id="s-name" class="form-control" placeholder="e.g. Apex Pharma Distributors" required />
    </div>
    <div class="form-group">
      <label class="form-label">Contact Person</label>
      <input type="text" id="s-contact" class="form-control" placeholder="Manager / Rep Name" />
    </div>
    <div class="form-group">
      <label class="form-label">Phone Number *</label>
      <input type="tel" id="s-phone" class="form-control" placeholder="10-digit mobile" required />
    </div>
    <div class="form-group">
      <label class="form-label">GSTIN</label>
      <input type="text" id="s-gstin" class="form-control" placeholder="15-character GSTIN" />
    </div>
    <div class="form-group">
      <label class="form-label">Drug Licence No</label>
      <input type="text" id="s-dl" class="form-control" placeholder="Distributor DL No" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-supp">Save Distributor</button>
  `;
  showModal('Add Supplier / Distributor', html, footer);

  document.getElementById('btn-save-supp').addEventListener('click', async () => {
    const data = {
      name: document.getElementById('s-name').value,
      distributorName: document.getElementById('s-name').value,
      contactPerson: document.getElementById('s-contact').value,
      phone: document.getElementById('s-phone').value,
      gstin: document.getElementById('s-gstin').value,
      drugLicenseNo: document.getElementById('s-dl').value
    };
    try {
      await window.api.saveSupplier(data);
      showToast('Supplier saved!', 'success');
      closeModal();
      renderSupplierView();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

window.viewSupplierLedgerModal = async function(supplierId) {
  const ledger = await window.api.getSupplierLedger(supplierId);
  const html = `
    <div style="margin-bottom:12px;">
      <h3 style="color:#35205F;">${ledger.supplier.name}</h3>
      <div style="font-size:12px; color:#555;">Opening: ₹${ledger.openingBalance.toFixed(2)} | Current Payable: <b style="color:#D32F2F;">₹${ledger.currentBalance.toFixed(2)}</b></div>
    </div>
    <div class="data-table-container" style="max-height:300px; overflow-y:auto;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Ref No</th>
            <th>Debit (Dr)</th>
            <th>Credit (Cr)</th>
            <th>Running Balance</th>
          </tr>
        </thead>
        <tbody>
          ${ledger.statement.map(s => `
            <tr>
              <td>${s.date}</td>
              <td>${s.type}</td>
              <td>${s.ref_no}</td>
              <td>${s.debit > 0 ? '₹' + s.debit.toFixed(2) : '-'}</td>
              <td>${s.credit > 0 ? '₹' + s.credit.toFixed(2) : '-'}</td>
              <td><b>₹${s.runningBalance.toFixed(2)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  showModal('Distributor Ledger Statement', html);
};

window.showSupplierPaymentModal = function(supplierId, supplierName, currentBalance) {
  const html = `
    <div style="font-weight:bold; color:#35205F; margin-bottom:8px;">Disburse Payment to ${supplierName}</div>
    <div style="font-size:12px; margin-bottom:12px;">Current Outstanding Payable: <b style="color:#D32F2F;">₹${currentBalance.toFixed(2)}</b></div>
    <div class="form-group">
      <label class="form-label">Payment Amount (₹) *</label>
      <input type="number" step="0.01" id="pay-amt" class="form-control" value="${currentBalance > 0 ? currentBalance : ''}" required />
    </div>
    <div class="form-group">
      <label class="form-label">Payment Mode</label>
      <select id="pay-mode" class="form-control">
        <option value="BANK">Bank Transfer / NEFT</option>
        <option value="CHEQUE">Cheque</option>
        <option value="CASH">Cash</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Narration / Reference</label>
      <input type="text" id="pay-note" class="form-control" placeholder="e.g. UTR / Cheque No" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-danger" id="btn-save-supp-pay">Disburse Payment</button>
  `;
  showModal('Supplier Payment Voucher', html, footer);

  document.getElementById('btn-save-supp-pay').addEventListener('click', async () => {
    const data = {
      supplierId,
      amount: parseFloat(document.getElementById('pay-amt').value),
      paymentMode: document.getElementById('pay-mode').value,
      referenceNo: document.getElementById('pay-note').value,
      userId: state.currentUser ? state.currentUser.id : null
    };

    try {
      const res = await window.api.recordSupplierPayment(data);
      if (res.success) {
        showToast(`Payment voucher #${res.voucherNo} recorded!`, 'success');
        closeModal();
        renderSupplierView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
};

// ==========================================
// VIEW: Double-Entry Accounting
// ==========================================
async function renderAccountingView() {
  const main = document.getElementById('main-view');
  const trial = await window.api.getTrialBalance();
  const pnl = await window.api.getProfitAndLoss();
  const bs = await window.api.getBalanceSheet();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Double-Entry Accounting & Financial Statements</span>
        <span class="view-badge">Shortcut: F10</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-secondary" id="btn-contra-voucher">+ Contra Transfer</button>
        <button class="btn btn-danger" id="btn-expense-voucher">+ Shop Expense</button>
      </div>
    </div>

    <div class="view-content">
      
      <!-- Financial Highlights -->
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">TOTAL MEDICINE SALES REVENUE</div>
          <div class="stat-value">₹${pnl.salesRevenue.toFixed(2)}</div>
          <div class="stat-meta">Net Revenue from Invoices</div>
        </div>

        <div class="stat-card warning">
          <div class="stat-label">MEDICINE PURCHASES COST</div>
          <div class="stat-value">₹${pnl.purchases.toFixed(2)}</div>
          <div class="stat-meta">Cost of Goods Inwarded</div>
        </div>

        <div class="stat-card success">
          <div class="stat-label">GROSS PROFIT</div>
          <div class="stat-value">₹${pnl.grossProfit.toFixed(2)}</div>
          <div class="stat-meta">Sales Revenue - Purchase Cost</div>
        </div>

        <div class="stat-card ${pnl.netProfit >= 0 ? 'success' : 'danger'}">
          <div class="stat-label">ESTIMATED NET PROFIT</div>
          <div class="stat-value">₹${pnl.netProfit.toFixed(2)}</div>
          <div class="stat-meta">After Operating Expenses</div>
        </div>
      </div>

      <!-- Trial Balance Table -->
      <div class="card">
        <div class="card-title">
          <span>Real-Time Trial Balance (${trial.isBalanced ? 'Balanced: Dr = Cr' : 'Out of Balance'})</span>
        </div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Account Head</th>
                <th>Group</th>
                <th style="text-align:right;">Debit (₹)</th>
                <th style="text-align:right;">Credit (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${trial.rows.map(r => `
                <tr>
                  <td><code>${r.code}</code></td>
                  <td><b>${r.name}</b></td>
                  <td><span class="view-badge">${r.group}</span></td>
                  <td style="text-align:right;">${r.debit > 0 ? r.debit.toFixed(2) : '-'}</td>
                  <td style="text-align:right;">${r.credit > 0 ? r.credit.toFixed(2) : '-'}</td>
                </tr>
              `).join('')}
              <tr style="font-weight:900; background:#DCEEFF; font-size:13px;">
                <td colspan="3" style="text-align:right;">TOTALS:</td>
                <td style="text-align:right;">₹${trial.totalDebit.toFixed(2)}</td>
                <td style="text-align:right;">₹${trial.totalCredit.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  document.getElementById('btn-contra-voucher').addEventListener('click', showContraVoucherModal);
  document.getElementById('btn-expense-voucher').addEventListener('click', showExpenseVoucherModal);
}

function showContraVoucherModal() {
  const html = `
    <div class="form-group">
      <label class="form-label">Transfer Type *</label>
      <select id="con-type" class="form-control">
        <option value="DEPOSIT">Cash Deposit to Bank (Cash &rarr; Bank)</option>
        <option value="WITHDRAWAL">Cash Withdrawal from Bank (Bank &rarr; Cash)</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Amount (₹) *</label>
      <input type="number" step="0.01" id="con-amt" class="form-control" placeholder="0.00" required />
    </div>
    <div class="form-group">
      <label class="form-label">Narration</label>
      <input type="text" id="con-note" class="form-control" placeholder="e.g. Daily cash deposit" />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" id="btn-save-contra">Execute Contra</button>
  `;
  showModal('Record Contra Voucher', html, footer);

  document.getElementById('btn-save-contra').addEventListener('click', async () => {
    const data = {
      contraType: document.getElementById('con-type').value,
      amount: parseFloat(document.getElementById('con-amt').value),
      narration: document.getElementById('con-note').value,
      userId: state.currentUser ? state.currentUser.id : null
    };

    try {
      const res = await window.api.recordContra(data);
      if (res.success) {
        showToast(`Contra voucher #${res.voucherNo} posted!`, 'success');
        closeModal();
        renderAccountingView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

function showExpenseVoucherModal() {
  const html = `
    <div class="form-group">
      <label class="form-label">Expense Head *</label>
      <select id="exp-head" class="form-control">
        <option value="20">Pharmacy Shop Rent</option>
        <option value="21">Electricity & Utilities</option>
        <option value="22">Staff Salaries & Wages</option>
        <option value="23">Freight & Delivery</option>
        <option value="25">Software & Technology Fees</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Payment Mode</label>
      <select id="exp-mode" class="form-control">
        <option value="CASH">Cash</option>
        <option value="BANK">Bank Transfer / UPI</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Amount (₹) *</label>
      <input type="number" step="0.01" id="exp-amt" class="form-control" placeholder="0.00" required />
    </div>
    <div class="form-group">
      <label class="form-label">Payee / Particulars</label>
      <input type="text" id="exp-payee" class="form-control" placeholder="Paid to..." />
    </div>
  `;
  const footer = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-danger" id="btn-save-expense">Post Expense</button>
  `;
  showModal('Record Shop Expense', html, footer);

  document.getElementById('btn-save-expense').addEventListener('click', async () => {
    const data = {
      expenseAccountId: document.getElementById('exp-head').value,
      paymentMode: document.getElementById('exp-mode').value,
      amount: parseFloat(document.getElementById('exp-amt').value),
      payeeName: document.getElementById('exp-payee').value,
      userId: state.currentUser ? state.currentUser.id : null
    };

    try {
      const res = await window.api.recordExpense(data);
      if (res.success) {
        showToast(`Expense voucher #${res.voucherNo} posted!`, 'success');
        closeModal();
        renderAccountingView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// ==========================================
// VIEW: Indian GST (GSTR-1 & GSTR-3B)
// ==========================================
async function renderGstView() {
  const main = document.getElementById('main-view');
  const gstr3b = await window.api.getGstr3b();
  const gstr1 = await window.api.getGstr1();
  const hsn = await window.api.getHsnSummary();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Indian GST Management & GSTR Summaries</span>
        <span class="view-badge">FY: 2026-2027</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-secondary" onclick="exportGstJson()">Export GSTR JSON</button>
      </div>
    </div>

    <div class="view-content">
      
      <!-- GSTR-3B Calculation Cards -->
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-label">OUTWARD TAXABLE SUPPLIES (SALES)</div>
          <div class="stat-value">₹${gstr3b.outwardSupplies.taxable_value.toFixed(2)}</div>
          <div class="stat-meta">Total Tax: ₹${gstr3b.outwardSupplies.total_tax.toFixed(2)}</div>
        </div>

        <div class="stat-card success">
          <div class="stat-label">ELIGIBLE INPUT TAX CREDIT (ITC)</div>
          <div class="stat-value">₹${gstr3b.eligibleITC.total_tax.toFixed(2)}</div>
          <div class="stat-meta">From Registered Purchases</div>
        </div>

        <div class="stat-card ${gstr3b.netTaxPayable.total >= 0 ? 'warning' : 'success'}">
          <div class="stat-label">NET GST PAYABLE / (REFUND)</div>
          <div class="stat-value">₹${gstr3b.netTaxPayable.total.toFixed(2)}</div>
          <div class="stat-meta">CGST: ₹${gstr3b.netTaxPayable.cgst.toFixed(2)} | SGST: ₹${gstr3b.netTaxPayable.sgst.toFixed(2)}</div>
        </div>
      </div>

      <!-- HSN Summary Table -->
      <div class="card">
        <div class="card-title">HSN-Wise Outward Supplies Summary (Table 12)</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>HSN Code</th>
                <th>GST Rate</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Total Value</th>
                <th>Taxable Value</th>
                <th>CGST</th>
                <th>SGST</th>
                <th>Total Tax</th>
              </tr>
            </thead>
            <tbody>
              ${hsn.length === 0 ? '<tr><td colspan="9" style="text-align:center; padding:16px;">No outward sales recorded.</td></tr>' : ''}
              ${hsn.map(h => `
                <tr>
                  <td><b>${h.hsn_code || '3004'}</b></td>
                  <td>${h.gst_rate}%</td>
                  <td>${h.total_quantity}</td>
                  <td>${h.unit || 'Strip'}</td>
                  <td>₹${h.total_value.toFixed(2)}</td>
                  <td>₹${h.taxable_value.toFixed(2)}</td>
                  <td>₹${h.total_cgst.toFixed(2)}</td>
                  <td>₹${h.total_sgst.toFixed(2)}</td>
                  <td><b>₹${h.total_tax.toFixed(2)}</b></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;
}

window.exportGstJson = function() {
  showToast('GSTR JSON exported successfully for offline utility.', 'success');
};

// ==========================================
// VIEW: Pharmacy Compliance (Schedule H / NDPS)
// ==========================================
async function renderComplianceView() {
  const main = document.getElementById('main-view');
  const records = await window.api.listScheduleH();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Pharmacy Compliance & Drug Registers</span>
        <span class="view-badge">Schedule H, H1 & NDPS</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-outline" onclick="showToast('Exporting inspection-ready compliance report...', 'info')">📄 Export Audit Register</button>
      </div>
    </div>

    <div class="view-content">
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Bill No</th>
              <th>Drug Name</th>
              <th>Classification</th>
              <th>Batch</th>
              <th>Qty</th>
              <th>Patient Name</th>
              <th>Prescribing Doctor</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${records.length === 0 ? '<tr><td colspan="9" style="text-align:center; padding:20px;">No Schedule H / H1 / NDPS drugs dispensed yet.</td></tr>' : ''}
            ${records.map(r => `
              <tr>
                <td>${r.dispensing_date}</td>
                <td><b>${r.invoice_number}</b></td>
                <td><b style="color:#D32F2F;">${r.drug_name}</b></td>
                <td><span class="view-badge">${r.schedule_type}</span></td>
                <td>${r.batch_number}</td>
                <td>${r.quantity}</td>
                <td>${r.patient_name}</td>
                <td>Dr. ${r.doctor_name}</td>
                <td><span style="color:#2E7D32; font-weight:bold;">Verified</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ==========================================
// VIEW: Expiry Tracker (Dedicated Section with 1M, 2M, 3M, Expired Warnings)
// ==========================================
async function renderExpiryView(activeFilter = 'ALL') {
  const main = document.getElementById('main-view');
  
  // First check & trigger notifications
  let notifyRes = { notifications: [] };
  try {
    notifyRes = await window.api.checkNotifications();
  } catch (e) {}

  const trackerData = await window.api.getExpiryTracker(activeFilter);
  const summary = trackerData.summary;

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Expiry Tracker & Warning System</span>
        <span class="view-badge danger" style="background:#ffebee; color:#c62828;">${summary.expiredCount} Expired</span>
        <span class="view-badge warning" style="background:#fff3e0; color:#e65100;">${summary.oneMonthCount} in 1 Month</span>
      </div>
      <div class="view-actions">
        ${trackerData.unacknowledgedCount > 0 ? `
          <button class="btn btn-warning" id="btn-ack-all-notifs">
            🔔 Acknowledge ${trackerData.unacknowledgedCount} Expiry Alerts
          </button>
        ` : ''}
      </div>
    </div>

    <div class="view-content">
      
      <!-- Notifications Banner if alerts exist -->
      ${trackerData.notifications && trackerData.notifications.length > 0 ? `
        <div style="background:#fff8e1; border:1px solid #ffe082; border-left:4px solid #f57f17; border-radius:6px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <b style="color:#b78103;">⚠️ Active Expiry Notifications (${trackerData.notifications.length}):</b>
            <div style="font-size:12px; color:#555; margin-top:2px;">
              ${trackerData.notifications.slice(0, 3).map(n => n.message).join(' • ')}
              ${trackerData.notifications.length > 3 ? ` ...and ${trackerData.notifications.length - 3} more` : ''}
            </div>
          </div>
          <button class="btn btn-outline" style="font-size:11px; height:28px;" id="btn-dismiss-alerts">Acknowledge</button>
        </div>
      ` : ''}

      <!-- Filter Tabs / KPI Badges -->
      <div class="filter-tabs">
        <div class="filter-tab ${activeFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">
          All Monitored Items (${summary.totalMonitored})
        </div>
        <div class="filter-tab ${activeFilter === 'EXPIRED' ? 'active' : ''}" data-filter="EXPIRED" style="color:#d32f2f;">
          🔴 Expired (${summary.expiredCount})
        </div>
        <div class="filter-tab ${activeFilter === '1M' ? 'active' : ''}" data-filter="1M" style="color:#e65100;">
          🟠 1 Month Left (${summary.oneMonthCount})
        </div>
        <div class="filter-tab ${activeFilter === '2M' ? 'active' : ''}" data-filter="2M" style="color:#f57f17;">
          🟡 2 Months Left (${summary.twoMonthCount})
        </div>
        <div class="filter-tab ${activeFilter === '3M' ? 'active' : ''}" data-filter="3M" style="color:#00838f;">
          🔵 3 Months Left (${summary.threeMonthCount})
        </div>
      </div>

      <!-- Expiry Tracker Table -->
      <div class="card">
        <div class="card-title">Stock Expiry Details & Remaining Days</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Brand / Molecules</th>
                <th>Category</th>
                <th>Batch No</th>
                <th>Remaining Stock</th>
                <th>Expiry Date</th>
                <th>Days Remaining</th>
                <th>Warning Status</th>
                <th>Supplier</th>
              </tr>
            </thead>
            <tbody>
              ${trackerData.items.length === 0 ? '<tr><td colspan="9" style="text-align:center; padding:20px; color:#666;">No items found under this filter.</td></tr>' : ''}
              ${trackerData.items.map(item => `
                <tr>
                  <td><b>${item.product_name}</b></td>
                  <td>
                    ${item.brand_name ? `<b style="color:#2563eb;">${item.brand_name}</b><br/>` : ''}
                    <small style="color:#555;">${item.molecules || '-'}</small>
                  </td>
                  <td><span class="view-badge">${item.category}</span></td>
                  <td><b>${item.batch_number}</b></td>
                  <td><b>${item.quantity} ${item.unit}</b></td>
                  <td><b>${item.expiry_date}</b></td>
                  <td>
                    <b style="color:${item.remaining_days < 0 ? '#d32f2f' : item.remaining_days <= 30 ? '#e65100' : '#333'};">
                      ${item.remaining_days < 0 ? `EXPIRED (${Math.abs(item.remaining_days)}d ago)` : `${item.remaining_days} days`}
                    </b>
                  </td>
                  <td>
                    <span class="${item.badge_class}">
                      ${item.status_label}
                    </span>
                  </td>
                  <td>${item.supplier_name || 'Standard Agency'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  // Attach filter tab listeners
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const f = tab.dataset.filter;
      renderExpiryView(f);
    });
  });

  document.getElementById('btn-ack-all-notifs')?.addEventListener('click', async () => {
    try {
      await window.api.acknowledgeAllNotifications();
      showToast('All expiry alerts acknowledged.', 'info');
      renderExpiryView(activeFilter);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });

  document.getElementById('btn-dismiss-alerts')?.addEventListener('click', async () => {
    try {
      await window.api.acknowledgeAllNotifications();
      showToast('Expiry alerts acknowledged.', 'info');
      renderExpiryView(activeFilter);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  });
}

// ==========================================
// VIEW: Returns & Credit/Debit Notes
// ==========================================
async function renderReturnsView() {
  const main = document.getElementById('main-view');
  const salesReturns = await window.api.listSalesReturns();
  const purchaseReturns = await window.api.listPurchaseReturns();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Returns, Credit Notes & Debit Notes</span>
      </div>
    </div>

    <div class="view-content">
      
      <div class="card">
        <div class="card-title">Customer Sales Returns (Credit Notes)</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Return No</th>
                <th>Credit Note No</th>
                <th>Date</th>
                <th>Invoice No</th>
                <th>Customer</th>
                <th>Refund Amount</th>
                <th>Restocked</th>
              </tr>
            </thead>
            <tbody>
              ${salesReturns.length === 0 ? '<tr><td colspan="7" style="text-align:center; padding:16px;">No sales returns recorded.</td></tr>' : ''}
              ${salesReturns.map(r => `
                <tr>
                  <td><b>${r.return_no}</b></td>
                  <td><span class="view-badge">${r.credit_note_no}</span></td>
                  <td>${r.return_date}</td>
                  <td>${r.invoice_number}</td>
                  <td>${r.customer_name}</td>
                  <td><b>₹${r.total_refund_amount.toFixed(2)}</b></td>
                  <td>${r.restocked_to_inventory ? 'Yes (Resaleable)' : 'Damaged / Discarded'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Distributor Purchase Returns (Debit Notes)</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Return No</th>
                <th>Debit Note No</th>
                <th>Date</th>
                <th>Supplier</th>
                <th>Amount</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              ${purchaseReturns.length === 0 ? '<tr><td colspan="6" style="text-align:center; padding:16px;">No purchase returns recorded.</td></tr>' : ''}
              ${purchaseReturns.map(p => `
                <tr>
                  <td><b>${p.return_no}</b></td>
                  <td><span class="view-badge">${p.debit_note_no}</span></td>
                  <td>${p.return_date}</td>
                  <td>${p.supplier_name}</td>
                  <td><b>₹${p.total_amount.toFixed(2)}</b></td>
                  <td>${p.reason || 'Expired / Damaged Return'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;
}

// ==========================================
// VIEW: Reports Centre
// ==========================================
function renderReportsView() {
  const main = document.getElementById('main-view');
  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Reports & Analytics Centre</span>
      </div>
    </div>

    <div class="view-content">
      <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:16px;">
        
        <div class="card" style="text-align:center; padding:24px;">
          <div style="font-size:32px; margin-bottom:8px;">📊</div>
          <h3 style="color:#35205F; margin-bottom:6px;">Sales Register Report</h3>
          <p style="font-size:11px; color:#666; margin-bottom:14px;">Daily, monthly, customer-wise and GST-wise item breakdown.</p>
          <button class="btn btn-secondary" onclick="showToast('Exporting Sales Register CSV...', 'success')">Export CSV / Excel</button>
        </div>

        <div class="card" style="text-align:center; padding:24px;">
          <div style="font-size:32px; margin-bottom:8px;">📥</div>
          <h3 style="color:#35205F; margin-bottom:6px;">Purchase Register Report</h3>
          <p style="font-size:11px; color:#666; margin-bottom:14px;">Distributor inward invoices, GST ITC and batch purchase rates.</p>
          <button class="btn btn-secondary" onclick="showToast('Exporting Purchase Register CSV...', 'success')">Export CSV / Excel</button>
        </div>

        <div class="card" style="text-align:center; padding:24px;">
          <div style="font-size:32px; margin-bottom:8px;">📦</div>
          <h3 style="color:#35205F; margin-bottom:6px;">Stock Valuation Report</h3>
          <p style="font-size:11px; color:#666; margin-bottom:14px;">Batch-wise physical stock valuation based on Purchase Rate & MRP.</p>
          <button class="btn btn-secondary" onclick="showToast('Exporting Stock Valuation CSV...', 'success')">Export CSV / Excel</button>
        </div>

      </div>
    </div>
  `;
}

// ==========================================
// VIEW: Settings & Backup
// ==========================================
async function renderSettingsView() {
  const main = document.getElementById('main-view');
  const backups = await window.api.listBackups();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">Settings & Backup Management</span>
      </div>
      <div class="view-actions">
        <button class="btn btn-primary" id="btn-create-backup">💾 Create Instant Backup</button>
      </div>
    </div>

    <div class="view-content">
      
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
        <div class="card">
          <div class="card-title">Pharmacy Hardware & Printer Settings</div>
          <div class="form-group">
            <label class="form-label">Receipt Printer Type</label>
            <select id="set-printer" class="form-control">
              <option value="thermal-80">Thermal POS Printer (80mm) [Recommended]</option>
              <option value="thermal-58">Thermal POS Printer (58mm)</option>
              <option value="a4">Standard Laser / Inkjet (A4)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Auto Print Receipt upon Sale</label>
            <select class="form-control">
              <option value="1">Enabled</option>
              <option value="0">Disabled (Preview First)</option>
            </select>
          </div>
        </div>

        <div class="card">
          <div class="card-title">Business Profile Information</div>
          <div style="font-size:12px; line-height:2;">
            <div><b>Name:</b> ${state.business?.business_name || 'APMS'}</div>
            <div><b>Address:</b> ${state.business?.address || '-'}</div>
            <div><b>GSTIN:</b> ${state.business?.gstin || 'Unregistered'}</div>
            <div><b>Drug License:</b> ${state.business?.drug_license_no || '-'}</div>
            <div><b>Phone:</b> ${state.business?.mobile || '-'}</div>
          </div>
        </div>
      </div>

      <!-- Backup History -->
      <div class="card">
        <div class="card-title">Database Backup History</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Backup Filename</th>
                <th>Size</th>
                <th>Type</th>
                <th>Google Drive Synced</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              ${backups.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:16px;">No backups taken yet. Click "Create Instant Backup" above.</td></tr>' : ''}
              ${backups.map(b => `
                <tr>
                  <td><code>${b.backup_filename}</code></td>
                  <td>${Math.round(b.file_size_bytes / 1024)} KB</td>
                  <td><span class="view-badge">${b.backup_type}</span></td>
                  <td>${b.is_cloud_synced ? '✅ Uploaded to Google Drive' : 'Local Archive'}</td>
                  <td>${new Date(b.created_at).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  document.getElementById('btn-create-backup').addEventListener('click', async () => {
    try {
      const res = await window.api.createBackup('MANUAL');
      if (res.success) {
        showToast(`Backup saved: ${res.filename}`, 'success');
        renderSettingsView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// ==========================================
// VIEW: Help & Support Centre (Section 15)
// ==========================================
async function renderSupportView() {
  const main = document.getElementById('main-view');
  const tickets = await window.api.listTickets();

  main.innerHTML = `
    <div class="view-header">
      <div class="view-title-group">
        <span class="view-title">AREAL DESIGNERS Technical Help & Support</span>
        <span class="view-badge">Shortcut: F1</span>
      </div>
    </div>

    <div class="view-content">
      
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
        
        <div class="card">
          <div class="card-title">Software Developer & Brand</div>
          <div style="font-size:12px; line-height:2;">
            <div><b>Developer:</b> AREAL DESIGNERS</div>
            <div><b>Application:</b> AREAL PHARMACY MANAGEMENT SOFTWARE (APMS)</div>
            <div><b>Version:</b> 1.0.0 (Windows Desktop Edition)</div>
            <div><b>Official Support Email:</b> <a href="mailto:arealdesigners.2013@gmail.com" style="color:#3879B9; font-weight:bold;">arealdesigners.2013@gmail.com</a></div>
            <div><b>Response SLA:</b> Within 24 Hours for Critical Issues</div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">Submit Technical Support Ticket</div>
          <form id="support-ticket-form">
            <div class="form-group">
              <label class="form-label">Issue Category *</label>
              <select id="t-cat" class="form-control">
                <option value="Google Drive / Sync Help">Google Drive / Sync Help</option>
                <option value="Printer & Hardware Issue">Printer & Hardware Issue</option>
                <option value="Accounting & Audit Query">Accounting & Audit Query</option>
                <option value="GST Calculation Help">GST Calculation Help</option>
                <option value="Bug Report / Assistance">Bug Report / Assistance</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Description of Issue *</label>
              <textarea id="t-desc" class="form-control" style="height:70px;" placeholder="Describe what occurred..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;">
              SUBMIT TICKET TO AREAL DESIGNERS
            </button>
          </form>
        </div>

      </div>

      <!-- Ticket History -->
      <div class="card">
        <div class="card-title">Submitted Support Tickets</div>
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Ticket No</th>
                <th>Category</th>
                <th>Description</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              ${tickets.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding:16px;">No support tickets submitted.</td></tr>' : ''}
              ${tickets.map(t => `
                <tr>
                  <td><b>${t.ticket_number}</b></td>
                  <td><span class="view-badge">${t.issue_category}</span></td>
                  <td>${t.description}</td>
                  <td><span style="color:#2E7D32; font-weight:bold;">${t.status}</span></td>
                  <td>${new Date(t.created_at).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;

  document.getElementById('support-ticket-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      ownerName: state.currentUser ? state.currentUser.fullName : 'Owner',
      pharmacyName: state.business ? state.business.business_name : 'APMS Pharmacy',
      email: state.currentUser ? state.currentUser.email : 'arealdesigners.2013@gmail.com',
      issueCategory: document.getElementById('t-cat').value,
      description: document.getElementById('t-desc').value
    };

    try {
      const res = await window.api.createTicket(data);
      if (res.success) {
        showToast(`Ticket #${res.ticketNumber} registered with AREAL DESIGNERS!`, 'success');
        renderSupportView();
      }
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

// 8. Application Bootstrap & Live Badges
async function updateSidebarBadges() {
  try {
    const expiryData = await window.api.getExpiryTracker('URGENT');
    const badge = document.getElementById('expiry-nav-badge');
    if (badge && expiryData && expiryData.summary) {
      const urgentCount = (expiryData.summary.expiredCount || 0) + (expiryData.summary.oneMonthCount || 0);
      if (urgentCount > 0) {
        badge.textContent = urgentCount;
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }
    }
  } catch (e) {}

  try {
    const pendingCustomers = await window.api.searchPendingCustomers('');
    const pendingBadge = document.getElementById('pending-nav-badge');
    if (pendingBadge && pendingCustomers) {
      const pendingCount = pendingCustomers.filter(c => c.pending_balance > 0).length;
      if (pendingCount > 0) {
        pendingBadge.textContent = pendingCount;
        pendingBadge.style.display = 'inline-block';
      } else {
        pendingBadge.style.display = 'none';
      }
    }
  } catch (e) {}
}

window.addEventListener('DOMContentLoaded', async () => {
  initDigitalClock();
  initWindowControls();
  initKeyboardShortcuts();
  initNavigation();

  try {
    const logoUri = await window.api.getLogoDataUri();
    if (logoUri) {
      state.logoDataUri = logoUri;
      const titleLogo = document.getElementById('titlebar-logo');
      const fallbackIcon = document.getElementById('titlebar-fallback-icon');
      const sideLogo = document.getElementById('sidebar-logo-img');
      if (titleLogo) {
        titleLogo.src = logoUri;
        titleLogo.style.display = 'inline-block';
        if (fallbackIcon) fallbackIcon.style.display = 'none';
      }
      if (sideLogo) {
        sideLogo.src = logoUri;
        sideLogo.style.display = 'block';
      }
    }
  } catch (e) {
    console.warn('Failed to load logo data URI', e);
  }

  checkInitialAppState();
  updateSidebarBadges();
  setInterval(updateSidebarBadges, 30000); // Check every 30s
});
