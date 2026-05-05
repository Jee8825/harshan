import mongoose from "mongoose";

const foodRequestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    servingsNeeded: {
      type: Number,
      required: true,
      min: 1
    },
    urgency: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    pickupPreference: {
      type: String,
      default: "Can pick up locally",
      trim: true
    },
    contactName: {
      type: String,
      required: true,
      trim: true
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ["open", "matched", "fulfilled", "cancelled"],
      default: "open"
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Donation",
      default: null
    }
  },
  { timestamps: true }
);

foodRequestSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

export const FoodRequest = mongoose.model("FoodRequest", foodRequestSchema);
