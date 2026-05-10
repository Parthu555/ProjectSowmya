import { Product } from "../models/Product.js";

const seedProducts = [
  {
    name: "Rainbow Party Frock",
    description: "Colorful party wear with layered net design.",
    price: 899,
    image: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80",
    images: ["https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=80"],
    type: "kids",
    category: "kids",
    sizes: ["S", "M", "L"],
    available: true,
    stock: 15
  },
  {
    name: "Cotton Shirt Set",
    description: "Comfortable shirt and trouser set with premium cotton touch.",
    price: 1299,
    image: "https://images.unsplash.com/photo-1519415943484-9fa1873496d4?auto=format&fit=crop&w=900&q=80",
    images: ["https://images.unsplash.com/photo-1519415943484-9fa1873496d4?auto=format&fit=crop&w=900&q=80"],
    type: "kids",
    category: "mens",
    sizes: ["S", "M"],
    available: true,
    stock: 20
  },
  {
    name: "Classic Linen Shirt",
    description: "Comfortable men's linen shirt for casual outings.",
    price: 1599,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80"],
    type: "adults",
    category: "mens",
    sizes: ["S", "M", "L", "XL"],
    available: true,
    stock: 12
  },
  {
    name: "Evening Signature Gown",
    description: "Simple and stylish gown for special occasions.",
    price: 2499,
    image: "https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=900&q=80",
    images: ["https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=900&q=80"],
    type: "adults",
    category: "gowns",
    sizes: ["M", "L", "XL"],
    available: true,
    stock: 8
  }
];

export const seedInitialProducts = async () => {
  await Product.updateMany({ category: "dresses" }, { $set: { category: "mens" } });
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(seedProducts);
    console.log("Seeded default products");
  }
};
