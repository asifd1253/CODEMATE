require("dotenv").config();

const express = require("express");
const app = express();
const cors = require("cors");

const connectDB = require("./config/connectDB.js");
const cookieParser = require("cookie-parser");

require("./utils/cronjob.js"); // Import the cron job file to run the scheduled task

// It is a middleware to run all the time to convert json into JS object
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
const billing = require("./routes/billingRouter");
app.post("/billing/webhook", express.raw({ type: "application/json" }), billing.webhook);
app.use(express.json());
app.use(cookieParser());
app.use("/billing", billing.router);
app.use("/support", require("./routes/supportRouter"));

const authRouter = require("../src/routes/authRouter.js");
const profileRouter = require("../src/routes/profileRouter.js");
const requestRouter = require("../src/routes/requestRouter.js");
const curUserRouter = require("./routes/curUserRouter.js");

app.use("/chat", require("./routes/chatRouter"));
app.use("/", authRouter, profileRouter, requestRouter, curUserRouter);

connectDB()
  .then(() => {
    console.log("Connection successfully established...");
    app.listen(process.env.PORT, () => {
      console.log(`Server is running on port ${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database cannot connected!!!");
  });
