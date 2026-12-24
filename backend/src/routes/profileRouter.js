const express = require("express");
const profileRouter = express.Router();
const bcrypt = require("bcrypt");

const { authenticateUser } = require("../middlewares/authenticateUser");
const { validateEditUser } = require("../utils/validate");
const uploadProfilePhoto = require("../utils/uploadProfilePhoto");

profileRouter.get("/profile/view", authenticateUser, async (req, res) => {
  try {
    const curUser = req.user;
    res.send(curUser);
  } catch (error) {
    res.status(400).send(error.message);
  }
});

profileRouter.patch(
  "/profile/edit",
  authenticateUser,
  express.raw({ type: "multipart/form-data", limit: "11mb" }),
  async (req, res) => {
    try {
      let photo;
      if (req.is("multipart/form-data")) {
        const form = await new Response(req.body, {
          headers: { "Content-Type": req.get("Content-Type") },
        }).formData();
        req.body = JSON.parse(form.get("profile"));
        photo = form.get("photo");
      }
      const isAllowed = validateEditUser(req);
      if (!isAllowed) {
        throw new Error("Invalid Edit request");
      }
      const curUser = req.user;
      if (!photo && !curUser.photoUrl) {
        throw new Error("Upload a profile photo to continue.");
      }
      Object.keys(req.body).forEach((key) => (curUser[key] = req.body[key]));
      if (photo) {
        await curUser.validate();
        curUser.photoUrl = await uploadProfilePhoto(photo);
      }
      await curUser.save();
      res.status(200).json({
        apiResult: curUser,
      });
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  },
);

profileRouter.patch(
  "/profile/reset_password",
  authenticateUser,
  async (req, res) => {
    try {
      const { curPassword, newPassword } = req.body;
      const curUser = req.user;

      if (newPassword === curPassword) {
        throw new Error("New Password must be different from previous one");
      }

      const isCurrentPasswordValid = await curUser.isPasswordSame(curPassword);
      if (!isCurrentPasswordValid) {
        return res.status(401).json({
          message: "Current Password not correct",
        });
      }

      curUser.password = await bcrypt.hash(newPassword, 10);
      curUser.save();

      res.status(200).json({
        message: "Your password was updated successfully",
      });
    } catch (error) {
      res.status(400).send(error.message);
    }
  },
);

module.exports = profileRouter;
