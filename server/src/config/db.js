import mongoose from "mongoose";

let connectionPromise = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is missing in environment variables.");
  }

  connectionPromise = mongoose
    .connect(uri)
    .then(() => {
      console.log("MongoDB connected");
      return mongoose.connection;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
};

export const ensureDBConnected = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await connectDB();
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
};
