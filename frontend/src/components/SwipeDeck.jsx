import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { BASE_URL } from "../utils/constants";
import { removeFromFeed } from "../app/feedSlice";
import UserCard from "./UserCard";
import "../styles/SwipeDeck.css";

export default function SwipeDeck({ user, count }) {
  const dispatch = useDispatch();
  const drag = useRef(null);
  const card = useRef(null);
  const [pending, setPending] = useState(null);
  const [failed, setFailed] = useState(false);

  async function choose(direction) {
    if (pending) return;
    const status = direction > 0 ? "interested" : "ignore";
    const front = card.current;
    setPending(status);
    setFailed(false);
    try {
      await axios.post(
        `${BASE_URL}/request/send/${status}/${user._id}`,
        {},
        { withCredentials: true },
      );
    } catch {
      front.removeAttribute("style");
      setPending(null);
      setFailed(true);
      return;
    }

    if (
      front.isConnected &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const exit = front.animate(
        [
          { transform: getComputedStyle(front).transform, opacity: 1 },
          {
            transform: `translateX(${direction * 105}vw) rotate(${direction * 12}deg)`,
            opacity: 0,
          },
        ],
        { duration: 260, easing: "ease-in", fill: "forwards" },
      );
      await exit.finished.catch(() => {});
    }
    dispatch(removeFromFeed(user._id));
    setPending(null);
  }

  function start(event) {
    if (
      pending ||
      drag.current ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.target.closest("button, dialog, a")
    )
      return;
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      threshold: Math.min(125, target.clientWidth * 0.25),
    };
  }

  function move(event) {
    const origin = drag.current;
    if (origin?.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!origin.horizontal) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        drag.current = null;
        return;
      }
      origin.horizontal = true;
    }
    const front = event.currentTarget;
    front.dataset.dragging = "true";
    front.dataset.choice = dx > 0 ? "Connect" : "Ignore";
    front.style.setProperty("--distance", `${dx}px`);
    front.style.setProperty(
      "--tilt",
      `${Math.max(-9, Math.min(9, dx / 32))}deg`,
    );
    front.style.setProperty(
      "--strength",
      Math.min(1, Math.abs(dx) / origin.threshold),
    );
  }

  function end(event) {
    const origin = drag.current;
    if (origin?.id !== event.pointerId) return;
    drag.current = null;
    const front = event.currentTarget;
    delete front.dataset.dragging;
    const dx = event.clientX - origin.x;
    if (
      event.type === "pointerup" &&
      origin.horizontal &&
      Math.abs(dx) >= origin.threshold &&
      Math.abs(dx) > Math.abs(event.clientY - origin.y)
    ) {
      choose(Math.sign(dx));
    } else {
      front.removeAttribute("style");
      delete front.dataset.choice;
    }
  }

  function onKeyDown(event) {
    if (
      event.target !== event.currentTarget ||
      event.repeat ||
      drag.current ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      choose(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  return (
    <div>
      <div
        className="relative isolate rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500"
        role="group"
        tabIndex={0}
        aria-label={`Developer profile, ${user.firstName}`}
        aria-describedby="swipe-help"
        aria-keyshortcuts="ArrowLeft ArrowRight"
        onKeyDown={onKeyDown}
      >
        {count > 2 && (
          <div
            aria-hidden="true"
            className="deck-layer inset-x-[6%] translate-y-6"
          />
        )}
        {count > 1 && (
          <div
            aria-hidden="true"
            className="deck-layer inset-x-[3%] translate-y-3"
          />
        )}
        <div
          key={user._id}
          ref={card}
          className="deck-front"
          aria-busy={!!pending}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
        >
          <UserCard user={user} inFeed />
        </div>
      </div>
      <div
        className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-base-content/80 sm:gap-x-12"
        id="swipe-help"
      >
        <span className="flex items-center gap-2">
          <ArrowLeft size={18} /> Swipe left to ignore
        </span>
        <span className="flex items-center gap-2">
          Swipe right to connect <ArrowRight size={18} />
        </span>
        <span className="sr-only">
          You can also use the left and right arrow keys.
        </span>
      </div>
      <p role="status" className="mt-3 text-center text-sm">
        {failed
          ? "Couldn’t save your choice. Swipe again to retry."
          : pending === "interested"
            ? "Sending request…"
            : pending
              ? "Skipping profile…"
              : ""}
      </p>
    </div>
  );
}
