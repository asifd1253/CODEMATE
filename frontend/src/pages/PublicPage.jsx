import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Check,
  CodeXml,
  Crown,
  Users,
  MessagesSquare,
  Filter,
} from "lucide-react";
import { billing, price } from "../utils/billing";
import PolicyLinks from "../components/PolicyLinks";
import { publicPages } from "../utils/publicPages";
import SupportForm from "../components/SupportForm";
import "../styles/Billing.css";

const policies = {
  privacy: [
    [
      "Information we collect",
      "We use your name, email address, password hash, photo, skills, biography and optional age and gender to manage your account and help you meet other developers. A session cookie keeps you signed in. We also process connection requests, messages, files, voice notes, read status and support requests.",
    ],
    [
      "Who sees your information",
      "Other members may see profile details in discovery, requests and connections. Only accepted connections can use one-to-one chat. Messages and files are stored on our servers and can be read by the service. Typing and recording signals are temporary. Calls use WebRTC and are not recorded by CodeMate. Participants and network providers may receive connection information, including IP addresses.",
    ],
    [
      "Service providers",
      "We use MongoDB for storage, Cloudinary for profile photos and Amazon SES for email. Calls may use Google STUN or a configured relay. Razorpay handles payment authorisation and recurring payments. CodeMate stores subscription references, consent time, status and access dates. Enter payment credentials only in Razorpay checkout.",
    ],
    [
      "Retention and choices",
      "Edit your details in Settings. Account deletion removes the account, connections and chat history for both participants. Stop renewals first. Copies downloaded by others, hosted images, backups and billing records may remain. Support requests are scheduled for removal after 90 days. Contact us to request access, correction, removal of hosted photos or help with a privacy concern.",
    ],
    [
      "Permissions and safety",
      "You can revoke microphone and camera permissions in your browser. Only share content you have permission to share. Report suspected misuse through Contact us. We will update this page when our practices change.",
    ],
  ],
  terms: [
    [
      "Using CodeMate",
      "CodeMate is a digital networking service for developers. Keep your account details accurate, protect your login and use a photo you have permission to publish. Only purchase a subscription if you are legally able to authorise recurring payments.",
    ],
    [
      "Responsible use",
      "Respect other members. Do not impersonate anyone, harass people, send spam or malicious files, scrape member profiles, or distribute private material without permission. We may restrict access to address abuse or protect the service.",
    ],
    [
      "Your content",
      "You retain your rights to the content you share. You allow CodeMate to store, process and display it as needed to provide the features you use. You are responsible for files and messages you send.",
    ],
    [
      "Premium billing",
      "Premium is optional. The price and renewal schedule appear on Pricing and at checkout. Authorising the subscription permits monthly payments until cancellation or the end of the stated term. If payment fails, Razorpay may retry collection. Premium access expires when the confirmed paid period ends.",
    ],
    [
      "Service and account closure",
      "We do not guarantee matches, employment, or uninterrupted availability. You can stop renewal in Settings and delete your account. Deletion ends your access immediately. These terms do not limit rights that apply under law. Contact us about disputes or account issues.",
    ],
  ],
  refunds: [
    [
      "Stopping renewal",
      "Go to Settings → Premium → Stop renewal and confirm. Check that the subscription is marked cancelled. Cancel before your next charge. A payment already in progress may still complete. You retain Premium through the confirmed paid period unless you delete your account.",
    ],
    [
      "When to request a refund",
      "If you were charged twice, charged after a confirmed cancellation, or paid without receiving Premium, send a refund request as soon as possible. Include your account email, charge date, amount and Razorpay reference. Cancelling renewal does not automatically refund a paid month. We generally do not prorate unused time, subject to applicable rights.",
    ],
    [
      "Review and payment",
      "We aim to review requests within 5 business days and initiate approved refunds within 2 business days of approval. Refunds go back to the original payment method via Razorpay. Your bank or payment provider determines when the credit appears. Keep your ticket number for follow-up.",
    ],
    [
      "Returns and exchanges",
      "CodeMate supplies digital access only. There are no physical returns or exchanges. If you cannot use a purchased feature, contact support for help or a refund review.",
    ],
  ],
  shipping: [
    [
      "Digital delivery",
      "CodeMate Premium is delivered online to the account used at checkout. No parcel is shipped. There are no delivery charges, shipping regions or tracking numbers.",
    ],
    [
      "Activation",
      "Access normally starts immediately after we confirm the first successful subscription charge with Razorpay. A bank authorisation or pending payment alone does not unlock Premium. Each confirmed renewal extends access to the end of the paid cycle.",
    ],
    [
      "If access is delayed",
      "Sign in with the account used at checkout, open Settings → Premium and refresh your status. If you were charged and access is missing, contact support with your payment reference before starting a second purchase.",
    ],
  ],
};

