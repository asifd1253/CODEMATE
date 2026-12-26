import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import PolicyLinks from "../components/PolicyLinks";
import { useDispatch } from "react-redux";
import axios from "axios";
import {
  ArrowRight,
  CircleAlert,
  CodeXml,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  GitBranch,
  Database,
  Terminal,
  Braces,
} from "lucide-react";
import { BASE_URL } from "../utils/constants";
import { addUser } from "../app/userSlice";
import useLoggedIn from "../hooks/useLoggedIn";
import "../styles/Auth.css";

const passwordHint =
  "Use at least 8 characters with uppercase and lowercase letters, a number and a symbol.";

function Field({ label, name, autoComplete, type = "text", hint, icon: Icon }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="auth-input">
        <Icon size={18} aria-hidden="true" />
        <input
          id={name}
          name={name}
          type={visible ? "text" : type}
          required
          autoComplete={autoComplete}
          placeholder={type === "email" ? "you@example.com" : undefined}
          aria-describedby={hint ? "password-hint" : undefined}
          minLength={hint ? 8 : undefined}
        />
        {type === "password" && (
          <button
            type="button"
            aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {hint && <p id="password-hint">{hint}</p>}
    </div>
  );
}

function BrandPanel() {
  return (
    <div className="auth-brand">
      <div className="auth-logo">
        <CodeXml aria-hidden="true" />
        Code<span>Mate</span>
      </div>
      <div className="auth-orbit" aria-hidden="true">
        <span>
          <GitBranch />
        </span>
        <span>
          <Terminal />
        </span>
        <span>
          <Database />
        </span>
        <span>
          <Braces />
        </span>
        <strong>
          <CodeXml size={46} />
        </strong>
      </div>
      <p>
        Find your next
        <br />
        <span>coding partner.</span>
      </p>
    </div>
  );
}

function errorMessage(error, signup) {
  if (!error.response)
    return "Couldn’t reach CodeMate. Check your connection and try again.";
  const { data, status } = error.response;
  if (status === 400) {
    if (!signup) return "The email or password is incorrect. Please try again.";
    if (/E11000|duplicate key/i.test(data?.error))
      return "That email is already registered. Try logging in.";
    if (/strong enough/i.test(data?.error)) return passwordHint;
    if (/email is invalid/i.test(data?.error))
      return "Enter a valid email address.";
  }
  return "Something went wrong. Please try again.";
}

export default function AuthPage({ signup = false }) {
  const [params] = useSearchParams();
  const premium = params.get("next") === "premium";
  const destination = premium ? "/premium" : "/feed";
  useLoggedIn(destination);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const payload = {
      emailId: fields.get("emailId").trim(),
      password: fields.get("password"),
    };
    if (signup) {
      payload.firstName = fields.get("firstName").trim();
      payload.lastName = fields.get("lastName").trim();
      if (!payload.firstName || !payload.lastName)
        return setError("Enter your first and last name.");
      if (payload.password !== fields.get("confirmPassword"))
        return setError("Passwords don’t match. Please check both fields.");
    }
    setError("");
    setPending(true);
    try {
      const { data } = await axios.post(
        BASE_URL + (signup ? "/signup" : "/login"),
        payload,
        { withCredentials: true, timeout: 20000 },
      );
      dispatch(addUser(signup ? data.data : data));
      navigate(signup ? "/profile/edit" : destination, { replace: true });
    } catch (error) {
      setError(errorMessage(error, signup));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="bg-[#11161d] text-slate-300">
      <main className="auth-page">
        <div className="auth-shell">
          <BrandPanel />
          <section className="auth-panel" aria-labelledby="auth-title">
            <h1 id="auth-title">
              {signup ? "Create your account" : "Welcome back"}
            </h1>
            <p>
              {signup
                ? "You’ll add your profile photo in the next step."
                : "Log in to connect with other developers."}
            </p>
            <form
              onSubmit={submit}
              onInput={() => setError("")}
              aria-busy={pending}
            >
              <fieldset disabled={pending}>
                {signup && (
                  <div className="auth-names">
                    <Field
                      icon={UserRound}
                      label="First name"
                      name="firstName"
                      autoComplete="given-name"
                    />
                    <Field
                      icon={UserRound}
                      label="Last name"
                      name="lastName"
                      autoComplete="family-name"
                    />
                  </div>
                )}
                <Field
                  icon={Mail}
                  label="Email address"
                  name="emailId"
                  type="email"
                  autoComplete={signup ? "email" : "username"}
                />
                <Field
                  icon={LockKeyhole}
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  hint={signup && passwordHint}
                />
                {signup && (
                  <Field
                    icon={LockKeyhole}
                    label="Confirm password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                  />
                )}
                {error && (
                  <div role="alert" className="auth-error">
                    <CircleAlert size={18} />
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  className="auth-submit"
                  disabled={pending}
                >
                  {pending ? (
                    <>
                      <span className="loading loading-spinner loading-sm" />
                      {signup ? "Creating account…" : "Logging in…"}
                    </>
                  ) : (
                    <>
                      {signup ? "Create account" : "Log in"}
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </fieldset>
            </form>
            {signup && (
              <p className="text-center">
                By signing up, you agree to the{" "}
                <Link className="underline" to="/terms">
                  terms
                </Link>{" "}
                and acknowledge our{" "}
                <Link className="underline" to="/privacy">
                  privacy policy
                </Link>
                .
              </p>
            )}
            <p className="auth-switch">
              {signup ? "Already have an account?" : "New to CodeMate?"}{" "}
              <Link
                to={
                  (signup ? "/login" : "/signup") +
                  (premium ? "?next=premium" : "")
                }
              >
                {signup ? "Log in" : "Sign up"}
              </Link>
            </p>
          </section>
        </div>
      </main>
      <PolicyLinks />
    </div>
  );
}
