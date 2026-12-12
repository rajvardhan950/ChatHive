import axios from 'axios'
import { serverUrl } from '../main'
import { useEffect, useState } from 'react'
import { setUserData } from '../redux/userSlice'
import { useDispatch } from 'react-redux'

const getCurrentUser = () => {
  const dispatch = useDispatch()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem("token")
      if (!token) {
        setLoading(false)
        return
      }
      try {
        const result = await axios.get(`${serverUrl}/api/user/current`)
        dispatch(setUserData(result.data))
      } catch (error) {
        const status = error.response?.status
        if (status === 401 || status === 400) localStorage.removeItem("token")
        console.log(error)
      } finally {
        setLoading(false)
      }
    }
    fetchUser()
  }, [])

  return loading
}

export default getCurrentUser
