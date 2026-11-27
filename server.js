const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const documentRoutes = require("./routes/documentRoutes");
const authRoutes = require("./routes/authRoutes");
const campRoutes = require("./routes/campRoutes");
const agentRoutes = require("./routes/agentRoutes");
const nutritionRoutes = require("./routes/nutritionRoutes");

const app = express();

// ========================================
// Middleware
// ========================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========================================
// Database
// ========================================

connectDB();

// ========================================
// Routes
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/camps", campRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/documents", documentRoutes);
app.use(
  "/api/nutrition",
  nutritionRoutes
);
// ========================================
// Test Route
// ========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Smart Care Backend is running!",
  });
});

// ========================================
// Server
// ========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("================================");
  console.log("Smart Care Backend");
  console.log(`Server running on port ${PORT}`);
  console.log(`http://localhost:${PORT}`);
  console.log("================================");
});