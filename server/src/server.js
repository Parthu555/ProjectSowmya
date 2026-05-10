import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import { seedInitialProducts } from "./config/seed.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

const port = process.env.PORT || 5000;

const initializeDatabase = () => {
  connectDB()
    .then(() => seedInitialProducts())
    .catch((error) => {
      console.error("Database unavailable:", error.message);
      console.error("Retrying MongoDB connection in 10 seconds.");
      setTimeout(initializeDatabase, 10000);
    });
};

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  initializeDatabase();
});
