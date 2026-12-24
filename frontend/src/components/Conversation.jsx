import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  Download,
  FileText,
  UserRoundCheck,
  Phone,
  Video,
  CheckCheck,
  Check,
} from "lucide-react";
import { useLiveChat } from "../hooks/useLiveChat";
import { VoicePlayer } from "./VoiceMessage";
import { chat, dayLabel, fileSize, fullName, timeLabel } from "../utils/chat";
import { BASE_URL } from "../utils/constants";
import MessageComposer from "./MessageComposer";

export function ChatAvatar({ person }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="chat-avatar" aria-hidden="true">
      {person.photoUrl && !broken ? (
        <img src={person.photoUrl} alt="" onError={() => setBroken(true)} />
      ) : (
        <>
          {person.firstName?.[0]}
          {person.lastName?.[0]}
        </>
      )}
    </span>
  );
}

function combine(current, incoming) {
  const map = new Map(current.map((row) => [row._id, row]));
  for (const row of incoming) map.set(row._id, row);
  return [...map.values()].sort((a, b) => a._id.localeCompare(b._id));
}

function Message({ row, peer, showDay }) {
  const mine = row.sender !== peer;
  return (
    <>
      {showDay && <div className="chat-day">{dayLabel(row.createdAt)}</div>}
      <div className={`message-bubble ${mine ? "outgoing" : ""}`}>
        {row.file?.voiceType ? (
          <VoicePlayer row={row} peer={peer} />
        ) : (
          row.file && (
            <a
              className="message-file"
              download
              href={`${BASE_URL}/chat/${peer}/files/${row._id}`}
              aria-label={`Download ${row.file.name}`}
            >
              <FileText size={22} />
              <div className="min-w-0 flex-1">
                <b className="block truncate">{row.file.name}</b>
                <span className="text-xs">{fileSize(row.file.size)}</span>
              </div>
              <Download size={17} />
            </a>
          )
        )}
        {row.text && <p>{row.text}</p>}
        <time
          dateTime={row.createdAt}
          title={new Date(row.createdAt).toLocaleString()}
        >
          {timeLabel(row.createdAt)}
          {mine &&
            (row.read ? (
              <CheckCheck className="read-mark" size={16} aria-label="Read" />
            ) : (
              <Check className="read-mark" size={15} aria-label="Sent" />
            ))}
        </time>
      </div>
    </>
  );
}

