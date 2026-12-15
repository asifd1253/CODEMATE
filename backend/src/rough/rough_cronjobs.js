const cron = require("node-cron");

const { subWeeks, startOfWeek } = require("date-fns");

const { toZonedTime, fromZonedTime } = require("date-fns-tz");

const Connect = require("../models/Connect.js");
const { run, escapeHtml } = require("../utils/ses_sendemail.js");

const TIME_ZONE = "Asia/Kolkata";

const sendWeeklyPendingRequestEmails = async () => {
  try {
    console.log("Starting weekly pending connection request email job...");

    // 1. Calculate the previous week's date range in Indian time
    const currentIndiaTime = toZonedTime(new Date(), TIME_ZONE);

    // Monday 12:00 AM of the current week
    const currentWeekStart = startOfWeek(currentIndiaTime, {
      weekStartsOn: 1,
    });

    // Monday 12:00 AM of the previous week
    const previousWeekStart = subWeeks(currentWeekStart, 1);

    // Convert Indian local dates into UTC dates
    const startDate = fromZonedTime(previousWeekStart, TIME_ZONE);

    const endDate = fromZonedTime(currentWeekStart, TIME_ZONE);

    console.log("Previous week starts:", startDate);
    console.log("Previous week ends:", endDate);

    // 2. Find pending requests created during the previous week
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
      console.log("No pending connection requests found for last week.");
      return;
    }

    // 3. Group requests by recipient email
    const recipientMap = new Map();

    for (const request of pendingRequests) {
      if (!request.fromUserId || !request.toUserId) {
        continue;
      }

      const recipientEmail = request.toUserId.emailId?.trim().toLowerCase();

      if (!recipientEmail) {
        continue;
      }

      const senderName =
        [request.fromUserId.firstName, request.fromUserId.lastName]
          .filter(Boolean)
          .join(" ") || "A developer";

      if (!recipientMap.has(recipientEmail)) {
        recipientMap.set(recipientEmail, {
          recipientName: request.toUserId.firstName || "Developer",
          senderNames: new Set(),
        });
      }

      recipientMap.get(recipientEmail).senderNames.add(senderName);
    }

    // 4. Send one weekly summary email to each recipient
    for (const [toEmailId, recipientData] of recipientMap) {
      const senderNames = [...recipientData.senderNames];

      const senderListHtml = senderNames
        .map((name) => `<li>${escapeHtml(name)}</li>`)
        .join("");

      const senderListText = senderNames.map((name) => `- ${name}`).join("\n");

      const requestCount = senderNames.length;

      const subject = `Your Weekly Connection Request Summary | CODEMATE`;

      const htmlBody = `
        <h2 style="color: #1e293b;">
          Hello ${escapeHtml(recipientData.recipientName)}!
        </h2>

        <p style="color: #475569; line-height: 1.7;">
          Here is your weekly connection request summary.
          You have <strong>${requestCount}</strong>
          pending connection request(s) from last week.
        </p>

        <h3 style="color: #1e293b;">
          Developers interested in connecting with you:
        </h3>

        <ul style="
          color: #475569;
          line-height: 2;
        ">
          ${senderListHtml}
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
Hello ${recipientData.recipientName},

Here is your weekly CODEMATE connection request summary.

You have ${requestCount} pending connection request(s) from last week.

Developers interested in connecting with you:

${senderListText}

Log in to CODEMATE to review your pending requests.

Have a productive week!
Team CODEMATE
      `;

      try {
        console.log(`Sending weekly summary to: ${toEmailId}`);

        const response = await run(toEmailId, {
          subject,
          htmlBody,
          textBody,
        });

        console.log(
          `Weekly summary sent to ${toEmailId}. Message ID:`,
          response.MessageId,
        );
      } catch (emailError) {
        console.error(
          `Failed to send weekly summary to ${toEmailId}:`,
          emailError.message,
        );
      }
    }

    console.log("Weekly pending request email job completed.");
  } catch (error) {
    console.error("Error occurred during weekly cron job execution:", error);
  }
};

// Run every Monday at 7:00 AM Indian time
cron.schedule("0 7 * * 1", sendWeeklyPendingRequestEmails, {
  timezone: TIME_ZONE,
});

console.log("CODEMATE weekly email cron job scheduled.");
