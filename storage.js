export async function createStore(keys){
 if(!MINITOOL) return {getItem(k){try{return localStorage.getItem(k)}catch{}},setItem(k,v){try{localStorage.setItem(k,v)}catch{}}}
 const api=window.xhs?.miniTool, data=new Map(),timers=new Map()
 function warn(){document.querySelector('#storageStatus').hidden=false}
 let available=false
 try{
  const read=o=>Number(o?.miniToolEnv?.buildVersion)
  const version=read(window.xhs?.launchOptions)||read(await api?.getLaunchOptions?.())
  available=Number.isSafeInteger(version)&&version>=9460000&&!!api?.getStorage&&!!api?.setStorage
  if(available)await Promise.all(keys.map(async k=>{
   try{let res=await api.getStorage({key:k});if(typeof res.data==='string')data.set(k,JSON.parse(res.data))}catch{}
  }))
 }catch{}
 if(!available)warn()
 return {getItem:k=>data.get(k),setItem(k,v){
  if(data.get(k)===v)return
  data.set(k,v)
  if(!available)return
  clearTimeout(timers.get(k))
  timers.set(k,setTimeout(async()=>{try{await api.setStorage({key:k,data:JSON.stringify(v)})}catch{warn()}},180))
 }}
}
