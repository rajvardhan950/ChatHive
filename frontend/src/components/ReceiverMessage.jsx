import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import dp from "../assets/dp.jpg";
import Countdown from "./Countdown";


function ReceiverMessage({image,message,deleted,createdAt,expiresAt}) {
  let scroll = useRef()
  let {selectedUser}=useSelector(state=>state.user)
  useEffect(()=>{
     scroll.current.scrollIntoView({behavior:"smooth"})
  },[message,image])

  const handleImageScroll=()=>{
    scroll.current.scrollIntoView({behavior:"smooth"})
  }

  const time = createdAt
    ? new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div className="flex items-center gap-[10px]">
          <div className="w-[40px] h-[40px] rounded-full overflow-hidden flex justify-center items-center
               bg-white shadow-gray-500 shadow-lg cursor-pointer">
                <img src={selectedUser.image || dp} alt="Profile" className='h-[100%] object-cover'/>
          </div>
          <div ref={scroll} className="w-fit max-w-[500px] px-[20px] py-[10px] bg-white text-gray-800 border border-primary-light
        text-[19px] rounded-tl-none rounded-2xl relative left-0  shadow-gray-500 
        shadow-lg gap-[10px] flex flex-col">
            {deleted ? (
              <span className="italic text-gray-500 text-[16px]">🚫 This message was deleted</span>
            ) : (
              <>
                {image && (<a href={image} target="_blank" rel="noreferrer"><img src={image} alt=" " className="w-[150px] rounded-lg"
onLoad={handleImageScroll}/></a>)}
                {message && <span>{message}</span>}
              </>
            )}
            <div className="flex items-center justify-end gap-[8px] text-[12px] text-gray-500">
              {!deleted && expiresAt && <Countdown expiresAt={expiresAt} />}
              <span>{time}</span>
            </div>
          </div>
          
        </div>
  )
}

export default ReceiverMessage
