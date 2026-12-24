const jwt = require("jsonwebtoken");
const User = require("../models/user");

const authenticateUser = async (req, res, next) => {
  try {
    const { loginToken } = req.cookies;
    if (!loginToken) {
      return res
        .status(401)
        .json({ message: "Cookies expired login again..." });
    }
    const decodedValue = jwt.verify(loginToken, process.env.JWT_SECRET);

    const { _id } = decodedValue;

    const user = await User.findById({ _id });
    if (!user) {
      throw new Error("User not found!");
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(400).send(error.message);
  }
};

const requireProfilePhoto = (req, res, next) => {
  if (!req.user.photoUrl) {
    return res.status(403).json({ message: "Upload a profile photo to continue." });
  }
  next();
};

module.exports = { authenticateUser, requireProfilePhoto };
