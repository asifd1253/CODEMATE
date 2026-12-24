import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  Search,
  Users,
  UserRoundPlus,
} from "lucide-react";
import axios from "axios";
import { BASE_URL } from "../utils/constants";
import "../styles/Network.css";

export default function NetworkDirectory({
  requests,
  endpoint,
  saveItems,
  items,
  renderItem,
  notice,
}) {
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [state, setState] = useState("loading");
  const title = requests ? "Connect Requests" : "My Network";
  const Icon = requests ? Inbox : Users;

  useEffect(() => {
    if (state !== "loading") return;
    const controller = new AbortController();
    axios
      .get(BASE_URL + endpoint, {
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const rows = data.apiResult ?? [];
        dispatch(
          saveItems(rows.filter((row) => (requests ? row?.fromUserId : row))),
        );
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("error");
      });
    return () => controller.abort();
  }, [dispatch, endpoint, requests, saveItems, state]);

  const search = query.trim().toLowerCase();
  const results = items.filter((item) => {
    const user = requests ? item.fromUserId : item;
    return [user.firstName, user.lastName, ...(user.skills ?? [])]
      .join(" ")
      .toLowerCase()
      .includes(search);
  });

  return (
    <section className="network-page" aria-labelledby="network-title">
      <header className="network-heading">
        <h1
          id="network-title"
          className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {title}
          {state === "ready" && (
            <span className="network-count">{items.length}</span>
          )}
        </h1>
        <Link
          className="network-switch"
          to={requests ? "/network" : "/requests"}
        >
          {requests ? <Users size={17} /> : <UserRoundPlus size={17} />}
          {requests ? "My Network" : "Connect Requests"}{" "}
          <ArrowRight size={15} />
        </Link>
      </header>

      {notice && (
        <div className="network-notice" role="status">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}
      {state === "loading" ? (
        <div role="status" className="network-empty">
          <span className="loading loading-spinner" />
          Loading {title.toLowerCase()}…
        </div>
      ) : state === "error" ? (
        <div role="alert" className="network-empty">
          Couldn’t load {title.toLowerCase()}.
          <button
            className="network-action"
            onClick={() => setState("loading")}
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="network-empty">
          <span className="network-symbol">
            <Icon size={30} />
          </span>
          <h2 className="text-xl font-semibold">
            {requests ? "No pending requests" : "No connections yet"}
          </h2>
          <p className="max-w-sm text-sm leading-6 text-base-content/75">
            {requests
              ? "New requests from developers will appear here."
              : "Swipe right on a developer in your feed to send a connection request."}
          </p>
          <Link to="/feed" className="network-action network-primary mt-3">
            Discover developers <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <>
          <div className="network-toolbar">
            <h2 className="text-sm font-semibold" aria-live="polite">
              {search
                ? `${results.length} of ${items.length} shown`
                : requests
                  ? "Pending invitations"
                  : "All connections"}
            </h2>
            <label className="network-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search by name or skill"
                placeholder="Search by name or skill"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>
          {results.length ? (
            <div
              className={requests ? "grid gap-4" : "grid gap-4 md:grid-cols-2"}
            >
              {results.map(renderItem)}
            </div>
          ) : (
            <div className="network-empty">
              No matching profiles
              <button className="network-action" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
