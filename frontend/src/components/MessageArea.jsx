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
import { setMessages, addMessage, updateMessage, markMessagesStatus, removeMessage, purgeExpired } from '../redux/messageSlice';
import { IoCall, IoVideocam, IoChatbubbles, IoTimerOutline } from "react-icons/io5";
import { useCall } from './CallProvider';
import CallLogMessage from './CallLogMessage';


function MessageArea() {
  let {selectedUser,userData,socket,onlineUsers}=useSelector(state=>state.user)
  let dispatch=useDispatch()
  const { startCall, inCall } = useCall()
  let [showPicker,setShowPicker]=useState(false)
  let [input,setInput]=useState("")
  let [frontendImage,setFrontendImage]=useState(null)
  let [backendImage,setBackendImage]=useState(null)
  let [isTypingNow,setIsTypingNow]=useState(false)
  let [ttl,setTtl]=useState(0)
  let image=useRef()
  let typingTimeout=useRef(null)
  let hideTypingTimeout=useRef(null)
  let iAmTyping=useRef(false)
  let {messages}=useSelector(state=>state.message)

  const isOnline = onlineUsers?.includes(selectedUser?._id)

  // disappearing messages: Off -> 10s -> 1m -> 1h -> 24h
  const TTL_OPTIONS=[0,10,60,3600,86400]
  const TTL_LABELS={0:"Off",10:"10s",60:"1m",3600:"1h",86400:"24h"}
  const cycleTtl=()=>setTtl(t=>TTL_OPTIONS[(TTL_OPTIONS.indexOf(t)+1)%TTL_OPTIONS.length])

  // date separator ka label: Today / Yesterday / 12 Dec 2026
  const dayLabel=(d)=>{
    const date=new Date(d)
    const today=new Date()
    const yesterday=new Date()
    yesterday.setDate(today.getDate()-1)
    if(date.toDateString()===today.toDateString()) return "Today"
    if(date.toDateString()===yesterday.toDateString()) return "Yesterday"
    return date.toLocaleDateString([], {day:"numeric",month:"short",year:"numeric"})
  }

  const clearImage=()=>{
    setFrontendImage(null)
    setBackendImage(null)
    if(image.current) image.current.value=""
  }

  // receiver ne chat dekh li -> sender ke messages "seen"
  const markSeen=async(senderId)=>{
    try{
      await axios.put(`${serverUrl}/api/message/seen/${senderId}`)
    }catch(error){
      console.log(error)
    }
  }

  const stopMyTyping=()=>{
    clearTimeout(typingTimeout.current)
    if(iAmTyping.current && socket && selectedUser){
      socket.emit("stopTyping",{to:selectedUser._id})
    }
    iAmTyping.current=false
  }

  const handleInputChange=(e)=>{
    setInput(e.target.value)
    if(!socket || !selectedUser) return
    if(!iAmTyping.current){
      socket.emit("typing",{to:selectedUser._id})
      iAmTyping.current=true
    }
    clearTimeout(typingTimeout.current)
    typingTimeout.current=setTimeout(stopMyTyping,1500)
  }

  const handleDelete=async(id)=>{
    if(!window.confirm("Ye message sabke liye delete kar dein?")) return
    try{
      let result=await axios.delete(`${serverUrl}/api/message/${id}`)
      dispatch(updateMessage(result.data))
    }catch(error){
      console.log(error)
    }
  }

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
      if(ttl>0) formData.append("ttl",ttl)
        if(backendImage){
          formData.append("image",backendImage)
        }
let result = await axios.post(`${serverUrl}/api/message/send/${selectedUser._id}`, formData)
    dispatch(addMessage(result.data));    
    stopMyTyping()
    setInput("")
    clearImage()
    }catch(error){
      console.log(error)
    }
   }

  const onEmojiClick=(emojiData)=>{
    setInput(prevInput=>prevInput+emojiData.emoji)
    setShowPicker(false)
  }
  // chat badalne par typing state reset + cleanup
  useEffect(()=>{
    setIsTypingNow(false)
    return ()=>{
      clearTimeout(typingTimeout.current)
      if(iAmTyping.current && socket && selectedUser?._id){
        socket.emit("stopTyping",{to:selectedUser._id})
      }
      iAmTyping.current=false
    }
  },[selectedUser?._id])

  // chat kholte hi (ya tab wapas visible hote hi) messages "seen" mark karo
  useEffect(()=>{
    if(!selectedUser?._id) return
    const seenIfVisible=()=>{
      if(document.visibilityState==="visible") markSeen(selectedUser._id)
    }
    seenIfVisible()
    document.addEventListener("visibilitychange",seenIfVisible)
    return ()=>document.removeEventListener("visibilitychange",seenIfVisible)
  },[selectedUser?._id])

  // disappearing messages: time poora hote hi screen se hata do (server ka event aane ka wait nahi)
  useEffect(()=>{
    const t=setInterval(()=>dispatch(purgeExpired()),1000)
    return ()=>clearInterval(t)
  },[dispatch])

  // saare realtime events
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (mess) => {
      if (mess.sender === selectedUser?._id) {
        dispatch(addMessage(mess));
        setIsTypingNow(false)
        if (document.visibilityState === "visible") markSeen(mess.sender)
      }
    };
    const handleTyping = ({ from }) => {
      if (from !== selectedUser?._id) return
      setIsTypingNow(true)
      clearTimeout(hideTypingTimeout.current)
      hideTypingTimeout.current = setTimeout(() => setIsTypingNow(false), 4000)
    };
    const handleStopTyping = ({ from }) => {
      if (from !== selectedUser?._id) return
      clearTimeout(hideTypingTimeout.current)
      setIsTypingNow(false)
    };
    const handleSeen = ({ by }) => dispatch(markMessagesStatus({ receiver: by, status: "seen" }));
    const handleDelivered = ({ to }) => dispatch(markMessagesStatus({ receiver: to, status: "delivered" }));
    const handleDeleted = (msg) => dispatch(updateMessage(msg));
    const handleExpired = ({ _id }) => dispatch(removeMessage(_id));
    const handleCallLog = (msg) => {
      if (msg.sender === selectedUser?._id || msg.receiver === selectedUser?._id) dispatch(addMessage(msg));
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    socket.on("messagesSeen", handleSeen);
    socket.on("messagesDelivered", handleDelivered);
    socket.on("messageDeleted", handleDeleted);
    socket.on("messageExpired", handleExpired);
    socket.on("callLog", handleCallLog);
    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
      socket.off("messagesSeen", handleSeen);
      socket.off("messagesDelivered", handleDelivered);
      socket.off("messageDeleted", handleDeleted);
      socket.off("messageExpired", handleExpired);
      socket.off("callLog", handleCallLog);
    };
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
            <div className='flex flex-col'>
              <h1 className='text-white font-semibold text-[20px]'>{selectedUser?.name || selectedUser?.userName || "user"}</h1>
              {isTypingNow
                ? <span className='text-white text-[14px] italic'>typing...</span>
                : isOnline && <span className='text-green-200 text-[14px]'>online</span>}
            </div>
            <div className='ml-auto flex items-center gap-[24px]'>
              <button type='button' data-testid='voice-call-btn' disabled={!isOnline || inCall}
                title={isOnline ? 'Voice call' : 'User offline hai'} onClick={()=>startCall(selectedUser,'audio')}
                className='disabled:opacity-40 disabled:cursor-not-allowed'>
                <IoCall className='w-[26px] h-[26px] text-white'/>
              </button>
              <button type='button' data-testid='video-call-btn' disabled={!isOnline || inCall}
                title={isOnline ? 'Video call' : 'User offline hai'} onClick={()=>startCall(selectedUser,'video')}
                className='disabled:opacity-40 disabled:cursor-not-allowed'>
                <IoVideocam className='w-[30px] h-[30px] text-white'/>
              </button>
            </div>

      </div>

      <div className='w-full h-[78%] flex flex-col pt-[30px] pb-[130px] px-[20px] overflow-auto gap-[20px]'>

        {showPicker && <div className='absolute bottom-[120px] left-[20px]'>
          <EmojiPicker width={250} height={350} className='shadow-lg z-[100]' 
          onEmojiClick={onEmojiClick}/> 
          </div>}

          {messages && messages.map((mess,i)=>{
            const showDate = mess.createdAt && (i===0 || !messages[i-1].createdAt ||
              new Date(messages[i-1].createdAt).toDateString() !== new Date(mess.createdAt).toDateString())
            return (
              <React.Fragment key={mess._id}>
                {showDate && (
                  <div className='self-center bg-white text-gray-600 text-[13px] px-[14px] py-[4px] rounded-full shadow-gray-400 shadow'>
                    {dayLabel(mess.createdAt)}
                  </div>
                )}
                {mess.type==="call"
                  ? <CallLogMessage log={mess} iAmCaller={mess.sender==userData._id} canCallBack={isOnline && !inCall} onCallBack={()=>startCall(selectedUser, mess.call.kind)}/>
                  : mess.sender==userData._id
                  ? <SenderMessage image={mess.image} message={mess.message} status={mess.status} deleted={mess.deleted} createdAt={mess.createdAt} expiresAt={mess.expiresAt} onDelete={()=>handleDelete(mess._id)}/>
                  : <ReceiverMessage image={mess.image} message={mess.message} deleted={mess.deleted} createdAt={mess.createdAt} expiresAt={mess.expiresAt}/>}
              </React.Fragment>
            )
          })}

      </div>
      </div>
      }
      {!selectedUser && 
      <div className='w-full h-full flex flex-col justify-center items-center gap-[14px] text-center px-[20px]'>
        <div className='w-[110px] h-[110px] rounded-full bg-primary flex items-center justify-center shadow-lg'>
          <IoChatbubbles className='w-[56px] h-[56px] text-white'/>
        </div>
        <h1 className='text-gray-700 font-bold text-[42px]'>Welcome to ChatHive</h1>
        <span className='text-gray-500 font-medium text-[20px]'>Left side se kisi ko chun kar baat shuru karo</span>
        <div className='flex flex-wrap justify-center gap-[10px] mt-[10px]'>
          {['Real-time chat','Voice & video calls','Screen sharing','Disappearing messages','Seen ticks'].map((t)=>(
            <span key={t} className='bg-white text-primary-dark text-[14px] font-medium px-[14px] py-[6px] rounded-full shadow'>{t}</span>
          ))}
        </div>
        </div>}
        {selectedUser && <div className='w-full lg:w-[70%] h-[100px] fixed bottom-[20px]
         flex justify-center items-center'>
          {frontendImage && (
            <div className='absolute bottom-[100px] right-[20%]'>
              <img src={frontendImage} alt='' className='w-[80px] rounded-lg shadow-gray-500 shadow-lg'/>
              <button type='button' onClick={clearImage}
                className='absolute -top-[8px] -right-[8px] w-[24px] h-[24px] rounded-full bg-red-500 text-white text-[13px] leading-none flex items-center justify-center shadow-lg'>✕</button>
            </div>
          )}
        <form className='w-[95%] max-w-[70%] h-[60px] bg-primary-dark rounded-full
         shadow-gray-500 shadow-lg flex items-center gap-[20px] px-[20px]' onSubmit={handleSendMessage}>
         
          <div onClick={()=>setShowPicker(prev=>!prev)}>
            <RiEmojiStickerLine className='w-[25px] h-[25px] text-white cursor-pointer'/>
            </div> 
            <input type='file' accept='image/*' ref={image} hidden onChange={handleImage}/>
            <input type='text' className='w-full h-full px-[10px] outline-none border-0 text-[19px]
             text-white bg-transparent placeholder-white' placeholder='Message' 
             onChange={handleInputChange} value={input}/>
            <button type='button' data-testid='ttl-btn' onClick={cycleTtl}
              title={ttl ? `Messages ${TTL_LABELS[ttl]} baad gayab ho jayenge` : 'Disappearing messages: Off'}
              className={`flex items-center gap-[4px] text-white ${ttl ? 'bg-white/25 rounded-full px-[10px] py-[3px]' : ''}`}>
              <IoTimerOutline className='w-[25px] h-[25px]'/>
              {ttl>0 && <span className='text-[14px] font-semibold'>{TTL_LABELS[ttl]}</span>}
            </button>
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
