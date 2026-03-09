// ─────────────────────────────────────────────
//  app.js  —  Main application logic
// ─────────────────────────────────────────────

/* ── STATE ── */
let categories = [];
let trendChart = null;
let categoryChart = null;
let deleteTargetId = null;
let currentType = "expense";
let viewMonth, viewYear;

const now = new Date();
viewMonth = now.getMonth() + 1;
viewYear  = now.getFullYear();

/* ── DOM HELPERS ── */
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

/* ── TOAST ── */
function showToast(msg, type = "") {
  const toast = $("#toast");
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => (toast.className = "toast"), 2800);
}

/* ── NAVIGATION ── */
function navigate(page) {
  $$(".page").forEach((p) => p.classList.remove("active"));
  $$(".nav-item").forEach((n) => n.classList.remove("active"));
  $(`#page-${page}`).classList.add("active");
  $(`[data-page="${page}"]`).classList.add("active");

  if (page === "dashboard")    loadDashboard();
  if (page === "transactions") loadTransactions();
}

$$(".nav-item").forEach((item) =>
  item.addEventListener("click", (e) => {
    e.preventDefault();
    navigate(item.dataset.page);
  })
);

/* ── CONNECTION CHECK ── */
async function checkConnection() {
  const dot  = $(".status-dot");
  const text = $(".status-text");
  try {
    await api.health();
    dot.className  = "status-dot online";
    text.textContent = "Connected";
  } catch {
    dot.className  = "status-dot offline";
    text.textContent = "Offline";
  }
}

/* ── CATEGORIES ── */
async function loadCategories() {
  try {
    const res = await api.getCategories();
    categories = res.data;
    populateCategorySelects();
  } catch {
    categories = [];
  }
}

function populateCategorySelects() {
  const fCat     = $("#fCategory");
  const filterCat = $("#filterCategory");

  fCat.innerHTML     = "";
  filterCat.innerHTML = '<option value="">All Categories</option>';

  categories.forEach((c) => {
    fCat.innerHTML += `<option value="${c.name}">${c.icon} ${c.name}</option>`;
    filterCat.innerHTML += `<option value="${c.name}">${c.icon} ${c.name}</option>`;
  });
}

function getCategoryMeta(name) {
  return categories.find((c) => c.name === name) || { icon: "📦", color: "#666" };
}

/* ── FORMAT ── */
function formatCurrency(n) {
  return "₹" + Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(d) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* ── DASHBOARD ── */
async function loadDashboard() {
  $("#currentMonthLabel").textContent = `${MONTHS[viewMonth-1]} ${viewYear}`;

  try {
    const res = await api.getStats(viewMonth, viewYear);
    const { income, expenses, balance, categoryStats, monthlyTrend } = res.data;

    $("#totalIncome").textContent   = formatCurrency(income);
    $("#totalExpenses").textContent = formatCurrency(expenses);
    $("#netBalance").textContent    = (balance >= 0 ? "+" : "-") + formatCurrency(balance);
    $("#netBalance").style.color    = balance >= 0 ? "var(--accent3)" : "var(--accent2)";

    renderTrendChart(monthlyTrend);
    renderCategoryChart(categoryStats);
    loadRecentTransactions();
  } catch (err) {
    showToast("Failed to load dashboard: " + err.message, "error");
  }
}

function renderTrendChart(trendData) {
  // Build month buckets
  const buckets = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets[`${d.getFullYear()}-${d.getMonth() + 1}`] = { income: 0, expense: 0 };
  }
  trendData.forEach(({ _id, total }) => {
    const key = `${_id.year}-${_id.month}`;
    if (buckets[key]) buckets[key][_id.type] = total;
  });

  const labels = Object.keys(buckets).map((k) => {
    const [y, m] = k.split("-");
    return `${MONTHS[parseInt(m) - 1]} ${y.slice(2)}`;
  });
  const incomeData  = Object.values(buckets).map((b) => b.income);
  const expenseData = Object.values(buckets).map((b) => b.expense);

  if (trendChart) trendChart.destroy();

  trendChart = new Chart($("#trendChart"), {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Income",
          data: incomeData,
          backgroundColor: "rgba(92,240,200,0.3)",
          borderColor: "#5cf0c8",
          borderWidth: 2,
          borderRadius: 6,
        },
        {
          label: "Expense",
          data: expenseData,
          backgroundColor: "rgba(255,92,92,0.3)",
          borderColor: "#ff5c5c",
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#888", font: { family: "DM Mono", size: 11 } } },
        tooltip: { callbacks: { label: (c) => " ₹" + c.raw.toLocaleString("en-IN") } },
      },
      scales: {
        x: { ticks: { color: "#555", font: { family: "DM Mono", size: 10 } }, grid: { color: "#1f1f1f" } },
        y: {
          ticks: {
            color: "#555",
            font: { family: "DM Mono", size: 10 },
            callback: (v) => "₹" + (v >= 1000 ? (v / 1000).toFixed(0) + "k" : v),
          },
          grid: { color: "#1f1f1f" },
        },
      },
    },
  });
}

