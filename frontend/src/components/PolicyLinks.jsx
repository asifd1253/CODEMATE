import { Link } from "react-router";

import { publicPages } from "../utils/publicPages";

export default function PolicyLinks() {
  return (
    <nav
      aria-label="Company and policies"
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 py-4 text-center text-xs leading-5"
    >
      {Object.entries(publicPages).map(([path, label]) => (
        <Link
          className="hover:underline hover:underline-offset-4"
          key={path}
          to={"/" + path}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
