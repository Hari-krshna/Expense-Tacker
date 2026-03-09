const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const expenseRoutes = require("./routes/expenses");
const categoryRoutes = require("./routes/categories");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/expenses", expenseRoutes);
app.use("/api/categories", categoryRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Expense Tracker API is running" });
});

// MongoDB Atlas connection
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://harikrsna:RBHxVDAs3pTvSGf5@cluster0.rpgkc7s.mongodb.net/expense-tracker?retryWrites=true&w=majority";

const PORT = process.env.PORT || 5000;

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB Atlas");
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });