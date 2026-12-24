# CODEMATE API'S

# authRouter

- POST /signup
- POST /login
- POST /logout

# profileRouter

- GET /profile/view
- PATCH /profile/update
- PATCH /profile/password

# connectionRequestRouter

- POST /request/send/interested/:id
- POST /request/send/ignored/:id
  ----- POST /request/send/:status/:toUserId

- POST /request/review/accepted/:requestId
- POST /request/review/rejected/:requestId
  ----- POST /request/review/:status/:requestId

# userRouter

- GET /user/requests/received
- GET /user/network
- GET /user/feed/ - Gets you the profiles of other users in the platform

# Notes for feed api

/feed?page=1&limit=10 -> 1 to 10 ==> .skip(0) & .limit(10)
/feed?page=2&limit=10 -> 11 to 20 ==> .skip(10) & .limit(10)
/feed?page=3&limit=10 -> 21 to 30 ==> .skip(20) & .limit(10)

.skip() -> skip from 1st
.limit() -> start from nth

## Direct messages

The frontend opens `/chat` or `/chat/:peer`, where `peer` is the other user's ID.
All chat API calls require the login cookie and a completed profile photo.
The server checks the accepted connection in either direction for every
conversation request, including downloads. POST requests require the
`X-CodeMate-Chat: 1` header.

| Endpoint | Behavior |
| --- | --- |
| GET /chat | List accepted contacts, last message previews and unread counts. |
| GET /chat/events?device=<tab ID> | Subscribe to server-sent refresh signals, activity, read receipts and calls. Refresh the inbox on open, reconnect and each unnamed signal. |
| POST /chat/:peer/activity | Send a transient `state` of `typing`, `recording` or `idle`. The receiver clears stale indicators after five seconds. |
| POST /chat/:peer/call | Send a session ID, tab ID (`device`) and signal type. Invite with a boolean `video`, accept, exchange WebRTC offer and answer, then ping or end. |
| GET /chat/ice | Return the STUN and optional TURN configuration for browser calls. |
| GET /chat/:peer | Return up to 40 messages in chronological order. Use `?before=<oldest message ID>` for earlier messages. |
| POST /chat/:peer | Send multipart fields `clientId`, `text` (up to 4,000 characters) and optionally one `file` (up to 8 MiB). Text can be empty when sending a file. Reuse the same client ID when retrying a send. |
| POST /chat/:peer/read | Mark incoming messages through the message ID in the JSON field `through` as read. |
| GET /chat/:peer/files/:id | Download the attachment for message `id` in that conversation. |

### Operations

The microphone records up to five minutes per voice note. Voice notes use the
file endpoint and include a multipart `voice=1` field. Supported audio containers
are WebM, MP4 and Ogg. Browser playback support depends on the device.

Audio and video calls require localhost or HTTPS and user permission. Keep
the app open to receive calls. Both participants must reach the same Node
process. The server forwards signaling events and keeps transient call state.
It does not record calls. Declining or ending a call releases the devices.

The default STUN endpoint is `stun:stun.l.google.com:19302`. Override it via
`CHAT_STUN_URL`. For networks that require a relay, configure `CHAT_TURN_URL`,
`CHAT_TURN_USERNAME` and `CHAT_TURN_PASSWORD` on the backend and restart it.
Use dedicated, limited TURN credentials intended for distribution to clients.
Authenticated users can see the ICE configuration. Never supply an
administrative password or a TURN signing secret.

Messages and attachment bytes are stored together in MongoDB. Deleting an account
removes its conversations and files for both participants. The service can read
the contents. Attachments are served as downloads without a malware scan.

For reverse proxies, allow at least 9 MiB per upload, disable response buffering
on the events route and allow idle times longer than the 20-second heartbeat.
Live signals stay within one Node process. For multiple server instances, use a
shared notification service. The browser also refreshes the visible inbox every
30 seconds to recover missed updates.

To run integration tests from the repository root, set `CHAT_TEST_PORT` to
the port of a disposable local MongoDB instance, then run
`node --test backend/test/chat.test.js`. The test creates a randomly named
database on loopback and removes that database after the test.
