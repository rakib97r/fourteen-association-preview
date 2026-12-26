/* FOURTEEN ASSOCIATION Web Push client */
(function(){
 "use strict";
 const PUBLIC_KEY="BC1xZX4yiVukWO6BmgB10qdDwvcAmIL5nPXG2vvaw7AjsiB6ZukCHZoNdH4bp_gid8ZgB1QooalS_WKmHr4ReMo";
 function decodeKey(value){
  const pad="=".repeat((4-value.length%4)%4);
  const raw=atob((value+pad).replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
 }
 async function registration(){
  if(!("serviceWorker" in navigator)||!("PushManager" in window))throw new Error("এই ব্রাউজারে Push Notification সমর্থিত নয়। Android Chrome ব্যবহার করো; iPhone হলে অ্যাপটি Home Screen-এ যোগ করতে হবে।");
  return await navigator.serviceWorker.ready;
 }
 async function enable(){
  if(!window.FourteenBackend?.ready)throw new Error("অ্যাপের সার্ভারে সংযোগ নেই।");
  if(!("Notification" in window))throw new Error("এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।");
  let permission=Notification.permission;
  if(permission!=="granted")permission=await Notification.requestPermission();
  if(permission!=="granted")throw new Error("নোটিফিকেশনের অনুমতি দেওয়া হয়নি। ফোনের Site Settings থেকে অনুমতি চালু করতে হবে।");
  const reg=await registration();
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(PUBLIC_KEY)});
  const {error}=await window.FourteenBackend.client.rpc("save_my_push_subscription",{p_subscription:sub.toJSON()});
  if(error)throw error;
  return true;
 }
 async function disable(){
  const reg=await registration();
  const sub=await reg.pushManager.getSubscription();
  if(!sub)return true;
  const {error}=await window.FourteenBackend.client.rpc("remove_my_push_subscription",{p_endpoint:sub.endpoint});
  if(error)throw error;
  await sub.unsubscribe();
  return true;
 }
 async function enabled(){
  try{const reg=await registration();return !!(await reg.pushManager.getSubscription())&&Notification.permission==="granted";}
  catch{return false;}
 }
 window.FourteenPush={enable,disable,enabled};
})();
