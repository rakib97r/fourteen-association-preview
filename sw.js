const CACHE='fourteen-association-v34';
const FILES=['./','./index.html','./manifest.webmanifest','./modules.js','./supabase-client.js','./supabase-config.js','./push-client.js','./icon.svg'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));return;}
 const url=new URL(event.request.url);
 if(url.origin===self.location.origin)event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
self.addEventListener('push',event=>{
 let data={};
 try{data=event.data?event.data.json():{};}catch{data={body:event.data?.text()||""};}
 const title=String(data.title||"FOURTEEN ASSOCIATION");
 const options={
  body:String(data.body||"অ্যাসোসিয়েশনের নতুন নোটিশ প্রকাশিত হয়েছে।"),
  icon:"./icon.svg",badge:"./icon.svg",tag:data.noticeId||"fourteen-association-notice",
  data:{url:data.url||"./",noticeId:data.noticeId||null},
  renotify:false
 };
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=event.notification.data?.url||"./";
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows){if("focus" in client){await client.focus();if("navigate" in client)await client.navigate(target);return;}}
  if(self.clients.openWindow)await self.clients.openWindow(target);
 })());
});
