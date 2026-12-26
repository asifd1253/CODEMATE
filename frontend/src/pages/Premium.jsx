import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import { Crown, RefreshCw } from "lucide-react";
import { billing, loadCheckout, price } from "../utils/billing";
import "../styles/Billing.css";

function date(value) {
  return (
    new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}

export default function Premium() {
  const [plan, setPlan] = useState(null);
  const [member, setMember] = useState(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");

  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      billing.get("plan", { signal }),
      billing.get("status", { signal }),
    ])
      .then(([offer, account]) => {
        if (signal.aborted) return;
        setPlan(offer.data);
        setMember(account.data);
      })
      .catch(() => {
        if (!signal.aborted)
          setNotice("Couldn’t load membership. Refresh to try again.");
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [reload]);

  async function subscribe() {
    if (busy || !consent) return;
    setBusy(true);
    setNotice("");
    try {
      const Checkout = await loadCheckout();
      const { data } = await billing.post("subscribe", { consent });
      let submitted = false;
      const checkout = new Checkout({
        key: data.key,
        subscription_id: data.subscription,
        name: "CodeMate",
        description: "Premium · " + price(plan.amount) + " monthly",
        theme: { color: "#d97706" },
        modal: {
          ondismiss() {
            if (!submitted) {
              setNotice(
                "Checkout closed. If you paid, refresh your status before trying again.",
              );
              setBusy(false);
            }
          },
        },
        async handler(response) {
          submitted = true;
          setNotice("Checking your subscription…");
          try {
            const verified = await billing.post("verify", response);
            setMember(verified.data);
            setNotice(
              verified.data.premium
                ? "Premium is active."
                : "Awaiting payment confirmation. Refresh in a moment.",
            );
          } catch {
            setNotice(
              "Payment confirmation is pending. Refresh before paying again.",
            );
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", () =>
        setNotice(
          "Payment failed. Check the details in Razorpay or close checkout and refresh.",
        ),
      );
      checkout.open();
    } catch (err) {
      setNotice(
        err.response?.data?.message ||
          "Couldn’t open checkout. Refresh your status and try again.",
      );
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const { data } = await billing.post("cancel", {
        reference: member.reference,
      });
      setMember(data);
      setNotice("Renewal stopped. No further monthly payments are scheduled.");
    } catch (err) {
      setNotice(
        err.response?.data?.message ||
          "Cancellation could not be confirmed. Refresh and try again.",
      );
    } finally {
      setConfirm(false);
      setBusy(false);
    }
  }

  const photo = useSelector((state) => state.user?.photoUrl);
  return (
    <div className="premium-page">
      <div className="public-content">
        <span className="public-kicker">Membership</span>
        <h1>CodeMate Premium</h1>
        {notice && (
          <p role="status" className="preview-note">
            {notice}
          </p>
        )}
        {busy && !member && <p role="status">Loading membership…</p>}
        {plan && member && (
          <div className="plan-grid">
            <section className="policy-block featured-plan">
              <h2>
                <Crown size={22} /> Discover by skill
              </h2>
              <div>
                <strong className="plan-price">{price(plan.amount)}</strong> /
                month
              </div>
              <p>
                Filter developer profiles by a skill like Node.js or Python.
                Your free messaging and calling features stay available.
              </p>
              <p>
                First charge at checkout, then monthly for up to {plan.cycles}{" "}
                payments. Stop renewal at any time and keep access through your
                paid period.
              </p>
              {member.premium && (
                <Link to="/feed" className="premium-action">
                  Filter your feed
                </Link>
              )}
            </section>
            <section className="policy-block">
              <h2>{member.premium ? "Premium access" : "Free access"}</h2>
              {member.stale && (
                <p role="alert">
                  Showing the last confirmed status. Refresh before making
                  changes.
                </p>
              )}
              {member.reference && (
                <p>
                  Subscription · {member.status}
                  <br />
                  <small>{member.reference}</small>
                </p>
              )}
              {member.premium && <p>Paid through {date(member.paidUntil)}.</p>}
              {plan.mode === "test" && plan.enabled && (
                <p className="preview-note">
                  Razorpay test mode · No real charges
                </p>
              )}
              {member.canSubscribe &&
                !member.stale &&
                (!photo ? (
                  <Link to="/profile/edit">
                    Complete your profile before subscribing
                  </Link>
                ) : plan.enabled ? (
                  <>
                    <label className="flex items-start gap-3 text-sm leading-6">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0 accent-amber-500"
                        checked={consent}
                        disabled={busy}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      <span>
                        I agree to the <Link to="/terms">terms</Link> and{" "}
                        <Link to="/refunds">cancellation policy</Link>, and
                        authorise up to {plan.cycles} monthly payments of{" "}
                        {price(plan.amount)} via Razorpay.
                      </span>
                    </label>
                    <button
                      className="premium-action"
                      onClick={subscribe}
                      disabled={!consent || busy}
                    >
                      {busy
                        ? "Please wait…"
                        : member.status === "created"
                          ? "Resume checkout"
                          : "Subscribe with Razorpay"}
                    </button>
                  </>
                ) : (
                  <p>
                    Subscriptions are not open yet. You can continue using
                    CodeMate for free.
                  </p>
                ))}
              {member.status === "creating" && (
                <p>Checkout is being prepared. Refresh in a moment.</p>
              )}
              {member.canCancel && !confirm && (
                <button
                  className="premium-action secondary"
                  disabled={busy}
                  onClick={() => setConfirm(true)}
                >
                  Stop renewal
                </button>
              )}
              {confirm && (
                <>
                  <p>
                    Stop future payments? This cannot be undone and does not
                    automatically refund earlier payments.
                  </p>
                  <button
                    className="premium-action"
                    disabled={busy}
                    onClick={cancel}
                  >
                    Confirm cancellation
                  </button>
                  <button disabled={busy} onClick={() => setConfirm(false)}>
                    Keep subscription
                  </button>
                </>
              )}
              <Link to="/contact">Get billing support</Link>
            </section>
          </div>
        )}
        <button
          className="mt-6 flex items-center gap-2 text-sm font-semibold"
          onClick={() => {
            setBusy(true);
            setNotice("");
            setConfirm(false);
            setReload((n) => n + 1);
          }}
          disabled={busy}
        >
          <RefreshCw size={16} />
          Refresh membership
        </button>
      </div>
    </div>
  );
}
