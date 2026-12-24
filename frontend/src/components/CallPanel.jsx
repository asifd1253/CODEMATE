import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff, X } from "lucide-react";

// Measure the incoming track locally. No audio samples leave the call.
function SpeakingIndicator({ stream }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!window.AudioContext || !stream.getAudioTracks().length) return;
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let lastVoice = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += value * value;
      if (energy / samples.length > 0.0004) lastVoice = Date.now();
      setSpeaking(Date.now() - lastVoice < 400);
    }, 100);
    return () => {
      clearInterval(timer);
      source.disconnect();
      context.close();
    };
  }, [stream]);

  return <span className="speaking-status">{speaking && "Speaking"}</span>;
}

function VideoFeed({ stream, local }) {
  const video = useRef(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const element = video.current;
    element.srcObject = stream;
    let active = true;
    element
      .play()
      .then(() => {
        if (active) setBlocked(false);
      })
      .catch(() => {
        if (active) setBlocked(true);
      });
    return () => {
      active = false;
      element.srcObject = null;
    };
  }, [stream]);
  return (
    <>
      <video
        ref={video}
        className={local ? "call-local" : "call-remote"}
        autoPlay
        playsInline
        muted={local}
      />
      {blocked && !local && (
        <button
          className="call-resume"
          onClick={() => video.current.play().then(() => setBlocked(false))}
        >
          Play call audio
        </button>
      )}
    </>
  );
}

function CallTime({ started }) {
  const [time, setTime] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((time - started) / 1000));
  return (
    <>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </>
  );
}

export function CallPanel({
  session: call,
  notice,
  dismiss,
  accept,
  end,
  toggle,
}) {
  const dialog = useRef(null);
  const visible = !!call;
  useEffect(() => {
    if (!visible) return;
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, [visible]);
  if (!call)
    return (
      notice && (
        <div role="status" className="call-notice">
          {notice}
          <button aria-label="Dismiss" onClick={dismiss}>
            <X size={16} />
          </button>
        </div>
      )
    );
  const incoming = call.phase === "incoming";
  const status = {
    incoming: "Incoming",
    ringing: "Calling…",
    permission: "Waiting for device access…",
    connecting: "Connecting…",
    reconnecting: "Reconnecting…",
  };
  return (
    <dialog
      className="call-panel"
      ref={dialog}
      aria-label="Call"
      onCancel={(e) => {
        e.preventDefault();
        end();
      }}
    >
      <div className="call-identity">
        <span>
          {incoming && "Incoming "}
          {call.video ? "Video call" : "Audio call"}
        </span>
        <h2>{call.name}</h2>
        {call.phase === "connected" && call.remote && (
          <SpeakingIndicator stream={call.remote} />
        )}
        {!incoming && (
          <p>
            {call.phase === "connected" ? (
              <CallTime started={call.started} />
            ) : (
              status[call.phase]
            )}
          </p>
        )}
      </div>
      <div className={call.video && call.local ? "call-stage" : "audio-stage"}>
        {call.remote && <VideoFeed stream={call.remote} local={false} />}
        {call.video && call.local && !call.cameraOff && (
          <VideoFeed stream={call.local} local />
        )}
        {(!call.video || !call.remote) && <span>{call.name[0]}</span>}
      </div>
      <div className="call-controls">
        {incoming && (
          <button
            className="call-accept"
            onClick={accept}
            aria-label="Accept call"
          >
            {call.video ? <Video /> : <Phone />} Accept
          </button>
        )}
        {call.local && (
          <button
            onClick={() => toggle("audio")}
            aria-label={call.muted ? "Unmute" : "Mute"}
          >
            {call.muted ? <MicOff /> : <Mic />}
          </button>
        )}
        {call.video && call.local && (
          <button
            onClick={() => toggle("video")}
            aria-label={call.cameraOff ? "Enable camera" : "Disable camera"}
          >
            {call.cameraOff ? <VideoOff /> : <Video />}
          </button>
        )}
        <button
          className="call-end"
          onClick={end}
          aria-label={incoming ? "Decline call" : "End call"}
        >
          <PhoneOff />
          {incoming && "Decline"}
        </button>
      </div>
    </dialog>
  );
}
