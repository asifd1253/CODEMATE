import { useEffect, useState } from "react";
import { Link, NavLink, useParams } from "react-router";
import { MessagesSquare, Search, Users } from "lucide-react";
import { useLiveChat } from "../hooks/useLiveChat";
import { useChatActivity } from "../hooks/useChatActivity";
import { chat, dayLabel, fullName, timeLabel } from "../utils/chat";
import Conversation, { ChatAvatar } from "../components/Conversation";
import "../styles/Chat.css";

function useInbox() {
  const [people, setPeople] = useState(null);
  const [error, setError] = useState(false);
  const { stream, live } = useLiveChat();
  const activity = useChatActivity(stream);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let running = false;
    let dirty = false;
    async function refresh() {
      if (running) {
        dirty = true;
        return;
      }
      running = true;
      try {
        const { data } = await chat.get("/", { signal });
        setPeople(data);
        setError(false);
      } catch (err) {
        if (signal.aborted) return;
        if ([400, 401, 403].includes(err.response?.status)) setPeople(null);
        setError(true);
      } finally {
        running = false;
        if (dirty && !signal.aborted) {
          dirty = false;
          refresh();
        }
      }
    }

    stream?.addEventListener("open", refresh);
    stream?.addEventListener("message", refresh);
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      stream?.removeEventListener("message", refresh);
      stream?.removeEventListener("open", refresh);
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [retry, stream]);

  return { people, error, live, activity, retry: () => setRetry((n) => n + 1) };
}

export default function Chat() {
  const { peer } = useParams();
  const { people, error, live, activity, retry } = useInbox();
  const [search, setSearch] = useState("");
  const active = people?.find((person) => person._id === peer);
  const shown = people?.filter((person) =>
    fullName(person).toLowerCase().includes(search.trim().toLowerCase()),
  );
  const empty = people?.length === 0;

  return (
    <section className="chat-page" aria-label="Messages">
      {error && (
        <div role="alert" className="chat-warning">
          Couldn’t refresh messages. <button onClick={retry}>Retry</button>
        </div>
      )}
      <div className={`chat-frame ${peer ? "chat-open" : ""}`}>
        <aside className="chat-inbox">
          <header>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
              <span className="chat-live">
                <i
                  className={live && !error ? "bg-emerald-500" : "bg-amber-400"}
                />
                {live && !error ? "Live" : "Syncing"}
              </span>
            </div>
            <label className="chat-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search connections"
                aria-label="Search connections"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </header>
          <nav className="chat-list" aria-label="Conversations">
            {!people && !error && <p role="status">Loading connections…</p>}
            {empty && (
              <p>
                No connections yet.{" "}
                <Link to="/feed" className="underline">
                  Discover developers
                </Link>
              </p>
            )}
            {!empty && shown?.length === 0 && <p>No matching connections.</p>}
            {shown?.map((person) => (
              <NavLink
                key={person._id}
                to={`/chat/${person._id}`}
                className="chat-contact"
              >
                <ChatAvatar person={person} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="truncate">{fullName(person)}</strong>
                    {person.time && (
                      <time className="shrink-0 text-xs opacity-75">
                        {dayLabel(person.time) === "Today"
                          ? timeLabel(person.time)
                          : dayLabel(person.time)}
                      </time>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-sm opacity-75">
                      {activity[person._id] ? (
                        <span className="activity-label">
                          {activity[person._id]}
                        </span>
                      ) : (
                        person.preview || "Start a conversation"
                      )}
                    </span>
                    {person.unread > 0 && (
                      <span
                        className="chat-unread"
                        aria-label={person.unread + " unread"}
                      >
                        {person.unread}
                      </span>
                    )}
                  </div>
                </div>
              </NavLink>
            ))}
          </nav>
          <Link to="/network" className="chat-network">
            <Users size={17} /> My Network
          </Link>
        </aside>
        <div className="chat-thread">
          {active ? (
            <Conversation
              key={peer}
              person={active}
              activity={activity[peer]}
            />
          ) : (
            <div className="chat-placeholder">
              <MessagesSquare size={38} />
              <h2 className="text-xl font-bold">
                {!people
                  ? error
                    ? "Messages unavailable"
                    : "Loading…"
                  : peer
                    ? "Conversation unavailable"
                    : "Your conversations"}
              </h2>
              <p>
                {peer || empty
                  ? "You can only message accepted connections."
                  : "Choose a connection to send a message or share a file."}
              </p>
              {peer && (
                <Link className="underline" to="/chat">
                  Back to messages
                </Link>
              )}
              {empty && !peer && (
                <Link className="underline" to="/feed">
                  Discover developers
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
