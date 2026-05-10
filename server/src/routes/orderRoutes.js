import { Router } from "express";
import { ensureDBConnected } from "../config/db.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";

const router = Router();

const getDeliveryFee = (address) => {
  const normalized = String(address || "").toLowerCase();
  if (!normalized.trim()) {
    return 80;
  }
  if (normalized.includes("hyderabad")) {
    return 35;
  }
  if (normalized.includes("telangana")) {
    return 50;
  }
  if (
    normalized.includes("delhi") ||
    normalized.includes("mumbai") ||
    normalized.includes("bengaluru") ||
    normalized.includes("chennai")
  ) {
    return 60;
  }
  return 80;
};

router.post("/", async (req, res) => {
  if (!(await ensureDBConnected())) {
    return res.status(503).json({ message: "MongoDB is not connected. Orders cannot be placed right now." });
  }

  const { customer, items, paymentMethod } = req.body;
  if (!customer?.name || !customer?.phone || !customer?.whatsapp || !customer?.address) {
    return res.status(400).json({ message: "Customer details are required." });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "At least one order item is required." });
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  const productsMap = new Map(products.map((p) => [String(p._id), p]));

  let subtotal = 0;
  const normalizedItems = [];

  for (const item of items) {
    const product = productsMap.get(item.productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found in order list." });
    }
    const quantity = Number(item.quantity || 1);
    const lineTotal = product.price * quantity;
    subtotal += lineTotal;
    normalizedItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity
    });
  }
  const deliveryFee = getDeliveryFee(customer.address);
  const totalAmount = subtotal + deliveryFee;

  const order = await Order.create({
    customer,
    items: normalizedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    paymentMethod: paymentMethod || "cod"
  });
  res.status(201).json(order);
});

export default router;
