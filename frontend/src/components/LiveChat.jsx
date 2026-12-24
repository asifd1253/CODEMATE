import { useEffect, useState } from "react";
import { BASE_URL } from "../utils/constants";
import { useCalls } from "../hooks/useCalls";
import { LiveContext } from "../hooks/useLiveChat";
import { CallPanel } from "./CallPanel";
import "../styles/LiveChat.css";

export default function LiveChat({ children, enabled }) {
  const [device] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint32Array(5))).join("-"),
  );
  const [stream, setStream] = useState(null);
  const [live, setLive] = useState(false);
  const calls = useCalls(device, stream);
  useEffect(() => {
    if (!enabled) return;
    const events = new EventSource(BASE_URL + "/chat/events?device=" + device, {
      withCredentials: true,
    });
    events.onopen = () => {
      setStream(events);
      setLive(true);
    };
    events.onerror = () => setLive(false);
    return () => {
      events.close();
      setLive(false);
      setStream(null);
    };
  }, [enabled, device]);
  return (
    <LiveContext.Provider
      value={{ stream, live, startCall: calls.start, inCall: !!calls.session }}
    >
      {children}
      <CallPanel {...calls} />
    </LiveContext.Provider>
  );
}
