const { createHmac, timingSafeEqual } = require("node:crypto");
const publicBusiness = require("../config/publicBusiness.json");

const amount = 9900; // INR, in paise
const cycles = 12;

function config() {
  const env = process.env;
  const mode = env.RAZORPAY_MODE === "live" ? "live" : "test";
  const business = {
    name: env.BUSINESS_NAME || publicBusiness.name,
    address: env.BUSINESS_ADDRESS,
    email: env.SUPPORT_EMAIL || publicBusiness.email,
    phone: env.SUPPORT_PHONE || publicBusiness.phone,
    hours: env.SUPPORT_HOURS || publicBusiness.hours,
    website: env.BUSINESS_WEBSITE || publicBusiness.website,
    grievance: env.GRIEVANCE_CONTACT || publicBusiness.grievance,
  };
  const key = env.RAZORPAY_KEY_ID;
  const secret = env.RAZORPAY_KEY_SECRET;
  const webhook = env.RAZORPAY_WEBHOOK_SECRET;
  const plan = env.RAZORPAY_PLAN_ID;
  const configured = Boolean(
    key?.startsWith("rzp_" + mode + "_") &&
    secret &&
    webhook &&
    /^plan_[a-zA-Z0-9]+$/.test(plan),
  );
  const published =
    Object.values(business).every((value) => value?.trim()) &&
    /^https:\/\//.test(business.website) &&
    env.POLICIES_APPROVED === "true";
  const enabled =
    configured &&
    env.RAZORPAY_ENABLED === "true" &&
    (mode === "test" || published);
  return {
    key,
    secret,
    webhook,
    mode,
    plan,
    configured,
    enabled,
    published,
    business,
    amount,
    cycles,
  };
}

function failure(status, message) {
  return Object.assign(new Error(message), { status });
}

function signed(body, signature, secret) {
  if (
    !secret ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  )
    return false;
  return timingSafeEqual(
    createHmac("sha256", secret).update(body).digest(),
    Buffer.from(signature, "hex"),
  );
}

async function api(path, data) {
  const { key, secret, mode } = config();
  if (!key?.startsWith("rzp_" + mode + "_") || !secret)
    throw failure(503, "Billing is unavailable. Contact support.");
  const response = await fetch("https://api.razorpay.com/v1/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      Authorization:
        "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(9000),
    redirect: "error",
  });
  if (!response.ok)
    throw failure(
      502,
      "Razorpay could not complete the request. Refresh your membership before retrying.",
    );
  return response.json();
}

async function checkPlan() {
  const { plan } = config();
  const remote = await api("plans/" + plan);
  if (
    remote.id !== plan ||
    remote.period !== "monthly" ||
    remote.interval !== 1 ||
    remote.item?.currency !== "INR" ||
    remote.item.amount !== amount
  ) {
    throw failure(
      503,
      "The payment plan does not match the displayed price. Contact support.",
    );
  }
}

module.exports = { config, failure, signed, api, checkPlan };
