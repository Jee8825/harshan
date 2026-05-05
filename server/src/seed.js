import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "./config/db.js";
import { Donation } from "./models/Donation.js";
import { FoodRequest } from "./models/FoodRequest.js";
import { User } from "./models/User.js";
import { ensureLocalAdmin } from "./utils/bootstrap.js";

await connectDb();
await ensureLocalAdmin();

async function upsertUser({ name, email, password, role, phone, address }) {
  const existing = await User.findOne({ email });
  if (existing) {
    return existing;
  }

  return User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role,
    phone,
    address
  });
}

const donor = await upsertUser({
  name: "Community Kitchen",
  email: "donor@foodrescue.local",
  password: "user12345",
  role: "user",
  phone: "9876543210",
  address: "MG Road, Bengaluru"
});

const recipient = await upsertUser({
  name: "Hope Shelter",
  email: "recipient@foodrescue.local",
  password: "user12345",
  role: "user",
  phone: "9876501234",
  address: "Indiranagar, Bengaluru"
});

const donationCount = await Donation.countDocuments();
if (donationCount === 0) {
  await Donation.insertMany([
    {
      title: "Fresh vegetable meal boxes",
      description: "Packed lunch boxes from a community kitchen event. Best collected before evening.",
      foodType: "Cooked meals",
      quantity: "40 boxes",
      pickupAddress: "MG Road, Bengaluru",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 8),
      imageUrl: "https://images.unsplash.com/photo-1543353071-10c8ba85a904?auto=format&fit=crop&w=900&q=80",
      donor: donor._id
    },
    {
      title: "Bakery surplus bread",
      description: "Mixed bread loaves and buns from today's batch.",
      foodType: "Bakery",
      quantity: "25 packs",
      pickupAddress: "Koramangala, Bengaluru",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 18),
      imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80",
      donor: donor._id
    }
  ]);
}

const requestCount = await FoodRequest.countDocuments();
if (requestCount === 0) {
  await FoodRequest.create({
    title: "Dinner support for shelter residents",
    description: "Need prepared food or pantry staples for an evening meal.",
    servingsNeeded: 30,
    urgency: "high",
    location: "Indiranagar, Bengaluru",
    pickupPreference: "Can pick up within 5 km",
    contactName: "Hope Shelter Coordinator",
    contactPhone: "9876501234",
    requestedBy: recipient._id
  });
}

console.log("Seed complete.");
await mongoose.connection.close();
