// Live events are scoped to authenticated users and, for calls, individual tabs.
const streams = new Map();

function subscribe(req, res) {
  const key = String(req.user._id);
  res.chatDevice = req.query.device;
  res.set({
    "Content-Type": "text/event-stream",
    "X-Accel-Buffering": "no",
    "Cache-Control": "no-store, no-transform",
  });
  res.write("retry: 2000\n\n");
  const clients = streams.get(key) ?? new Set();
  streams.set(key, clients);
  clients.add(res);
  const heartbeat = setInterval(() => res.write(": keep-alive\n\n"), 20000);
  // Periodically reconnect through the authentication middleware.
  const expiry = setTimeout(() => res.end(), 5 * 60 * 1000);
  res.on("close", () => {
    clearInterval(heartbeat);
    clearTimeout(expiry);
    clients.delete(res);
    if (!clients.size) streams.delete(key);
  });
}

function notify(...ids) {
  for (const id of ids) {
    for (const stream of streams.get(String(id)) ?? []) {
      stream.write("data: refresh\n\n");
    }
  }
}

function emit(user, event, data, device) {
  let delivered = false;
  for (const stream of streams.get(String(user)) ?? []) {
    if (device && stream.chatDevice !== device) continue;
    if (event === "call" && !stream.chatDevice) continue;
    stream.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    delivered = true;
  }
  return delivered;
}

module.exports = { subscribe, notify, emit };
