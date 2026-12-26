import { Link } from "react-router";
import {
  ChevronRight,
  LockKeyhole,
  Trash2,
  UserRound,
  Crown,
} from "lucide-react";
import "../styles/Settings.css";

function SettingsRow({ to, icon: Icon, title, children }) {
  return (
    <Link to={to} className="settings-row">
      <span className="settings-icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.8} />
      </span>
      <span className="min-w-0">
        <span className="settings-title">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-base-content/75">
          {children}
        </span>
      </span>
      <ChevronRight size={20} aria-hidden="true" className="settings-arrow" />
    </Link>
  );
}

export default function Settings() {
  return (
    <div className="min-h-[calc(100svh-5rem)] bg-base-200/50 px-4 py-7 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>

        <nav aria-label="Account settings" className="mt-8 space-y-8">
          <section aria-labelledby="account-heading">
            <h2 id="account-heading" className="settings-heading">
              Profile and security
            </h2>
            <div className="settings-panel">
              <SettingsRow
                to="/profile/edit"
                icon={UserRound}
                title="Edit profile"
              >
                Update your photo, bio, skills and personal details.
              </SettingsRow>
              <SettingsRow
                to="/reset-password"
                icon={LockKeyhole}
                title="Reset password"
              >
                Change the password you use to sign in.
              </SettingsRow>
            </div>
          </section>

          <section aria-labelledby="billing-heading">
            <h2 id="billing-heading" className="settings-heading">
              Membership and billing
            </h2>
            <div className="settings-panel">
              <SettingsRow to="/premium" icon={Crown} title="Premium">
                View your plan, subscribe or stop renewal.
              </SettingsRow>
            </div>
          </section>
          <section aria-labelledby="deletion-heading">
            <h2 id="deletion-heading" className="settings-heading">
              Account deletion
            </h2>
            <div className="settings-panel settings-danger">
              <SettingsRow
                to="/delete-account"
                icon={Trash2}
                title="Delete account"
              >
                Permanently remove your account and connections. This cannot be
                undone.
              </SettingsRow>
            </div>
          </section>
        </nav>
      </div>
    </div>
  );
}
