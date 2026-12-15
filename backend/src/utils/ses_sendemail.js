const { SendEmailCommand } = require("@aws-sdk/client-ses");
const { sesClient } = require("./sesClient.js");

const createSendEmailCommand = (
  toEmailId,
  { subject, htmlBody, textBody } = {},
) => {
  const fromEmailId = process.env.SES_FROM_EMAIL;

  return new SendEmailCommand({
    Destination: {
      /* required */
      CcAddresses: [
        /* more items */
      ],
      ToAddresses: [
        toAddress,
        /* more To-email addresses */
      ],
    },
    Message: {
      /* required */
      Body: {
        /* required */
        Html: {
          Charset: "UTF-8",
          Data: `<!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>New Connection Request</title>
          </head>

          <body style="
            margin: 0;
            padding: 30px 15px;
            background-color: #f3f4f6;
            font-family: Arial, sans-serif;
          ">

            <div style="
              max-width: 550px;
              margin: auto;
              background-color: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              border: 1px solid #e5e7eb;
            ">

              <div style="
                background-color: #1e293b;
                padding: 25px;
                text-align: center;
              ">
                <h1 style="
                  color: #ffffff;
                  margin: 0;
                  font-size: 28px;
                  letter-spacing: 2px;
                ">
                  CODEMATE
                </h1>

                <p style="
                  color: #cbd5e1;
                  margin: 8px 0 0;
                  font-size: 14px;
                ">
                  Connect. Collaborate. Grow.
                </p>
              </div>

              <div style="padding: 35px 30px;">

                <h2 style="
                  color: #1e293b;
                  font-size: 22px;
                  margin-top: 0;
                ">
                  You have a new connection request!
                </h2>

                <p style="
                  color: #475569;
                  font-size: 15px;
                  line-height: 1.7;
                ">
                  Hello,
                </p>

                <p style="
                  color: #475569;
                  font-size: 15px;
                  line-height: 1.7;
                ">
                  Great news! Someone is interested in connecting
                  with you on <strong>CODEMATE</strong>.
                </p>

                <div style="
                  background-color: #f1f5f9;
                  border-left: 4px solid #2563eb;
                  padding: 18px;
                  margin: 25px 0;
                  border-radius: 5px;
                ">
                  <p style="
                    color: #334155;
                    font-size: 15px;
                    margin: 0;
                    line-height: 1.6;
                  ">
                    Expand your professional network, share ideas,
                    and discover new opportunities with fellow developers.
                  </p>
                </div>

                <p style="
                  color: #475569;
                  font-size: 14px;
                  line-height: 1.6;
                ">
                  Log in to your CODEMATE account to explore
                  your connection requests.
                </p>

                <p style="
                  color: #475569;
                  font-size: 14px;
                  margin-top: 30px;
                ">
                  Happy Networking!<br>
                  <strong>Team CODEMATE</strong>
                </p>

              </div>

              <div style="
                background-color: #f8fafc;
                padding: 18px;
                text-align: center;
                border-top: 1px solid #e5e7eb;
              ">
                <p style="
                  color: #64748b;
                  font-size: 12px;
                  margin: 0;
                ">
                  © 2026 CODEMATE. All rights reserved.
                </p>

                <p style="
                  color: #94a3b8;
                  font-size: 11px;
                  margin-bottom: 0;
                ">
                  This is an automated notification.
                  Please do not reply to this email.
                </p>
              </div>

            </div>
          </body>
          </html>
          `,
        },
        Text: {
          Charset: "UTF-8",
          Data: `
                CODEMATE - New Connection Request

                Hello,

                Great news! Someone is interested in connecting with you on CODEMATE.

                Expand your professional network, share ideas, and discover new opportunities with fellow developers.

                Log in to your CODEMATE account to explore your connection requests.

                Happy Networking!
                Team CODEMATE

                This is an automated notification.
          `,
        },
      },
      Subject: {
        Charset: "UTF-8",
        Data: "New Connection Request | CODEMATE",
      },
    },
    Source: fromAddress,
    ReplyToAddresses: [
      /* more items */
    ],
  });
};
const run = async (toEmailId, emailContent = {}) => {
  try {
    const sendEmailCommand = createSendEmailCommand(toEmailId, emailContent);

    const response = await sesClient.send(sendEmailCommand);

    console.log("Email sent successfully!");
    console.log("Message ID:", response.MessageId);

    return response;
  } catch (error) {
    console.error("SES Email Error:", error);
    throw error;
  }
};

module.exports = { run };
