import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { IoMic, IoMicOff, IoVideocam, IoVideocamOff, IoCall, IoDesktopOutline } from "react-icons/io5";
import { MdCallEnd } from "react-icons/md";
import dp from "../assets/dp.jpg";

/*
  Voice / Video call (WebRTC)
  - Audio/video browser-to-browser jaata hai (peer-to-peer).
  - Socket.io sirf "signaling" ke liye hai: offer, answer, ICE candidates, reject, end.
  - STUN: Google ka free server. Strict network (college wifi / mobile data) ke liye TURN
    optional hai: VITE_TURN_URL, VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL set karo.
*/

const CallContext = createContext({ startCall: () => {}, inCall: false });
export const useCall = () => useContext(CallContext);

const buildIceServers = () => {
  const servers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
  const turnUrl = import.meta.env.VITE_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(",").map((u) => u.trim()),
      username: import.meta.env.VITE_TURN_USERNAME,
      credential: import.meta.env.VITE_TURN_CREDENTIAL,
    });
  }
  return servers;
};

const callWord = (type) => (type === "video" ? "video" : "voice");

const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// ---- ringtone (WebAudio beep, koi audio file nahi chahiye) ----
let ringtone = null;
const startRingtone = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const beep = () => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 440;
      g.gain.value = 0.15;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      setTimeout(() => o.stop(), 400);
    };
    beep();
    ringtone = { ctx, id: setInterval(beep, 1500) };
  } catch (e) {
    console.log(e);
  }
};
const stopRingtone = () => {
  if (!ringtone) return;
  clearInterval(ringtone.id);
  ringtone.ctx.close().catch(() => {});
  ringtone = null;
};

