const STORAGE_KEY = "cedarline-demo-state-v1";
const PORTAL_KEY = "cedarline-demo-portal-session";
const DEMO_CUSTOMER_ID = "CU-1008";
let state = null;
let activeManagementTab = "overview";
let toastTimer;

const money = value => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(Number(value || 0));
const shortDate = value => new Intl.DateTimeFormat("en-ZA", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value + "T12:00:00"));
const initials = name => String(name || "C").split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase();
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const chip = status => {
  const s = String(status || "").toLowerCase();
  const cls = s.includes("declin") ? "declined" : s.includes("review") || s.includes("additional") ? "review" : s.includes("await") || s.includes("pending") ? "pending" : "";
  return `<span class="status-chip ${cls}">${escapeHtml(status)}</span>`;
};

async function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("Saved demo state could not be read; restoring sample data.", error);
  }
  const response = await fetch("data/demo-data.json");
  if (!response.ok) throw new Error("Could not load the fictional demo dataset.");
  const fresh = await response.json();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function findCustomer(id) { return state.customers.find(customer => customer.id === id); }

function initialisePublicCalculator() {
  const amount = document.querySelector("#calc-amount");
  const term = document.querySelector("#calc-term");
  const amountValue = document.querySelector("#calc-amount-value");
  const totalValue = document.querySelector("#calc-total");
  const periodValue = document.querySelector("#calc-period");
  if (!amount || !term) return;
  const update = () => {
    const principal = Number(amount.value);
    const days = Number(term.value);
    const total = principal * 1.1;
    const payments = Math.max(1, days / 30);
    amountValue.textContent = money(principal);
    totalValue.textContent = money(total);
    periodValue.textContent = `Across ${payments} example payment${payments > 1 ? "s" : ""} of ${money(total / payments)}`;
  };
  amount.addEventListener("input", update);
  term.addEventListener("change", update);
  update();
}

