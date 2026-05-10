import { Router } from "express";
import { ensureDBConnected } from "../config/db.js";
import { Product } from "../models/Product.js";
import { verifyAdminSession } from "../config/adminAuth.js";

const router = Router();

router.get("/", async (_req, res) => {
  if (!(await ensureDBConnected())) {
    return res.json([]);
  }
  const products = await Product.find().sort({ createdAt: -1 });
  res.json(products);
});

router.post("/", verifyAdminSession, async (req, res) => {
  if (!(await ensureDBConnected())) {
    return res.status(503).json({ message: "MongoDB is not connected. Check Atlas Network Access." });
  }
  const { name, description, price, image, images, category, sizes, available, stock } = req.body;
  const productCategory = String(category || "mens").toLowerCase();
  const productImages = Array.isArray(images) && images.length ? images : [image];
  if (!name || !price || !productImages[0]) {
    return res.status(400).json({ message: "Product name, price, and at least one photo are required." });
  }
  const product = await Product.create({
    name,
    description,
    price,
    image: productImages[0],
    images: productImages,
    type: productCategory === "kids" ? "kids" : "adults",
    category: productCategory,
    sizes,
    available,
    stock
  });
  res.status(201).json(product);
});

router.patch("/:id", verifyAdminSession, async (req, res) => {
  if (!(await ensureDBConnected())) {
    return res.status(503).json({ message: "MongoDB is not connected. Check Atlas Network Access." });
  }

  const { name, description, price, image, images, category, sizes, available, stock } = req.body;
  const productCategory = String(category || "mens").toLowerCase();
  const productImages = Array.isArray(images) && images.length ? images : [image];
  if (!name || !price || !productImages[0]) {
    return res.status(400).json({ message: "Product name, price, and at least one photo are required." });
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    {
      name,
      description,
      price,
      image: productImages[0],
      images: productImages,
      type: productCategory === "kids" ? "kids" : "adults",
      category: productCategory,
      sizes,
      available,
      stock
    },
    { new: true, runValidators: true }
  );

  if (!product) {
    return res.status(404).json({ message: "Product not found." });
  }
  res.json(product);
});

router.delete("/:id", verifyAdminSession, async (req, res) => {
  if (!(await ensureDBConnected())) {
    return res.status(503).json({ message: "MongoDB is not connected. Check Atlas Network Access." });
  }

  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found." });
  }
  res.json({ ok: true });
});

export default router;
