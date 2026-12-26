import { CodeXml } from "lucide-react";
import { NavLink } from "react-router";
import "../styles/Footer.css";
import PolicyLinks from "./PolicyLinks";

const links = [
  ["/feed", "Discover"],
  ["/network", "My Network"],
  ["/requests", "Connect Requests"],
  ["/premium", "Premium"],
  ["/settings", "Settings"],
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="flex items-center gap-2">
          <CodeXml size={22} className="text-amber-500" aria-hidden="true" />
          <span className="font-bold tracking-tight">CodeMate</span>
        </div>
        <nav aria-label="Footer" className="site-footer-links">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
        <small className="text-xs text-base-content/75">
          © {new Date().getFullYear()} CodeMate
        </small>
      </div>
      <PolicyLinks />
    </footer>
  );
}
