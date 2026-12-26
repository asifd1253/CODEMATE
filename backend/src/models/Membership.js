const mongoose = require("mongoose");

// One checkout slot per user and gateway mode. Test payments never grant live access.
const membership = new mongoose.Schema(
  {
    _id: String,
    user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    subscription: { type: String, unique: true, sparse: true },
    plan: String,
    status: String,
    paidUntil: Date,
    reservedUntil: Date,
    acknowledgedAt: Date,
  },
  { timestamps: true, optimisticConcurrency: true },
);

module.exports = mongoose.model("Membership", membership);
