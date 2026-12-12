import React, { useEffect, useRef } from "react";
import dp from "../assets/dp.jpg";
import { useSelector } from "react-redux";

function SenderMessage({ image, message }) {
  let scroll = useRef();
  let { userData } = useSelector((state) => state.user);
  useEffect(() => {
    scroll.current.scrollIntoView({ behavior: "smooth" });
  }, [message, image]);
  const handleImageScroll = () => {
    scroll.current.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <div className="flex items-center gap-[10px]">
      
      <div ref={scroll} className="w-fit max-w-[500px] px-[20px] py-[10px] bg-primary text-white
    text-[19px] rounded-tr-none rounded-2xl relative right-0 ml-auto  shadow-gray-500 
    shadow-lg gap-[10px] flex flex-col">
        {image && (<a href={image} target="_blank" rel="noreferrer"><img src={image} alt=" " className="w-[150px] rounded-lg"
onLoad={handleImageScroll}/></a>)}
        {message && <span>{message}</span>}
      </div>
      <div className="w-[40px] h-[40px] rounded-full overflow-hidden flex justify-center items-center
           bg-white shadow-gray-500 shadow-lg cursor-pointer">
            <img src={userData.image || dp} alt="Profile" className='h-[100%] object-cover'/>
      </div>
    </div>
  );
}

export default SenderMessage;
