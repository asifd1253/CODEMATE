const express = require("express");
const { isObjectIdOrHexString: validId } = require("mongoose");
const {
  authenticateUser,
  requireProfilePhoto,
} = require("../middlewares/authenticateUser");
const Connect = require("../models/Connect");
const Message = require("../models/Message");
const User = require("../models/user");
const { subscribe, notify, emit } = require("../utils/chatEvents");
const { signalCall, iceServers } = require("../utils/chatCalls");

const router = express.Router();
const limit = 8 * 1024 * 1024;
const pageSize = 40;
const publicFields = "_id sender recipient text file createdAt read clientId";

router.use(authenticateUser, requireProfilePhoto, (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (req.method === "POST" && req.get("X-CodeMate-Chat") !== "1") {
    return res.sendStatus(403);
  }
  next();
});

router.get("/events", subscribe);
router.get("/ice", iceServers);

router.get("/", async (req, res) => {
  const me = req.user._id;
  const links = await Connect.find({
    status: "accepted",
    $or: [{ fromUserId: me }, { toUserId: me }],
  })
    .select("fromUserId toUserId")
    .lean();
  const ids = links.map((link) =>
    link.fromUserId.equals(me) ? link.toUserId : link.fromUserId,
  );
  if (!ids.length) return res.json([]);

  const [people, previews] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("firstName lastName photoUrl"),
    Message.aggregate([
      {
        $match: {
          $or: [
            { sender: me, recipient: { $in: ids } },
            { recipient: me, sender: { $in: ids } },
          ],
        },
      },
      {
        $project: {
          peer: { $cond: [{ $eq: ["$sender", me] }, "$recipient", "$sender"] },
          unread: {
            $and: [{ $eq: ["$recipient", me] }, { $eq: ["$read", false] }],
          },
          preview: {
            $cond: [
              "$file.voiceType",
              "Voice message",
              { $substrCP: [{ $ifNull: ["$file.name", "$text"] }, 0, 100] },
            ],
          },
          createdAt: 1,
        },
      },
      { $sort: { _id: -1 } },
      {
        $group: {
          _id: "$peer",
          last: { $first: "$_id" },
          preview: { $first: "$preview" },
          time: { $first: "$createdAt" },
          unread: { $sum: { $cond: ["$unread", 1, 0] } },
        },
      },
    ]),
  ]);
  const byId = new Map(previews.map((row) => [String(row._id), row]));
  res.json(
    people
      .map((person) => ({
        ...person.toJSON(),
        ...byId.get(String(person._id)),
      }))
      .sort((a, b) => (b.time ?? 0) - (a.time ?? 0)),
  );
});

router.use("/:peer", async (req, res, next) => {
  const me = req.user._id;
  const peer = req.params.peer;
  if (!validId(peer) || me.equals(peer)) return res.sendStatus(403);
  const accepted = await Connect.exists({
    status: "accepted",
    $or: [
      { fromUserId: me, toUserId: peer },
      { fromUserId: peer, toUserId: me },
    ],
  });
  if (!accepted) return res.sendStatus(403);
  req.conversation = {
    $or: [
      { sender: me, recipient: peer },
      { sender: peer, recipient: me },
    ],
  };
  next();
});

router.post("/:peer/activity", (req, res) => {
  const state = req.body?.state;
  if (!["typing", "recording", "idle"].includes(state))
    return res.sendStatus(400);
  emit(req.params.peer, "activity", { from: req.user._id, state });
  res.sendStatus(204);
});

router.post("/:peer/call", signalCall);

router.get("/:peer", async (req, res) => {
  const { before } = req.query;
  if (before !== undefined && !validId(before)) return res.sendStatus(400);
  const filter = { ...req.conversation };
  if (before) filter._id = { $lt: before };
  const rows = await Message.find(filter)
    .select(publicFields)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .lean();
  res.json({
    messages: rows.slice(0, pageSize).reverse(),
    more: rows.length > pageSize,
  });
});

router.post("/:peer/read", async (req, res) => {
  const through = req.body?.through;
  if (!validId(through)) return res.sendStatus(400);
  const result = await Message.updateMany(
    {
      sender: req.params.peer,
      recipient: req.user._id,
      read: false,
      _id: { $lte: through },
    },
    { $set: { read: true } },
  );
  if (result.modifiedCount) {
    notify(req.user._id);
    emit(req.params.peer, "read", { from: req.user._id, through });
  }
  res.sendStatus(204);
});

router.post(
  "/:peer",
  express.raw({ type: "multipart/form-data", limit: limit + 65536 }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
    let form;
    try {
      form = await new Response(req.body, {
        headers: { "Content-Type": req.get("Content-Type") },
      }).formData();
    } catch {
      return res.sendStatus(400);
    }
    const raw = form.get("text") ?? "";
    const clientId = form.get("clientId");
    const attachments = form.getAll("file");
    const file = attachments[0];
    if (
      typeof raw !== "string" ||
      raw.length > 4000 ||
      typeof clientId !== "string" ||
      !/^[a-zA-Z0-9_-]{8,80}$/.test(clientId) ||
      attachments.length > 1 ||
      (attachments.length && (!file?.size || !file.name)) ||
      (!raw.trim() && !file)
    ) {
      return res.sendStatus(400);
    }
    if (file?.size > limit) return res.sendStatus(413);
    const identity = {
      sender: req.user._id,
      recipient: req.params.peer,
      clientId,
    };
    const data = { ...identity, text: raw.trim() };
    if (file) {
      data.file = {
        name: file.name
          .replace(/[\x00-\x1f\x7f/\\:\u202a-\u202e\u2066-\u2069]/g, "_")
          .slice(0, 180),
        size: file.size,
      };
      data.contents = Buffer.from(await file.arrayBuffer());
      if (form.get("voice") === "1") {
        const type = file.type.split(";")[0];
        if (!["audio/webm", "audio/mp4", "audio/ogg"].includes(type))
          return res.sendStatus(400);
        data.file.voiceType = type;
      }
    }
    try {
      await Message.create(data);
    } catch (error) {
      // A retry after a lost response must return the original message.
      if (error.code !== 11000) throw error;
    }
    const saved = await Message.findOne(identity).select(publicFields).lean();
    emit(identity.recipient, "activity", {
      from: identity.sender,
      state: "idle",
    });
    notify(identity.sender, identity.recipient);
    res.status(201).json(saved);
  },
);

router.get("/:peer/files/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.sendStatus(404);
  const message = await Message.findOne({
    ...req.conversation,
    _id: req.params.id,
  }).select("+contents");
  if (!message?.contents) return res.sendStatus(404);
  res.attachment(message.file.name);
  res.set({
    "Content-Type": "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox",
  });
  res.send(Buffer.from(message.contents));
});

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 413) return res.sendStatus(413);
  res.status(500).json({ message: "Chat is temporarily unavailable." });
});

module.exports = router;
