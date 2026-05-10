import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      whatsapp: { type: String, required: true },
      address: { type: String, required: true }
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 1 },
    deliveryFee: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["Pending", "Packed", "Sent", "Delivered"], default: "Pending" },
    paymentMethod: { type: String, enum: ["cod", "phonepe"], default: "cod" },
    paymentStatus: { type: String, enum: ["Pending", "Paid"], default: "Pending" }
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", orderSchema);
