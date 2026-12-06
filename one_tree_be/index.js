import "dotenv/config";
import express from "express";
import cors from "cors";
import routes from "./src/routes/index.js";

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Hello from the backend!" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", routes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled Express error:", err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error." });
});

app.listen(5000, () => {
  console.log("Server is running on http://localhost:5000");
});
