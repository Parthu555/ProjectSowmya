import { Router } from "express";
import { ensureDBConnected } from "../config/db.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { createAdminSession, verifyAdminSession } from "../config/adminAuth.js";

const router = Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const expectedUsername = String(process.env.ADMIN_USERNAME || "").trim();
  const expectedPassword = String(process.env.ADMIN_PASSWORD || "").trim();
  const isValid =
    String(username || "").trim() === expectedUsername &&
    String(password || "").trim() === expectedPassword;

  if (!isValid) {
    return res.status(401).json({ message: "Invalid admin credentials." });
  }

  const token = createAdminSession();
  res.json({ token });
});

router.use(verifyAdminSession);

router.get("/orders", async (_req, res) => {
  if (!(await ensureDBConnected())) {
    return res.json([]);
  }
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

router.patch("/orders/:id/status", async (req, res) => {
  if (!(await ensureDBConnected())) {
    return res.status(503).json({ message: "MongoDB is not connected. Order status cannot be updated right now." });
  }
  const { status } = req.body;
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) {
    return res.status(404).json({ message: "Order not found." });
  }
  res.json(order);
});

router.get("/stats", async (_req, res) => {
  if (!(await ensureDBConnected())) {
    return res.json({
      totalOrders: 0,
      pendingOrders: 0,
      totalIncome: 0,
      totalProducts: 0
    });
  }
  const [orders, products] = await Promise.all([Order.find(), Product.countDocuments()]);
  const totalIncome = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const pendingOrders = orders.filter((o) => o.status !== "Delivered").length;
  res.json({
    totalOrders: orders.length,
    pendingOrders,
    totalIncome,
    totalProducts: products
  });
});

export default router;
