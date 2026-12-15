const cron = require("node-cron");
const { startOfWeek, subWeeks } = require("date-fns");
const { toZonedTime, fromZonedTime } = require("date-fns-tz");
const Connect = require("../models/Connect");
const {run} = require("./ses_sendemail.js");

const TIME_ZONE = "Asia/Kolkata";

const sendWeeklyPendingRequestEmails = async () => {
  try {
    const currentIndiaTime = toZonedTime(new Date(), TIME_ZONE);
    const currentWeekStart = startOfWeek(currentIndiaTime, { weekStartsOn: 1 });
    const previousWeekStart = subWeeks(currentWeekStart, 1);

    const startDate = fromZonedTime(previousWeekStart, TIME_ZONE);
    const endDate = fromZonedTime(currentWeekStart, TIME_ZONE);

    const pendingRequests = await Connect.find({
      status: "interested",
      createdAt: {
        $gte: startDate,
        $lt: endDate,
      },
    })
      .populate("fromUserId", "firstName lastName")
      .populate("toUserId", "firstName lastName emailId");

    if (pendingRequests.length === 0) {
      return;
    }

    const recipientDetailsMap = new Map();

    for (const curReq of pendingRequests) {
      const recipientEmail = curReq.toUserId.emailId?.trim().toLowerCase();
      const senderName = curReq.fromUserId.firstName || "A code-mate Developer";

      if (!recipientDetailsMap.has(recipientEmail)) {
        recipientDetailsMap.set(recipientEmail, {
          recipientName: curReq.toUserId.firstName,
          sender_names: new Set(),
        });
      }
      recipientDetailsMap.get(recipientEmail).sender_names.add(senderName);
    }

    for (const [toEmailId, details] of recipientDetailsMap) {
      const sender_names = [...details.sender_names];

      const sender_namesListHtml = sender_names
        .map((name) => {
          return `<li>${name}</li>`;
        })
        .join(" ");
      const sender_namesListText = sender_names
        .map((name) => {
          return `-${name}`;
        })
        .join("\n");
      const connectionReqCount = sender_names.length;

      const subject_of_email =
        "You have " +
        connectionReqCount +
        " new connection request(s) on CODEMATE";

      const htmlBody = `
                <h2 style="color: #1e293b;">
                  Hello ${details.recipientName}!
                </h2>
        
                <p style="color: #475569; line-height: 1.7;">
                  Here is your weekly connection request summary.
                  You have <strong>${connectionReqCount}</strong>
                  pending connection request(s) from last week.
                </p>
        
                <h3 style="color: #1e293b;">
                  Developers interested in connecting with you:
                </h3>
        
                <ul style="
                  color: #475569;
                  line-height: 2;
                ">
                  ${sender_namesListHtml}
                </ul>
        
                <p style="color: #475569; line-height: 1.7;">
                  Log in to your CODEMATE account to review your pending
                  connection requests and grow your professional network.
                </p>
        
                <p style="color: #475569;">
                  Have a productive week!<br />
                  <strong>Team CODEMATE</strong>
                </p>
              `;

      const textBody = `
        Hello ${details.recipientName},
        
        Here is your weekly CODEMATE connection request summary.
        
        You have ${connectionReqCount} pending connection request(s) from last week.
        
        Developers interested in connecting with you:
        
        ${sender_namesListText}
        
        Log in to CODEMATE to review your pending requests.
        
        Have a productive week!
        Team CODEMATE
              `;

      try {
        const reponse = await run(toEmailId, {
          subject: subject_of_email,
          htmlBody,
          textBody,
        });

        console.log(`Weekly summary sent to ${toEmailId}.`);
      } catch (error) {
        console.error(
          `Failed to send weekly summary to ${toEmailId}:`,
          emailError.message,
        );
      }
    }
  } catch (error) {
    console.error(
      "Error occurred during weekly pending connection request email cron job exectuion: ",
      error,
    );
  }
};

cron.schedule("0 7 * * 1", sendWeeklyPendingRequestEmails, {
  timezone: TIME_ZONE,
});