export default function Conversation({ person, activity }) {
  const { stream, startCall, live } = useLiveChat();
  const peer = person._id;
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [more, setMore] = useState(false);
  const [older, setOlder] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  const log = useRef(null);
  const stick = useRef(true);
  const anchor = useRef(null);
  const synced = useRef(null);

  useEffect(() => {
    function read(event) {
      const { from, through } = JSON.parse(event.data);
      if (from === peer)
        setRows((current) =>
          current.map((row) =>
            row.sender !== peer && row._id <= through
              ? { ...row, read: true }
              : row,
          ),
        );
    }
    const reconnect = () => setRetry((n) => n + 1);
    stream?.addEventListener("read", read);
    stream?.addEventListener("open", reconnect);
    return () => {
      stream?.removeEventListener("read", read);
      stream?.removeEventListener("open", reconnect);
    };
  }, [stream, peer]);

  useEffect(() => {
    const controller = new AbortController();
    async function sync() {
      try {
        let before;
        const incoming = [];
        let page;
        // Reconnect may span several pages. Fetch back to the last synced row.
        do {
          const { data } = await chat.get(peer, {
            params: { before },
            signal: controller.signal,
          });
          page = data;
          incoming.unshift(...page.messages);
          before = page.messages[0]?._id;
        } while (synced.current && page.more && before > synced.current);
        if (!synced.current) setMore(page.more);
        synced.current = incoming.at(-1)?._id ?? null;
        setRows((current) => combine(current, incoming));
        setLoaded(true);
        setError("");
      } catch (err) {
        if (controller.signal.aborted) return;
        if ([400, 401, 403].includes(err.response?.status)) {
          setRows([]);
          setLoaded(false);
        }
        setError("Couldn’t load messages.");
      }
    }
    sync();
    return () => controller.abort();
  }, [peer, person.last, retry]);

  async function loadOlder() {
    setOlder(true);
    try {
      const { data } = await chat.get(peer, {
        params: { before: rows[0]._id },
      });
      if (!log.current) return;
      anchor.current = log.current.scrollHeight - log.current.scrollTop;
      setRows((current) => combine(current, data.messages));
      setMore(data.more);
      setError("");
    } catch {
      setError("Couldn’t load earlier messages.");
    } finally {
      setOlder(false);
    }
  }

  function scrollDown() {
    if (!log.current) return;
    log.current.scrollTop = log.current.scrollHeight;
    stick.current = true;
    setAtBottom(true);
  }

  useLayoutEffect(() => {
    if (anchor.current !== null) {
      log.current.scrollTop = log.current.scrollHeight - anchor.current;
      anchor.current = null;
    } else if (stick.current) scrollDown();
  }, [rows]);

  const latest = rows.at(-1)?._id;
  useEffect(() => {
    if (!latest || !atBottom || !person.unread || latest !== person.last)
      return;
    function markRead() {
      if (!document.hidden)
        chat.post(peer + "/read", { through: latest }).catch(() => {
          // A later inbox refresh will retry if the connection was interrupted.
        });
    }
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [latest, atBottom, peer, person]);

  return (
    <>
      <header className="chat-title">
        <Link to="/chat" aria-label="Back to messages" className="chat-back">
          <ArrowLeft size={21} />
        </Link>
        <ChatAvatar person={person} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold">{fullName(person)}</h2>
          <span
            className="flex items-center gap-1.5 text-xs opacity-80"
            role="status"
          >
            {activity ? (
              <span className="activity-label">{activity}</span>
            ) : (
              <>
                <UserRoundCheck size={14} /> Connected
              </>
            )}
          </span>
        </div>
        <div className="call-actions">
          <button
            disabled={!live}
            aria-label="Start audio call"
            title="Audio call"
            onClick={() => startCall(person, false)}
          >
            <Phone size={19} />
          </button>
          <button
            disabled={!live}
            aria-label="Start video call"
            title="Video call"
            onClick={() => startCall(person, true)}
          >
            <Video size={21} />
          </button>
        </div>
      </header>
      {error && (
        <div role="alert" className="chat-warning">
          {error} <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </div>
      )}
      <div
        ref={log}
        className="message-log"
        role="log"
        aria-label="Message history"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
          setAtBottom(stick.current);
        }}
      >
        {!loaded && !error && (
          <span className="loading loading-spinner m-auto" />
        )}
        {more && rows.length > 0 && (
          <button
            className="older-messages"
            disabled={older}
            onClick={loadOlder}
          >
            {older ? "Loading…" : "Load earlier messages"}
          </button>
        )}
        {loaded && !rows.length && (
          <div className="chat-placeholder">
            <ChatAvatar person={person} />
            <h3 className="text-xl font-bold">{fullName(person)}</h3>
            <p>You’re connected. Say hello or share a project file.</p>
          </div>
        )}
        {rows.map((row, i) => (
          <Message
            key={row._id}
            row={row}
            peer={peer}
            showDay={
              !i || dayLabel(rows[i - 1].createdAt) !== dayLabel(row.createdAt)
            }
          />
        ))}
      </div>
      {!atBottom && (
        <button className="jump-latest" onClick={scrollDown}>
          Jump to latest ↓
        </button>
      )}
      {loaded && (
        <MessageComposer
          peer={peer}
          onSent={(row) => {
            stick.current = true;
            setRows((current) => combine(current, [row]));
          }}
        />
      )}
    </>
  );
}
