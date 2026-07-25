import { useState, useContext, useRef, useEffect } from "react"
import { LuMessageSquare } from "react-icons/lu";
import { ChatContext } from "@/context/ChatContext";
import { Input } from "@/components/ui/input";
import { MdOutlineVideocam } from "react-icons/md";
import { MdLocalPhone } from "react-icons/md";
import { HiDotsVertical } from "react-icons/hi";
import { MdOutlineImage } from "react-icons/md";
import { MdOutlineMic } from "react-icons/md";
import { RiSendPlaneLine } from "react-icons/ri";
import MessageDisplay from "./MessageDisplay";
import axiosInstance from "@/utils/axiosInstance";
import { useNavigate } from "react-router";
import { UserContext } from "@/context/UserContext";
import { SocketContext } from "@/context/SocketContext";


function ChatWindow(){
    const [message, setMessage] = useState("")
    // created attachment global state default an empty list
    const [attachments,setAttachments] = useState([])
    const {user} = useContext(UserContext)
    const {chat,messageUser, updateChat} = useContext(ChatContext)
    const {socket} = useContext(SocketContext)
    const navigate = useNavigate()
    //create inputRef this wll alow us to store the iinput file dom
    const fileInputRef = useRef(null)

    // Tiis function will allow us to put our opened files and slid them into attachments
    const handleFiles = (e) =>{
        const files = Array.from(e.target.files);
        setAttachments(prev => [...prev,...files]);
    }

    const removeFile = (index) =>{
        setAttachments(prev => prev.filter((_,i) =>i !== index ))
    }


    const handleSubmit = async(e)=>{
        e.preventDefault()
        // check if attachment is present iif so we can send a message with no content
        if(message.length ===0 && attachments.length ===0) return;
        if(messageUser && !chat){
            const messageRes = await axiosInstance.post("/api/messages",{
                recepientId: messageUser.id,
                message:message
            })
            const newChat = messageRes.data.chat
            updateChat(newChat)
            navigate(`/chat/${newChat.id}`)
           setMessage("")
        }
        if(chat){
            // update here remving type and addiiing attachments to the message body

            const formData = new FormData()

            attachments.forEach(file =>{
                formData.append("files",file)
            })
            formData.append('content',message)
            formData.append('sender_id',user.id)
            const newjmessage = await axiosInstance.post(`/api/messages/${chat.id}`,formData)
            
            setMessage("")
            setAttachments([])
        }
    }

   
    
    return (
        <div className="h-screen w-full flex flex-col justify-center items-center text-black bg-gray-50">
            {chat ? (
                <div className={`flex flex-col h-screen w-full items-center justify-between `}>
                    <div className=" flex bg-gray-100 h-22.5 w-full border-b items-center px-4 justify-between text-black">
                        <span className="text-black text-xl">{chat.name}</span>
                        <div className="flex gap-4 items-center">
                            <MdOutlineVideocam className="text-2xl" />
                            <MdLocalPhone className="text-2xl" />
                            <HiDotsVertical className="text-xl"/>
                        </div>
                    </div>
                    <MessageDisplay />
                    <form className={`${(attachments && attachments.length>0) ? 'h-48 pb-0' : ''} mt-auto flex w-9/10 h-12 mb-8 items-center border focus-within:border-ring focus-within::ring-3 focus-within:ring-ring/50 border-input bg-transparent px-2 py-4 rounded-2xl ` } onSubmit={(e)=>handleSubmit(e)}>
                        <div className="flex flex-col w-full h-full justify-center">
                            {attachments && attachments.length >0 ? (
                                <div className="flex flex-col h-full gap-5">
                                    <div className="flex overflow-x-scroll p-2">
                                        <input 
                                        type="file"
                                        hidden
                                        ref={fileInputRef}
                                        multiple
                                        onChange={(e) =>(handleFiles(e))}
                                        className="h-40 w-40 object-cover"
                                        />
                                        <MdOutlineImage className="h-20 w-20 rounded-lg object-cover hover:text-blue-700" onClick={()=>{fileInputRef.current.click()}}/>
                                        {attachments.map((file,index) =>{
                                            return (<div key={index} className="relative flex px-2">
                                                {file.type.includes("image") ? (
                                                    <img
                                                    src={URL.createObjectURL(file)}
                                                    className="h-20 w-20 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <iframe 
                                                    src={URL.createObjectURL(file)}
                                                    className="h-20 w-20 rounded-lg object-cover"
                                                    />
                                                    
                                                )}
                                                <button
                                                type="button"
                                                onClick={() =>(removeFile(index))}
                                                    className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-gray-400"
                                                >
                                                    ×
                                                </button>
                                            </div>)
                                            
                                        })}
                                    </div>
                                    <Input className="h-10 border-0 shadow-none ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none" placeholder="Type a message" value={message} onChange={(e)=>{setMessage(e.target.value)}} />
                                </div>
                            ): (
                                <Input className="h-10 border-0 shadow-none ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none" placeholder="Type a message" value={message} onChange={(e)=>{setMessage(e.target.value)}} />
                            )}
                        </div>
                        <div className={`flex gap-2 ${(attachments && attachments.length > 0) ? 'h-full items-end mb-2' : '' }`}>
                            {message.length>0 || (attachments && attachments.length > 0) ? (
                                <button type="submit"> 
                                    <div className={ ` ${(attachments && attachments.length > 0) ? 'mt-8' : '' } w-12 h-8 rounded-full bg-blue-700 text-white hover:bg-white hover:text-blue-700 flex items-center justify-center`}>                
                                            <RiSendPlaneLine className="h-4 w-4 "/>
                                    </div>
                                </button>
                            ): (
                                <div className={`flex h-full ${attachments && attachments.length > 0 ? ``: ``}`}>
                                    <MdOutlineMic className="text-2xl" />
                                    <input 
                                    type="file"
                                    hidden
                                    ref={fileInputRef}
                                    multiple
                                    onChange={(e) =>(handleFiles(e))}
                                    />
                                    <MdOutlineImage className="text-2xl hover:text-blue-700" onClick={()=>{fileInputRef.current.click()}}/>
                                    
                                </div>
                            )}
                           
                        </div>
                        
                    </form>
                </div>
            ): ( messageUser ? (
                <div className={`flex flex-col h-screen w-full items-center justify-between `}>
                    <div className=" flex bg-gray-100 h-22.5 w-full border-b items-center px-4 justify-between text-black">
                        <span className="text-black text-xl">{messageUser.first_name} {messageUser.last_name} </span>
                    </div>
                    <div className="mt-auto flex flex-col items-center">
                        <LuMessageSquare className="size-20 text-gray-500"/>
                        <span className="text-gray-500">Send a chat to start this conversation...</span>
                    </div>
                    <form className="mt-auto flex w-9/10 h-12 mb-8 items-center border focus-within:border-ring focus-within::ring-3 focus-within:ring-ring/50 border-input bg-transparent px-2 py-4 rounded-2xl " onSubmit={(e)=>{handleSubmit(e)}}>

                        <Input className="h-10 border-0 shadow-none ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none" placeholder="Type a message" value={message} onChange={(e)=>{setMessage(e.target.value)}} />
                        <div className="flex gap-2">
                            {message.length>0 ? (
                                <button type="submit"> 
                                    <div className="w-12 h-8 rounded-full bg-blue-700 text-white hover:bg-white hover:text-blue-700 flex items-center justify-center">                
                                            <RiSendPlaneLine className="h-4 w-4 "/>
                                    </div>
                                </button>
                            ): (
                                <>
                                   
                                </>
                            )}
                           
                        </div>
                        
                    </form>
                </div>
            ): (
                 <>             
                    <LuMessageSquare className="size-20 text-gray-500"/>
                    <span className="text-gray-500">Select a chat to start messaging</span>
                </>
            ))}
            
           
        </div>
    )
}

export default ChatWindow