function Plans({ plan }) {
  return (
    <div className="plan-grid">
      <section className="policy-block">
        <h2>Free</h2>
        <strong className="plan-price">₹0</strong>
        <p>
          Discover developers, connect, chat, share files and make audio and
          video calls.
        </p>
        <Link className="premium-action secondary" to="/signup">
          Create an account
        </Link>
      </section>
      <section className="policy-block featured-plan">
        <h2>
          <Crown size={22} /> Premium
        </h2>
        <div>
          <strong className="plan-price">{price(plan.amount)}</strong> / month
        </div>
        <p>
          <Check size={17} className="inline" /> Everything in Free, plus
          discovery by skill. Find developers who list a skill such as React or
          Python.
        </p>
        <p>
          Monthly renewal for up to {plan.cycles} payments. Stop renewal in
          Settings at any time.
        </p>
        <Link to="/premium" className="premium-action">
          {plan.enabled ? "View Premium" : "Preview Premium"}
        </Link>
      </section>
    </div>
  );
}

export default function PublicPage({ page, initialPlan = null }) {
  const [plan, setPlan] = useState(initialPlan);
  const title = publicPages[page];
  useEffect(() => {
    document.title = title + " | CodeMate";
    window.scrollTo(0, 0);
    return () => {
      document.title = "CodeMate";
    };
  }, [title]);
  useEffect(() => {
    const controller = new AbortController();
    billing
      .get("/plan", { signal: controller.signal })
      .then(({ data }) => setPlan(data))
      .catch(() => {
        if (!controller.signal.aborted) setPlan({ unavailable: true });
      });
    return () => controller.abort();
  }, []);
  const business = plan?.business;
  return (
    <div className="public-site">
      <header>
        <div className="public-header">
          <Link to="/about" className="public-brand">
            <CodeXml size={23} />
            CodeMate
          </Link>
          <nav className="flex items-center gap-4 text-sm font-semibold sm:gap-7">
            <Link to="/pricing">Pricing</Link>
            <Link to="/contact">Support</Link>
            <Link to="/login">Log in</Link>
          </nav>
        </div>
      </header>
      <main className="public-content">
        <span className="public-kicker">
          {policies[page] ? "Policies" : "Developer network"}
        </span>
        <h1>{title}</h1>
        {plan?.unavailable && (
          <p role="alert">
            Current business and pricing details are unavailable. Please reload.
          </p>
        )}
        {plan && !plan.unavailable && !plan.published && (
          <p className="preview-note">
            CodeMate is free to use. Premium is in preview and live payments are
            unavailable.
          </p>
        )}
        {page === "about" && (
          <>
            <p className="public-lead">
              Meet developers, find coding partners and collaborate on projects
              from one place.
            </p>
            <div className="policy-block">
              <h2>
                <Users size={21} /> Build your network
              </h2>
              <p>
                Create your profile with a photo and skills. Swipe right to send
                a request or left to skip a profile.
              </p>
              <h2>
                <MessagesSquare size={21} /> Work together
              </h2>
              <p>
                Once connected, exchange messages, share files and start voice
                or video calls.
              </p>
              <h2>
                <Filter size={21} /> Discover by skill
              </h2>
              <p>
                Premium adds a skill filter to your feed. Core networking stays
                free.
              </p>
              <Link to="/pricing" className="premium-action">
                Compare plans
              </Link>
            </div>
          </>
        )}
        {page === "pricing" && plan?.amount && <Plans plan={plan} />}
        {page === "contact" && (
          <>
            {business?.name && (
              <section className="policy-block">
                <h2>CodeMate support</h2>
                <p>Operated by {business.name}</p>
                {business.address && <p>{business.address}</p>}
                {business.email && (
                  <a href={"mailto:" + business.email}>{business.email}</a>
                )}
                {business.phone && (
                  <a href={"tel:" + business.phone}>{business.phone}</a>
                )}
                {business.hours && <p>Support hours · {business.hours}</p>}
                {business.website && (
                  <a href={business.website}>{business.website}</a>
                )}
                {business.grievance && (
                  <section>
                    <h2>Escalate a complaint</h2>
                    <p>Grievance contact · {business.grievance}</p>
                    <p>
                      If support hasn’t resolved your issue, email{" "}
                      <a
                        href={
                          "mailto:" +
                          business.email +
                          "?subject=CodeMate%20grievance"
                        }
                      >
                        {business.email}
                      </a>{" "}
                      with the subject “CodeMate grievance” or call{" "}
                      <a href={"tel:" + business.phone}>{business.phone}</a>.
                      Include your earlier ticket number and the outcome you’re
                      looking for.
                    </p>
                  </section>
                )}
              </section>
            )}
            <SupportForm />
          </>
        )}
        {policies[page] && (
          <article className="policy-block">
            {business?.name && <p>CodeMate is operated by {business.name}.</p>}
            {policies[page].map(([heading, body]) => (
              <section key={heading}>
                <h2>{heading}</h2>
                <p>{body}</p>
              </section>
            ))}
            <p>
              Questions? <Link to="/contact">Contact support</Link> or{" "}
              <Link to="/pricing">review pricing</Link>.
            </p>
          </article>
        )}
      </main>
      <footer>
        <PolicyLinks />
      </footer>
    </div>
  );
}