function CallTimer({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span>{fmt(now - since)}</span>;
}

function CallScreen({ call, localStream, remoteStream, muted, camOff, sharing, onAccept, onReject, onEnd, onToggleMute, onToggleCam, onToggleShare }) {
  const isVideo = call.type === "video";
  const connected = call.status === "connected";
  const name = call.peer.name || call.peer.userName || "user";
  const bind = (stream) => (el) => {
    if (el && el.srcObject !== stream) el.srcObject = stream;
  };
  const showRemoteVideo = isVideo && remoteStream;

  const avatarBlock = (
    <div className="flex flex-col items-center gap-[22px]">
      <div className="relative">
        {call.status !== "connected" && <span className="absolute inset-0 rounded-full bg-white/25 animate-ping" />}
        <div className="relative w-[150px] h-[150px] rounded-full overflow-hidden bg-white shadow-2xl ring-4 ring-white/30">
          <img src={call.peer.image || dp} alt="" className="w-full h-full object-cover" />
        </div>
      </div>
      <h2 className="text-[30px] font-semibold tracking-wide">{name}</h2>
    </div>
  );

  if (call.status === "incoming") {
    return (
      <div data-testid="incoming-call" className="fixed inset-0 z-[900] bg-gradient-to-b from-primary-dark via-gray-900 to-black text-white flex flex-col items-center justify-center gap-[30px]">
        {avatarBlock}
        <p className="text-[20px] opacity-90">Incoming {isVideo ? "video" : "voice"} call...</p>
        <div className="flex gap-[50px] mt-[10px]">
          <button data-testid="reject-call" onClick={onReject} className="w-[70px] h-[70px] rounded-full bg-red-500 flex items-center justify-center shadow-lg" title="Decline">
            <MdCallEnd className="w-[34px] h-[34px]" />
          </button>
          <button data-testid="accept-call" onClick={onAccept} className="w-[70px] h-[70px] rounded-full bg-green-500 flex items-center justify-center shadow-lg" title="Accept">
            <IoCall className="w-[30px] h-[30px]" />
          </button>
        </div>
      </div>
    );
  }

  const statusText = call.status === "calling" ? "Calling..." : "Connecting...";

  return (
    <div data-testid="active-call" className="fixed inset-0 z-[900] bg-gradient-to-b from-primary-dark via-gray-900 to-black text-white flex flex-col items-center justify-center overflow-hidden">
      {showRemoteVideo && (
        <video data-testid="remote-video" ref={bind(remoteStream)} autoPlay playsInline className="absolute inset-0 w-full h-full object-contain bg-black" />
      )}
      {!isVideo && remoteStream && <audio data-testid="remote-audio" ref={bind(remoteStream)} autoPlay />}

      {!showRemoteVideo && (
        <div className="flex flex-col items-center gap-[10px]">
          {avatarBlock}
          <p className="text-[20px] opacity-90">{connected ? <CallTimer since={call.startedAt} /> : statusText}</p>
        </div>
      )}

      {showRemoteVideo && (
        <div className="absolute top-[24px] left-0 right-0 flex flex-col items-center drop-shadow-lg">
          <span className="text-[22px] font-semibold">{name}</span>
          <span className="text-[16px] opacity-90">{connected ? <CallTimer since={call.startedAt} /> : statusText}</span>
          {sharing && <span data-testid="sharing-banner" className="mt-[6px] bg-red-500 text-white text-[13px] px-[12px] py-[2px] rounded-full">You are sharing your screen</span>}
        </div>
      )}

      {isVideo && localStream && (
        <video
          data-testid="local-video"
          ref={bind(localStream)}
          autoPlay
          playsInline
          muted
          className="absolute bottom-[140px] right-[20px] w-[110px] h-[150px] object-cover rounded-xl shadow-lg bg-black"
          style={{ transform: sharing ? "none" : "scaleX(-1)" }}
        />
      )}

      <div className="absolute bottom-[40px] flex items-center gap-[24px]">
        <button data-testid="toggle-mute" onClick={onToggleMute} className={`w-[60px] h-[60px] rounded-full flex items-center justify-center shadow-lg ${muted ? "bg-white text-gray-900" : "bg-gray-700"}`} title={muted ? "Unmute" : "Mute"}>
          {muted ? <IoMicOff className="w-[28px] h-[28px]" /> : <IoMic className="w-[28px] h-[28px]" />}
        </button>
        {isVideo && (
          <button data-testid="toggle-camera" onClick={onToggleCam} className={`w-[60px] h-[60px] rounded-full flex items-center justify-center shadow-lg ${camOff ? "bg-white text-gray-900" : "bg-gray-700"}`} title={camOff ? "Camera on" : "Camera off"}>
            {camOff ? <IoVideocamOff className="w-[28px] h-[28px]" /> : <IoVideocam className="w-[28px] h-[28px]" />}
          </button>
        )}
        {isVideo && connected && typeof navigator !== "undefined" && navigator.mediaDevices?.getDisplayMedia && (
          <button data-testid="toggle-share" onClick={onToggleShare} className={`w-[60px] h-[60px] rounded-full flex items-center justify-center shadow-lg ${sharing ? "bg-white text-gray-900" : "bg-gray-700"}`} title={sharing ? "Stop sharing" : "Share screen"}>
            <IoDesktopOutline className="w-[28px] h-[28px]" />
          </button>
        )}
        <button data-testid="end-call" onClick={onEnd} className="w-[70px] h-[70px] rounded-full bg-red-500 flex items-center justify-center shadow-lg" title="End call">
          <MdCallEnd className="w-[34px] h-[34px]" />
        </button>
      </div>
    </div>
  );
}

export function CallProvider({ children }) {
  const { socket, otherUsers } = useSelector((state) => state.user);

  const [call, setCallState] = useState(null);
  // call = { peer, type: 'audio'|'video', status: 'calling'|'incoming'|'connecting'|'connected', startedAt }
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState("");

  const callRef = useRef(null);
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const screenRef = useRef(null);
  const pendingIce = useRef([]);
  const incomingOffer = useRef(null);
  const ringTimer = useRef(null);
  const toastTimer = useRef(null);
  const socketRef = useRef(socket);
  const usersRef = useRef(otherUsers);
  socketRef.current = socket;
  usersRef.current = otherUsers;

  const setCall = useCallback((c) => {
    callRef.current = c;
    setCallState(c);
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3500);
  }, []);

  // sab kuch band + saaf
  const cleanup = useCallback((msg) => {
    clearTimeout(ringTimer.current);
    stopRingtone();
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (screenRef.current) {
      screenRef.current.onended = null;
      screenRef.current.stop();
      screenRef.current = null;
    }
    setSharing(false);
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
    pendingIce.current = [];
    incomingOffer.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCamOff(false);
    setCall(null);
    if (msg) showToast(msg);
  }, [setCall, showToast]);

  const durationText = () => {
    const c = callRef.current;
    return c?.startedAt ? ` (${fmt(Date.now() - c.startedAt)})` : "";
  };

  // user ne khud end kiya (ya timeout)
  const endCall = useCallback((msg) => {
    const c = callRef.current;
    if (c && socketRef.current) socketRef.current.emit("call:end", { to: c.peer._id });
    cleanup(msg ?? `Call ended${durationText()}`);
  }, [cleanup]);

  const createPeer = useCallback((peerId) => {
    const pc = new RTCPeerConnection({ iceServers: buildIceServers() });
    pc.onicecandidate = (e) => {
      if (e.candidate) socketRef.current?.emit("call:ice", { to: peerId, candidate: e.candidate });
    };
    pc.ontrack = (e) => setRemoteStream(e.streams[0]);
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === "connected") {
        const c = callRef.current;
        if (c && c.status !== "connected") setCall({ ...c, status: "connected", startedAt: Date.now() });
      } else if (st === "failed") {
        endCall("Connection failed (network issue). Dubara try karo.");
      }
    };
    pcRef.current = pc;
    return pc;
  }, [endCall, setCall]);

  const flushPendingIce = async (pc) => {
    for (const cand of pendingIce.current) {
      try { await pc.addIceCandidate(cand); } catch (e) { console.log(e); }
    }
    pendingIce.current = [];
  };

  const mediaErrorText = (err) =>
    err?.name === "NotAllowedError"
      ? "Mic/camera ki permission nahi mili"
      : "Mic/camera nahi mila ya kisi aur app mein use ho raha hai";

  // ---- caller side ----
  const startCall = useCallback(async (user, type) => {
    if (callRef.current || !socketRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      showToast("Is browser mein calling support nahi hai (HTTPS zaroori hai)");
      return;
    }
    setCall({ peer: user, type, status: "calling" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === "video" });
      if (!callRef.current) { // permission ke dauran cancel ho gaya
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      localRef.current = stream;
      setLocalStream(stream);
      const pc = createPeer(user._id);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketRef.current.emit("call:invite", { to: user._id, type, offer });
      ringTimer.current = setTimeout(() => endCall("No answer"), 45000);
    } catch (err) {
      console.log(err);
      cleanup(mediaErrorText(err));
    }
  }, [cleanup, createPeer, endCall, setCall, showToast]);

  // ---- callee side ----
  const acceptCall = useCallback(async () => {
    const c = callRef.current;
    if (!c || c.status !== "incoming") return;
    stopRingtone();
    setCall({ ...c, status: "connecting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: c.type === "video" });
      if (!callRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      localRef.current = stream;
      setLocalStream(stream);
      const pc = createPeer(c.peer._id);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(incomingOffer.current);
      await flushPendingIce(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketRef.current.emit("call:accept", { to: c.peer._id, answer });
    } catch (err) {
      console.log(err);
      socketRef.current?.emit("call:reject", { to: c.peer._id, reason: "error" });
      cleanup(mediaErrorText(err));
    }
  }, [cleanup, createPeer, setCall]);

  const rejectCall = useCallback(() => {
    const c = callRef.current;
    if (c && socketRef.current) socketRef.current.emit("call:reject", { to: c.peer._id, reason: "declined" });
    cleanup();
  }, [cleanup]);

  // ---- screen sharing: camera track ki jagah screen track (renegotiation nahi chahiye) ----
  const stopScreenShare = useCallback(async () => {
    const screen = screenRef.current;
    if (!screen) return;
    screenRef.current = null;
    screen.onended = null;
    screen.stop();
    const cam = localRef.current?.getVideoTracks()[0];
    const sender = pcRef.current?.getSenders().find((x) => x.track && x.track.kind === "video");
    if (sender && cam) {
      try { await sender.replaceTrack(cam); } catch (e) { console.log(e); }
    }
    setLocalStream(localRef.current);
    setSharing(false);
  }, []);

  const startScreenShare = useCallback(async () => {
    if (screenRef.current || !pcRef.current) return;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = display.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((x) => x.track && x.track.kind === "video");
      if (!sender) { track.stop(); return; }
      await sender.replaceTrack(track);
      screenRef.current = track;
      track.onended = () => stopScreenShare(); // browser ke "Stop sharing" button par
      setLocalStream(new MediaStream([track, ...(localRef.current?.getAudioTracks() || [])]));
      setSharing(true);
    } catch (err) {
      if (err?.name !== "NotAllowedError") showToast("Screen share start nahi ho paayi");
    }
  }, [showToast, stopScreenShare]);

  // ---- socket events ----
  useEffect(() => {
    if (!socket) return;
    const peerName = (c) => c?.peer?.name || c?.peer?.userName || "User";
    const isCurrentPeer = (id) => callRef.current && callRef.current.peer._id === id;

    const onIncoming = ({ from, type, offer }) => {
      if (callRef.current) {
        socket.emit("call:reject", { to: from, reason: "busy" });
        return;
      }
      const peer = usersRef.current?.find((u) => u._id === from) || { _id: from, name: "Unknown user" };
      incomingOffer.current = offer;
      pendingIce.current = [];
      setCall({ peer, type, status: "incoming" });
      startRingtone();
      if (document.visibilityState !== "visible" && typeof Notification !== "undefined" && Notification.permission === "granted") {
        try { new Notification(`Incoming ${callWord(type)} call`, { body: peer.name || peer.userName }); } catch (e) { console.log(e); }
      }
    };

    const onAccepted = async ({ from, answer }) => {
      const c = callRef.current;
      const pc = pcRef.current;
      if (!c || c.peer._id !== from || c.status !== "calling" || !pc) return;
      clearTimeout(ringTimer.current);
      setCall({ ...c, status: "connecting" });
      try {
        await pc.setRemoteDescription(answer);
        await flushPendingIce(pc);
      } catch (e) {
        console.log(e);
        endCall("Call connect nahi ho paayi");
      }
    };

    const onIce = async ({ from, candidate }) => {
      if (!isCurrentPeer(from)) return;
      const pc = pcRef.current;
      if (pc && pc.remoteDescription) {
        try { await pc.addIceCandidate(candidate); } catch (e) { console.log(e); }
      } else {
        pendingIce.current.push(candidate);
      }
    };

    const onRejected = ({ from, reason }) => {
      if (!isCurrentPeer(from)) return;
      const n = peerName(callRef.current);
      cleanup(reason === "busy" ? `${n} is busy on another call` : `${n} declined the call`);
    };

    const onEnded = ({ from }) => {
      if (!isCurrentPeer(from)) return;
      const c = callRef.current;
      cleanup(c.status === "incoming" ? `Missed ${callWord(c.type)} call from ${peerName(c)}` : `Call ended${durationText()}`);
    };

    const onUnavailable = ({ to }) => {
      if (!isCurrentPeer(to)) return;
      cleanup(`${peerName(callRef.current)} is offline`);
    };

    const onBusy = ({ to }) => {
      if (!isCurrentPeer(to)) return;
      cleanup(`${peerName(callRef.current)} is busy on another call`);
    };

    // doosre tab mein call utha li / reject kar di
    const onHandled = () => {
      if (callRef.current?.status === "incoming") cleanup();
    };

    const onDisconnect = () => {
      if (callRef.current) cleanup("Server se connection toot gaya");
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:accepted", onAccepted);
    socket.on("call:ice", onIce);
    socket.on("call:rejected", onRejected);
    socket.on("call:ended", onEnded);
    socket.on("call:unavailable", onUnavailable);
    socket.on("call:busy", onBusy);
    socket.on("call:handled", onHandled);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:accepted", onAccepted);
      socket.off("call:ice", onIce);
      socket.off("call:rejected", onRejected);
      socket.off("call:ended", onEnded);
      socket.off("call:unavailable", onUnavailable);
      socket.off("call:busy", onBusy);
      socket.off("call:handled", onHandled);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket, cleanup, endCall, setCall]);

  // tab band/refresh hone par call end karo
  useEffect(() => {
    const onUnload = () => {
      const c = callRef.current;
      if (c && socketRef.current) socketRef.current.emit("call:end", { to: c.peer._id });
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    localRef.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  };
  const toggleCam = () => {
    const next = !camOff;
    localRef.current?.getVideoTracks().forEach((t) => (t.enabled = !next));
    setCamOff(next);
  };

  return (
    <CallContext.Provider value={{ startCall, inCall: !!call }}>
      {children}
      {toast && (
        <div data-testid="call-toast" className="fixed top-[20px] left-1/2 -translate-x-1/2 z-[1000] bg-gray-900 text-white px-[22px] py-[10px] rounded-full shadow-lg text-[16px]">
          {toast}
        </div>
      )}
      {call && (
        <CallScreen
          call={call}
          localStream={localStream}
          remoteStream={remoteStream}
          muted={muted}
          camOff={camOff}
          sharing={sharing}
          onAccept={acceptCall}
          onReject={rejectCall}
          onEnd={() => endCall()}
          onToggleMute={toggleMute}
          onToggleCam={toggleCam}
          onToggleShare={() => (sharing ? stopScreenShare() : startScreenShare())}
        />
      )}
    </CallContext.Provider>
  );
}
