import axios from 'axios'
import { serverUrl } from '../main'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setMessages } from '../redux/messageSlice'

const getMessage = () => {
  const dispatch = useDispatch()
  const { selectedUser } = useSelector((state) => state.user)

  useEffect(() => {
    dispatch(setMessages([]))
    if (!selectedUser?._id) return

    let cancelled = false
    const fetchMessages = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/message/get/${selectedUser._id}`)
        if (!cancelled) dispatch(setMessages(result.data))
      } catch (error) {
        console.log(error)
      }
    }
    fetchMessages()
    return () => { cancelled = true }
  }, [selectedUser?._id])
}

export default getMessage
