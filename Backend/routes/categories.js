const express = require("express");
const router = express.Router();

const CATEGORIES = [
  { name: "Food & Dining", icon: "🍔", color: "#FF6B6B" },
  { name: "Transportation", icon: "🚗", color: "#4ECDC4" },
  { name: "Shopping", icon: "🛍️", color: "#45B7D1" },
  { name: "Entertainment", icon: "🎬", color: "#96CEB4" },
  { name: "Healthcare", icon: "💊", color: "#FFEAA7" },
  { name: "Housing", icon: "🏠", color: "#DDA0DD" },
  { name: "Utilities", icon: "⚡", color: "#98D8C8" },
  { name: "Education", icon: "📚", color: "#F7DC6F" },
  { name: "Travel", icon: "✈️", color: "#85C1E9" },
  { name: "Other", icon: "📦", color: "#BDC3C7" },
];

// GET /api/categories
router.get("/", (req, res) => {
  res.json({ success: true, data: CATEGORIES });
});

module.exports = router;