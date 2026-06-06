const storageKey = "cashflow-harian-state:v1";
const appContent = document.querySelector("#app-content");
const pageTitle = () => document.querySelector("#page-title");
const pageKicker = () => document.querySelector("#page-kicker");

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

let state = loadState();
let activePage = "dashboard";
let confirmAction = null;

document.addEventListener("DOMContentLoaded", initApp);
window.addEventListener("hashchange", handleHashChange);
window.addEventListener("resize", () => {
  if (activePage === "dashboard") renderDashboard();
});

async function initApp() {
  await loadComponent("components/sidebar.html", "#sidebar-container");
  await loadComponent("components/topbar.html", "#topbar-container");
  await loadComponent("components/mobile-nav.html", "#mobile-nav-container");
  renderMenus();
  bindGlobalEvents();
  handleHashChange();
}

async function loadComponent(path, selector) {
  const target = document.querySelector(selector);
  const response = await fetch(path);
  target.innerHTML = await response.text();
}

function renderMenus() {
  const sidebarMenu = document.querySelector("#sidebar-menu");
  const mobileMenu = document.querySelector("#mobile-menu");

  sidebarMenu.innerHTML = menuItems.map(item => `
    <button type="button" data-nav="${item.id}" class="nav-link flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-bold text-muted hover:bg-slate-50" aria-label="Buka ${item.label}">
      <span class="grid h-8 w-8 place-items-center rounded-md border border-line bg-white">${item.icon}</span>
      <span>${item.label}</span>
    </button>
  `).join("");

  mobileMenu.innerHTML = menuItems.map(item => `
    <button type="button" data-nav="${item.id}" class="mobile-link grid min-h-12 place-items-center gap-1 rounded-md text-xs font-bold text-muted" aria-label="Buka ${item.label}">
      <span class="text-base leading-none">${item.icon}</span>
      <span class="sr-only">${item.label}</span>
    </button>
  `).join("");
}

function bindGlobalEvents() {
  document.body.addEventListener("click", event => {
    const navButton = event.target.closest("[data-nav]");
    if (navButton) {
      navigateTo(navButton.dataset.nav);
    }
  });

  document.querySelector("#confirm-cancel").addEventListener("click", closeConfirmModal);
  document.querySelector("#confirm-accept").addEventListener("click", () => {
    if (confirmAction) confirmAction();
    closeConfirmModal();
  });
  document.querySelector("#detail-close").addEventListener("click", closeDetailModal);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeConfirmModal();
      closeDetailModal();
    }
  });
}

function handleHashChange() {
  const page = location.hash.replace("#/", "") || "dashboard";
  navigateTo(page, true);
}

async function navigateTo(pageId, fromHash = false) {
  const pageKey = pageId.split("?")[0];
  const item = menuItems.find(menu => menu.id === pageKey) || menuItems[0];
  activePage = pageId;
  if (!fromHash) location.hash = `#/${pageId}`;

  try {
    const response = await fetch(item.page);
    appContent.innerHTML = await response.text();
    appContent.focus();
    updatePageHeader();
    setActiveMenu();
    initPage(item.id);
  } catch {
    appContent.innerHTML = `<section class="panel p-6"><h2 class="text-lg font-bold">Halaman gagal dimuat</h2><p class="mt-2 text-sm text-muted">${item.page}</p></section>`;
  }
}

function updatePageHeader() {
  const page = appContent.querySelector("[data-page-title]");
  if (!page) return;
  pageTitle().textContent = page.dataset.pageTitle;
  pageKicker().textContent = page.dataset.pageKicker;
}

function setActiveMenu() {
  const pageKey = activePage.split("?")[0];
  document.querySelectorAll("[data-nav]").forEach(button => {
    button.classList.toggle("active", button.dataset.nav === pageKey);
  });
}

function initPage(pageId) {
  const initializers = {
    dashboard: renderDashboard,
    transactions: initTransactionsPage,
    "transaction-form": initTransactionFormPage,
    categories: initCategoriesPage,
    "payment-methods": initPaymentMethodsPage,
    reports: initReportsPage,
    settings: initSettingsPage
  };
  initializers[pageId]?.();
}

