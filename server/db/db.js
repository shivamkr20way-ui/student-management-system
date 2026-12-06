import mongoose from "mongoose";
import Student from "../models/Student.js";
import User from "../models/User.js";
import { seedStudents } from "./seed.js";

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be set in the environment");
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    autoIndex: process.env.NODE_ENV !== "production",
  });
  await Promise.all([Student.init(), User.init()]);
  await seedStudents();
  console.log("MongoDB connection established");
};

export default connectDB;