const express = require("express");
const {
  authenticateUser,
  requireProfilePhoto,
} = require("../middlewares/authenticateUser");
const User = require("../models/user");
const Membership = require("../models/Membership");
const {
  config,
  signed,
  api,
  failure,
  checkPlan,
} = require("../utils/razorpay");
const {
  slot,
  terminal,
  applyState,
  refresh,
  summary,
  hasPremium,
} = require("../utils/membership");

const router = express.Router();
function validSubscription(id) {
  return typeof id === "string" && /^sub_[a-zA-Z0-9]+$/.test(id);
}

// Mounted before express.json so the signature covers the untouched request bytes.
async function webhook(req, res) {
  const { webhook: secret, mode } = config();
  if (
    !Buffer.isBuffer(req.body) ||
    !signed(req.body, req.get("X-Razorpay-Signature"), secret)
  )
    return res.sendStatus(400);
  let event;
  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.sendStatus(400);
  }
  const id = event?.payload?.subscription?.entity?.id;
  if (!validSubscription(id)) return res.sendStatus(204);
  try {
    const row = await Membership.findOne({ subscription: id });
    // Refetch authoritative state for retries and out-of-order deliveries.
    if (row && row._id === mode + ":" + row.user) await refresh(row);
    return res.sendStatus(204);
  } catch {
    return res.sendStatus(503);
  }
}

router.get("/plan", (req, res) => {
  const { business, mode, enabled, published, amount, cycles } = config();
  res.json({ business, mode, enabled, published, amount, cycles });
});

router.use(authenticateUser, (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (req.method === "POST" && req.get("X-CodeMate-Billing") !== "1")
    return res.sendStatus(403);
  next();
});

async function current(user) {
  const row = await Membership.findById(slot(user));
  if (row?.status === "creating" && row.reservedUntil <= new Date()) {
    await Membership.deleteOne({
      _id: row._id,
      status: "creating",
      reservedUntil: row.reservedUntil,
    });
    return Membership.findById(slot(user));
  }
  return row;
}

router.get("/access", async (req, res) => {
  res.json({ premium: await hasPremium(req.user._id) });
});

router.get("/status", async (req, res) => {
  const row = await current(req.user._id);
  try {
    res.json(summary(await refresh(row)));
  } catch {
    res.json({ ...summary(row), stale: true });
  }
});

router.post("/subscribe", requireProfilePhoto, async (req, res) => {
  const { enabled, plan, key, cycles } = config();
  if (!enabled) throw failure(503, "Checkout is currently unavailable.");
  if (req.body?.consent !== true)
    throw failure(400, "Confirm the billing terms to continue.");
  const user = req.user._id;
  let row = await refresh(await current(user));
  if (!summary(row).canSubscribe)
    throw failure(
      409,
      "Check your existing membership before starting another subscription.",
    );
  await checkPlan();
  if (row?.status === "created") {
    if (row.plan !== plan)
      throw failure(
        409,
        "An earlier checkout is still pending. Please contact support.",
      );
  } else {
    const reservedUntil = new Date(Date.now() + 60000);
    const values = {
      user,
      status: "creating",
      plan,
      reservedUntil,
      acknowledgedAt: new Date(),
    };
    if (row) {
      row = await Membership.findOneAndUpdate(
        { _id: row._id, __v: row.__v, status: { $in: terminal } },
        {
          $set: values,
          $unset: { subscription: 1, paidUntil: 1 },
          $inc: { __v: 1 },
        },
        { new: true },
      );
      if (!row) throw failure(409, "Checkout is already in progress.");
    } else {
      row = await Membership.create({ _id: slot(user), ...values });
    }
    try {
      if (!(await User.exists({ _id: user })))
        throw failure(401, "Sign in again.");
      const remote = await api("subscriptions", {
        plan_id: plan,
        total_count: cycles,
        quantity: 1,
        customer_notify: false,
        expire_by: Math.floor(Date.now() / 1000) + 86400,
      });
      if (!validSubscription(remote.id) || remote.status !== "created")
        throw failure(502, "Checkout could not be created.");
      row.subscription = remote.id;
      await applyState(row, remote);
    } catch (error) {
      await Membership.deleteOne({
        _id: slot(user),
        status: "creating",
        reservedUntil,
      });
      throw error;
    }
  }
  res.json({ key, subscription: row.subscription });
});

router.post("/verify", async (req, res) => {
  const row = await current(req.user._id);
  const {
    razorpay_payment_id: payment,
    razorpay_subscription_id: id,
    razorpay_signature: signature,
  } = req.body || {};
  if (
    !row?.subscription ||
    row.subscription !== id ||
    typeof payment !== "string" ||
    !/^pay_[a-zA-Z0-9]+$/.test(payment) ||
    !signed(payment + "|" + row.subscription, signature, config().secret)
  ) {
    throw failure(
      400,
      "Payment could not be verified. Refresh your membership before retrying.",
    );
  }
  res.json(summary(await refresh(row)));
});

router.post("/cancel", async (req, res) => {
  const row = await refresh(await current(req.user._id));
  if (
    !row?.subscription ||
    row.subscription !== req.body?.reference ||
    !summary(row).canCancel
  ) {
    throw failure(409, "Refresh membership to check the current subscription.");
  }
  // Stop the mandate now and keep the already confirmed paid interval locally.
  const remote = await api("subscriptions/" + row.subscription + "/cancel", {
    cancel_at_cycle_end: false,
  });
  if (remote.status !== "cancelled")
    throw failure(
      502,
      "Cancellation is not confirmed. Refresh your membership.",
    );
  res.json(summary(await applyState(row, remote)));
});

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000 || error.name === "VersionError") {
    return res.status(409).json({
      message: "Membership changed. Refresh to see the latest status.",
    });
  }
  const status = error.status || 503;
  res.status(status).json({
    message: error.status
      ? error.message
      : "Billing is temporarily unavailable. Try refreshing your membership.",
  });
});

module.exports = { router, webhook };
