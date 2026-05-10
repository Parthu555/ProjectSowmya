import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 1 },
    image: { type: String, required: true },
    images: [{ type: String }],
    type: { type: String, enum: ["kids", "adults"], default: "adults" },
    category: { type: String, default: "mens", trim: true, lowercase: true },
    sizes: [{ type: String, trim: true }],
    available: { type: Boolean, default: true },
    stock: { type: Number, default: 10, min: 0 }
  },
  { timestamps: true }
);

export const Product = mongoose.model("Product", productSchema);
