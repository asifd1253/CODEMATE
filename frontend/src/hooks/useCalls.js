import { useCallback, useEffect, useRef, useState } from "react";
import { chat, fullName } from "../utils/chat";

function release(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

async function description(pc, type) {
  await pc.setLocalDescription(
    type === "offer" ? await pc.createOffer() : await pc.createAnswer(),
  );
  // Send one complete session description, including local network candidates.
  if (pc.iceGatheringState !== "complete") {
    await new Promise((resolve) => {
      const timer = setTimeout(done, 4500);
      function done() {
        clearTimeout(timer);
        pc.removeEventListener("icegatheringstatechange", check);
        resolve();
      }
      function check() {
        if (pc.iceGatheringState === "complete") done();
      }
      pc.addEventListener("icegatheringstatechange", check);
      check();
    });
  }
  return pc.localDescription.sdp;
}

export function useCalls(device, stream) {
  const ref = useRef(null);
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState("");
  const update = useCallback((call, changes) => {
    if (ref.current !== call) return;
    Object.assign(call, changes);
    setSession({ ...call });
  }, []);
  const signal = useCallback(
    (call, type, extra = {}) =>
      chat.post(
        call.peer + "/call",
        { type, id: call.id, device, ...extra },
        { timeout: 10000 },
      ),
    [device],
  );

  const finish = useCallback(
    (call, message = "", notify = true) => {
      if (!call || ref.current !== call) return;
      ref.current = null;
      clearTimeout(call.deadline);
      clearTimeout(call.disconnected);
      clearInterval(call.ping);
      call.pc?.close();
      release(call.local);
      release(call.remote);
      if (notify && call.sent) signal(call, "end").catch(() => {});
      setSession(null);
      setNotice(message);
    },
    [signal],
  );

  const open = useCallback(
    (data) => {
      const call = { ...data, muted: false, cameraOff: false };
      ref.current = call;
      call.deadline = setTimeout(() => finish(call, "No answer."), 40000);
      setNotice("");
      update(call, {});
      return call;
    },
    [finish, update],
  );

  const prepare = useCallback(
    async (call) => {
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
        throw Error("unsupported");
      const local = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: call.video,
      });
      if (ref.current !== call) return release(local);
      update(call, { local });
      const { data: iceServers } = await chat.get("ice");
      if (ref.current !== call) return;
      const pc = new RTCPeerConnection({ iceServers });
      call.pc = pc;
      local.getTracks().forEach((track) => pc.addTrack(track, local));
      pc.ontrack = (event) => update(call, { remote: event.streams[0] });
      pc.onconnectionstatechange = () => {
        if (ref.current !== call) return;
        if (pc.connectionState === "connected") {
          clearTimeout(call.deadline);
          clearTimeout(call.disconnected);
          update(call, {
            phase: "connected",
            started: call.started || Date.now(),
          });
          call.ping ??= setInterval(
            () =>
              signal(call, "ping").catch((err) => {
                if (err.response) finish(call, "Call ended.", false);
              }),
            15000,
          );
        } else if (pc.connectionState === "failed") {
          finish(call, "Couldn’t connect the call. Check your network.");
        } else if (pc.connectionState === "disconnected") {
          update(call, { phase: "reconnecting" });
          clearTimeout(call.disconnected);
          call.disconnected = setTimeout(
            () => finish(call, "Connection lost."),
            12000,
          );
        }
      };
    },
    [finish, signal, update],
  );

  async function initiate(call, incoming) {
    try {
      update(call, { phase: "permission" });
      await prepare(call);
      if (ref.current !== call) return;
      call.sent = true;
      update(call, { phase: incoming ? "connecting" : "ringing" });
      await signal(call, incoming ? "accept" : "invite", { video: call.video });
    } catch (err) {
      const status = err.response?.status;
      const message =
        status === 404
          ? "This connection is offline."
          : status === 409
            ? "The line is busy."
            : status === 410
              ? "Call no longer available."
              : err.message === "unsupported"
                ? "Calls require HTTPS or localhost and a compatible browser."
                : err.name === "NotAllowedError"
                  ? "Allow access to your microphone" +
                    (call.video ? " and camera." : ".")
                  : "Unable to start the call. Check your devices and connection.";
      finish(call, message);
    }
  }

  useEffect(() => {
    if (!stream) return;
    async function receive(event) {
      const data = JSON.parse(event.data);
      const call = ref.current;
      if (data.type === "invite") {
        if (call) {
          signal({ peer: data.from, id: data.id }, "end").catch(() => {});
          return;
        }
        open({
          id: data.id,
          peer: data.from,
          name: data.name,
          video: data.video,
          phase: "incoming",
          sent: true,
        });
        return;
      }
      if (!call || call.id !== data.id) return;
      if (data.type === "claimed") {
        if (data.device !== device) finish(call, "", false);
        return;
      }
      if (data.type === "end") {
        finish(
          call,
          data.reason === "declined"
            ? "Call declined."
            : data.reason === "timeout"
              ? "Call timed out."
              : "Call ended.",
          false,
        );
        return;
      }
      if (data.from !== call.peer || !call.pc) return;
      try {
        if (data.type === "accept" || data.type === "offer") {
          clearTimeout(call.deadline);
          call.deadline = setTimeout(
            () => finish(call, "Couldn’t connect the call."),
            35000,
          );
          update(call, { phase: "connecting" });
          if (data.type === "offer")
            await call.pc.setRemoteDescription({
              type: "offer",
              sdp: data.sdp,
            });
          const type = data.type === "offer" ? "answer" : "offer";
          const sdp = await description(call.pc, type);
          if (ref.current === call) await signal(call, type, { sdp });
        } else if (data.type === "answer") {
          await call.pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
        }
      } catch {
        finish(call, "Unable to connect this call.");
      }
    }
    stream.addEventListener("call", receive);
    return () => stream.removeEventListener("call", receive);
  }, [device, finish, open, signal, stream, update]);

  useEffect(() => {
    function cleanup() {
      const call = ref.current;
      if (call) finish(call, "", call.phase !== "incoming");
    }
    window.addEventListener("pagehide", cleanup);
    return () => {
      window.removeEventListener("pagehide", cleanup);
      cleanup();
    };
  }, [finish]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  return {
    session,
    notice,
    dismiss: () => setNotice(""),
    start(person, video) {
      if (ref.current) return;
      if (stream?.readyState !== 1)
        return setNotice("Wait for chat to reconnect.");
      const call = open({
        id: Array.from(crypto.getRandomValues(new Uint32Array(5))).join("-"),
        peer: person._id,
        name: fullName(person),
        video,
      });
      initiate(call, false);
    },
    accept() {
      if (ref.current?.phase === "incoming") initiate(ref.current, true);
    },
    end() {
      finish(ref.current);
    },
    toggle(kind) {
      const call = ref.current;
      const key = kind === "audio" ? "muted" : "cameraOff";
      call.local
        .getTracks()
        .filter((track) => track.kind === kind)
        .forEach((track) => {
          track.enabled = call[key];
        });
      update(call, { [key]: !call[key] });
    },
  };
}
