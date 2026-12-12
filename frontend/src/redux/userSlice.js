import { createSlice } from "@reduxjs/toolkit";

const userSlice=createSlice({
    name:"user",
    initialState:{
        userData:null,
        otherUsers:null,
        selectedUser:null,
        socket:null,
        onlineUsers:null,
        searchData:null,
        unreadCounts:{}
    },
    reducers:{
        setUserData:(state,action)=>{
            state.userData=action.payload
            if(!action.payload) state.unreadCounts={}
        },
        setOtherUsers:(state,action)=>{
            state.otherUsers=action.payload
        },
        setSelectedUser:(state,action)=>{
            state.selectedUser=action.payload
            if(action.payload?._id) delete state.unreadCounts[action.payload._id]
        },
        incrementUnread:(state,action)=>{
            const id=action.payload
            state.unreadCounts[id]=(state.unreadCounts[id]||0)+1
        },
        setSocket:(state,action)=>{
            state.socket=action.payload
        },
        setOnlineUsers:(state,action)=>{
            state.onlineUsers=action.payload
        },
        setSearchData:(state,action)=>{
            state.searchData=action.payload
        },
    }
})

export const {setUserData, setOtherUsers, setSelectedUser, setSocket, setOnlineUsers, setSearchData, incrementUnread}=userSlice.actions
export default userSlice.reducer
