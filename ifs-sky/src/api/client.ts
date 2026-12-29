import {message} from 'ant-design-vue'
import type {ApiEnvelope} from '@/types/market'
const base=(import.meta.env.DEV?'/api':(import.meta.env.VITE_API_BASE||'/api')).replace(/\/$/,'')
async function send<T>(path:string,options:RequestInit={}):Promise<T>{
 try{
  const response=await fetch(base+'/market'+path,{...options,credentials:'include'})
  const result:ApiEnvelope<T>=await response.json()
  if(!response.ok||result.code!==200)throw new Error(result.msg||'请求失败')
  return result.data
 }catch(error){const failure=error instanceof Error?error:new Error('网络连接失败，请重试');message.error(failure.message);throw failure}
}
export function request<T=unknown>(path:string){return send<T>(path)}
export function requestMultipart<T=unknown>(path:string,data:FormData){return send<T>(path,{method:'POST',body:data})}