function renderDashboard() {
  const income = sumByType("income");
  const expense = sumByType("expense");
  const budget = state.settings.monthlyBudget || 1;
  setText("#summary-balance", formatCurrency(income - expense));
  setText("#summary-income", formatCurrency(income));
  setText("#summary-expense", formatCurrency(expense));
  setText("#summary-budget", `${Math.round((expense / budget) * 100)}%`);
  renderRecentTransactions();
  drawCashflowChart();
}

function renderRecentTransactions() {
  const target = document.querySelector("#recent-transactions");
  if (!target) return;
  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  target.innerHTML = recent.map(transaction => {
    const category = findCategory(transaction.categoryId);
    const sign = transaction.type === "income" ? "+" : "-";
    const color = transaction.type === "income" ? "text-success" : "text-danger";
    return `
      <article class="rounded-md border border-line p-3">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="truncate text-sm font-bold">${escapeHtml(transaction.note || category.name)}</p>
            <p class="text-xs font-semibold text-muted">${formatDate(transaction.date)} · ${escapeHtml(category.name)}</p>
          </div>
          <p class="shrink-0 text-sm font-bold ${color}">${sign}${formatCurrency(transaction.amount)}</p>
        </div>
      </article>
    `;
  }).join("") || `<p class="text-sm text-muted">Belum ada transaksi.</p>`;
}

