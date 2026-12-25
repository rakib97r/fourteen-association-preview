/* FOURTEEN ASSOCIATION feature workspace */
(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>"৳"+Number(v||0).toLocaleString("bn-BD",{maximumFractionDigits:2});
const C={
"প্রোফাইল আবেদন":{desc:"সদস্যদের তথ্য সংশোধনের আবেদন যাচাই ও ব্যবস্থাপনা।",sections:[["আবেদন তালিকা","profile_requests",[["title","আবেদনের বিষয়","text"],["record_date","আবেদনের তারিখ","date"],["details","বিস্তারিত","textarea"],["status_note","মন্তব্য","textarea"]],true]]},
"শেয়ার ব্যবস্থাপনা":{desc:"শেয়ার পরিবর্তনের আবেদন ও সহায়ক রেকর্ড।",finance:true,sections:[["শেয়ার পরিবর্তন","share_changes",[["title","সদস্যের নাম/আইডি","text"],["record_date","কার্যকর তারিখ","date"],["old_share","আগের শেয়ার","number"],["new_share","নতুন শেয়ার","number"],["reason","পরিবর্তনের কারণ","textarea"]]]]},
"জমা এন্ট্রি":{desc:"জমা রেকর্ডের সহায়ক নোট ও রেফারেন্স সংরক্ষণ।",finance:true,sections:[["জমা রেফারেন্স","deposit_notes",[["title","সদস্যের নাম/আইডি","text"],["record_date","জমার তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["method","জমার মাধ্যম","text"],["reference","রসিদ/ট্রানজেকশন নম্বর","text"],["notes","বিবরণ","textarea"]]]]},
"মাসিক চাঁদা":{desc:"মাসিক চাঁদা সংক্রান্ত প্রশাসনিক রেকর্ড।",finance:true,sections:[["চাঁদা রেকর্ড","dues_notes",[["title","মাস/বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["notes","বিবরণ","textarea"]]]]},
"বকেয়া ব্যবস্থাপনা":{desc:"বকেয়া ও জরিমানা সংক্রান্ত পর্যালোচনা নোট।",finance:true,sections:[["বকেয়া নোট","arrears_notes",[["title","সদস্যের নাম/আইডি","text"],["record_date","পর্যালোচনার তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["details","বিস্তারিত","textarea"]]]]},
"তহবিল হিসাব":{desc:"তহবিল পরিচালনার সহায়ক রেকর্ড।",finance:true,sections:[["তহবিল রেকর্ড","fund_notes",[["title","লেনদেনের বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["direction","ধরন (জমা/উত্তোলন)","text"],["category","খাত","text"],["notes","মন্তব্য","textarea"]]]]},
"বিনিয়োগ ব্যবস্থাপনা":{desc:"বিনিয়োগের তথ্য ও অগ্রগতি রেকর্ড।",finance:true,sections:[["বিনিয়োগ তালিকা","investment_records",[["title","বিনিয়োগের নাম","text"],["record_date","বিনিয়োগের তারিখ","date"],["amount","বিনিয়োগের পরিমাণ","number"],["maturity","মেয়াদ/শেষ তারিখ","date"],["expected_return","প্রত্যাশিত রিটার্ন","number"],["status_note","অবস্থা/মন্তব্য","textarea"]]]]},
"আয় ব্যয়":{desc:"আয় ও ব্যয়ের সহায়ক এন্ট্রি রেকর্ড।",finance:true,sections:[["আয়-ব্যয় রেকর্ড","income_expense_notes",[["title","বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["direction","আয় নাকি ব্যয়","text"],["category","খাত","text"],["reference","রেফারেন্স","text"]]]]},
"লাভ ক্ষতি":{desc:"লাভ-ক্ষতি পর্যালোচনা ও সমন্বয়ের নোট।",finance:true,sections:[["পর্যালোচনা","profit_loss_notes",[["title","বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["kind","লাভ/ক্ষতি","text"],["details","বিস্তারিত","textarea"]]]]},
"রিপোর্ট বিবরণী":{desc:"রিপোর্ট প্রস্তুতির নোট ও সংরক্ষিত বিবরণী।",sections:[["রিপোর্ট তালিকা","report_records",[["title","রিপোর্টের নাম","text"],["record_date","রিপোর্টের তারিখ","date"],["period","সময়কাল","text"],["details","বিবরণ","textarea"]]]]},
"অডিট লগ":{desc:"অ্যাপের নতুন মডিউল রেকর্ডে হওয়া পরিবর্তনের অডিট ইতিহাস।",audit:true,sections:[["পরিবর্তনের ইতিহাস","audit_events",[]]]},
"অ্যাসোসিয়েশন সেটিংস":{desc:"অ্যাসোসিয়েশনের সাধারণ নিয়ম ও পরিচালনাগত সেটিংস।",sections:[["সাধারণ নিয়ম","association_settings",[["title","সেটিংসের নাম","text"],["value","সেটিংসের মান","text"],["details","বিবরণ","textarea"]]],["নোটিশ প্রকাশ","member_notifications",[["title","নোটিশের শিরোনাম","text"],["record_date","প্রকাশের তারিখ","date"],["details","নোটিশের বিস্তারিত","textarea"]]]]},
"আমার অ্যাকাউন্ট":{desc:"Treasurer-এর নিজের সদস্য-সংক্রান্ত তথ্য ও আবেদন।",sections:[["আমার আবেদন","profile_requests",[["title","আবেদনের বিষয়","text"],["record_date","তারিখ","date"],["details","বিস্তারিত","textarea"]],true],["নমিনি আবেদন","nominee_requests",[["title","নমিনির নাম","text"],["relationship","সম্পর্ক","text"],["phone","মোবাইল","tel"],["details","অন্যান্য তথ্য","textarea"]],true]]},
"আমার প্রোফাইল":{desc:"নিজের প্রোফাইল সংশোধনের আবেদন ও প্রোফাইল-সংক্রান্ত নোট।",sections:[["তথ্য সংশোধন","profile_requests",[["title","কোন তথ্য পরিবর্তন করতে চাও","text"],["details","বর্তমান ও প্রস্তাবিত তথ্য","textarea"]],true]]},
"আমার হিসাব":{desc:"নিজের হিসাব-সংক্রান্ত তথ্য ও প্রশ্ন/আবেদন।",finance:true,sections:[["হিসাবের প্রশ্ন","account_queries",[["title","বিষয়","text"],["details","বিস্তারিত","textarea"]],true]]},
"হিসাব বিবরণী":{desc:"নিজের হিসাব বিবরণী সম্পর্কে প্রশ্ন বা সংশোধনের আবেদন।",finance:true,sections:[["হিসাবের আবেদন","account_queries",[["title","বিষয়","text"],["record_date","তারিখ","date"],["details","বিস্তারিত","textarea"]],true]]},
"নমিনি তথ্য":{desc:"নমিনি তথ্য সংশোধনের আবেদন।",sections:[["নমিনি আবেদন","nominee_requests",[["title","নমিনির নাম","text"],["relationship","সম্পর্ক","text"],["nid_number","NID নম্বর","text"],["phone","মোবাইল","tel"],["address","ঠিকানা","textarea"],["share_percent","প্রাপ্য অংশ (%)","number"]],true]]},
"নোটিফিকেশন কেন্দ্র":{desc:"অ্যাসোসিয়েশন থেকে পাওয়া নোটিশ ও ঘোষণা।",sections:[["নোটিশ","member_notifications",[]]]},
"অ্যাপ সেটিংস":{desc:"নিজের অ্যাপ ব্যবহার ও অ্যাকাউন্ট সংক্রান্ত অনুরোধ।",sections:[["সেটিংস আবেদন","profile_requests",[["title","অনুরোধের বিষয়","text"],["details","বিস্তারিত","textarea"]],true]]}
};
const canMemberCreate=(key)=>["profile_requests","nominee_requests","account_queries"].includes(key);
function button(label,cls,attrs){return '<button type="button" class="btn '+(cls||"soft")+'" '+(attrs||"")+'>'+label+'</button>';}
function render(title,target,ctx){
 const role=String(ctx?.role||"member").toLowerCase(),isTreasurer=role==="treasurer";
 const cfg=C[title]||{desc:"এই মডিউলের তথ্য ও কার্যক্রম।",sections:[]};
 let sectionIndex=0;
 target.innerHTML="";
 const shell=document.createElement("section");shell.className="card module-panel";
 const head=document.createElement("div");head.className="module-head";
 const left=document.createElement("div");left.innerHTML='<div class="eyebrow">FOURTEEN ASSOCIATION</div><div class="title">'+esc(title)+'</div>';
 const back=document.createElement("button");back.type="button";back.className="btn soft";back.textContent="← ফিরে যাও";back.addEventListener("click",()=>window.exitFeature?.());
 head.append(left,back);shell.append(head);
 const desc=document.createElement("p");desc.className="sub";desc.textContent=cfg.desc;shell.append(desc);
 if(cfg.finance){const note=document.createElement("div");note.className="notice";note.textContent="গুরুত্বপূর্ণ: এই স্ক্রিনে আপাতত সহায়ক রেকর্ড/রেফারেন্স সংরক্ষিত হবে। এগুলো এখনো মূল চাঁদা, পেমেন্ট, বকেয়া বা তহবিলের হিসাব পরিবর্তন করে না। অফিসিয়াল আর্থিক হিসাবের জন্য পৃথক লেজার ও সমন্বয় প্রক্রিয়া যাচাই করে যুক্ত করতে হবে।";shell.append(note);}
 const tabs=document.createElement("div");tabs.className="grid";tabs.style.margin="14px 0";shell.append(tabs);
 const area=document.createElement("div");shell.append(area);target.append(shell);
 if(["আমার প্রোফাইল","আমার হিসাব","নমিনি তথ্য","আমার অ্যাকাউন্ট"].includes(title)){
  const own=document.createElement("div");own.className="profile-section";own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">তথ্য লোড হচ্ছে…</div>';shell.insertBefore(own,tabs);
  (async()=>{
   try{
    const {data:{user},error:authError}=await window.FourteenBackend.client.auth.getUser();
    if(authError)throw authError;
    if(!user?.email)throw new Error("লগইন ইমেইল পাওয়া যায়নি।");
    const {data:m,error}=await window.FourteenBackend.client.from("members").select("id,member_id,legacy_id,full_name,father_name,mother_name,phone,address,join_date,status,legacy_current_share_amount,legacy_active,legacy_payload").eq("legacy_payload->profile->>email",user.email.toLowerCase()).maybeSingle();
    if(error)throw error;
    if(!m){own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">এই ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল মেলেনি। Treasurer-কে তোমার সদস্য প্রোফাইলে একই ইমেইল যুক্ত করতে বলো।</div>';return;}
    let raw=m.legacy_payload||{};if(typeof raw==="string"){try{raw=JSON.parse(raw)}catch{raw={}}}
    const p=raw.profile&&typeof raw.profile==="object"?raw.profile:raw;
    const n=p.nominee&&typeof p.nominee==="object"?p.nominee:{};
    const item=(k,v)=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v||"—")+'</b></div>';
    let body="";
    if(title==="নমিনি তথ্য"){
     body=[["নমিনির নাম",n.name],["সম্পর্ক",n.relationship],["NID",n.nid_number],["মোবাইল",n.phone],["ঠিকানা",n.address],["প্রাপ্য অংশ",n.share_percent==null||n.share_percent===""?"":n.share_percent+"%"]].map(x=>item(...x)).join("");
    }else if(title==="আমার হিসাব"){
     body=[["সদস্য নম্বর",m.member_id||m.legacy_id],["বর্তমান শেয়ার",m.legacy_current_share_amount],["সদস্যপদ",m.status||(m.legacy_active===false?"নিষ্ক্রিয়":"সক্রিয়")],["মোবাইল",m.phone]].map(x=>item(...x)).join("");
    }else{
     body=[["নাম",m.full_name],["পদবি",p.position],["পিতা",m.father_name],["মাতা",m.mother_name],["জন্মতারিখ",p.date_of_birth],["পেশা",p.occupation],["NID",p.nid_number],["মোবাইল",m.phone],["ইমেইল",user.email],["ঠিকানা",m.address],["সদস্য নম্বর",m.member_id||m.legacy_id],["যোগদানের তারিখ",m.join_date]].map(x=>item(...x)).join("");
    }
    own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="detail-grid">'+body+'</div>';
   }catch(e){own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">তথ্য আনা যায়নি: '+esc(e.message)+'</div>';}
  })();
 }
 if(!cfg.sections.length){area.innerHTML='<div class="notice">এই ফিচারের কাঠামো প্রস্তুত হচ্ছে।</div>';return;}
 cfg.sections.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.className="btn "+(i===0?"primary":"soft");b.style.margin="0";b.textContent=s[0];b.addEventListener("click",()=>{sectionIndex=i;[...tabs.children].forEach((x,j)=>x.className="btn "+(j===i?"primary":"soft"));loadSection();});tabs.append(b);});
 async function loadSection(){
  const sec=cfg.sections[sectionIndex],label=sec[0],key=sec[1],fields=sec[2]||[],memberCreate=!!sec[3]&&canMemberCreate(key);
  area.innerHTML='<div class="module-head"><div class="section">'+esc(label)+'</div></div><div class="notice">তথ্য লোড হচ্ছে…</div>';
  if(cfg.audit){await loadAudit();return;}
  let rows=[];
  try{
   let q=window.FourteenBackend.client.from("association_records").select("id,module_key,title,member_id,record_date,amount,status,data,created_at").eq("module_key",key).order("created_at",{ascending:false}).limit(100);
   const {data,error}=await q;if(error)throw error;rows=data||[];
  }catch(e){area.innerHTML='<div class="notice">এই মডিউলের ডেটা এখনো প্রস্তুত নয়। Supabase migration চালানো এবং অনুমতি যাচাই প্রয়োজন।<br>'+esc(e.message)+'</div>';return;}
  const canCreate=isTreasurer||memberCreate;
  area.innerHTML='<div class="module-head"><div class="section">'+esc(label)+'</div>'+(canCreate?button("＋ নতুন রেকর্ড","primary",'id="addModuleRecord"'):"")+'</div><div id="moduleFormHost"></div><div class="member-list" id="moduleRows"></div>';
  const list=area.querySelector("#moduleRows");
  if(!rows.length)list.innerHTML='<div class="module-empty">এখনো কোনো রেকর্ড নেই।</div>';
  else list.innerHTML=rows.map(r=>'<div class="member-item"><span style="min-width:0;flex:1"><b>'+esc(r.title||"শিরোনাম নেই")+'</b><small>'+esc(r.record_date||"তারিখ নেই")+' · '+esc(r.status||"active")+(r.amount!==null?" · "+money(r.amount):"")+'</small><small>'+esc(Object.entries(r.data||{}).filter(([k,v])=>v!==""&&v!==null&&v!==undefined).map(([k,v])=>k+": "+v).join(" • "))+'</small></span>'+(isTreasurer?button("সম্পাদনা","soft",'data-edit="'+r.id+'"'):"")+(isTreasurer&&["profile_requests","nominee_requests"].includes(key)?button("অনুমোদন","soft",'data-approve="'+r.id+'"')+button("প্রত্যাখ্যান","soft",'data-reject="'+r.id+'"'):"")+'</div>').join("");
  if(canCreate)area.querySelector("#addModuleRecord").addEventListener("click",()=>form(null));
  area.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>form(rows.find(r=>r.id===b.dataset.edit))));
  async function decideRequest(id,status){
   const {error}=await window.FourteenBackend.client.from("association_records").update({status}).eq("id",id);
   if(error){alert("আবেদনের অবস্থা পরিবর্তন হয়নি: "+error.message);return;}
   await loadSection();
  }
  area.querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",()=>decideRequest(b.dataset.approve,"approved")));
  area.querySelectorAll("[data-reject]").forEach(b=>b.addEventListener("click",()=>decideRequest(b.dataset.reject,"rejected")));
  function form(row){
   const host=area.querySelector("#moduleFormHost");
   const all=[["title","শিরোনাম","text"],...fields.filter(([k])=>k!=="title")];
   if(!all.some(([k])=>k==="record_date"))all.push(["record_date","তারিখ","date"]);
   if(!all.some(([k])=>k==="amount"))all.push(["amount","পরিমাণ (ঐচ্ছিক)","number"]);
   const data=row?.data||{};
   host.innerHTML='<div class="profile-section"><div class="profile-section-title">'+(row?"রেকর্ড সংশোধন":"নতুন রেকর্ড")+'</div><form id="moduleEntryForm">'+all.map(([k,l,t])=>'<label>'+esc(l)+'</label>'+(t==="textarea"?'<textarea name="'+k+'" rows="3" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit">'+esc(k==="title"?row?.title||"":k==="record_date"?row?.record_date||"":k==="amount"?row?.amount??"":data[k]??"")+'</textarea>':'<input name="'+k+'" type="'+t+'" value="'+esc(k==="title"?row?.title||"":k==="record_date"?row?.record_date||"":k==="amount"?row?.amount??"":data[k]??"")+'">')).join("")+'<div class="import-actions"><button type="button" class="btn soft" id="cancelModuleForm">বাতিল</button><button type="submit" class="btn primary" style="margin:0">সংরক্ষণ</button></div><div class="notice" id="moduleFormStatus"></div></form></div>';
   host.querySelector("#cancelModuleForm").addEventListener("click",()=>host.innerHTML="");
   host.querySelector("#moduleEntryForm").addEventListener("submit",async e=>{
    e.preventDefault();const f=e.currentTarget,btn=f.querySelector('[type="submit"]'),status=f.querySelector("#moduleFormStatus");btn.disabled=true;
    try{
     const fd=new FormData(f),nextData={};fields.filter(([k])=>!["title","record_date","amount"].includes(k)).forEach(([k])=>{nextData[k]=String(fd.get(k)||"").trim();});
     const payload={module_key:key,title:String(fd.get("title")||"").trim(),record_date:String(fd.get("record_date")||"")||null,amount:String(fd.get("amount")||"")===""?null:Number(fd.get("amount")),data:nextData};
     if(!payload.title)throw new Error("শিরোনাম লিখতে হবে।");
     if(payload.amount!==null&&!Number.isFinite(payload.amount))throw new Error("পরিমাণ সঠিক নয়।");
     let result;
     if(row){result=await window.FourteenBackend.client.from("association_records").update({...payload,status:row.status||"active"}).eq("id",row.id);}
     else{result=await window.FourteenBackend.client.from("association_records").insert(payload);}
     if(result.error)throw result.error;
     await loadSection();
    }catch(err){status.textContent="সংরক্ষণ হয়নি: "+err.message;btn.disabled=false;}
   });
  }
 }
 async function loadAudit(){
  try{
   const {data,error}=await window.FourteenBackend.client.from("association_audit_events").select("id,table_name,record_id,action,actor_id,occurred_at").order("occurred_at",{ascending:false}).limit(100);
   if(error)throw error;
   area.innerHTML='<div class="section">সাম্প্রতিক পরিবর্তন</div>'+(data||[]).map(x=>'<div class="member-item"><span><b>'+esc(x.action)+' · '+esc(x.table_name)+'</b><small>'+esc(new Date(x.occurred_at).toLocaleString("bn-BD"))+'</small><small>'+esc(x.record_id||"")+'</small></span></div>').join("")||'<div class="module-empty">এখনো অডিট রেকর্ড নেই।</div>';
  }catch(e){area.innerHTML='<div class="notice">অডিট লগ দেখা যাচ্ছে না। Migration ও Treasurer অনুমতি যাচাই প্রয়োজন।<br>'+esc(e.message)+'</div>';}
 }
 loadSection();
}
window.FourteenModules={render};
})();