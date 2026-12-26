const express = require("express");
const curUserRouter = express.Router();
const bcrypt = require("bcrypt");

const { authenticateUser, requireProfilePhoto } = require("../middlewares/authenticateUser.js");
const Connect = require("../models/Connect");
const Message = require("../models/Message");
const Membership = require("../models/Membership");
const { hasPremium, terminal, refresh, slot } = require("../utils/membership");
const User = require("../models/user");

const OTHERS_USER_SAFE_DATA =
  "firstName lastName age skills photoUrl gender about";

curUserRouter.get(
  "/user/requests/received",
  authenticateUser,
  requireProfilePhoto,
  async (req, res) => {
    try {
      const curUser = req.user;

      const totalRequests = await Connect.find({
        toUserId: curUser._id,
        status: "interested",
      }).populate("fromUserId", OTHERS_USER_SAFE_DATA);

      res.status(200).json({
        message: "These are the total requests",
        apiResult: totalRequests,
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
);

curUserRouter.get("/user/network", authenticateUser, requireProfilePhoto, async (req, res) => {
  try {
    const curUser = req.user;

    const totalNetwork = await Connect.find({
      status: "accepted",
      $or: [{ fromUserId: curUser._id }, { toUserId: curUser._id }],
    })
      .populate("fromUserId", OTHERS_USER_SAFE_DATA)
      .populate("toUserId", OTHERS_USER_SAFE_DATA);

    const filteredNetwork = totalNetwork.map((document) => {
      // if i am in the fromUserId then return toUserId person
      if (document.fromUserId._id.equals(curUser._id)) {
        return document.toUserId;
      } else {
        // if i am in the toUserId then return fromUserId person
        return document.fromUserId;
      }
    });

    res.json({
      message: `This is your Network ${curUser.firstName}`,
      apiResult: filteredNetwork,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

curUserRouter.get("/user/feed", authenticateUser, requireProfilePhoto, async (req, res) => {
  try {
    const curUser = req.user;

    const page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.skill !== undefined) {
      const skill = req.query.skill;
      if (typeof skill !== "string" || !skill.trim() || skill.length > 60) {
        return res.status(400).json({ message: "Choose a skill up to 60 characters." });
      }
      if (!await hasPremium(curUser._id)) {
        return res.status(403).json({ message: "Premium is required for skill filters." });
      }
      filter.skills = skill.trim();
    }
    limit = limit > 10 ? 10 : limit;

    const totalConnects = await Connect.find({
      $or: [{ fromUserId: curUser._id }, { toUserId: curUser._id }],
    }).select("fromUserId toUserId");

    const hideInFeed = new Set();

    totalConnects.forEach((connection) => {
      hideInFeed.add(connection.fromUserId.toString());
      hideInFeed.add(connection.toUserId.toString());
    });

    // if no connections are there then self should not be in feeds
    hideInFeed.add(curUser._id.toString());

    const feedUsers = await User.find({
      ...filter,
      photoUrl: User.photoFilter,
      _id: {
        $nin: [...hideInFeed],
      },
    })
      .collation({ locale: "en", strength: 2 })
      .select(OTHERS_USER_SAFE_DATA)
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      message: `This is your ${feedUsers.length} feed user`,
      apiResult: feedUsers,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

curUserRouter.delete("/user/delete", authenticateUser, async (req, res) => {
  try {
    const userId = req.user._id;
    const { password } = req.body;

    // Check if password is provided
    if (!password) {
      return res.status(400).json({
        message: "Current password is required.",
      });
    }

    // Find the user
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Incorrect password.",
      });
    }

    const pendingCheckout = await Membership.findOne({ _id: slot(userId), status: "created" });
    if (pendingCheckout) await refresh(pendingCheckout);
    const openBilling = await Membership.exists({
      _id: { $in: [slot(userId), "live:" + userId] }, status: { $nin: terminal },
      $or: [
        { status: { $ne: "creating" } },
        { status: "creating", reservedUntil: { $gt: new Date() } },
      ],
    });
    if (openBilling) return res.status(409).json({
      message: "Open Settings → Premium and stop renewal before deleting your account. Unfinished checkouts expire after 24 hours.",
    });

    // Delete all connections involving this user
    await Connect.deleteMany({
      $or: [{ fromUserId: userId }, { toUserId: userId }],
    });

    await Message.deleteMany({ $or: [{ sender: userId }, { recipient: userId }] });

    // Delete the user
    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Clear login cookie
    res.clearCookie("loginToken");

    return res.status(200).json({
      message: "Account deleted successfully.",
    });
  } catch (error) {
    console.error("Delete account error:", error);

    return res.status(500).json({
      message: "Error deleting account.",
    });
  }
});

module.exports = curUserRouter;
