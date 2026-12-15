const { SendEmailCommand } = require("@aws-sdk/client-ses");
const { sesClient } = require("../utils/sesClient.js");

const createSendEmailCommand = (
  toAddress,
  { subject = "New Connection Request | CODEMATE", htmlBody, textBody } = {},
) => {
  const fromAddress = process.env.SES_FROM_EMAIL;

  if (!toAddress || !fromAddress) {
    throw new Error("Sender or recipient email address is missing");
  }

  const safeSubject = escapeHtml(subject);

  const finalHtmlBody =
    htmlBody ||
    `
      <h1>Welcome to CODEMATE!</h1>
      <p>You have a new connection request.</p>
      <p>Log in to CODEMATE to explore your connections.</p>
    `;

  const finalTextBody =
    textBody ||
    "You have a new connection request on CODEMATE. Log in to explore your connections.";

  return new SendEmailCommand({
    Source: fromAddress,

    Destination: {
      ToAddresses: [toAddress],
    },

    Message: {
      Subject: {
        Charset: "UTF-8",
        Data: subject,
      },

      Body: {
        Html: {
          Charset: "UTF-8",
          Data: `
            <!DOCTYPE html>
            <html>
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
                    ">CODEMATE</h1>

                    <p style="color: #cbd5e1;">
                      Connect. Collaborate. Grow.
                    </p>
                  </div>

                  <div style="padding: 30px;">
                    ${finalHtmlBody}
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
                    ">
                      This is an automated notification.
                    </p>
                  </div>
                </div>
              </body>
            </html>
          `,
        },

        Text: {
          Charset: "UTF-8",
          Data: finalTextBody,
        },
      },
    },
  });
};

const run = async (toAddress, emailContent = {}) => {
  try {
    const command = createSendEmailCommand(toAddress, emailContent);

    const response = await sesClient.send(command);

    console.log("Email sent successfully!");
    console.log("Recipient:", toAddress);
    console.log("Message ID:", response.MessageId);

    return response;
  } catch (error) {
    console.error("SES Email Error:", {
      name: error.name,
      message: error.message,
      recipient: toAddress,
    });

    throw error;
  }
};

module.exports = { run, escapeHtml };