function renderPortal() {
  const root = document.querySelector("#portal-root");
  if (!root) return;
  const signedIn = sessionStorage.getItem(PORTAL_KEY) === "true";
  if (!signedIn) {
    root.innerHTML = `
      <div class="portal-login-wrap">
        <div class="portal-login-copy">
          <p class="eyebrow">YOUR CUSTOMER SPACE</p>
          <h1>A little more clarity.<br><em>At every step.</em></h1>
          <p>This sample portal shows how a customer can review a loan summary, follow payment activity and see the status of supporting documents.</p>
          <div class="portal-action-row"><a class="button button-outline" href="index.html">← Back to Cedarline</a></div>
        </div>
        <section class="portal-login-card">
          <span class="demo-pill">INTERACTIVE DEMO</span>
          <h2>Welcome back, Avery.</h2>
          <p>Use the sample profile to explore the customer dashboard. No password or real account is needed.</p>
          <div class="demo-profile"><div class="avatar">AB</div><div><strong>Avery Bennett</strong><small>Sample customer · CU-1008</small></div></div>
          <button class="button button-primary" type="button" data-action="portal-login">Continue as sample customer <span>→</span></button>
          <p class="fine-print">This is simulated access, not authentication. No credentials are collected and no real customer account exists.</p>
        </section>
      </div>`;
    return;
  }
  const customer = findCustomer(DEMO_CUSTOMER_ID);
  const loan = state.loans.find(item => item.customerId === DEMO_CUSTOMER_ID && item.status === "Active") || state.loans.find(item => item.customerId === DEMO_CUSTOMER_ID);
  const docs = state.documents.filter(item => item.customerId === DEMO_CUSTOMER_ID);
  const payments = state.payments.filter(item => item.customerId === DEMO_CUSTOMER_ID).sort((a,b) => b.date.localeCompare(a.date));
  const paid = loan ? loan.totalDue - loan.outstanding : 0;
  const progress = loan && loan.totalDue ? Math.max(0, Math.min(100, paid / loan.totalDue * 100)) : 0;
  root.innerHTML = `
    <div class="sample-alert"><strong>Demo mode:</strong> All account details are fictional. Buttons update only this browser's sample data. Use the Management workspace in another tab to review the corresponding records.</div>
    <div class="portal-topline"><div><p class="eyebrow">CUSTOMER DASHBOARD</p><h1>Good afternoon, ${escapeHtml(customer?.name.split(" ")[0] || "Avery")}.</h1><p>Here is a clear view of your sample account.</p></div><button class="text-button" data-action="portal-logout">Sign out of demo</button></div>
    <div class="portal-layout">
      <div class="portal-main-column">
        <section class="portal-welcome"><small>YOUR CEDARLINE ACCOUNT</small><h2>One step at a time.</h2><p>Sample customer ID ${escapeHtml(customer?.id || DEMO_CUSTOMER_ID)} · Personal loan</p></section>
        <div class="portal-kpis">
          <article class="portal-kpi"><small>OUTSTANDING BALANCE</small><strong>${money(loan?.outstanding || 0)}</strong></article>
          <article class="portal-kpi"><small>NEXT EXAMPLE PAYMENT</small><strong>${money(loan?.nextPayment || 0)}</strong></article>
          <article class="portal-kpi"><small>NEXT DUE DATE</small><strong>${loan?.dueDate ? shortDate(loan.dueDate) : "—"}</strong></article>
        </div>
        <section class="panel-card">
          <div class="panel-subhead"><div><h3>Your loan at a glance</h3><small>${escapeHtml(loan?.id || "No active loan")}</small></div>${chip(loan?.status || "No active loan")}</div>
          <div class="loan-summary">
            <div class="summary-cell"><small>ORIGINAL PRINCIPAL</small><strong>${money(loan?.principal || 0)}</strong></div>
            <div class="summary-cell"><small>ILLUSTRATIVE TOTAL DUE</small><strong>${money(loan?.totalDue || 0)}</strong></div>
            <div class="summary-cell"><small>PAID TO DATE</small><strong>${money(paid)}</strong></div>
            <div class="summary-cell"><small>REMAINING BALANCE</small><strong>${money(loan?.outstanding || 0)}</strong></div>
          </div>
          <div class="mini-progress"><span style="width:${progress}%"></span></div>
          <div class="portal-action-row"><button class="button button-primary" data-action="portal-payment" ${!loan || !loan.outstanding ? "disabled" : ""}>Record a demo payment <span>→</span></button><span class="muted-copy" style="font-size:9px">Simulates a payment record only.</span></div>
        </section>
        <section class="panel-card">
          <div class="panel-subhead"><h3>Recent payment activity</h3><small>${payments.length} sample records</small></div>
          <div class="activity-list">${payments.length ? payments.map(payment => `<div class="activity-row"><span class="activity-symbol">↗</span><div><strong>Payment received</strong><small>${shortDate(payment.date)} · ${escapeHtml(payment.method)}</small></div><span class="activity-amount">+${money(payment.amount)}</span></div>`).join("") : '<p class="muted-copy">No sample payments recorded yet.</p>'}</div>
        </section>
      </div>
      <aside class="portal-side-column">
        <section class="panel-card"><div class="panel-subhead"><h3>Document checklist</h3><small>${docs.length} files</small></div>
          ${docs.map(doc => `<div class="document-line"><span class="doc-icon">▤</span><div><strong>${escapeHtml(doc.name)}</strong><small>Uploaded ${shortDate(doc.uploaded)}</small></div>${chip(doc.status)}</div>`).join("")}
          <p class="muted-copy" style="font-size:9px;margin:13px 0 0">Document statuses shown here are sample workflow values. No files are stored.</p>
        </section>
        <section class="panel-card"><div class="panel-subhead"><h3>Need a hand?</h3></div><p class="muted-copy" style="font-size:10px">A real portal would provide secure support channels and account-specific guidance here.</p><button class="button button-outline" type="button" data-action="portal-help">View demo help <span>→</span></button></section>
        <section class="panel-card"><div class="panel-subhead"><h3>Application status</h3></div>${state.applications.filter(app => app.customerId === DEMO_CUSTOMER_ID).map(app => `<div class="document-line"><span class="doc-icon">◷</span><div><strong>${escapeHtml(app.id)}</strong><small>Submitted ${shortDate(app.submitted)}</small></div>${chip(app.status)}</div>`).join("") || '<p class="muted-copy">No applications in this sample profile.</p>'}</section>
      </aside>
    </div>`;
}

