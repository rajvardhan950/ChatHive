import React, { useEffect } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io";
import { RiEmojiStickerLine } from "react-icons/ri";
import { FaImages } from "react-icons/fa6";
import EmojiPicker from 'emoji-picker-react';
import { RiSendPlane2Fill } from "react-icons/ri";
import dp from '../assets/dp.jpg'
import { useDispatch, useSelector } from 'react-redux';
import { setSelectedUser } from '../redux/userSlice';
import { useState } from 'react';
import SenderMessage from './SenderMessage';
import ReceiverMessage from './ReceiverMessage';
import axios from 'axios';
import { serverUrl } from '../main';
import { useRef } from 'react';
import { setMessages, addMessage } from '../redux/messageSlice';


function MessageArea() {
  let {selectedUser,userData,socket}=useSelector(state=>state.user)
  let dispatch=useDispatch()
  let [showPicker,setShowPicker]=useState(false)
  let [input,setInput]=useState("")
  let [frontendImage,setFrontendImage]=useState(null)
  let [backendImage,setBackendImage]=useState(null)
  let image=useRef()
  let {messages}=useSelector(state=>state.message)

   const handleImage=(e)=>{
    let file=e.target.files[0]
    setBackendImage(file)
    setFrontendImage(URL.createObjectURL(file))
  }
  const handleSendMessage=async (e)=>{
     e.preventDefault()
     if(input.length==0 && backendImage==null){
      return 
     }
    try{
      let formData=new FormData()
      formData.append("message",input)
        if(backendImage){
          formData.append("image",backendImage)
        }
let result = await axios.post(`${serverUrl}/api/message/send/${selectedUser._id}`, formData)
    dispatch(addMessage(result.data));    
    setInput("")
    setFrontendImage(null)
    setBackendImage(null)
    }catch(error){
      console.log(error)
    }
   }

  const onEmojiClick=(emojiData)=>{
    setInput(prevInput=>prevInput+emojiData.emoji)
    setShowPicker(false)
  }
 useEffect(() => {
  if (!socket) return;

  const handleNewMessage = (mess) => {
    if (mess.sender === selectedUser?._id) {
      dispatch(addMessage(mess));
    }
  };

  socket.on("newMessage", handleNewMessage);
  return () => socket.off("newMessage", handleNewMessage);
}, [socket, selectedUser?._id, dispatch]);

 
  return (
    <div className={`lg:w-[70%] relative ${selectedUser?"flex":"hidden"} lg:block w-full h-full bg-slate-200 
    border-l-2 border-gray-300`}>
      {selectedUser &&    
      <div className='w-full h-[100vh] flex flex-col overflow-hidden gap-[20px] items-center'>
      <div className="w-full h-[100px] bg-primary-dark rounded-b-[30px] 
           shadow-gray-400 shadow-lg flex items-center gap-[20px] px-[20px] ">
            <div className=" cursor-pointer" onClick={()=>dispatch(setSelectedUser(null))}>
                    <IoIosArrowRoundBack className="w-[40px] h-[40px] text-white"/>
            </div>
            <div className="w-[50px] h-[50px] rounded-full overflow-hidden flex justify-center items-center
                 bg-white shadow-gray-500 shadow-lg cursor-pointer" >
                  <img src={selectedUser?.image || dp} alt="Profile" className='h-[100%] object-cover'/>
            </div>
            <h1 className='text-white font-semibold text-[20px]'>{selectedUser?.name || "user"}</h1>

      </div>

      <div className='w-full h-[78%] flex flex-col py-[30px] px-[20px] overflow-auto gap-[20px]'>

        {showPicker && <div className='absolute bottom-[120px] left-[20px]'>
          <EmojiPicker width={250} height={350} className='shadow-lg z-[100]' 
          onEmojiClick={onEmojiClick}/> 
          </div>}

          {messages && messages.map((mess)=>(
  mess.sender==userData._id
    ? <SenderMessage key={mess._id} image={mess.image} message={mess.message}/>
    : <ReceiverMessage key={mess._id} image={mess.image} message={mess.message}/>
))}

      </div>
      </div>
      }
      {!selectedUser && 
      <div className='w-full h-full flex flex-col justify-center items-center'> 
        <h1 className='text-gray-700 font-bold text-[50px]'>Welcome to chathive</h1>
        <span className='text-gray-700 font-semibold text-[30px]'>chat friendly !</span>
        </div>}
        {selectedUser && <div className='w-full lg:w-[70%] h-[100px] fixed bottom-[20px]
         flex justify-center items-center'>
          {frontendImage && <img src={frontendImage} alt='' className='w-[80px] absolute bottom-[100px] right-[20%] rounded-lg shadow-gray-500 shadow-lg'/>}
        <form className='w-[95%] max-w-[70%] h-[60px] bg-primary-dark rounded-full
         shadow-gray-500 shadow-lg flex items-center gap-[20px] px-[20px]' onSubmit={handleSendMessage}>
         
          <div onClick={()=>setShowPicker(prev=>!prev)}>
            <RiEmojiStickerLine className='w-[25px] h-[25px] text-white cursor-pointer'/>
            </div> 
            <input type='file' accept='image/*' ref={image} hidden onChange={handleImage}/>
            <input type='text' className='w-full h-full px-[10px] outline-none border-0 text-[19px]
             text-white bg-transparent placeholder-white' placeholder='Message' 
             onChange={(e)=>setInput(e.target.value)} value={input}/>
            <div onClick={()=>image.current.click()}>
              <FaImages className='w-[25px] h-[25px] text-white cursor-pointer'/>
            </div>
            
            {(input.length> 0 || backendImage!=null) && (<button>
              <RiSendPlane2Fill className='w-[25px] h-[25px] text-white cursor-pointer'/>
            </button>)}
            
         </form>
    </div>
    }
  
    </div>
  )
}

export default MessageArea
