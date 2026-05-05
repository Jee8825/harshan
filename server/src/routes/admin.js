import bcrypt from "bcryptjs";
import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { Donation } from "../models/Donation.js";
import { FoodRequest } from "../models/FoodRequest.js";
import { User } from "../models/User.js";

export const adminRouter = express.Router();

adminRouter.use(requireAuth, requireAdmin);

const userSelect = "-passwordHash -__v";
const donationPopulate = [
  { path: "donor", select: "name email phone address" },
  { path: "claimedBy", select: "name email phone" }
];
const requestPopulate = [
  { path: "requestedBy", select: "name email phone address" },
  { path: "donation", select: "title foodType quantity status" }
];

adminRouter.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const [users, admins, donations, availableDonations, requests, openRequests] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "admin" }),
      Donation.countDocuments(),
      Donation.countDocuments({ status: "available" }),
      FoodRequest.countDocuments(),
      FoodRequest.countDocuments({ status: "open" })
    ]);

    return res.json({
      stats: {
        users,
        admins,
        donations,
        availableDonations,
        requests,
        openRequests
      }
    });
  })
);

adminRouter.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const users = await User.find().select(userSelect).sort({ createdAt: -1 });
    return res.json({ users });
  })
);

adminRouter.post(
  "/users",
  asyncHandler(async (req, res) => {
    const { name, email, password, role = "user", phone = "", address = "", isActive = true } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "User already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      phone,
      address,
      isActive
    });

    return res.status(201).json({ user: user.toJSON() });
  })
);

adminRouter.put(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select("+passwordHash");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const fields = ["name", "email", "role", "phone", "address", "avatarUrl", "isActive"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    }

    if (req.body.password) {
      user.passwordHash = await bcrypt.hash(req.body.password, 12);
    }

    await user.save();
    return res.json({ user: user.toJSON() });
  })
);

adminRouter.delete(
  "/users/:id",
  asyncHandler(async (req, res) => {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ message: "You cannot delete your own admin account while logged in." });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    await Promise.all([
      Donation.deleteMany({ donor: user._id }),
      FoodRequest.deleteMany({ requestedBy: user._id })
    ]);

    await user.deleteOne();
    return res.json({ message: "User and related records deleted." });
  })
);

adminRouter.get(
  "/donations",
  asyncHandler(async (_req, res) => {
    const donations = await Donation.find().sort({ createdAt: -1 }).populate(donationPopulate);
    return res.json({ donations });
  })
);

adminRouter.post(
  "/donations",
  asyncHandler(async (req, res) => {
    const donor = req.body.donor || req.user._id;
    const donation = await Donation.create({
      title: req.body.title,
      description: req.body.description || "",
      foodType: req.body.foodType,
      quantity: req.body.quantity,
      pickupAddress: req.body.pickupAddress,
      expiresAt: req.body.expiresAt,
      imageUrl: req.body.imageUrl || undefined,
      status: req.body.status || "available",
      donor,
      claimedBy: req.body.claimedBy || null
    });

    const populated = await donation.populate(donationPopulate);
    return res.status(201).json({ donation: populated });
  })
);

adminRouter.put(
  "/donations/:id",
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    const fields = ["title", "description", "foodType", "quantity", "pickupAddress", "expiresAt", "imageUrl", "status", "donor", "claimedBy"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        donation[field] = req.body[field] || null;
      }
    }

    await donation.save();
    const populated = await donation.populate(donationPopulate);
    return res.json({ donation: populated });
  })
);

adminRouter.delete(
  "/donations/:id",
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    await FoodRequest.updateMany({ donation: donation._id }, { donation: null, status: "open" });
    await donation.deleteOne();
    return res.json({ message: "Donation deleted." });
  })
);

adminRouter.get(
  "/requests",
  asyncHandler(async (_req, res) => {
    const requests = await FoodRequest.find().sort({ createdAt: -1 }).populate(requestPopulate);
    return res.json({ requests });
  })
);

adminRouter.post(
  "/requests",
  asyncHandler(async (req, res) => {
    const requestedBy = req.body.requestedBy || req.user._id;
    const request = await FoodRequest.create({
      title: req.body.title,
      description: req.body.description || "",
      servingsNeeded: Number(req.body.servingsNeeded),
      urgency: req.body.urgency || "medium",
      location: req.body.location,
      pickupPreference: req.body.pickupPreference || "Can pick up locally",
      contactName: req.body.contactName,
      contactPhone: req.body.contactPhone,
      status: req.body.status || "open",
      requestedBy,
      donation: req.body.donation || null
    });

    const populated = await request.populate(requestPopulate);
    return res.status(201).json({ request: populated });
  })
);

adminRouter.put(
  "/requests/:id",
  asyncHandler(async (req, res) => {
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    const fields = ["title", "description", "servingsNeeded", "urgency", "location", "pickupPreference", "contactName", "contactPhone", "status", "requestedBy", "donation"];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        request[field] = field === "servingsNeeded" ? Number(req.body[field]) : req.body[field] || null;
      }
    }

    await request.save();
    const populated = await request.populate(requestPopulate);
    return res.json({ request: populated });
  })
);

adminRouter.delete(
  "/requests/:id",
  asyncHandler(async (req, res) => {
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    await request.deleteOne();
    return res.json({ message: "Request deleted." });
  })
);