function managementShell() {
  return `
    <div class="management-shell">
      <aside class="management-sidebar">
        <a class="brand" href="index.html"><img src="assets/cedarline-mark.svg" alt=""><span>cedarline<small>MANAGEMENT DEMO</small></span></a>
        <p class="sidebar-caption">WORKSPACE</p>
        <nav class="sidebar-nav" aria-label="Management navigation">
          <a data-tab="overview" class="active"><span>▦</span>Overview</a>
          <a data-tab="applications"><span>▤</span>Applications</a>
          <a data-tab="customers"><span>♙</span>Customers</a>
          <a data-tab="loans"><span>◫</span>Loan accounts</a>
          <a data-tab="documents"><span>▧</span>Documents</a>
        </nav>
        <div class="sidebar-footer"><strong>Portfolio workspace</strong>Fictional records · Browser-local state<br><button class="reset-link" data-action="reset-demo">Reset sample data</button></div>
      </aside>
      <main class="management-main">
        <header class="management-topbar"><div class="page-label"><small>CEDARLINE LENDING / DEMONSTRATION</small><strong id="management-page-title">Portfolio overview</strong></div><div class="topbar-user"><div class="avatar">DM</div><div><strong>Demo manager</strong><small>Sample workspace</small></div></div></header>
        <div class="management-content">
          <div class="workspace-notice">DEMO ENVIRONMENT — Actions below update synthetic records in this browser only. This is not a real lending management system.</div>
          <div id="management-view"></div>
        </div>
      </main>
    </div>
    <div class="toast" role="status"></div>`;
}

