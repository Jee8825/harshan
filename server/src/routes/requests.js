import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { FoodRequest } from "../models/FoodRequest.js";

export const requestsRouter = express.Router();

const requestPopulate = [
  { path: "requestedBy", select: "name email phone address" },
  { path: "donation", select: "title foodType quantity status" }
];

function canEditRequest(user, request) {
  return user.role === "admin" || request.requestedBy?._id?.toString() === user._id.toString() || request.requestedBy?.toString() === user._id.toString();
}

function requestPayload(body, fallback = {}) {
  return {
    title: body.title ?? fallback.title,
    description: body.description ?? fallback.description,
    servingsNeeded: Number(body.servingsNeeded ?? fallback.servingsNeeded),
    urgency: body.urgency ?? fallback.urgency,
    location: body.location ?? fallback.location,
    pickupPreference: body.pickupPreference ?? fallback.pickupPreference,
    contactName: body.contactName ?? fallback.contactName,
    contactPhone: body.contactPhone ?? fallback.contactPhone,
    status: body.status ?? fallback.status,
    donation: body.donation || fallback.donation || null
  };
}

requestsRouter.get(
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
        { location: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } }
      ];
    }

    if (mine === "true") {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required." });
      }
      filter.requestedBy = req.user._id;
    }

    const requests = await FoodRequest.find(filter).sort({ createdAt: -1 }).populate(requestPopulate);
    return res.json({ requests });
  })
);

requestsRouter.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const required = ["title", "servingsNeeded", "location", "contactName", "contactPhone"];
    const missing = required.filter((field) => !req.body[field]);

    if (missing.length) {
      return res.status(400).json({ message: `Missing required fields: ${missing.join(", ")}` });
    }

    const request = await FoodRequest.create({
      ...requestPayload(req.body),
      requestedBy: req.user._id
    });

    const populated = await request.populate(requestPopulate);
    return res.status(201).json({ request: populated });
  })
);

requestsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const request = await FoodRequest.findById(req.params.id).populate(requestPopulate);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    return res.json({ request });
  })
);

requestsRouter.put(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    if (!canEditRequest(req.user, request)) {
      return res.status(403).json({ message: "You can only edit your own requests." });
    }

    Object.assign(request, requestPayload(req.body, request));

    if (req.user.role !== "admin") {
      request.requestedBy = req.user._id;
    }

    await request.save();
    const populated = await request.populate(requestPopulate);
    return res.json({ request: populated });
  })
);

requestsRouter.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found." });
    }

    if (!canEditRequest(req.user, request)) {
      return res.status(403).json({ message: "You can only delete your own requests." });
    }

    await request.deleteOne();
    return res.json({ message: "Request deleted." });
  })
);
