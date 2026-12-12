import express from 'express'
import isAuth from '../middlewares/isAuth.js'
import { upload } from '../middlewares/multer.js'
import { getMessages, sendMessage, markSeen, deleteMessage } from '../controllers/message.controllers.js'

const messageRouter = express.Router()

messageRouter.post('/send/:receiver', isAuth, upload.single("image"), sendMessage)
messageRouter.get('/get/:receiver', isAuth, getMessages)
messageRouter.put('/seen/:sender', isAuth, markSeen)
messageRouter.delete('/:id', isAuth, deleteMessage)

export default messageRouter
