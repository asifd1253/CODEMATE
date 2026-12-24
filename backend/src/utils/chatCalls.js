const { emit } = require("./chatEvents");

// One active call per account. SDP and media are never stored.
const active = new Map();
const validKey = (value) =>
  typeof value === "string" && /^[\w-]{12,80}$/.test(value);

function iceServers(req, res) {
  const servers = [
    { urls: process.env.CHAT_STUN_URL || "stun:stun.l.google.com:19302" },
  ];
  const { CHAT_TURN_URL, CHAT_TURN_USERNAME, CHAT_TURN_PASSWORD } = process.env;
  if (CHAT_TURN_URL && CHAT_TURN_USERNAME && CHAT_TURN_PASSWORD) {
    servers.push({
      urls: CHAT_TURN_URL,
      username: CHAT_TURN_USERNAME,
      credential: CHAT_TURN_PASSWORD,
    });
  }
  res.json(servers);
}

function finish(call, reason) {
  clearTimeout(call.timer);
  for (const user of [call.caller, call.receiver]) {
    active.delete(user);
    emit(
      user,
      "call",
      { id: call.id, type: "end", reason },
      call.devices[user],
    );
  }
}

function expire(call, ms) {
  clearTimeout(call.timer);
  call.timer = setTimeout(() => finish(call, "timeout"), ms);
  call.timer.unref();
}

function signalCall(req, res) {
  const me = String(req.user._id);
  const peer = req.params.peer.toLowerCase();
  const { id, type, device, video, sdp } = req.body ?? {};
  if (!validKey(id) || !validKey(device)) return res.sendStatus(400);

  if (type === "invite") {
    if (typeof video !== "boolean") return res.sendStatus(400);
    if (active.has(me) || active.has(peer)) return res.sendStatus(409);
    const call = {
      id,
      caller: me,
      receiver: peer,
      devices: { [me]: device },
      phase: "ringing",
    };
    const sent = emit(peer, "call", {
      id,
      type,
      video,
      from: me,
      name: [req.user.firstName, req.user.lastName].filter(Boolean).join(" "),
    });
    if (!sent) return res.sendStatus(404);
    active.set(me, call);
    active.set(peer, call);
    expire(call, 35000);
    return res.sendStatus(204);
  }

  const call = active.get(me);
  if (
    !call ||
    call !== active.get(peer) ||
    call.id !== id ||
    (call.devices[me] && call.devices[me] !== device)
  )
    return res.sendStatus(410);

  if (type === "end") {
    finish(
      call,
      call.phase === "ringing" && me === call.receiver ? "declined" : "ended",
    );
    return res.sendStatus(204);
  }
  if (type === "accept" && call.phase === "ringing" && me === call.receiver) {
    call.devices[me] = device;
    call.phase = "offer";
    emit(me, "call", { id, type: "claimed", device });
    expire(call, 45000);
  } else if (type === "ping" && call.phase === "connected") {
    call.seen[me] = Date.now();
    if (Date.now() - call.seen[peer] > 45000) {
      finish(call, "timeout");
      return res.sendStatus(410);
    }
    expire(call, 50000);
    return res.sendStatus(204);
  } else if (
    (type === "offer" && call.phase === "offer" && me === call.caller) ||
    (type === "answer" && call.phase === "answer" && me === call.receiver)
  ) {
    if (typeof sdp !== "string" || !sdp.startsWith("v=0") || sdp.length > 64000)
      return res.sendStatus(400);
    call.phase = type === "offer" ? "answer" : "connected";
    if (type === "answer") {
      call.seen = { [me]: Date.now(), [peer]: Date.now() };
      expire(call, 50000);
    }
  } else {
    return res.sendStatus(409);
  }
  const payload = { id, type, from: me };
  if (type === "offer" || type === "answer") payload.sdp = sdp;
  if (!emit(peer, "call", payload, call.devices[peer])) {
    finish(call, "ended");
    return res.sendStatus(410);
  }
  res.sendStatus(204);
}

module.exports = { signalCall, iceServers };