function renderCategoryChart(catStats) {
  if (!catStats.length) return;

  if (categoryChart) categoryChart.destroy();

  const colors = catStats.map((c) => getCategoryMeta(c._id).color || "#888");

  categoryChart = new Chart($("#categoryChart"), {
    type: "doughnut",
    data: {
      labels: catStats.map((c) => c._id),
      datasets: [{
        data: catStats.map((c) => c.total),
        backgroundColor: colors.map((c) => c + "99"),
        borderColor: colors,
        borderWidth: 2,
        hoverOffset: 8,
      }],
    },
    options: {
      cutout: "65%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#666", font: { family: "DM Mono", size: 10 }, boxWidth: 10, padding: 12 },
        },
        tooltip: { callbacks: { label: (c) => " ₹" + c.raw.toLocaleString("en-IN") } },
      },
    },
  });
}

async function loadRecentTransactions() {
  try {
    const res = await api.getExpenses({ limit: 5 });
    renderTxList(res.data, "#recentList", false);
  } catch {
    $("#recentList").innerHTML = '<div class="empty"><span class="empty-icon">📭</span>No recent transactions</div>';
  }
}

/* ── TRANSACTIONS ── */
async function loadTransactions() {
  const type     = $("#filterType").value;
  const category = $("#filterCategory").value;
  const params   = {};
  if (type)     params.type     = type;
  if (category) params.category = category;

  try {
    const res = await api.getExpenses(params);
    renderTxList(res.data, "#txList", true);
  } catch (err) {
    showToast("Failed to load transactions: " + err.message, "error");
  }
}

function renderTxList(items, selector, withActions) {
  const el = $(selector);
  if (!items.length) {
    el.innerHTML = '<div class="empty"><span class="empty-icon">🪹</span>No entries found</div>';
    return;
  }
  el.innerHTML = items
    .map((item) => {
      const meta   = getCategoryMeta(item.category);
      const amtCls = item.type === "income" ? "income" : "expense";
      const sign   = item.type === "income" ? "+" : "−";
      const actions = withActions
        ? `<div class="tx-actions">
            <button class="icon-btn edit-btn" data-id="${item._id}" title="Edit">✎</button>
            <button class="icon-btn delete delete-btn" data-id="${item._id}" title="Delete">✕</button>
           </div>`
        : "";
      return `
        <div class="tx-item">
          <div class="tx-icon">${meta.icon}</div>
          <div class="tx-info">
            <div class="tx-title">${item.title}</div>
            <div class="tx-meta">${item.category} · ${formatDate(item.date)}</div>
          </div>
          <div class="tx-amount ${amtCls}">${sign}${formatCurrency(item.amount)}</div>
          ${actions}
        </div>`;
    })
    .join("");

  // Bind edit / delete
  el.querySelectorAll(".edit-btn").forEach((btn) =>
    btn.addEventListener("click", () => openEditForm(btn.dataset.id))
  );
  el.querySelectorAll(".delete-btn").forEach((btn) =>
    btn.addEventListener("click", () => openDeleteModal(btn.dataset.id))
  );
}

