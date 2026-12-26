const express = require("express");
const mongoose = require("mongoose");
const validator = require("validator");

const router = express.Router();
const Ticket = mongoose.model(
  "SupportTicket",
  new mongoose.Schema({
    email: String,
    category: String,
    message: String,
    createdAt: { type: Date, default: Date.now, expires: 90 * 86400 },
  }),
);
const attempts = new Map();
const minute = 60000;
setInterval(() => {
  for (const [ip, item] of attempts)
    if (item.until < Date.now()) attempts.delete(ip);
}, minute).unref();

router.post("/", async (req, res) => {
  if (!req.is("application/json") || req.get("X-CodeMate-Support") !== "1")
    return res.sendStatus(403);
  const { email, category, message } = req.body || {};
  if (
    typeof email !== "string" ||
    !validator.isEmail(email) ||
    !["Account", "Billing", "Refund", "Privacy", "Other"].includes(category) ||
    typeof message !== "string" ||
    message.trim().length < 10 ||
    message.length > 1500
  ) {
    return res.sendStatus(400);
  }
  let count = attempts.get(req.ip);
  if (!count || count.until <= Date.now()) {
    count = { requests: 0, until: Date.now() + minute };
    attempts.set(req.ip, count);
  }
  if (++count.requests > 5) return res.sendStatus(429);
  try {
    const ticket = await Ticket.create({
      email: email.toLowerCase(),
      category,
      message: message.trim(),
    });
    res.status(201).json({ reference: ticket._id });
  } catch {
    res.sendStatus(503);
  }
});

module.exports = router;