function drawCashflowChart() {
  const canvas = document.querySelector("#cashflow-chart");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.max(320, Math.floor(rect.width * scale));
  canvas.height = Math.max(220, Math.floor(rect.height * scale));
  context.scale(scale, scale);

  const width = canvas.width / scale;
  const height = canvas.height / scale;
  const padding = { top: 16, right: 16, bottom: 30, left: 52 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const grouped = groupTransactionsByDay().slice(-14);
  const maxValue = Math.max(1, ...grouped.map(day => Math.max(day.income, day.expense)));
  const groupWidth = chartWidth / Math.max(grouped.length, 1);
  const barWidth = Math.max(8, Math.min(22, groupWidth / 3));

  context.clearRect(0, 0, width, height);
  context.strokeStyle = "#d9e0ea";
  context.beginPath();
  context.moveTo(padding.left, padding.top);
  context.lineTo(padding.left, padding.top + chartHeight);
  context.lineTo(padding.left + chartWidth, padding.top + chartHeight);
  context.stroke();

  if (!grouped.length) {
    context.fillStyle = "#667085";
    context.font = "700 14px system-ui";
    context.textAlign = "center";
    context.fillText("Belum ada data", width / 2, height / 2);
    return;
  }

  grouped.forEach((day, index) => {
    const x = padding.left + index * groupWidth + groupWidth / 2;
    const baseY = padding.top + chartHeight;
    const incomeHeight = (day.income / maxValue) * chartHeight;
    const expenseHeight = (day.expense / maxValue) * chartHeight;
    context.fillStyle = "#0f9f6e";
    context.fillRect(x - barWidth - 2, baseY - incomeHeight, barWidth, incomeHeight);
    context.fillStyle = "#dc4646";
    context.fillRect(x + 2, baseY - expenseHeight, barWidth, expenseHeight);
    context.fillStyle = "#667085";
    context.font = "700 11px system-ui";
    context.textAlign = "center";
    context.fillText(day.date.slice(-2), x, height - 10);
  });
}

function initTransactionsPage() {
  const search = document.querySelector("#transaction-search");
  const type = document.querySelector("#transaction-type-filter");
  const render = () => renderTransactionTable(search.value.trim().toLowerCase(), type.value);
  search.addEventListener("input", render);
  type.addEventListener("change", render);
  render();
}

function renderTransactionTable(search = "", type = "all") {
  const table = document.querySelector("#transaction-table");
  const empty = document.querySelector("#transaction-empty");
  const items = state.transactions.filter(transaction => {
    const category = findCategory(transaction.categoryId).name;
    const payment = findPayment(transaction.paymentMethodId).name;
    const haystack = `${transaction.note} ${category} ${payment}`.toLowerCase();
    return (type === "all" || transaction.type === type) && (!search || haystack.includes(search));
  }).sort((a, b) => b.date.localeCompare(a.date));

  setText("#transaction-count", `${items.length} data`);
  empty.classList.toggle("hidden", items.length > 0);
  table.innerHTML = items.map(transaction => transactionRow(transaction)).join("");

  table.querySelectorAll("[data-edit-transaction]").forEach(button => {
    button.addEventListener("click", () => navigateTo(`transaction-form?id=${button.dataset.editTransaction}`));
  });
  table.querySelectorAll("[data-delete-transaction]").forEach(button => {
    button.addEventListener("click", () => confirmDeleteTransaction(button.dataset.deleteTransaction));
  });
  table.querySelectorAll("[data-detail-transaction]").forEach(button => {
    button.addEventListener("click", () => openTransactionDetail(button.dataset.detailTransaction));
  });
}

function transactionRow(transaction) {
  const category = findCategory(transaction.categoryId);
  const payment = findPayment(transaction.paymentMethodId);
  const sign = transaction.type === "income" ? "+" : "-";
  const color = transaction.type === "income" ? "text-success" : "text-danger";
  return `
    <tr class="border-t border-line">
      <td class="px-4 py-3 font-semibold">${formatDate(transaction.date)}</td>
      <td class="px-4 py-3"><span class="inline-flex rounded-md px-2 py-1 text-xs font-bold" style="background:${category.color}18;color:${category.color}">${escapeHtml(category.name)}</span></td>
      <td class="px-4 py-3 text-muted">${escapeHtml(payment.name)}</td>
      <td class="px-4 py-3 text-muted">${escapeHtml(transaction.note || "-")}</td>
      <td class="px-4 py-3 text-right font-bold ${color}">${sign}${formatCurrency(transaction.amount)}</td>
      <td class="px-4 py-3">
        <div class="flex justify-end gap-2">
          <button type="button" data-detail-transaction="${transaction.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold hover:border-primary" aria-label="Lihat detail transaksi ${escapeHtml(transaction.note || category.name)}">Detail</button>
          <button type="button" data-edit-transaction="${transaction.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold hover:border-primary" aria-label="Edit transaksi ${escapeHtml(transaction.note || category.name)}">Edit</button>
          <button type="button" data-delete-transaction="${transaction.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold text-danger hover:border-danger" aria-label="Hapus transaksi ${escapeHtml(transaction.note || category.name)}">Hapus</button>
        </div>
      </td>
    </tr>
  `;
}

function initTransactionFormPage() {
  const params = new URLSearchParams(activePage.split("?")[1] || "");
  const id = params.get("id");
  const form = document.querySelector("#transaction-form");
  const type = document.querySelector("#transaction-type");
  const category = document.querySelector("#transaction-category");
  const payment = document.querySelector("#transaction-payment");
  const date = document.querySelector("#transaction-date");
  const existing = state.transactions.find(item => item.id === id);

  setActiveMenu();
  pageTitle().textContent = existing ? "Edit Transaksi" : "Tambah Transaksi";

  type.addEventListener("change", () => fillCategoryOptions(type.value));
  fillCategoryOptions(existing?.type || type.value);
  payment.innerHTML = state.paymentMethods.filter(item => item.active).map(item => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("");
  date.value = todayISO();

  if (existing) {
    document.querySelector("#transaction-id").value = existing.id;
    date.value = existing.date;
    type.value = existing.type;
    fillCategoryOptions(existing.type);
    category.value = existing.categoryId;
    payment.value = existing.paymentMethodId;
    document.querySelector("#transaction-amount").value = existing.amount;
    document.querySelector("#transaction-note").value = existing.note;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const payload = {
      id: document.querySelector("#transaction-id").value || crypto.randomUUID(),
      date: date.value,
      type: type.value,
      categoryId: category.value,
      paymentMethodId: payment.value,
      amount: Number(document.querySelector("#transaction-amount").value),
      note: document.querySelector("#transaction-note").value.trim()
    };
    upsertById(state.transactions, payload);
    persistState();
    showToast(existing ? "Transaksi diperbarui." : "Transaksi ditambahkan.");
    navigateTo("transactions");
  });
}

function fillCategoryOptions(type) {
  const category = document.querySelector("#transaction-category");
  category.innerHTML = state.categories
    .filter(item => item.type === type)
    .map(item => `<option value="${item.id}">${escapeHtml(item.name)}</option>`)
    .join("");
}

function confirmDeleteTransaction(id) {
  const transaction = state.transactions.find(item => item.id === id);
  showConfirmModal(`Apakah Anda yakin ingin menghapus transaksi "${transaction.note || formatCurrency(transaction.amount)}"?`, () => {
    state.transactions = state.transactions.filter(item => item.id !== id);
    persistState();
    showToast("Transaksi dihapus.");
    if (activePage === "transactions") initTransactionsPage();
  });
}

function showTransactionDetail(id) {
  return openTransactionDetail(id);
}

function openTransactionDetail(id) {
  const transaction = state.transactions.find(item => item.id === id);
  if (!transaction) return;
  const category = findCategory(transaction.categoryId);
  const payment = findPayment(transaction.paymentMethodId);
  const sign = transaction.type === "income" ? "+" : "-";
  const typeLabel = transaction.type === "income" ? "Pemasukan" : "Pengeluaran";
  document.querySelector("#detail-title").textContent = transaction.note || category.name;
  document.querySelector("#detail-content").innerHTML = `
    ${detailRow("Tanggal", formatDate(transaction.date))}
    ${detailRow("Tipe", typeLabel)}
    ${detailRow("Kategori", category.name)}
    ${detailRow("Metode Pembayaran", payment.name)}
    ${detailRow("Nominal", `${sign}${formatCurrency(transaction.amount)}`)}
    ${detailRow("Catatan", transaction.note || "-")}
  `;
  document.querySelector("#detail-modal").classList.remove("hidden");
  document.querySelector("#detail-modal").classList.add("flex");
  document.querySelector("#detail-close").focus();
}

function detailRow(label, value) {
  return `
    <div class="grid gap-1 rounded-md border border-line bg-slate-50 p-3 sm:grid-cols-[170px_minmax(0,1fr)] sm:items-center">
      <dt class="text-xs font-bold uppercase text-muted">${escapeHtml(label)}</dt>
      <dd class="min-w-0 break-words text-sm font-bold text-ink">${escapeHtml(value)}</dd>
    </div>
  `;
}

function initCategoriesPage() {
  const form = document.querySelector("#category-form");
  renderCategories();
  form.addEventListener("submit", event => {
    event.preventDefault();
    const payload = {
      id: document.querySelector("#category-id").value || crypto.randomUUID(),
      name: document.querySelector("#category-name").value.trim(),
      type: document.querySelector("#category-type").value,
      color: document.querySelector("#category-color").value
    };
    upsertById(state.categories, payload);
    persistState();
    form.reset();
    document.querySelector("#category-id").value = "";
    document.querySelector("#category-form-title").textContent = "Tambah Kategori";
    showToast("Kategori disimpan.");
    renderCategories();
  });
}

function renderCategories() {
  const target = document.querySelector("#category-list");
  target.innerHTML = state.categories.map(category => `
    <article class="flex items-center justify-between gap-3 rounded-md border border-line p-3">
      <div class="min-w-0">
        <p class="truncate font-bold">${escapeHtml(category.name)}</p>
        <p class="text-sm font-semibold text-muted">${category.type === "income" ? "Pemasukan" : "Pengeluaran"}</p>
      </div>
      <span class="h-8 w-8 rounded-md border border-line" style="background:${category.color}"></span>
      <div class="flex gap-2">
        <button type="button" data-edit-category="${category.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold">Edit</button>
        <button type="button" data-delete-category="${category.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold text-danger">Hapus</button>
      </div>
    </article>
  `).join("");
  target.querySelectorAll("[data-edit-category]").forEach(button => button.addEventListener("click", () => editCategory(button.dataset.editCategory)));
  target.querySelectorAll("[data-delete-category]").forEach(button => button.addEventListener("click", () => confirmDeleteCategory(button.dataset.deleteCategory)));
}

function editCategory(id) {
  const category = state.categories.find(item => item.id === id);
  document.querySelector("#category-form-title").textContent = "Edit Kategori";
  document.querySelector("#category-id").value = category.id;
  document.querySelector("#category-name").value = category.name;
  document.querySelector("#category-type").value = category.type;
  document.querySelector("#category-color").value = category.color;
}

function confirmDeleteCategory(id) {
  const category = state.categories.find(item => item.id === id);
  showConfirmModal(`Apakah Anda yakin ingin menghapus kategori "${category.name}"? Transaksi yang memakai kategori ini tetap tersimpan.`, () => {
    state.categories = state.categories.filter(item => item.id !== id);
    persistState();
    showToast("Kategori dihapus.");
    renderCategories();
  });
}

function initPaymentMethodsPage() {
  const form = document.querySelector("#payment-form");
  renderPaymentMethods();
  form.addEventListener("submit", event => {
    event.preventDefault();
    const payload = {
      id: document.querySelector("#payment-id").value || crypto.randomUUID(),
      name: document.querySelector("#payment-name").value.trim(),
      type: document.querySelector("#payment-type").value,
      active: true
    };
    const existing = state.paymentMethods.find(item => item.id === payload.id);
    if (existing) payload.active = existing.active;
    upsertById(state.paymentMethods, payload);
    persistState();
    form.reset();
    document.querySelector("#payment-id").value = "";
    document.querySelector("#payment-form-title").textContent = "Tambah Metode";
    showToast("Metode pembayaran disimpan.");
    renderPaymentMethods();
  });
}

function renderPaymentMethods() {
  const target = document.querySelector("#payment-list");
  target.innerHTML = state.paymentMethods.map(payment => `
    <article class="flex flex-col gap-3 rounded-md border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="font-bold">${escapeHtml(payment.name)}</p>
        <p class="text-sm font-semibold text-muted">${escapeHtml(payment.type)} · ${payment.active ? "Aktif" : "Nonaktif"}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-toggle-payment="${payment.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold">${payment.active ? "Nonaktifkan" : "Aktifkan"}</button>
        <button type="button" data-edit-payment="${payment.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold">Edit</button>
        <button type="button" data-delete-payment="${payment.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold text-danger">Hapus</button>
      </div>
    </article>
  `).join("");
  target.querySelectorAll("[data-toggle-payment]").forEach(button => button.addEventListener("click", () => togglePayment(button.dataset.togglePayment)));
  target.querySelectorAll("[data-edit-payment]").forEach(button => button.addEventListener("click", () => editPayment(button.dataset.editPayment)));
  target.querySelectorAll("[data-delete-payment]").forEach(button => button.addEventListener("click", () => confirmDeletePayment(button.dataset.deletePayment)));
}

function editPayment(id) {
  const payment = state.paymentMethods.find(item => item.id === id);
  document.querySelector("#payment-form-title").textContent = "Edit Metode Pembayaran";
  document.querySelector("#payment-id").value = payment.id;
  document.querySelector("#payment-name").value = payment.name;
  document.querySelector("#payment-type").value = payment.type;
}

function togglePayment(id) {
  const payment = state.paymentMethods.find(item => item.id === id);
  payment.active = !payment.active;
  persistState();
  showToast(payment.active ? "Metode diaktifkan." : "Metode dinonaktifkan.");
  renderPaymentMethods();
}

function confirmDeletePayment(id) {
  const payment = state.paymentMethods.find(item => item.id === id);
  showConfirmModal(`Apakah Anda yakin ingin menghapus metode pembayaran "${payment.name}"?`, () => {
    state.paymentMethods = state.paymentMethods.filter(item => item.id !== id);
    persistState();
    showToast("Metode pembayaran dihapus.");
    renderPaymentMethods();
  });
}

function renderReports() {
  const reportTransactions = getReportTransactions();
  const expenses = reportTransactions.filter(item => item.type === "expense");
  const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);
  const totalIncome = reportTransactions.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const dayCount = Math.max(1, new Set(reportTransactions.map(item => item.date)).size);
  const byCategory = aggregateBy(expenses, "categoryId");
  const byPayment = aggregateBy(reportTransactions, "paymentMethodId");
  const topCategory = topEntry(byCategory);
  const topPayment = topEntry(byPayment);

  setText("#report-average", formatCurrency(totalExpense / dayCount));
  setText("#report-top-category", topCategory ? findCategory(topCategory.key).name : "-");
  setText("#report-top-payment", topPayment ? findPayment(topPayment.key).name : "-");
  setText("#report-total-income", formatCurrency(totalIncome));
  setText("#report-total-expense", formatCurrency(totalExpense));
  updateReportFilterInfo(reportTransactions.length);
  renderReportCategoryBars(byCategory);
  renderReportTransactions(reportTransactions);
}

