import React, { useEffect, useRef } from "react";
import { IoCall, IoVideocam } from "react-icons/io5";

const fmt = (sec) => {
  const s = Math.max(0, Math.round(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// chat ke beech mein call history ki ek line
function CallLogMessage({ log, iAmCaller, onCallBack, canCallBack }) {
  const ref = useRef();
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const { kind, outcome, duration } = log.call || {};
  const label = kind === "video" ? "video call" : "voice call";
  const Icon = kind === "video" ? IoVideocam : IoCall;
  const time = log.createdAt
    ? new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

  let text;
  let bad = false;
  if (outcome === "ended") {
    text = `${iAmCaller ? "Outgoing" : "Incoming"} ${label} · ${fmt(duration)}`;
  } else if (outcome === "missed") {
    text = iAmCaller ? `No answer · ${label}` : `Missed ${label}`;
    bad = !iAmCaller;
  } else {
    text = iAmCaller ? `${label[0].toUpperCase() + label.slice(1)} declined` : `You declined the ${label}`;
  }

  return (
    <div
      ref={ref}
      data-testid="call-log"
      className="self-center flex items-center gap-[10px] bg-white rounded-full px-[18px] py-[8px] shadow-gray-400 shadow text-[15px] text-gray-700"
    >
      <Icon className={`w-[18px] h-[18px] ${bad ? "text-red-500" : "text-primary"}`} />
      <span className={bad ? "text-red-500 font-medium" : ""}>{text}</span>
      <span className="text-gray-400 text-[12px]">{time}</span>
      {outcome !== "ended" && canCallBack && (
        <button type="button" onClick={onCallBack} className="text-primary font-semibold hover:underline">
          Call back
        </button>
      )}
    </div>
  );
}

export default CallLogMessage;
