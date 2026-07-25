import { comparePasswords, hashPassword } from "../utils/passwordUtils.js"
import * as queries from "../database/queries.js"
import {body, validationResult, matchedData} from "express-validator"
import jwt from "jsonwebtoken"
import { combineChats } from "../utils/helper.js"
import { configDotenv } from "dotenv"
import { getIO } from "../socket/socket.js"
import { getUrl, uploadFile } from "../supabase/supabase.js"

configDotenv()

const validateSignUp = [
    body('firstName')
    .trim()
    .matches(/^[a-zA-Z]+$/)
    .withMessage("First must contain only letters"),
    body('lastName')
    .trim()
    .matches(/^[a-zA-Z]+$/)
    .withMessage("Second must contain only letters"),
    body('phoneNumber')
    .trim().
    matches(/^\+[0-9]+$/).
    withMessage("Phone number must be an area code followed by digits ex(+14166778312)"),
    body('password')
    .trim()
    .isLength({min:8})
    .withMessage('Password must be at least 8 characters long')
    .bail()
    .matches(/[A-Z]/)
    .withMessage("Pasword Must contain at least 1 capital letter")
    .bail()
    .matches(/[a-z]/)
    .withMessage("Password must contain atleast 1 lower case letter")
    .bail()
    .matches(/[0-9]/)
    .withMessage('Password must contain at least 1 digit')
  
]

export const signUp = [
    validateSignUp,
    async (req,res,next) =>{
        const errors = validationResult(req)
        if(!errors.isEmpty()){
            return res.status(400).json({
                errors: errors.array()
            })
        }

        try{
            const {firstName, lastName, phoneNumber, password} = matchedData(req)
            const hashedPassword = await hashPassword(password)
            const user = {
                firstName: firstName,
                lastName: lastName,
                phoneNumber: phoneNumber,
                password: hashedPassword

            }
            await queries.addUser(user)
            next()


        }
        catch(error){
            if(error.code === '23505'){
                return res.status(409).json({
                    errors:[{msg: "Phone number already in use", path:"phoneNumber"}]
                })
            }
            console.error(error)
            return res.status(500).json({
                errors: [{msg: "Internal server error", path: "server"}]
            })
        }
    }
]

export const logIn = async(req,res)=>{
    try{
        const phoneNumber = req.body.phoneNumber
        const password = req.body.password
        const userArray = await queries.getUserFromNumber(phoneNumber)
        if (userArray.length <1){
            return res.status(400).json({
                errors: [{msg:"Incorrect phone number or password", path:"Login"}]
            })
        }
        const match = await comparePasswords(password,userArray[0].password)
        if(!match){
            return res.status(400).json({
                errors: [{msg:"Incorrect phone number or password", path:"Login"}]
            })
        }
        const user = userArray[0]
        jwt.sign({id:user.id,phoneNumber:user.phone_number},process.env.JWT_SECERET_KEY,{expiresIn:"1d"},function (error,token){
            if(error){
                console.error(error)
                return res.status(t00).json({
                    errors: [{msg:"Error creating token", path:"Internal Server Error"}]
                })
            }
            res.json({token})
        })
       
    } catch(error){
        console.error(error)
        return res.status(500).json({
            errors: [{msg:"Error Logging in", path:"Internal Server Error"}]
        })
    }
}

export const getUser = async(req,res)=>{
    try{
        const name = await queries.getUserName(req.userId)
        const user = {
                id: req.userId,
                phoneNumber: req.phoneNumber,
                firstName: name.first_name,
                lastName: name.last_name
        }
        
        return res.json({user})
    }
    catch(error){
        console.error(error)
        return res.status(500).json({
            errors: [{msg:"Error Authenticating user", path:"Internal Server Error"}]
        })
    }
    
}

export const getPhoneNumbers = async(req,res) => {
    try{
        const numbers = await queries.getPhoneNumbers(req.params.number)
        return res.json({users:numbers})
    }
    catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching numbers", path:"Internal server Error"}]
        })
    }
}

export const getChats = async(req,res) => {
    try{
        const directChats = await queries.getChats(req.userId)
        const groupChats = await queries.getGroupChats(req.userId)
        const chats = combineChats(directChats,groupChats)
        return res.json({chats:chats})
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching chats", path:"Internal server Error"}]
        })
    }
}

export const getChat = async(req,res) => {
    try{
        const chatId = req.params.chatId
        const chat = await queries.getChat(req.userId,chatId)
        return res.json({chat})
    }catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching chats", path:"Internal server Error"}]
        })
    }
}

export const deleteUser = async(req,res) =>{
    try{
        await queries.deleteUser(req.userId)
        return res.json({msg:"successfully deleted user"})
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching chats", path:"Internal server Error"}]
        })
    }
}

export const getDirectChat = async(req,res) =>{
    try{
        const chat = await queries.getDirectChat(req.userId,req.params.user2Id)
        return res.json({chat})
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching direct chat", path:"Internal server Error"}]
        })
    }
}


export const sendInitialMessage = async(req,res) =>{
    try{
        const chat = await queries.addChat(req.userId,req.body.recepientId)
        const message = req.body.message
        await queries.addMessage(req.userId,chat.id,message)
        res.status(200).json({chat})
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error sending Inital message", path:"Internal server Error"}]
        })
    }
}

export const sendMessage = async(req,res,next)=>{
    try{
        
        const messageObject = req.body
        messageObject.chat_id = req.params.chatId

        const message = await queries.sendMessage(messageObject)
        if(req.files.length > 0){

            req.message = message
            next()
        }else{
            const fullMessage = {
                message: message,
                attachments: []
            }
            const io = getIO()
            io.to(message.chat_id).emit("message_sent",fullMessage)
            res.json({fullMessage})
        }
        
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error Sending message", path:"Internal server Error"}]
        })
    }
}

export const sendAttachments = async(req,res) =>{
    try{
        const files =  await Promise.all(
            req.files.map( async(file)=>{
                const storagePath = `${req.message.chat_id}/${crypto.randomUUID()}-${file.originalname}`
                await uploadFile({
                    storagePath:storagePath,
                    mimeType:file.mimetype,
                    buffer:file.buffer
                })
                

                return await queries.addAttachment({
                    messageId:req.message.id,
                    storagePath: storagePath,
                    fileName:file.originalname,
                    mimeType:file.mimetype,
                    fileSize:file.size
                })
            }))
        const attachmentsWithPublicUrls = files.map(attach =>{
            const url = getUrl(attach.storage_path)
            return {
                ...attach,
                ...url

            }
        })
        const fullMessage = {
            message: req.message,
            attachments: attachmentsWithPublicUrls
        }
        const io = getIO()
        io.to(req.message.chat_id).emit("message_sent",fullMessage)
        res.json({fullMessage})

        
    }
    catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error Sending message", path:"Internal server Error"}]
        })
    }
}



export const getChatMessages = async(req,res) => {
    try{
        const messages = await queries.getChatMessages(req.params.chatId)
        const messagesWithAttachments = await Promise.all(
            messages.map(async(message)=>{
                const attachments = await queries.getAttachments(message.id)
                const attachmentsWithPublicUrls =
                    attachments.map((attach) =>{
                        const url =getUrl(attach.storage_path)
                        return {
                            ...attach,
                            ...url
                        }
                    })
                return {
                    ...message,
                    attachments:attachmentsWithPublicUrls,
                }
            })
        )
        res.json({messages:messagesWithAttachments})
    } catch(error){
        console.log(error)
        return res.status(500).json({
            errors: [{msg:"Error fetching chat messages", path:"Internal server Error"}]
        })
    }
}