function initReportsPage() {
  const form = document.querySelector("#report-filter-form");
  form.addEventListener("submit", event => {
    event.preventDefault();
    reportFilters.startDate = document.querySelector("#report-start-date").value || null;
    reportFilters.endDate = document.querySelector("#report-end-date").value || null;
    renderReports();
  });

  document.querySelector("#report-filter-reset").addEventListener("click", () => {
    document.querySelector("#report-start-date").value = "";
    document.querySelector("#report-end-date").value = "";
    reportFilters.startDate = null;
    reportFilters.endDate = null;
    renderReports();
  });

  document.querySelector("#report-export").addEventListener("click", () => {
    showToast("Laporan diekspor.");
  });

  document.querySelector("#report-start-date").value = "";
  document.querySelector("#report-end-date").value = "";
  reportFilters = { startDate: null, endDate: null };
  renderReports();
}

let reportFilters = { startDate: null, endDate: null };

function getReportTransactions() {
  return state.transactions.filter(transaction => {
    if (reportFilters.startDate && transaction.date < reportFilters.startDate) return false;
    if (reportFilters.endDate && transaction.date > reportFilters.endDate) return false;
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function updateReportFilterInfo(count) {
  const info = document.querySelector("#report-filter-info");
  if (!info) return;
  if (reportFilters.startDate || reportFilters.endDate) {
    const from = reportFilters.startDate || "awal";
    const to = reportFilters.endDate || "akhir";
    info.textContent = `${count} transaksi dari ${from} hingga ${to}`;
  } else {
    info.textContent = `${count} transaksi keseluruhan`;
  }
}

function renderReportCategoryBars(byCategory) {
  const target = document.querySelector("#report-category-bars");
  const max = Math.max(1, ...byCategory.map(item => item.total));
  target.innerHTML = byCategory.map(item => {
    const category = findCategory(item.key);
    return `
      <div>
        <div class="flex justify-between gap-3 text-sm font-bold">
          <span>${escapeHtml(category.name)}</span>
          <span>${formatCurrency(item.total)}</span>
        </div>
        <div class="mt-2 h-3 rounded-full bg-slate-100">
          <div class="h-3 rounded-full bg-primary" style="width:${Math.max(4, (item.total / max) * 100)}%"></div>
        </div>
      </div>
    `;
  }).join("") || `<p class="text-sm text-muted">Belum ada pengeluaran.</p>`;
}

function renderReportTransactions(items) {
  const table = document.querySelector("#report-table");
  const empty = document.querySelector("#report-empty");
  const countText = `${items.length} transaksi`;
  table.innerHTML = items.map(transaction => reportRow(transaction)).join("");
  empty.classList.toggle("hidden", items.length > 0);
  setText("#report-transaction-count", countText);

  table.querySelectorAll("[data-edit-transaction]").forEach(button => {
    button.addEventListener("click", () => navigateTo(`transaction-form?id=${button.dataset.editTransaction}`));
  });
  table.querySelectorAll("[data-delete-transaction]").forEach(button => {
    button.addEventListener("click", () => confirmDeleteTransaction(button.dataset.deleteTransaction));
  });
}

function reportRow(transaction) {
  const category = findCategory(transaction.categoryId);
  const payment = findPayment(transaction.paymentMethodId);
  const sign = transaction.type === "income" ? "+" : "-";
  const color = transaction.type === "income" ? "text-success" : "text-danger";
  return `
    <tr class="border-t border-line">
      <td class="px-4 py-3 font-semibold">${formatDate(transaction.date)}</td>
      <td class="px-4 py-3"><span class="inline-flex rounded-md px-2 py-1 text-xs font-bold" style="background:${category.color}18;color:${category.color}">${escapeHtml(category.name)}</span></td>
      <td class="px-4 py-3 text-muted">${escapeHtml(payment.name)}</td>
      <td class="px-4 py-3 text-muted">${escapeHtml(transaction.note || "-")}</td>
      <td class="px-4 py-3 text-right font-bold ${color}">${sign}${formatCurrency(transaction.amount)}</td>
      <td class="px-4 py-3 text-right">
        <div class="flex justify-end gap-2">
          <button type="button" data-edit-transaction="${transaction.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold hover:border-primary">Edit</button>
          <button type="button" data-delete-transaction="${transaction.id}" class="h-9 rounded-md border border-line px-3 text-xs font-bold text-danger hover:border-danger">Hapus</button>
        </div>
      </td>
    </tr>
  `;
}

function initSettingsPage() {
  document.querySelector("#setting-owner").value = state.settings.ownerName;
  document.querySelector("#setting-currency").value = state.settings.currency;
  document.querySelector("#setting-budget").value = state.settings.monthlyBudget;
  document.querySelector("#setting-reminder").value = state.settings.reminderDay;

  document.querySelector("#settings-form").addEventListener("submit", event => {
    event.preventDefault();
    state.settings = {
      ownerName: document.querySelector("#setting-owner").value.trim(),
      currency: document.querySelector("#setting-currency").value,
      monthlyBudget: Number(document.querySelector("#setting-budget").value),
      reminderDay: Number(document.querySelector("#setting-reminder").value)
    };
    persistState();
    showToast("Settings disimpan.");
  });

  document.querySelector("#settings-reset").addEventListener("click", () => {
    showConfirmModal("Reset settings ke nilai awal?", () => {
      state.settings = structuredClone(dummyData.settings);
      persistState();
      showToast("Settings direset.");
      initSettingsPage();
    }, "Reset");
  });
}

function showToast(message) {
  const root = document.querySelector("#toast-root");
  const toast = document.createElement("div");
  toast.className = "rounded-md border border-line bg-white px-4 py-3 text-sm font-bold shadow-soft";
  toast.textContent = message;
  root.appendChild(toast);
  window.setTimeout(() => toast.remove(), 2600);
}

function showConfirmModal(message, onConfirm, acceptLabel = "Hapus") {
  confirmAction = onConfirm;
  document.querySelector("#confirm-message").textContent = message;
  document.querySelector("#confirm-accept").textContent = acceptLabel;
  document.querySelector("#confirm-modal").classList.remove("hidden");
  document.querySelector("#confirm-modal").classList.add("flex");
  document.querySelector("#confirm-cancel").focus();
}

function closeConfirmModal() {
  confirmAction = null;
  document.querySelector("#confirm-modal").classList.add("hidden");
  document.querySelector("#confirm-modal").classList.remove("flex");
}

function closeDetailModal() {
  document.querySelector("#detail-modal").classList.add("hidden");
  document.querySelector("#detail-modal").classList.remove("flex");
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved) return saved;
  } catch {
    localStorage.removeItem(storageKey);
  }
  return structuredClone(dummyData);
}

function persistState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function formatCurrency(value) {
  return currencyFormatter.format(Math.round(value || 0));
}

function formatDate(value) {
  return dateFormatter.format(parseLocalDate(value));
}

function parseLocalDate(value) {
  return new Date(`${value}T00:00:00`);
}

function todayISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function findCategory(id) {
  return state.categories.find(item => item.id === id) || { id, name: "Tanpa Kategori", color: "#667085", type: "expense" };
}

function findPayment(id) {
  return state.paymentMethods.find(item => item.id === id) || { id, name: "Tanpa Metode", type: "-", active: false };
}

function sumByType(type) {
  return state.transactions.filter(item => item.type === type).reduce((sum, item) => sum + item.amount, 0);
}

function groupTransactionsByDay() {
  const grouped = new Map();
  state.transactions.forEach(transaction => {
    if (!grouped.has(transaction.date)) grouped.set(transaction.date, { date: transaction.date, income: 0, expense: 0 });
    grouped.get(transaction.date)[transaction.type] += transaction.amount;
  });
  return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function aggregateBy(items, key) {
  const grouped = new Map();
  items.forEach(item => grouped.set(item[key], (grouped.get(item[key]) || 0) + item.amount));
  return [...grouped.entries()].map(([entryKey, total]) => ({ key: entryKey, total })).sort((a, b) => b.total - a.total);
}

function topEntry(items) {
  return items.length ? items[0] : null;
}

function upsertById(collection, item) {
  const index = collection.findIndex(entry => entry.id === item.id);
  if (index >= 0) collection[index] = item;
  else collection.push(item);
}

function setText(selector, value) {
  const target = document.querySelector(selector);
  if (target) target.textContent = value;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
