/*
  ONLINE PLAY TRANSPORT
  The host's browser runs the game. Every device talks through a free public MQTT relay
  over a secure WebSocket, so no server or account is needed.

  Topics (all under PREFIX):
    rooms/<roomId>            retained room listing that hosts publish (cleared when the host leaves)
    room/<roomId>/up          players -> host
    room/<roomId>/all         host -> everyone in the room
    room/<roomId>/to/<id>     host -> one player

  Add ?broker=ws://localhost:8888 to the page address to use a different relay (used for testing).
*/
window.NET = (function () {
  const PREFIX = "culinarychaos/v1";
  const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://test.mosquitto.org:8081/mqtt"
  ];
  const override = new URLSearchParams(location.search).get("broker");
  const rid = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");

  // one id per browser tab, kept across refreshes so a player can rejoin their seat
  let myId = null;
  try { myId = sessionStorage.getItem("cc.clientId"); } catch (e) { /* storage blocked */ }
  if (!myId) { myId = rid(10); try { sessionStorage.setItem("cc.clientId", myId); } catch (e) { /* ignore */ } }
  const hostRoomId = rid(10);   // used if this tab hosts a room

  let client = null, broker = null, connecting = null;
  let roomId = null, role = null;
  const listeners = new Set();
  const rooms = new Map();          // roomId -> { info, seen }
  let roomWatchers = new Set();

  function topic(...parts) { return [PREFIX, ...parts].join("/"); }

  function tryConnect(url) {
    return new Promise((resolve, reject) => {
      const c = window.mqtt.connect(url, {
        clientId: "cc_" + myId + "_" + rid(4),
        clean: true, connectTimeout: 7000, reconnectPeriod: 0, keepalive: 30,
        will: { topic: topic("rooms", hostRoomId), payload: "", retain: true, qos: 1 }
      });
      const cleanup = () => { clearTimeout(t); c.off("connect", onConnect); c.off("error", onError); c.off("close", onClose); };
      const fail = (err) => { cleanup(); try { c.end(true); } catch (e) { /* ignore */ } reject(err || new Error("connect failed")); };
      const onConnect = () => { cleanup(); resolve(c); };
      const onError = (e) => fail(e);
      const onClose = () => fail(new Error("closed"));
      const t = setTimeout(() => fail(new Error("timeout")), 8000);
      c.on("connect", onConnect); c.on("error", onError); c.on("close", onClose);
    });
  }

  async function connect() {
    if (client && client.connected) return broker;
    if (connecting) return connecting;
    const list = override ? [override] : BROKERS;
    connecting = (async () => {
      let lastErr = null;
      for (const url of list) {
        try {
          client = await tryConnect(url);
          broker = url;
          client.options.reconnectPeriod = 3000;   // after a good first connection, keep reconnecting
          client.on("message", onMessage);
          client.on("error", () => { /* reconnect handles it */ });
          emit({ t: "_net", status: "connected", broker });
          client.on("reconnect", () => emit({ t: "_net", status: "reconnecting" }));
          client.on("connect", () => emit({ t: "_net", status: "connected", broker }));
          client.on("offline", () => emit({ t: "_net", status: "offline" }));
          return url;
        } catch (e) { lastErr = e; }
      }
      throw lastErr || new Error("No relay answered");
    })();
    try { return await connecting; } finally { connecting = null; }
  }

  function pub(t, obj, opts = {}) {
    if (!client) return;
    client.publish(t, obj === "" ? "" : JSON.stringify(obj), { qos: 1, retain: !!opts.retain });
  }
  function sub(t) { return new Promise((res) => client.subscribe(t, { qos: 1 }, () => res())); }
  function unsub(t) { if (client) client.unsubscribe(t); }

  function onMessage(t, buf) {
    const raw = buf.toString();
    const parts = t.split("/");
    // rooms listing
    if (parts[2] === "rooms") {
      const id = parts[3];
      if (!raw) { rooms.delete(id); return notifyRooms(); }
      try {
        const info = JSON.parse(raw);
        // a retained listing from a host whose clock says it is old is probably dead
        if (Date.now() - (info.ts || 0) > 90000) { rooms.delete(id); return notifyRooms(); }
        rooms.set(id, { info, seen: Date.now() });
        notifyRooms();
      } catch (e) { /* ignore bad data */ }
      return;
    }
    let msg; try { msg = JSON.parse(raw); } catch (e) { return; }
    if (parts[2] === "room" && parts[3] === roomId) {
      if (parts[4] === "up" && role === "host") emit(msg);
      if (parts[4] === "all" && role === "client") emit(msg);
      if (parts[4] === "to" && parts[5] === myId) emit(msg);
    }
  }
  function emit(msg) { listeners.forEach((fn) => { try { fn(msg); } catch (e) { console.error(e); } }); }
  function liveRooms() {
    const now = Date.now();
    return [...rooms.entries()].filter(([, r]) => now - r.seen < 45000).map(([id, r]) => Object.assign({ id }, r.info));
  }
  function notifyRooms() { const list = liveRooms(); roomWatchers.forEach((fn) => fn(list)); }
  setInterval(() => { if (roomWatchers.size) notifyRooms(); }, 5000);

  return {
    get myId() { return myId; },
    get broker() { return broker; },
    get roomId() { return roomId; },
    get role() { return role; },
    get connected() { return !!(client && client.connected); },
    connect,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    async watchRooms(fn) {
      roomWatchers.add(fn);
      await connect();
      await sub(topic("rooms", "+"));
      fn(liveRooms());
      return () => { roomWatchers.delete(fn); };
    },

    /* host side */
    async host() {
      await connect();
      roomId = hostRoomId; role = "host";
      await sub(topic("room", roomId, "up"));
      return roomId;
    },
    publishRoom(info) { if (role === "host") pub(topic("rooms", roomId), Object.assign({}, info, { ts: Date.now() }), { retain: true }); },
    closeRoom() {
      if (role !== "host") return;
      pub(topic("rooms", roomId), "", { retain: true });
      unsub(topic("room", roomId, "up"));
      roomId = null; role = null;
    },
    broadcast(msg) { if (role === "host") pub(topic("room", roomId, "all"), msg); },
    sendTo(id, msg) { if (role === "host") pub(topic("room", roomId, "to", id), msg); },

    /* player side */
    async enter(id) {
      await connect();
      if (roomId && role === "client") this.leave();
      roomId = id; role = "client";
      await sub(topic("room", roomId, "all"));
      await sub(topic("room", roomId, "to", myId));
    },
    send(msg) { if (role === "client") pub(topic("room", roomId, "up"), Object.assign({ from: myId }, msg)); },
    leave() {
      if (role === "client" && roomId) { unsub(topic("room", roomId, "all")); unsub(topic("room", roomId, "to", myId)); }
      if (role === "host") this.closeRoom();
      roomId = null; role = null;
    }
  };
})();
