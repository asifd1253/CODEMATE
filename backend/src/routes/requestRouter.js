const express = require("express");
const requestRouter = express.Router();

const { authenticateUser, requireProfilePhoto } = require("../middlewares/authenticateUser.js");
const Connect = require("../models/Connect");
const User = require("../models/user");

const { run } = require("../utils/ses_sendemail.js");

requestRouter.post(
  "/request/send/:status/:toUserId",
  authenticateUser,
  requireProfilePhoto,
  async (req, res) => {
    try {
      const curUser = req.user;

      const fromUserId = curUser._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      if (!["ignore", "interested"].includes(status)) {
        return res.status(400).json({
          message: "Bad status sended",
        });
      }

      if (!(await User.findById(toUserId))) {
        return res.status(400).json({
          message: "User not present in database",
        });
      }

      const existingConnection = await Connect.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });

      if (existingConnection) {
        return res.status(400).json({
          message: "Connect Request already present",
        });
      }

      const newConnection = new Connect({
        fromUserId,
        toUserId,
        status,
      });

      const savedConnection = await newConnection.save();

      // 6. Send email only for interested status
      let emailStatus = "not_sent";

      if (status === "interested") {
        try {
          const emailResult = await run(toUserId.emailId);

          emailStatus = "sent";

          console.log("Email result:", emailResult.MessageId);
        } catch (emailError) {
          emailStatus = "failed";

          console.error(
            "Connection saved, but email could not be sent:",
            emailError,
          );
        }
      }

      // 7. Send response
      return res.status(201).json({
        message: "Connection request created successfully",
        apiResult: savedConnection,
        emailStatus,
      });
    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  },
);

requestRouter.post(
  "/request/review/:status/:requestId",
  authenticateUser,
  requireProfilePhoto,
  async (req, res) => {
    try {
      const curUser = req.user;

      const isStatusAllowed = ["accepted", "rejected"].includes(
        req.params.status,
      );
      if (!isStatusAllowed) {
        return res
          .status(400)
          .json({ message: "Staus invalid please give appropriate status" });
      }

      const connectRequest = await Connect.findOne({
        toUserId: curUser._id,
        _id: req.params.requestId,
        status: "interested",
      });

      if (!connectRequest) {
        return res
          .status(404)
          .json({ message: "Connection not found please try again" });
      }

      connectRequest.status = req.params.status;

      const resultData = await connectRequest.save();
      if (req.params.status === "accepted") {
        require("../utils/chatEvents").notify(resultData.fromUserId, resultData.toUserId);
      }

      res.status(200).json({
        message: "Request Accepted check the request document",
        apiResult: resultData,
      });
    } catch (error) {
      res.status(400).json({
        error: error.message,
      });
    }
  },
);

module.exports = requestRouter;
