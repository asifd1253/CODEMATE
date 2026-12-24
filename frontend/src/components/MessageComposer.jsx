import { useCallback, useRef, useState } from "react";
import { FileText, Paperclip, Send, X, Mic } from "lucide-react";
import { useSendActivity } from "../hooks/useChatActivity";
import { useLiveChat } from "../hooks/useLiveChat";
import { VoiceRecorder, VoicePlayer } from "./VoiceMessage";
import { chat, fileSize } from "../utils/chat";

export default function MessageComposer({ peer, onSent }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(null);
  const picker = useRef(null);
  const input = useRef(null);
  const clientId = useRef(null);
  const busy = progress !== null;
  const signal = useSendActivity(peer);
  const { inCall } = useLiveChat();
  const [recording, setRecording] = useState(false);
  const [voice, setVoice] = useState(false);
  const recordingError = useCallback((message) => {
    setRecording(false);
    setError(message);
  }, []);
  const preview = useCallback((audio) => {
    setRecording(false);
    if (!audio.size || audio.size > 8388608)
      return setError("Recording is empty or too large. Please try again.");
    clientId.current = null;
    setFile(audio);
    setVoice(true);
  }, []);

  function attach(files) {
    if (busy || recording) return;
    setVoice(false);
    setError("");
    clientId.current = null;
    setFile(null);
    if (files.length > 1) return setError("Attach one file at a time.");
    const next = files[0];
    if (!next) return;
    if (!next.size || next.size > 8 * 1024 * 1024)
      return setError("Choose a non-empty file up to 8 MB.");
    setFile(next);
  }

  async function send(event) {
    event.preventDefault();
    if (recording || busy || (!text.trim() && !file)) return;
    signal("idle");
    setProgress(0);
    setError("");
    try {
      clientId.current ??= Array.from(
        crypto.getRandomValues(new Uint32Array(4)),
      ).join("-");
      const body = new FormData();
      body.set("clientId", clientId.current);
      body.set("text", text);
      if (file) body.set("file", file);
      if (voice) body.set("voice", "1");
      const { data } = await chat.post(peer, body, {
        timeout: 120000,
        onUploadProgress: (event) => {
          if (event.total)
            setProgress((previous) =>
              previous === null
                ? null
                : Math.round((event.loaded * 100) / event.total),
            );
        },
      });
      onSent(data);
      setText("");
      setFile(null);
      setVoice(false);
      clientId.current = null;
      if (input.current) input.current.style.height = "";
    } catch (err) {
      const status = err.response?.status;
      setError(
        status === 413
          ? "File exceeds the upload limit."
          : status === 403
            ? "Only accepted connections can exchange messages."
            : "Couldn’t send. Check your connection and try again.",
      );
    } finally {
      setProgress(null);
      requestAnimationFrame(() => input.current?.focus());
    }
  }

  return (
    <form
      className="message-compose"
      onSubmit={send}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length) attach(e.dataTransfer.files);
      }}
    >
      {error && (
        <div className="chat-warning" role="alert">
          {error}
        </div>
      )}
      {file && (
        <div className="file-preview">
          {voice ? (
            <VoicePlayer file={file} />
          ) : (
            <>
              <FileText size={18} />
              <span className="truncate">{file.name}</span>
            </>
          )}
          {(!voice || busy) && (
            <small className="shrink-0">
              {busy ? progress + "%" : fileSize(file.size)}
            </small>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => attach([])}
            aria-label="Remove attachment"
          >
            <X size={18} />
          </button>
        </div>
      )}
      {recording ? (
        <VoiceRecorder
          interrupted={inCall}
          signal={signal}
          onReady={preview}
          onError={recordingError}
          onCancel={() => setRecording(false)}
        />
      ) : (
        <div className="compose-row">
          <input
            hidden
            type="file"
            ref={picker}
            onChange={(e) => {
              attach(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => picker.current.click()}
            title="Attach one file up to 8 MB"
            aria-label="Attach file up to 8 MB"
          >
            <Paperclip size={20} />
          </button>
          <textarea
            rows={1}
            ref={input}
            value={text}
            disabled={busy}
            maxLength={4000}
            aria-label="Message"
            placeholder="Write a message…"
            onBlur={() => signal("idle")}
            onChange={(e) => {
              setText(e.target.value);
              signal(e.target.value.trim() ? "typing" : "idle");
              clientId.current = null;
              e.target.style.height = "auto";
              e.target.style.height = e.target.scrollHeight + "px";
            }}
            onPaste={(e) => {
              if (e.clipboardData.files.length) {
                e.preventDefault();
                attach(e.clipboardData.files);
              }
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                window.matchMedia("(pointer: fine)").matches
              ) {
                e.preventDefault();
                e.currentTarget.form.requestSubmit();
              }
            }}
          />
          {!file && !busy && (
            <button
              type="button"
              title="Record voice message"
              aria-label="Record voice message"
              disabled={inCall}
              onClick={() => {
                setError("");
                setRecording(true);
              }}
            >
              <Mic size={20} />
            </button>
          )}
          <button
            className="send-message"
            type="submit"
            aria-label="Send message"
            disabled={busy || (!text.trim() && !file)}
          >
            {busy ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              <Send size={19} />
            )}
          </button>
        </div>
      )}
      <div className="compose-hint">
        <span>
          {recording ? "Stop to preview · 5 min max" : "One file up to 8 MB"}
        </span>
        <span>{text.length} / 4000</span>
      </div>
    </form>
  );
}
