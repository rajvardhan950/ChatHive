import React, { useEffect, useState } from "react";
import { IoTimerOutline } from "react-icons/io5";

// disappearing message ka bacha hua time
function Countdown({ expiresAt }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
  const text =
    s < 60 ? `${s}s` : s < 3600 ? `${Math.ceil(s / 60)}m` : s < 86400 ? `${Math.ceil(s / 3600)}h` : `${Math.ceil(s / 86400)}d`;
  return (
    <span data-testid="countdown" title="Disappearing message" className="flex items-center gap-[2px]">
      <IoTimerOutline className="w-[14px] h-[14px]" />
      {text}
    </span>
  );
}

export default Countdown;
