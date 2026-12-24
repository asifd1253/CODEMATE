import { useCallback, useEffect, useRef, useState } from "react";
import { chat } from "../utils/chat";

export function useChatActivity(stream) {
  const [activity, setActivity] = useState({});
  useEffect(() => {
    if (!stream) return;
    const timers = new Map();
    function receive(event) {
      const { from, state } = JSON.parse(event.data);
      clearTimeout(timers.get(from));
      function clear() {
        timers.delete(from);
        setActivity((current) => {
          const next = { ...current };
          delete next[from];
          return next;
        });
      }
      if (state === "idle") return clear();
      setActivity((current) => ({
        ...current,
        [from]: state === "typing" ? "Typing…" : "Recording a voice message…",
      }));
      timers.set(from, setTimeout(clear, 5000));
    }
    stream.addEventListener("activity", receive);
    return () => {
      stream.removeEventListener("activity", receive);
      timers.forEach(clearTimeout);
    };
  }, [stream]);
  return activity;
}

export function useSendActivity(peer) {
  const current = useRef("idle");
  const last = useRef(0);
  const timer = useRef();
  const pending = useRef(Promise.resolve());
  const signal = useCallback(
    function sendState(state) {
      clearTimeout(timer.current);
      if (state === "typing")
        timer.current = setTimeout(() => sendState("idle"), 1800);
      if (
        state === current.current &&
        (state === "idle" || Date.now() - last.current < 1800)
      )
        return;
      last.current = Date.now();
      current.current = state;
      // Keep start/stop events in order even on a slow connection.
      pending.current = pending.current
        .then(() => chat.post(peer + "/activity", { state }, { timeout: 3000 }))
        .catch(() => {});
    },
    [peer],
  );
  useEffect(() => () => signal("idle"), [signal]);
  return signal;
}
