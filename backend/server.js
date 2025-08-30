// server.js

// 1. Import Modules
// =============================================================================
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const rateLimit = require("express-rate-limit");

// Load environment variables at the very top
require("dotenv").config({ path: __dirname + "/.env" });

// 2. App Configuration
// =============================================================================
const app = express();
const PORT = process.env.PORT || 5000;

// Security: Define allowed origins for CORS
// IMPORTANT: Production mein 'http://localhost:3000' ko hata dein aur apni live website ka URL daalein.
const allowedOrigins = [
  "http://localhost:3000", // For local development
  "https://your-frontend-app-name.onrender.com", // <-- Yahan apna live frontend URL daalein
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
};

// Security: Rate Limiting to prevent spam/abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many requests from this IP, please try again after 15 minutes",
});

// 3. Middlewares
// =============================================================================
app.use(cors(corsOptions)); // Use configured CORS
app.use(express.json());   // To parse JSON request bodies
app.use("/api/", apiLimiter); // Apply rate limiting to all /api/ routes

// 4. API Routes
// =============================================================================

// Health check route - to verify if the backend is running
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "UP", message: "Backend is healthy and running! 🚀" });
});

// Contact form route
app.post("/api/contact", async (req, res) => {
  const { name, email, message } = req.body;

  // --- Input Validation ---
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: "All fields are required." });
  }
  // Simple regex for email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, error: "Please provide a valid email address." });
  }

  // --- Nodemailer Transport Setup ---
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 465,
    secure: true, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER, // Your Gmail ID from .env
      pass: process.env.SMTP_PASS, // Your Gmail App Password from .env
    },
  });

  // --- Mail Options ---
  const mailOptions = {
    from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
    to: process.env.TO_EMAIL || process.env.SMTP_USER, // The email where you want to receive messages
    subject: `New Portfolio Message from ${name}`,
    html: `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <hr>
      <h3>Message:</h3>
      <p>${message}</p>
    `,
  };

  // --- Send Email ---
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent from ${name} <${email}>`);
    res.status(200).json({ success: true, message: "Message sent successfully!" });
  } catch (error) {
    console.error("❌ Nodemailer Error:", error.message);
    res.status(500).json({ success: false, error: "Failed to send message. Please try again later." });
  }
});

// 5. Start Server
// =============================================================================
app.listen(PORT, () => {
  console.log(`✅ Backend server started on port ${PORT}`);
  console.log(`🔑 SMTP_USER configured: ${process.env.SMTP_USER ? "Yes" : "No"}`);
});