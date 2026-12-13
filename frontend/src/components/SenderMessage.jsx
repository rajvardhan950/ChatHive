import React, { useEffect, useRef } from "react";
import dp from "../assets/dp.jpg";
import { useSelector } from "react-redux";
import { IoCheckmark, IoCheckmarkDone } from "react-icons/io5";
import { MdDeleteOutline } from "react-icons/md";
import Countdown from "./Countdown";

function SenderMessage({ image, message, status, deleted, createdAt, expiresAt, onDelete }) {
  let scroll = useRef();
  let { userData } = useSelector((state) => state.user);
  useEffect(() => {
    scroll.current.scrollIntoView({ behavior: "smooth" });
  }, [message, image]);
  const handleImageScroll = () => {
    scroll.current.scrollIntoView({ behavior: "smooth" });
  };

  const time = createdAt
    ? new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";
  // seen = neela double tick, delivered = safed double tick, sent = single tick
  const tickColor = status === "seen" ? "#7dd3fc" : "rgba(255,255,255,0.75)";

  return (
    <div className="flex items-center gap-[10px]">
      <div ref={scroll} className="w-fit max-w-[500px] px-[20px] py-[10px] bg-primary text-white
    text-[19px] rounded-tr-none rounded-2xl relative right-0 ml-auto  shadow-gray-500 
    shadow-lg gap-[10px] flex flex-col">
        {deleted ? (
          <span className="italic opacity-80 text-[16px]">🚫 This message was deleted</span>
        ) : (
          <>
            {image && (<a href={image} target="_blank" rel="noreferrer"><img src={image} alt=" " className="w-[150px] rounded-lg"
onLoad={handleImageScroll}/></a>)}
            {message && <span>{message}</span>}
          </>
        )}
        <div className="flex items-center justify-end gap-[6px] text-[12px] opacity-90">
          {!deleted && expiresAt && <Countdown expiresAt={expiresAt} />}
          <span>{time}</span>
          {!deleted && (
            status === "sent" || !status
              ? <IoCheckmark className="w-[16px] h-[16px]" color={tickColor} />
              : <IoCheckmarkDone className="w-[16px] h-[16px]" color={tickColor} />
          )}
          {!deleted && onDelete && (
            <MdDeleteOutline
              className="w-[16px] h-[16px] cursor-pointer"
              title="Delete for everyone"
              onClick={onDelete}
            />
          )}
        </div>
      </div>
      <div className="w-[40px] h-[40px] rounded-full overflow-hidden flex justify-center items-center
           bg-white shadow-gray-500 shadow-lg cursor-pointer">
            <img src={userData.image || dp} alt="Profile" className='h-[100%] object-cover'/>
      </div>
    </div>
  );
}

export default SenderMessage;
