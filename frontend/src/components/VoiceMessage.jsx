import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { chat } from "../utils/chat";

export function VoicePlayer({ peer, row, file }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const [load, setLoad] = useState(!!file);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    let objectUrl;
    async function fetchAudio() {
      try {
        const blob =
          file ||
          new Blob(
            [
              (
                await chat.get(peer + "/files/" + row._id, {
                  responseType: "blob",
                  signal: controller.signal,
                })
              ).data,
            ],
            { type: row.file.voiceType },
          );
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          setLoad(false);
        }
      }
    }
    fetchAudio();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [load, file, peer, row?._id, row?.file.voiceType]);

  if (!load)
    return (
      <button
        type="button"
        className="voice-load"
        onClick={() => setLoad(true)}
      >
        <Play size={17} />
        {failed ? "Retry voice message" : "Play voice message"}
      </button>
    );
  return url ? (
    <audio
      className="voice-player"
      aria-label="Voice message"
      controls
      src={url}
      autoPlay={!file}
    />
  ) : (
    <span>Loading audio…</span>
  );
}

export function VoiceRecorder({
  interrupted,
  signal,
  onReady,
  onCancel,
  onError,
}) {
  const recorder = useRef(null);
  const [phase, setPhase] = useState("starting");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let stopped = false;
    let stream;
    let timer;
    const chunks = [];
    function close() {
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      signal("idle");
    }
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
          throw Error("unsupported");
        }
        const mimeType = [
          "audio/webm;codecs=opus",
          "audio/mp4",
          "audio/ogg;codecs=opus",
        ].find((type) => MediaRecorder.isTypeSupported(type));
        if (!mimeType) throw Error("unsupported");
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (stopped) return close();
        const rec = new MediaRecorder(stream, {
          mimeType,
          audioBitsPerSecond: 64000,
        });
        recorder.current = rec;
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        rec.onerror = () => {
          if (stopped) return;
          stopped = true;
          close();
          onError("Recording failed. Check your microphone.");
        };
        rec.onstop = () => {
          close();
          if (stopped) return;
          const type = mimeType.split(";")[0];
          const ext = type === "audio/mp4" ? "m4a" : type.split("/")[1];
          onReady(new File(chunks, "Voice message." + ext, { type }));
        };
        rec.start(1000);
        setPhase("recording");
        signal("recording");
        let elapsed = 0;
        timer = setInterval(() => {
          if (rec.state !== "recording") return;
          signal("recording");
          setSeconds(++elapsed);
          if (elapsed >= 300) rec.stop();
        }, 1000);
      } catch (error) {
        close();
        if (!stopped)
          onError(
            error.message === "unsupported"
              ? "Recording requires HTTPS or localhost and a supported browser."
              : "Microphone unavailable. Check your browser permissions.",
          );
      }
    }
    // Defer the permission prompt until after React's development effect check.
    const kickoff = setTimeout(start, 0);
    return () => {
      stopped = true;
      clearTimeout(kickoff);
      if (recorder.current && recorder.current.state !== "inactive")
        recorder.current.stop();
      close();
    };
  }, [signal, onReady, onError]);

  useEffect(() => {
    if (!interrupted) return;
    const rec = recorder.current;
    if (!rec) onCancel();
    else if (rec.state !== "inactive") rec.stop();
  }, [interrupted, onCancel]);
  const paused = phase === "paused";
  function pause() {
    const rec = recorder.current;
    if (!rec || rec.state === "inactive") return;
    if (paused) rec.resume();
    else rec.pause();
    setPhase(paused ? "recording" : "paused");
    signal(paused ? "recording" : "idle");
  }

  return (
    <div className="compose-row recording-controls">
      <button type="button" aria-label="Discard recording" onClick={onCancel}>
        <Trash2 size={19} />
      </button>
      <span className="flex flex-1 items-center gap-2 text-sm tabular-nums">
        <Mic size={17} className={paused ? "" : "text-red-500"} />
        {phase === "starting"
          ? "Allow mic"
          : Math.floor(seconds / 60) +
            ":" +
            String(seconds % 60).padStart(2, "0")}
      </span>
      <button
        type="button"
        disabled={phase === "starting"}
        onClick={pause}
        aria-label={paused ? "Resume recording" : "Pause recording"}
      >
        {paused ? <Play size={19} /> : <Pause size={19} />}
      </button>
      <button
        type="button"
        className="send-message"
        aria-label="Stop and preview"
        disabled={phase === "starting"}
        onClick={() => recorder.current.stop()}
      >
        <Square size={16} fill="currentColor" />
      </button>
    </div>
  );
}
