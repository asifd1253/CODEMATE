const express = require("express");
const mongoose = require("mongoose");

const requestRouter = express.Router();

const { authenticateUser } = require("../middlewares/authenticateUser.js");
const Connect = require("../models/Connect.js");
const User = require("../models/user.js");

const { run, escapeHtml } = require("../utils/ses_sendemail.js");

// Send connection request
requestRouter.post(
  "/request/send/:status/:toUserId",
  authenticateUser,
  async (req, res) => {
    try {
      const curUser = req.user;

      const fromUserId = curUser._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      // 1. Validate status
      if (!["ignore", "interested"].includes(status)) {
        return res.status(400).json({
          message: "Invalid connection request status",
        });
      }

      // 2. Validate MongoDB ObjectId
      if (!mongoose.isValidObjectId(toUserId)) {
        return res.status(400).json({
          message: "Invalid user ID",
        });
      }

      // 3. Prevent self-connection
      if (fromUserId.toString() === toUserId) {
        return res.status(400).json({
          message: "You cannot send a connection request to yourself",
        });
      }

      // 4. Find target user
      const targetUser = await User.findById(toUserId);

      if (!targetUser) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      // 5. Check existing connection in either direction
      const existingConnection = await Connect.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });

      if (existingConnection) {
        return res.status(400).json({
          message: "Connection request already exists",
        });
      }

      // 6. Save connection request
      const newConnection = new Connect({
        fromUserId,
        toUserId,
        status,
      });

      const savedConnection = await newConnection.save();

      // 7. Send email only for interested status
      let emailStatus = "not_sent";

      if (status === "interested") {
        try {
          if (!targetUser.emailId) {
            throw new Error("Target user does not have an email address");
          }

          const senderName = [curUser.firstName, curUser.lastName]
            .filter(Boolean)
            .join(" ");

          const safeSenderName = escapeHtml(senderName || "A developer");

          const emailResult = await run(targetUser.emailId, {
            subject: "New Connection Request | CODEMATE",

            htmlBody: `
              <h2 style="color: #1e293b;">
                You have a new connection request!
              </h2>

              <p style="color: #475569; line-height: 1.7;">
                Hello ${escapeHtml(targetUser.firstName || "Developer")},
              </p>

              <p style="color: #475569; line-height: 1.7;">
                <strong>${safeSenderName}</strong> is interested
                in connecting with you on CODEMATE.
              </p>

              <p style="color: #475569; line-height: 1.7;">
                Log in to your CODEMATE account to explore
                your connection requests.
              </p>

              <p style="color: #475569;">
                Happy Networking!<br />
                <strong>Team CODEMATE</strong>
              </p>
            `,

            textBody: `
              Hello ${targetUser.firstName || "Developer"},

              ${senderName || "A developer"} is interested in connecting with you on CODEMATE.

              Log in to your CODEMATE account to explore your connection requests.

              Team CODEMATE
            `,
          });

          emailStatus = "sent";

          console.log(
            "Connection notification email sent:",
            emailResult.MessageId,
          );
        } catch (emailError) {
          emailStatus = "failed";

          console.error(
            "Connection saved, but notification email failed:",
            emailError.message,
          );
        }
      }

      // 8. Return response
      return res.status(201).json({
        message: "Connection request created successfully",
        apiResult: savedConnection,
        emailStatus,
      });
    } catch (error) {
      console.error("Connection request error:", error);

      return res.status(500).json({
        message: error.message,
      });
    }
  },
);

// Review connection request
requestRouter.post(
  "/request/review/:status/:requestId",
  authenticateUser,
  async (req, res) => {
    try {
      const curUser = req.user;
      const { status, requestId } = req.params;

      // 1. Validate status
      if (!["accepted", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Invalid review status",
        });
      }

      // 2. Validate request ID
      if (!mongoose.isValidObjectId(requestId)) {
        return res.status(400).json({
          message: "Invalid connection request ID",
        });
      }

      // 3. Find request belonging to current receiver
      const connectRequest = await Connect.findOne({
        toUserId: curUser._id,
        _id: requestId,
        status: "interested",
      });

      if (!connectRequest) {
        return res.status(404).json({
          message: "Connection request not found",
        });
      }

      // 4. Update status
      connectRequest.status = status;

      const resultData = await connectRequest.save();

      return res.status(200).json({
        message: `Connection request ${status} successfully`,
        apiResult: resultData,
      });
    } catch (error) {
      console.error("Connection review error:", error);

      return res.status(500).json({
        message: error.message,
      });
    }
  },
);

module.exports = requestRouter;
