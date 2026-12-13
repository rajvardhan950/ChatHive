import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import dp from '../assets/dp.jpg'
import { IoIosSearch } from "react-icons/io";
import { RxCross2 } from "react-icons/rx";
import { BiLogOutCircle } from "react-icons/bi";
import { useState } from 'react';
import axios from 'axios';
import { serverUrl } from '../main';
import { useNavigate } from 'react-router-dom';
import { setOtherUsers, setSearchData, setSelectedUser, setUserData } from '../redux/userSlice';


function SideBar() {
    let {userData,otherUsers,selectedUser,onlineUsers,searchData,unreadCounts}=useSelector(state=>state.user)
    let [search,setSearch]=useState(false)
    let [input,setInput]=useState("")
    let dispatch=useDispatch()
    let navigate=useNavigate()

    const displayName=(user)=>user.name || user.userName || "user"

    const handleLogOut = () => {
        localStorage.removeItem("token")
        dispatch(setUserData(null))
        dispatch(setOtherUsers(null))
        dispatch(setSelectedUser(null))
        navigate("/login")
    }

    const handlesearch=async ()=>{
        try{
            let result=await axios.get(`${serverUrl}/api/user/search?query=${encodeURIComponent(input)}`)
            dispatch(setSearchData(result.data))
        }catch(error){
            console.log(error)
        }
    }

    useEffect(()=>{
        if(!input) return
        const t = setTimeout(handlesearch, 300)
        return ()=>clearTimeout(t)
    },[input])

  return (
    <div className={`lg:w-[30%] w-full h-full bg-slate-100 overflow-hidden lg:block relative border-r border-gray-300 ${!selectedUser?"block":"hidden"} `}>

        {/* logout */}
        <button type='button' title='Logout' onClick={handleLogOut}
            className="w-[56px] h-[56px] rounded-full flex justify-center items-center bg-primary-dark text-white
                shadow-gray-500 shadow-lg cursor-pointer fixed bottom-[20px] left-[14px] hover:scale-105 transition z-[100]">
            <BiLogOutCircle className='w-[26px] h-[26px]'/>
        </button>

        {/* search results */}
        {input.length > 0 && <div className='w-[94%] left-[3%] h-[420px] top-[225px] flex items-center pt-[10px] overflow-y-auto
            flex-col gap-[6px] absolute bg-white z-[150] shadow-2xl rounded-2xl'>
            {searchData?.length===0 && <p className='text-gray-400 mt-[20px]'>No users found</p>}
            {searchData?.map((user)=>(
                <div key={user._id} className="w-full px-[8px]">
                    <div className='w-full h-[66px] flex items-center gap-[14px] px-[10px] rounded-xl
                        hover:bg-primary-light cursor-pointer' onClick={()=>{dispatch(setSelectedUser(user))
                        setInput("")
                        setSearch(false)
                    }}>
                        <div className='relative shrink-0'>
                            <div className="w-[46px] h-[46px] rounded-full overflow-hidden">
                                <img src={user.image || dp} alt="Profile" className='w-full h-full object-cover'/>
                            </div>
                            {onlineUsers?.includes(user._id) &&
                                <span className='w-[12px] h-[12px] rounded-full absolute bottom-0 right-0 bg-online-dot border-2 border-white'></span>}
                        </div>
                        <h1 className='text-gray-800 font-semibold text-[18px] truncate'>{displayName(user)}</h1>
                    </div>
                </div>
            ))}
        </div>}

        {/* header */}
        <div className="w-full h-[260px] bg-gradient-to-br from-primary to-primary-dark rounded-b-[36px]
           shadow-gray-400 shadow-lg flex flex-col justify-center px-[20px]">
            <h1 className='text-white font-bold text-[26px] tracking-wide'>ChatHive</h1>
            <div className='w-full flex justify-between items-center mt-[4px]'>
                <h1 className='text-green-50 font-medium text-[20px] truncate pr-[10px]'>Hi, {userData.name || userData.userName || "user"} 👋</h1>
                <div className="w-[56px] h-[56px] shrink-0 rounded-full overflow-hidden flex justify-center items-center
                 bg-white shadow-gray-700 shadow-lg cursor-pointer ring-2 ring-white/70" title='Profile' onClick={()=>navigate("/profile")}>
                  <img src={userData.image || dp} alt="Profile" className='w-full h-full object-cover'/>
                </div>
            </div>
            <div className='w-full flex items-center gap-[16px] overflow-x-auto py-[14px]'>
                {!search && <button type='button' title='Search users' className="w-[56px] h-[56px] shrink-0 rounded-full overflow-hidden flex justify-center
                items-center bg-white shadow-gray-700 shadow-lg cursor-pointer"  onClick={()=>setSearch(true)}>
                    <IoIosSearch className='w-[24px] h-[24px] text-gray-700'/>
                </button>}
                {search &&
                <form className='w-full h-[56px] bg-white shadow-gray-700 shadow-lg flex items-center gap-[10px]
                rounded-full overflow-hidden px-[18px] relative' onSubmit={(e)=>e.preventDefault()}>
                    <IoIosSearch className='w-[24px] h-[24px] text-gray-500'/>
                    <input type='text' autoFocus placeholder='search users...' className='w-full h-full text-[16px]
                    p-[8px] outline-none border-none' onChange={(e)=>setInput(e.target.value)} value={input}/>
                    <RxCross2 className='w-[24px] h-[24px] cursor-pointer text-gray-500' onClick={()=>{setSearch(false);setInput("");}}/>
                </form>
                }
                {!search && otherUsers?.map((user)=>(
                    onlineUsers?.includes(user._id) &&
                    <div key={user._id} title={displayName(user)} className='relative shrink-0 rounded-full shadow-gray-700 shadow-lg cursor-pointer' onClick={()=>dispatch(setSelectedUser(user))}>
                        <div className="w-[56px] h-[56px] rounded-full overflow-hidden ring-2 ring-white/70">
                            <img src={user.image || dp} alt="Profile" className='w-full h-full object-cover'/>
                        </div>
                        <span className='w-[13px] h-[13px] rounded-full absolute bottom-0 right-0 bg-online-dot border-2 border-white'></span>
                    </div>
                ))}
            </div>
        </div>

        {/* chats list */}
        <div className='w-full h-[calc(100%-276px)] overflow-auto flex flex-col gap-[10px] items-center mt-[16px] pb-[90px]'>
           {otherUsers?.length===0 && <p className='text-gray-400 mt-[30px]'>No other users yet</p>}
           {otherUsers?.map((user)=>{
            const online=onlineUsers?.includes(user._id)
            const unread=unreadCounts?.[user._id] || 0
            const active=selectedUser?._id===user._id
            return (
            <div key={user._id} onClick={()=>dispatch(setSelectedUser(user))}
              className={`w-[92%] min-h-[68px] flex items-center gap-[14px] rounded-2xl px-[12px] cursor-pointer shadow-md transition
              ${active ? 'bg-primary-light ring-2 ring-primary' : 'bg-white hover:bg-primary-light'}`}>
                <div className='relative shrink-0'>
                    <div className="w-[48px] h-[48px] rounded-full overflow-hidden bg-white">
                        <img src={user.image || dp} alt="Profile" className='w-full h-full object-cover'/>
                    </div>
                    {online &&
                        <span className='w-[13px] h-[13px] rounded-full absolute bottom-0 right-0 bg-online-dot border-2 border-white'></span>}
                </div>
                <div className='flex flex-col min-w-0'>
                    <h1 className='text-gray-800 font-semibold text-[18px] truncate'>{displayName(user)}</h1>
                    <p className={`text-[13px] ${online ? 'text-primary font-medium' : 'text-gray-400'}`}>{online ? 'online' : 'offline'}</p>
                </div>
                {unread > 0 && (
                    <span className='ml-auto min-w-[26px] h-[26px] px-[8px] rounded-full bg-primary text-white text-[14px] font-bold flex items-center justify-center'>
                        {unread}
                    </span>
                )}
            </div>
           )})}
        </div>
    </div>
  )
}

export default SideBar