/* ── ADD / EDIT FORM ── */
function resetForm() {
  $("#editId").value   = "";
  $("#fTitle").value   = "";
  $("#fAmount").value  = "";
  $("#fNotes").value   = "";
  $("#fDate").value    = new Date().toISOString().split("T")[0];
  $("#fCategory").selectedIndex = 0;
  setType("expense");
  $("#formTitle").textContent = "Add Entry";
  $("#cancelBtn").style.display = "none";
  $("#formError").textContent   = "";
}

function setType(type) {
  currentType = type;
  $$(".type-btn").forEach((b) => b.classList.toggle("active", b.dataset.type === type));
}

$$(".type-btn").forEach((b) =>
  b.addEventListener("click", () => setType(b.dataset.type))
);

async function openEditForm(id) {
  try {
    const res  = await api.getExpenses({ limit: 200 });
    const item = res.data.find((e) => e._id === id);
    if (!item) return;

    navigate("add");
    $("#editId").value  = item._id;
    $("#fTitle").value  = item.title;
    $("#fAmount").value = item.amount;
    $("#fNotes").value  = item.notes || "";
    $("#fDate").value   = item.date.split("T")[0];
    $("#fCategory").value = item.category;
    setType(item.type);
    $("#formTitle").textContent   = "Edit Entry";
    $("#cancelBtn").style.display = "inline-flex";
  } catch (err) {
    showToast("Could not load entry: " + err.message, "error");
  }
}

$("#cancelBtn").addEventListener("click", () => {
  resetForm();
  navigate("transactions");
});

$("#submitBtn").addEventListener("click", async () => {
  const id     = $("#editId").value;
  const title  = $("#fTitle").value.trim();
  const amount = parseFloat($("#fAmount").value);
  const category = $("#fCategory").value;
  const date   = $("#fDate").value;
  const notes  = $("#fNotes").value.trim();
  const errEl  = $("#formError");

  errEl.textContent = "";

  if (!title)            return (errEl.textContent = "Title is required.");
  if (!amount || amount <= 0) return (errEl.textContent = "Enter a valid amount.");
  if (!category)         return (errEl.textContent = "Select a category.");
  if (!date)             return (errEl.textContent = "Date is required.");

  const payload = { title, amount, category, date, notes, type: currentType };

  try {
    if (id) {
      await api.updateExpense(id, payload);
      showToast("Entry updated ✓", "success");
    } else {
      await api.createExpense(payload);
      showToast("Entry added ✓", "success");
    }
    resetForm();
    navigate("transactions");
  } catch (err) {
    errEl.textContent = err.message;
  }
});

/* ── DELETE ── */
function openDeleteModal(id) {
  deleteTargetId = id;
  $("#deleteModal").classList.add("open");
}

$("#cancelDelete").addEventListener("click", () => {
  $("#deleteModal").classList.remove("open");
  deleteTargetId = null;
});

$("#confirmDelete").addEventListener("click", async () => {
  if (!deleteTargetId) return;
  try {
    await api.deleteExpense(deleteTargetId);
    showToast("Entry deleted", "");
    $("#deleteModal").classList.remove("open");
    deleteTargetId = null;
    loadTransactions();
  } catch (err) {
    showToast("Delete failed: " + err.message, "error");
  }
});

/* ── MONTH NAVIGATION ── */
$("#prevMonth").addEventListener("click", () => {
  viewMonth--;
  if (viewMonth < 1) { viewMonth = 12; viewYear--; }
  loadDashboard();
});
$("#nextMonth").addEventListener("click", () => {
  viewMonth++;
  if (viewMonth > 12) { viewMonth = 1; viewYear++; }
  loadDashboard();
});

/* ── FILTERS ── */
$("#filterType").addEventListener("change", loadTransactions);
$("#filterCategory").addEventListener("change", loadTransactions);

/* ── INIT ── */
(async function init() {
  await checkConnection();
  await loadCategories();
  resetForm();
  loadDashboard();
  setInterval(checkConnection, 15000);
})();