function applicationRows(apps) {
  if (!apps.length) return '<tr><td colspan="6" class="empty-state">No matching sample applications.</td></tr>';
  return apps.map(app => `<tr class="data-row"><td><strong>${escapeHtml(app.id)}</strong><small>${shortDate(app.submitted)}</small></td><td>${escapeHtml(app.customer)}</td><td>${money(app.amount)}</td><td>${chip(app.status)}</td><td>${escapeHtml(app.documents)}</td><td><div class="table-actions">${app.status === "Under review" || app.status === "Awaiting documents" ? `<button class="mini-button" data-action="approve-app" data-id="${app.id}">Approve</button><button class="mini-button" data-action="request-docs" data-id="${app.id}">Request docs</button><button class="mini-button danger" data-action="decline-app" data-id="${app.id}">Decline</button>` : chip(app.status)}</div></td></tr>`).join("");
}
function customerRows(customers) {
  return customers.map(c => `<tr class="data-row"><td><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.id)}</small></td><td>${escapeHtml(c.email)}</td><td>${escapeHtml(c.phone)}</td><td>${shortDate(c.joined)}</td><td>${chip(c.status)}</td><td>${c.loanCount}</td></tr>`).join("");
}
function loanRows(loans) {
  return loans.map(loan => `<tr class="data-row"><td><strong>${escapeHtml(loan.id)}</strong><small>${escapeHtml(loan.customer)}</small></td><td>${money(loan.principal)}</td><td>${money(loan.totalDue)}</td><td><strong>${money(loan.outstanding)}</strong></td><td>${shortDate(loan.dueDate)}</td><td>${chip(loan.status)}</td><td>${loan.outstanding > 0 ? `<button class="mini-button" data-action="record-payment" data-id="${loan.id}">Record payment</button>` : "—"}</td></tr>`).join("");
}
function documentRows(docs) {
  return docs.map(doc => `<tr class="data-row"><td><strong>${escapeHtml(doc.id)}</strong><small>${escapeHtml(doc.type)}</small></td><td>${escapeHtml(doc.customer)}</td><td>${escapeHtml(doc.name)}</td><td>${shortDate(doc.uploaded)}</td><td>${chip(doc.status)}</td><td>${doc.status === "Verified" ? "Reviewed" : `<button class="mini-button" data-action="verify-document" data-id="${doc.id}">Mark verified</button>`}</td></tr>`).join("");
}
function tableCard(title, description, headers, rows, search = false) {
  return `<section class="workspace-card"><div class="workspace-card-head"><div><h2>${title}</h2><p>${description}</p></div>${search ? '<input class="search-field" data-search placeholder="Search this list…" aria-label="Search this list">' : ""}</div><div class="table-wrap"><table class="data-table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
function renderOverview() {
  const activeLoans = state.loans.filter(loan => loan.status === "Active");
  const outstanding = activeLoans.reduce((sum, loan) => sum + loan.outstanding, 0);
  const reviewCount = state.applications.filter(app => app.status === "Under review" || app.status === "Awaiting documents").length;
  const attentionDocs = state.documents.filter(doc => doc.status !== "Verified");
  return `
    <div class="management-heading"><div><h1>Good afternoon, manager.</h1><p>Here is the latest view of your fictional lending portfolio.</p></div><span class="demo-pill">SAMPLE DATA · 03 DEC 2026</span></div>
    <div class="kpi-grid">
      <article class="kpi-card"><div class="kpi-card-top">TOTAL CUSTOMERS <span class="kpi-card-icon">♙</span></div><strong>${state.customers.length}</strong><small>Fictional customer profiles</small></article>
      <article class="kpi-card"><div class="kpi-card-top">ACTIVE LOAN ACCOUNTS <span class="kpi-card-icon">◫</span></div><strong>${activeLoans.length}</strong><small>Across the sample portfolio</small></article>
      <article class="kpi-card"><div class="kpi-card-top">OUTSTANDING BALANCE <span class="kpi-card-icon">R</span></div><strong>${money(outstanding)}</strong><small>Illustrative balances only</small></article>
      <article class="kpi-card"><div class="kpi-card-top">APPLICATIONS TO REVIEW <span class="kpi-card-icon">◷</span></div><strong>${reviewCount}</strong><small>Requires a demo workflow action</small></article>
    </div>
    <div class="workspace-grid">
      ${tableCard("Recent applications","Latest activity in the sample queue",["REFERENCE","CUSTOMER","AMOUNT","STATUS","DOCUMENTS","ACTIONS"],applicationRows(state.applications.slice().sort((a,b)=>b.submitted.localeCompare(a.submitted)).slice(0,4)))}
      <section class="workspace-card"><div class="workspace-card-head"><div><h2>Document attention</h2><p>Sample files awaiting review</p></div><span class="status-chip review">${attentionDocs.length} open</span></div><div class="queue-list">${attentionDocs.slice(0,4).map(doc => `<div class="queue-item"><div class="avatar">${initials(doc.customer)}</div><div><strong>${escapeHtml(doc.name)}</strong><small>${escapeHtml(doc.customer)} · ${escapeHtml(doc.id)}</small></div><div class="queue-end">${chip(doc.status)}</div></div>`).join("") || '<p class="muted-copy">All sample documents are verified.</p>'}</div><button class="text-button" data-tab="documents">View document register →</button></section>
    </div>
    <div class="workspace-grid">
      ${tableCard("Loan account snapshot","Balances in the fictional portfolio",["ACCOUNT","CUSTOMER","PRINCIPAL","OUTSTANDING","STATUS"],state.loans.slice(0,4).map(loan => `<tr class="data-row"><td><strong>${escapeHtml(loan.id)}</strong></td><td>${escapeHtml(loan.customer)}</td><td>${money(loan.principal)}</td><td><strong>${money(loan.outstanding)}</strong></td><td>${chip(loan.status)}</td></tr>`).join(""))}
      <section class="workspace-card"><div class="workspace-card-head"><div><h2>Recent payments</h2><p>Illustrative payment activity</p></div></div><div class="queue-list">${state.payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).map(p => `<div class="queue-item"><div class="avatar">↗</div><div><strong>${escapeHtml(p.customer)}</strong><small>${escapeHtml(p.id)} · ${shortDate(p.date)}</small></div><div class="queue-end"><strong>${money(p.amount)}</strong><small>Recorded</small></div></div>`).join("")}</div></section>
    </div>`;
}
function renderManagementView() {
  const root = document.querySelector("#management-view");
  const titles = { overview:"Portfolio overview", applications:"Application register", customers:"Customer directory", loans:"Loan accounts", documents:"Document register" };
  document.querySelector("#management-page-title").textContent = titles[activeManagementTab];
  document.querySelectorAll(".sidebar-nav a").forEach(link => link.classList.toggle("active", link.dataset.tab === activeManagementTab));
  if (activeManagementTab === "overview") root.innerHTML = renderOverview();
  if (activeManagementTab === "applications") root.innerHTML = `
    <div class="management-heading"><div><h1>Applications</h1><p>Review and update the fictional application queue.</p></div><span class="demo-pill">${state.applications.length} SAMPLE RECORDS</span></div>
    ${tableCard("Application register","Actions simulate a typical review workflow",["REFERENCE","CUSTOMER","AMOUNT","STATUS","DOCUMENTS","DEMO ACTIONS"],applicationRows(state.applications),true)}`;
  if (activeManagementTab === "customers") root.innerHTML = `
    <div class="management-heading"><div><h1>Customer directory</h1><p>Fictional customer profiles associated with sample applications and accounts.</p></div><span class="demo-pill">${state.customers.length} SAMPLE RECORDS</span></div>
    ${tableCard("All customers","Synthetic profiles only",["CUSTOMER","EMAIL","PHONE","JOINED","STATUS","LOANS"],customerRows(state.customers),true)}`;
  if (activeManagementTab === "loans") root.innerHTML = `
    <div class="management-heading"><div><h1>Loan accounts</h1><p>Account balances and due dates in the sample portfolio.</p></div><span class="demo-pill">${state.loans.length} SAMPLE ACCOUNTS</span></div>
    ${tableCard("Loan register","Record a simulated payment to see the outstanding balance change",["ACCOUNT / CUSTOMER","PRINCIPAL","TOTAL DUE","OUTSTANDING","NEXT DUE","STATUS","ACTION"],loanRows(state.loans),true)}`;
  if (activeManagementTab === "documents") root.innerHTML = `
    <div class="management-heading"><div><h1>Documents</h1><p>Review statuses for fictional supporting documents.</p></div><span class="demo-pill">${state.documents.length} SAMPLE FILES</span></div>
    ${tableCard("Document register","No document files are stored or transmitted in this demo",["REFERENCE","CUSTOMER","DOCUMENT","UPLOADED","STATUS","ACTION"],documentRows(state.documents),true)}
    <p class="muted-copy" style="margin-top:12px;font-size:9px">The demo only changes status labels. A production document workflow requires secure storage, access controls and audit trails.</p>`;
}
function renderManagement() {
  const root = document.querySelector("#management-root");
  if (!root) return;
  root.innerHTML = managementShell();
  renderManagementView();
}
function recordPayment(loan) {
  const amount = Math.min(loan.nextPayment || loan.outstanding, loan.outstanding);
  if (!amount) return;
  loan.outstanding = Math.max(0, loan.outstanding - amount);
  loan.nextPayment = Math.min(amount, loan.outstanding);
  if (loan.outstanding === 0) { loan.status = "Paid"; loan.nextPayment = 0; }
  const newId = "PAY-" + (8052 + state.payments.length);
  state.payments.push({ id:newId, loanId:loan.id, customerId:loan.customerId, customer:loan.customer, amount, date:new Date().toISOString().slice(0,10), method:"Demo EFT", status:"Recorded" });
  saveState();
  showToast(`Demo payment of ${money(amount)} recorded locally.`);
}
async function resetDemo() {
  if (!window.confirm("Reset all Cedarline sample records to their original fictional values?")) return;
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(PORTAL_KEY);
  state = await loadState();
  activeManagementTab = "overview";
  renderManagement();
  showToast("Sample data restored.");
}

document.addEventListener("click", async event => {
  const tabLink = event.target.closest("[data-tab]");
  if (tabLink) {
    activeManagementTab = tabLink.dataset.tab;
    renderManagementView();
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "portal-login") {
    sessionStorage.setItem(PORTAL_KEY, "true");
    renderPortal();
  } else if (action === "portal-logout") {
    sessionStorage.removeItem(PORTAL_KEY);
    renderPortal();
  } else if (action === "portal-payment") {
    const loan = state.loans.find(item => item.customerId === DEMO_CUSTOMER_ID && item.status === "Active");
    if (loan) { recordPayment(loan); renderPortal(); }
  } else if (action === "portal-help") {
    showToast("This sample has no live support channel.");
  } else if (action === "approve-app" || action === "request-docs" || action === "decline-app") {
    const app = state.applications.find(item => item.id === button.dataset.id);
    if (!app) return;
    if (action === "approve-app") {
      app.status = "Approved";
      if (!state.loans.some(loan => loan.customerId === app.customerId && loan.principal === app.amount)) {
        const customer = findCustomer(app.customerId);
        const loanId = "LN-" + (3019 + state.loans.length);
        const totalDue = Math.round(app.amount * 1.15);
        state.loans.push({ id:loanId, customerId:app.customerId, customer:app.customer, principal:app.amount, totalDue, outstanding:totalDue, nextPayment:Math.ceil(totalDue/3), dueDate:"2026-12-28", status:"Active" });
        if (customer) { customer.status = "Active"; customer.loanCount += 1; }
      }
      showToast("Application approved in the local demo. A sample loan account was created.");
    } else if (action === "request-docs") {
      app.status = "Awaiting documents";
      app.documents = "Additional information required";
      showToast("A sample document request was recorded locally.");
    } else {
      app.status = "Declined";
      showToast("Application marked as declined in the sample workspace.");
    }
    saveState();
    renderManagementView();
  } else if (action === "verify-document") {
    const doc = state.documents.find(item => item.id === button.dataset.id);
    if (doc) { doc.status = "Verified"; saveState(); renderManagementView(); showToast("Document marked verified in demo state."); }
  } else if (action === "record-payment") {
    const loan = state.loans.find(item => item.id === button.dataset.id);
    if (loan) { recordPayment(loan); renderManagementView(); }
  } else if (action === "reset-demo") {
    await resetDemo();
  }
});

document.addEventListener("input", event => {
  const input = event.target.closest("[data-search]");
  if (!input) return;
  const query = input.value.trim().toLowerCase();
  const table = input.closest(".workspace-card")?.querySelector("tbody");
  if (!table) return;
  table.querySelectorAll("tr.data-row").forEach(row => { row.hidden = !row.textContent.toLowerCase().includes(query); });
});

(async function bootstrap() {
  initialisePublicCalculator();
  const page = document.body.dataset.page;
  if (page === "public") return;
  try {
    state = await loadState();
    if (page === "portal") renderPortal();
    if (page === "management") renderManagement();
  } catch (error) {
    const root = document.querySelector("#portal-root, #management-root");
    if (root) root.innerHTML = '<div class="loading-state">The demo could not load its sample records. Please refresh the page.</div>';
    console.error(error);
  }
})();
