import { useEffect, useState } from "react";
import { CircleCheck, CloudOff, Layers, RefreshCw } from "lucide-react";
import SwipeDeck from "../components/SwipeDeck";
import axios from "axios";
import { BASE_URL } from "../utils/constants";
import { useDispatch, useSelector } from "react-redux";
import { addFeed, removeAllFeed } from "../app/feedSlice";
import { Link } from "react-router";
import { billing } from "../utils/billing";

const Feed = () => {
  const dispatch = useDispatch();
  const items = useSelector((state) => state.feed.items);
  const hasProfiles = items.length > 0;
  const [status, setStatus] = useState("loading");
  const [retry, setRetry] = useState(0);
  const [skill, setSkill] = useState("");
  const [query, setQuery] = useState("");
  const [premium, setPremium] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    billing
      .get("access", { signal: controller.signal })
      .then(({ data }) => setPremium(data.premium))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(
    () => () => {
      if (skill) dispatch(removeAllFeed());
    },
    [skill, dispatch],
  );

  function filter(value) {
    setSkill(value);
    setQuery(value);
    dispatch(removeAllFeed());
    setStatus("loading");
    setRetry((n) => n + 1);
  }

  useEffect(() => {
    if (hasProfiles) return;
    const controller = new AbortController();
    axios
      .get(BASE_URL + "/user/feed", {
        params: skill ? { skill } : {},
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        dispatch(addFeed(data.apiResult));
        if (!data.apiResult.length) setStatus("empty");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [dispatch, hasProfiles, retry, skill]);

  const failed = status === "error";
  return (
    <section className="min-h-[calc(100svh-5rem)] overflow-x-clip bg-base-200/50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Discover developers
          </h1>
          {hasProfiles && (
            <span className="flex items-center gap-2 text-sm font-medium text-base-content/70">
              <Layers size={17} aria-hidden="true" />
              {items.length} {items.length === 1 ? "profile" : "profiles"} left
            </span>
          )}
        </header>
        {premium ? (
          <form
            className="mb-6 flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              filter(query.trim());
            }}
          >
            <input
              className="input input-bordered min-w-0 flex-1"
              aria-label="Exact skill"
              placeholder="Skill, e.g. React"
              maxLength={60}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn bg-amber-400 text-slate-950 hover:bg-amber-300">
              Filter
            </button>
            {skill && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => filter("")}
              >
                Clear {skill}
              </button>
            )}
          </form>
        ) : (
          <Link
            to="/premium"
            className="mb-5 inline-block text-sm font-semibold underline decoration-amber-500 underline-offset-4"
          >
            Filter by skill with Premium
          </Link>
        )}
        {hasProfiles ? (
          <SwipeDeck user={items[0]} count={items.length} />
        ) : status === "loading" ? (
          <div
            role="status"
            className="flex min-h-96 items-center justify-center gap-3 rounded-3xl bg-base-100 text-base-content/70"
          >
            <span className="loading loading-spinner loading-sm" />
            Finding developers…
          </div>
        ) : (
          <div
            role="status"
            className="flex min-h-96 flex-col items-center justify-center rounded-3xl border border-base-300 bg-base-100 p-6 text-center"
          >
            {failed ? (
              <CloudOff size={36} />
            ) : (
              <CircleCheck size={36} className="text-success" />
            )}
            <h2 className="mt-5 text-xl font-semibold">
              {failed
                ? "Couldn’t load profiles"
                : skill
                  ? "No profiles match this skill"
                  : "You’re all caught up"}
            </h2>
            <p className="mt-2 text-base-content/70">
              {failed
                ? "Check your connection and try again."
                : "Check back later for new developers."}
            </p>
            <button
              className="btn btn-outline mt-6"
              onClick={() => {
                setStatus("loading");
                setRetry((value) => value + 1);
              }}
            >
              <RefreshCw size={16} /> {failed ? "Try again" : "Refresh feed"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Feed;
