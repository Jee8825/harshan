import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { Donation } from "../models/Donation.js";

export const donationsRouter = express.Router();

const donationPopulate = [
  { path: "donor", select: "name email phone address" },
  { path: "claimedBy", select: "name email phone" }
];

function canEditDonation(user, donation) {
  return user.role === "admin" || donation.donor?._id?.toString() === user._id.toString() || donation.donor?.toString() === user._id.toString();
}

function donationPayload(body, fallback = {}) {
  return {
    title: body.title ?? fallback.title,
    description: body.description ?? fallback.description,
    foodType: body.foodType ?? fallback.foodType,
    quantity: body.quantity ?? fallback.quantity,
    pickupAddress: body.pickupAddress ?? fallback.pickupAddress,
    expiresAt: body.expiresAt ?? fallback.expiresAt,
    imageUrl: body.imageUrl ?? fallback.imageUrl,
    status: body.status ?? fallback.status
  };
}

donationsRouter.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { status, mine, q } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { foodType: { $regex: q, $options: "i" } },
        { pickupAddress: { $regex: q, $options: "i" } }
      ];
    }

    if (mine === "true") {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required." });
      }
      filter.donor = req.user._id;
    }

    const donations = await Donation.find(filter).sort({ createdAt: -1 }).populate(donationPopulate);
    return res.json({ donations });
  })
);

donationsRouter.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const required = ["title", "foodType", "quantity", "pickupAddress", "expiresAt"];
    const missing = required.filter((field) => !req.body[field]);

    if (missing.length) {
      return res.status(400).json({ message: `Missing required fields: ${missing.join(", ")}` });
    }

    const donation = await Donation.create({
      ...donationPayload(req.body),
      donor: req.user._id
    });

    const populated = await donation.populate(donationPopulate);
    return res.status(201).json({ donation: populated });
  })
);

donationsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id).populate(donationPopulate);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    return res.json({ donation });
  })
);

donationsRouter.put(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    if (!canEditDonation(req.user, donation)) {
      return res.status(403).json({ message: "You can only edit your own donations." });
    }

    Object.assign(donation, donationPayload(req.body, donation));

    if (req.user.role !== "admin") {
      donation.donor = req.user._id;
    }

    await donation.save();
    const populated = await donation.populate(donationPopulate);
    return res.json({ donation: populated });
  })
);

donationsRouter.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    if (!canEditDonation(req.user, donation)) {
      return res.status(403).json({ message: "You can only delete your own donations." });
    }

    await donation.deleteOne();
    return res.json({ message: "Donation deleted." });
  })
);

donationsRouter.post(
  "/:id/claim",
  requireAuth,
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    if (donation.donor.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot claim your own donation." });
    }

    if (donation.status !== "available") {
      return res.status(400).json({ message: "Only available donations can be claimed." });
    }

    donation.status = "reserved";
    donation.claimedBy = req.user._id;
    await donation.save();

    const populated = await donation.populate(donationPopulate);
    return res.json({ donation: populated });
  })
);

donationsRouter.post(
  "/:id/complete",
  requireAuth,
  asyncHandler(async (req, res) => {
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      return res.status(404).json({ message: "Donation not found." });
    }

    if (!canEditDonation(req.user, donation)) {
      return res.status(403).json({ message: "Only the donor or an admin can complete this donation." });
    }

    donation.status = "collected";
    await donation.save();

    const populated = await donation.populate(donationPopulate);
    return res.json({ donation: populated });
  })
);
