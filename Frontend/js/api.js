// ─────────────────────────────────────────────
// api.js — Backend communication
// ─────────────────────────────────────────────

const API_BASE = "https://expense-tacker-6ugn.onrender.com/api";

async function request(method, path, body = null) {
  const options = {
    method: method,
    headers: {
      "Content-Type": "application/json"
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, options);

  if (!response.ok) {
    throw new Error("Network response was not ok");
  }

  const data = await response.json();
  return data;
}

const api = {

  // Health check
  health() {
    return request("GET", "/health");
  },

  // Expenses
  getExpenses(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query ? `/expenses?${query}` : "/expenses";
    return request("GET", url);
  },

  getStats(month, year) {
    return request("GET", `/expenses/stats?month=${month}&year=${year}`);
  },

  createExpense(expense) {
    return request("POST", "/expenses", expense);
  },

  updateExpense(id, expense) {
    return request("PUT", `/expenses/${id}`, expense);
  },

  deleteExpense(id) {
    return request("DELETE", `/expenses/${id}`);
  },

  // Categories
  getCategories() {
    return request("GET", "/categories");
  }
};