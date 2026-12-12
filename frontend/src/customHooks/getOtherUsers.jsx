import axios from 'axios'
import { serverUrl } from '../main'
import { useEffect } from 'react'
import { setOtherUsers } from '../redux/userSlice'
import { useDispatch, useSelector } from 'react-redux'

const getOtherUsers = () => {
  const dispatch = useDispatch()
  const { userData } = useSelector((state) => state.user)

  useEffect(() => {
    if (!userData) return
    const fetchUsers = async () => {
      try {
        const result = await axios.get(`${serverUrl}/api/user/others`)
        dispatch(setOtherUsers(result.data))
      } catch (error) {
        console.log(error)
      }
    }
    fetchUsers()
  }, [userData?._id])
}

export default getOtherUsers
