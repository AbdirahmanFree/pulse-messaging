import { createClient } from "@supabase/supabase-js";
import { configDotenv } from "dotenv"
configDotenv()

const supabase = createClient(process.env.SUPABASE_URL,process.env.SUPABASE_KEY)


const createBucket = async(bucket)=>{
    const {data,error} = await supabase.storage.getBucket(bucket)
    if(data){
        return data
    }
    if(error){
        return await supabase.storage.createBucket(bucket,{
            public:true
        })
    }
}


export const uploadFile = async(file)=>{
    const {data,error} = await supabase.storage.from('chat_attachments').upload(file.storagePath,file.buffer,{
        contentType: file.mimeType
    })
}

export const getUrl = (storage_path) =>{
    const {data} = supabase.storage.from('chat_attachments').getPublicUrl(storage_path)
    return data
}