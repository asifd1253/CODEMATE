const Membership = require("../models/Membership");
const { config, api, failure } = require("./razorpay");
const terminal = ["cancelled", "completed", "expired"];
const slot = (user) => config().mode + ":" + user;

function entitled(row) {
  return Boolean(row?.paidUntil && row.paidUntil.getTime() > Date.now());
}

async function hasPremium(user) {
  return Boolean(
    await Membership.exists({
      _id: slot(user),
      paidUntil: { $gt: new Date() },
    }),
  );
}

function applyState(row, remote) {
  if (
    remote.id !== row.subscription ||
    remote.plan_id !== row.plan ||
    remote.quantity !== 1 ||
    remote.total_count !== config().cycles ||
    typeof remote.status !== "string"
  ) {
    throw failure(502, "Subscription details could not be verified.");
  }
  row.status = remote.status;
  // Mandate authentication alone is not a paid billing cycle.
  if (
    ["active", "completed"].includes(remote.status) &&
    remote.paid_count > 0 &&
    Number.isSafeInteger(remote.current_end) &&
    remote.current_end > 0
  ) {
    row.paidUntil = new Date(remote.current_end * 1000);
  }
  return row.save();
}

async function refresh(row) {
  if (!row?.subscription || terminal.includes(row.status)) return row;
  return applyState(row, await api("subscriptions/" + row.subscription));
}

function summary(row) {
  return {
    status: row?.status || "free",
    premium: entitled(row),
    paidUntil: row?.paidUntil,
    reference: row?.subscription,
    canSubscribe:
      !entitled(row) &&
      (!row || terminal.includes(row.status) || row.status === "created"),
    canCancel: Boolean(
      row?.subscription &&
      !terminal.includes(row.status) &&
      row.status !== "created",
    ),
  };
}

module.exports = {
  slot,
  entitled,
  hasPremium,
  terminal,
  applyState,
  refresh,
  summary,
};
