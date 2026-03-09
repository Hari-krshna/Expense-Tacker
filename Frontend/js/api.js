// ─────────────────────────────────────────────
//  api.js  —  All backend communication
// ─────────────────────────────────────────────

const API_BASE = "http://localhost:5000/api";

const api = {
  async request(method, path, body = null) {
    const opts = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, opts);
    const data = await res.json();

    if (!data.success) throw new Error(data.message || "API error");
    return data;
  },

  // Health
  async health()           { return this.request("GET", "/health"); },

  // Expenses
  async getExpenses(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request("GET", `/expenses${qs ? "?" + qs : ""}`);
  },
  async getStats(month, year) {
    return this.request("GET", `/expenses/stats?month=${month}&year=${year}`);
  },
  async createExpense(data)   { return this.request("POST",   "/expenses", data); },
  async updateExpense(id, data){ return this.request("PUT",  `/expenses/${id}`, data); },
  async deleteExpense(id)     { return this.request("DELETE", `/expenses/${id}`); },

  // Categories
  async getCategories() { return this.request("GET", "/categories"); },
};