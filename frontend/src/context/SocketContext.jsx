import { createContext, useEffect, useState } from "react";
import { socket } from "@/socket/socket";

export const SocketContext = createContext();

export function SocketProvider({children}){
    const [notifications,setNotifications] = useState(null)
    const [newMessage,setNewMessage] = useState(null)

    useEffect(()=>{
        const handleMessage = (msg)=>{
            console.log("context: ", msg)

             const messageObject = {
                ...msg.message,
                attachments: msg.attachments || []
             }
             console.log("messageObject: ",messageObject)

            setNewMessage(messageObject)
        }
         socket.on("message_sent",handleMessage)
        return () => {
            socket.off("message_sent",handleMessage);
        };
    },[])
    return (
        <SocketContext.Provider value={{notifications, newMessage, socket}}>
            {children}
        </SocketContext.Provider>
    )
}