import { useState } from "react";
import axios from "axios";
import { BASE_URL } from "../utils/constants";

export default function SupportForm() {
  const [status, setStatus] = useState("");
  const [reference, setReference] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("sending");
    try {
      const { data } = await axios.post(BASE_URL + "/support", body, {
        headers: { "X-CodeMate-Support": "1" },
        timeout: 15000,
      });
      setReference(data.reference);
      setStatus("");
    } catch (error) {
      setStatus(
        error.response?.status === 429
          ? "Please wait a minute before sending another request."
          : error.response?.status === 400
            ? "Check your email and include at least 10 characters in your message."
            : "We couldn’t save your request. Please try again.",
      );
    }
  }

  if (reference)
    return (
      <div className="policy-block" role="status">
        <h2>Request received</h2>
        <p>
          Save your reference number{" "}
          <strong className="break-all">{reference}</strong> for follow-up.
        </p>
      </div>
    );
  return (
    <form className="policy-block support-form" onSubmit={submit}>
      <h2>Send a support request</h2>
      <p>
        For billing issues, include your payment or subscription ID. Never share
        passwords, card details, OTPs or UPI PINs.
      </p>
      <label>
        Reply email
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <label>
        Topic
        <select name="category">
          {["Account", "Billing", "Refund", "Privacy", "Other"].map(
            (category) => (
              <option key={category}>{category}</option>
            ),
          )}
        </select>
      </label>
      <label>
        Message
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={1500}
          rows={5}
        />
      </label>
      {status && status !== "sending" && <p role="alert">{status}</p>}
      <button className="premium-action" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Submit request"}
      </button>
    </form>
  );
}
