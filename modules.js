/* FOURTEEN ASSOCIATION feature workspace */
(function(){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>"৳"+Number(v||0).toLocaleString("bn-BD",{maximumFractionDigits:2});
const C={
"প্রোফাইল আবেদন":{desc:"সদস্যদের তথ্য সংশোধনের আবেদন যাচাই ও ব্যবস্থাপনা।",sections:[["আবেদন তালিকা","profile_requests",[["title","আবেদনের বিষয়","text"],["record_date","আবেদনের তারিখ","date"],["details","বিস্তারিত","textarea"],["status_note","মন্তব্য","textarea"]],true]]},
"জমা এন্ট্রি":{desc:"সদস্যের জমা গ্রহণ, পুরোনো বকেয়া সমন্বয় এবং অগ্রিম হিসাব।",finance:true,sections:[]},
"মাসিক চাঁদা":{desc:"মাসিক চাঁদা সংক্রান্ত প্রশাসনিক রেকর্ড।",finance:true,sections:[["চাঁদা রেকর্ড","dues_notes",[["title","মাস/বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["notes","বিবরণ","textarea"]]]]},
"বকেয়া ও অগ্রিম ব্যবস্থাপনা":{desc:"যেসব সদস্যের মাসিক চাঁদা বকেয়া আছে, তাদের স্বয়ংক্রিয় তালিকা।",finance:true,sections:[]},
"আর্থিক লেনদেন":{desc:"তহবিল পরিচালনার সহায়ক রেকর্ড।",finance:true,sections:[["তহবিল রেকর্ড","fund_notes",[["title","লেনদেনের বিবরণ","text"],["record_date","তারিখ","date"],["amount","পরিমাণ (টাকা)","number"],["direction","ধরন (জমা/উত্তোলন)","text"],["category","খাত","text"],["notes","মন্তব্য","textarea"]]]]},
"বিনিয়োগ ব্যবস্থাপনা":{desc:"বিনিয়োগের তথ্য ও অগ্রগতি রেকর্ড।",finance:true,sections:[["বিনিয়োগ তালিকা","investment_records",[["title","বিনিয়োগের নাম","text"],["record_date","বিনিয়োগের তারিখ","date"],["amount","বিনিয়োগের পরিমাণ","number"],["maturity","মেয়াদ/শেষ তারিখ","date"],["expected_return","প্রত্যাশিত রিটার্ন","number"],["status_note","অবস্থা/মন্তব্য","textarea"]]]]},
"আর্থিক লেনদেন":{desc:"তহবিল, আয়-ব্যয়, বিনিয়োগের বাস্তব লাভ-ক্ষতি ও সব আর্থিক লেনদেনের একক হিসাব।",finance:true,sections:[]},
"রিপোর্ট বিবরণী":{desc:"রিপোর্ট প্রস্তুতির নোট ও সংরক্ষিত বিবরণী।",sections:[["রিপোর্ট তালিকা","report_records",[["title","রিপোর্টের নাম","text"],["record_date","রিপোর্টের তারিখ","date"],["period","সময়কাল","text"],["details","বিবরণ","textarea"]]]]},
"অডিট লগ":{desc:"অ্যাপের নতুন মডিউল রেকর্ডে হওয়া পরিবর্তনের অডিট ইতিহাস।",audit:true,sections:[["পরিবর্তনের ইতিহাস","audit_events",[]]]},
"অ্যাসোসিয়েশন সেটিংস":{desc:"অ্যাসোসিয়েশনের সাধারণ নিয়ম ও পরিচালনাগত সেটিংস।",sections:[["সাধারণ নিয়ম","association_settings",[["title","সেটিংসের নাম","text"],["value","সেটিংসের মান","text"],["details","বিবরণ","textarea"]]]]},

"আমার প্রোফাইল":{desc:"ব্যক্তিগত, সদস্যপদ, নমিনি ও নিজের হিসাবের প্রয়োজনীয় সব তথ্য এক জায়গায়।",sections:[["তথ্য সংশোধন","profile_requests",[["title","কোন তথ্য পরিবর্তন করতে চাও","text"],["details","বর্তমান ও প্রস্তাবিত তথ্য","textarea"]],true],["নমিনি তথ্য সংশোধনের আবেদন","nominee_requests",[["title","নমিনির নাম","text"],["relationship","সম্পর্ক","text"],["phone","মোবাইল","tel"],["details","অন্যান্য তথ্য","textarea"]],true],["হিসাব-সংক্রান্ত প্রশ্ন","account_queries",[["title","বিষয়","text"],["details","বিস্তারিত","textarea"]],true]]},

"হিসাব বিবরণী":{desc:"নিজের হিসাব বিবরণী সম্পর্কে প্রশ্ন বা সংশোধনের আবেদন।",finance:true,sections:[["হিসাবের আবেদন","account_queries",[["title","বিষয়","text"],["record_date","তারিখ","date"],["details","বিস্তারিত","textarea"]],true]]},


"অ্যাপ সেটিংস":{desc:"নিজের অ্যাপ ব্যবহার ও অ্যাকাউন্ট সংক্রান্ত অনুরোধ।",sections:[["সেটিংস আবেদন","profile_requests",[["title","অনুরোধের বিষয়","text"],["details","বিস্তারিত","textarea"]],true]]}
};
function sortMembersBySerial(list){return (list||[]).slice().sort((a,b)=>{const x=String(a.member_id??a.legacy_id??"").trim(),y=String(b.member_id??b.legacy_id??"").trim(),nx=Number(x),ny=Number(y);if(x!==""&&y!==""&&Number.isFinite(nx)&&Number.isFinite(ny))return nx-ny;if(x!==""&&y==="")return -1;if(x===""&&y!=="")return 1;return x.localeCompare(y,"en",{numeric:true,sensitivity:"base"});});}
const canMemberCreate=(key)=>["profile_requests","nominee_requests","account_queries"].includes(key);
function button(label,cls,attrs){return '<button type="button" class="btn '+(cls||"soft")+'" '+(attrs||"")+'>'+label+'</button>';}
async function renderDepositWorkspace(target,ctx){
 const role=String(ctx?.role||"member").toLowerCase();
 if(role!=="treasurer"){target.innerHTML='<div class="notice">এই হিসাব শুধু Treasurer দেখতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">PAYMENT LEDGER</div><div class="title">জমা এন্ট্রি</div></div><button type="button" class="btn soft" id="depositBack">← ফিরে যাও</button></div><div class="profile-section"><div class="profile-section-title">নতুন জমা</div><form id="depositForm"><label>সদস্য নির্বাচন</label><select id="depositMember" required style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"><option value="">সদস্য তালিকা লোড হচ্ছে…</option></select><div id="depositMemberInfo" class="notice">সদস্য নির্বাচন করলে শেয়ার ও হিসাব দেখা যাবে।</div><label>জমার পরিমাণ (টাকা)</label><input id="depositAmount" type="number" min="1" step="0.01" required style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"><label>জমার মাধ্যম</label><select id="depositMethod" required style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"><option value="বিকাশ">বিকাশ</option><option value="নগদ">নগদ</option><option value="ব্যাংক">ব্যাংক</option></select><label>জমার তারিখ</label><input id="depositDate" type="date" required value="'+new Date().toISOString().slice(0,10)+'" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"><label>ট্রানজেকশন / রেফারেন্স নম্বর</label><input id="depositReference" type="text" maxlength="120" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"><label>মন্তব্য (ঐচ্ছিক)</label><textarea id="depositNotes" rows="2" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit"></textarea><div class="import-actions"><button class="btn primary" id="depositSave" type="submit">জমা সংরক্ষণ</button></div><div id="depositStatus" class="notice" aria-live="polite"></div></form></div><div class="profile-section"><div class="profile-section-title">নির্বাচিত সদস্যের জমার ইতিহাস</div><div id="depositHistory" class="member-list"><div class="module-empty">সদস্য নির্বাচন করো।</div></div></div></section>';
 target.querySelector("#depositBack").addEventListener("click",()=>window.exitFeature?.());
 const select=target.querySelector("#depositMember"),info=target.querySelector("#depositMemberInfo"),history=target.querySelector("#depositHistory"),form=target.querySelector("#depositForm"),status=target.querySelector("#depositStatus"),save=target.querySelector("#depositSave");
 let members=[],selected=null;
 const fmt=n=>money(n);
 const escHtml=esc;
 function showAccount(a){
  info.innerHTML='<b>'+escHtml(a.full_name||"")+'</b><br>সদস্য নম্বর: '+escHtml(a.member_no||"—")+'<br>বর্তমান শেয়ার মূল্য: '+fmt(a.share_amount)+'<br>মোট নির্ধারিত চাঁদা: '+fmt(a.dues_total)+'<br>চাঁদা পরিশোধ: '+fmt(a.dues_paid)+'<br><b>বর্তমান বকেয়া: '+fmt(Math.max(Number(a.dues_total||0)-Number(a.dues_paid||0),0))+'</b><br>অগ্রিম জমা: '+fmt(a.advance_total);
  const rows=Array.isArray(a.payments)?a.payments:[];
  history.innerHTML=rows.length?rows.map(p=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+fmt(p.amount)+'</b><small>'+escHtml(p.paid_on)+' · '+escHtml(p.method)+'</small><small>রেফারেন্স: '+escHtml(p.reference||"—")+' · অগ্রিম: '+fmt(p.advance)+'</small>'+(p.reversed_at?'<small>বাতিল: '+escHtml(p.reversal_note||"")+'</small>':'')+'</span>'+(p.reversed_at?'<strong>বাতিল</strong>':'<button type="button" class="btn soft" data-payment-edit="'+escHtml(p.id)+'">সংশোধন</button><button type="button" class="btn soft" data-payment-reverse="'+escHtml(p.id)+'">বাতিল</button>')+'</div>').join(""):'<div class="module-empty">এই সদস্যের নতুন লেজারে এখনো কোনো জমা নেই।</div>';
  history.querySelectorAll("[data-payment-edit]").forEach(btn=>btn.addEventListener("click",()=>editPayment(rows.find(p=>p.id===btn.dataset.paymentEdit))));
  history.querySelectorAll("[data-payment-reverse]").forEach(btn=>btn.addEventListener("click",async()=>{const p=rows.find(x=>x.id===btn.dataset.paymentReverse);if(!p)return;const reason=prompt("জমা বাতিলের কারণ (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;btn.disabled=true;try{const {error}=await client.rpc("reverse_association_payment",{p_id:p.id,p_reason:reason.trim()});if(error)throw error;await loadAccount(select.value);}catch(e){alert("জমা বাতিল হয়নি: "+e.message);btn.disabled=false;}}));
  function editPayment(p){
   if(!p)return;
   history.querySelector("#paymentEditForm")?.remove();
   const host=document.createElement("div");host.id="paymentEditForm";host.className="profile-section";
   host.innerHTML='<div class="profile-section-title">লেনদেন সংশোধন</div><form><label>সদস্য</label><select name="member_id" required>'+members.map(m=>'<option value="'+escHtml(m.id)+'" '+(m.id===select.value?'selected':'')+'>'+escHtml(m.member_id||m.legacy_id||"—")+' · '+escHtml(m.full_name||"")+'</option>').join("")+'</select><label>পরিমাণ (টাকা)</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+escHtml(p.amount)+'"><label>তারিখ</label><input name="paid_on" type="date" required value="'+escHtml(p.paid_on)+'"><label>মাধ্যম</label><select name="method"><option '+(p.method==="বিকাশ"?"selected":"")+' >বিকাশ</option><option '+(p.method==="নগদ"?"selected":"")+' >নগদ</option><option '+(p.method==="ব্যাংক"?"selected":"")+' >ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+escHtml(p.reference||"")+'"><label>মন্তব্য</label><textarea name="notes" rows="2">'+escHtml(p.notes||"")+'</textarea><div class="import-actions"><button type="button" class="btn soft" id="cancelPaymentEdit">বাতিল</button><button type="submit" class="btn primary">সংশোধন সংরক্ষণ</button></div><div class="notice" id="paymentEditStatus"></div></form>';
   history.appendChild(host);
   host.querySelector("#cancelPaymentEdit").addEventListener("click",()=>host.remove());
   host.querySelector("form").addEventListener("submit",async ev=>{ev.preventDefault();const f=ev.currentTarget,b=f.querySelector('[type="submit"]'),st=host.querySelector("#paymentEditStatus");b.disabled=true;try{const v=new FormData(f),newMemberId=String(v.get("member_id"));const {data,error}=await client.rpc("update_association_payment",{p_payment_id:p.id,p_member_id:String(v.get("member_id")),p_amount:Number(v.get("amount")),p_payment_method:String(v.get("method")),p_paid_on:String(v.get("paid_on")),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim()});if(error)throw error;st.textContent="সংশোধন সংরক্ষিত। FIFO নিয়মে চাঁদার সমন্বয় পুনরায় হিসাব হয়েছে।";select.value=newMemberId;await loadAccount(newMemberId); }catch(err){st.textContent="সংশোধন হয়নি: "+err.message;b.disabled=false;}});
  }
 }
 async function loadAccount(id){
  selected=null;info.textContent="হিসাব লোড হচ্ছে…";history.innerHTML="";
  if(!id){info.textContent="সদস্য নির্বাচন করলে শেয়ার ও হিসাব দেখা যাবে।";return;}
  try{const {data,error}=await client.rpc("get_association_member_account",{p_member_id:id});if(error)throw error;const {data:paymentRows,error:paymentError}=await client.from("association_payments").select("id,amount,paid_on,payment_method,reference,notes,advance_amount,reversed_at,reversal_note").eq("member_id",id).order("paid_on",{ascending:false});if(paymentError)throw paymentError;data.payments=(paymentRows||[]).map(p=>({...p,method:p.payment_method,advance:p.advance_amount}));selected=data;showAccount(data);}
  catch(e){info.textContent="হিসাব লোড হয়নি: "+e.message;}
 }
 try{
  const {data,error}=await client.from("members").select("id,member_id,legacy_id,full_name,legacy_current_share_amount").order("member_id",{ascending:true});
  if(error)throw error;
  members=sortMembersBySerial(data||[]);
  select.innerHTML='<option value="">সদস্য নির্বাচন করো</option>'+members.map(m=>'<option value="'+escHtml(m.id)+'">'+escHtml(m.full_name||"নাম নেই")+' · '+escHtml(m.member_id||m.legacy_id||"আইডি নেই")+' · '+fmt(m.legacy_current_share_amount)+'</option>').join("");
 }catch(e){select.innerHTML='<option value="">সদস্য তালিকা পাওয়া যায়নি</option>';status.textContent="সদস্য তালিকা লোড হয়নি: "+e.message;}
 select.addEventListener("change",()=>loadAccount(select.value));
 form.addEventListener("submit",async e=>{
  e.preventDefault();status.textContent="";
  if(!select.value){status.textContent="আগে একজন সদস্য নির্বাচন করো।";return;}
  const amount=Number(target.querySelector("#depositAmount").value);
  if(!Number.isFinite(amount)||amount<=0){status.textContent="জমার পরিমাণ সঠিকভাবে লিখো।";return;}
  save.disabled=true;save.textContent="সংরক্ষণ হচ্ছে…";
  try{
   const {data,error}=await client.rpc("record_association_payment",{p_member_id:select.value,p_amount:amount,p_payment_method:target.querySelector("#depositMethod").value,p_paid_on:target.querySelector("#depositDate").value,p_reference:target.querySelector("#depositReference").value.trim(),p_notes:target.querySelector("#depositNotes").value.trim()});
   if(error)throw error;
   status.textContent="জমা সংরক্ষিত হয়েছে। বকেয়ায় সমন্বয়: "+fmt(data.allocated)+" · অগ্রিম: "+fmt(data.advance);
   form.reset();target.querySelector("#depositDate").value=new Date().toISOString().slice(0,10);
   await loadAccount(select.value);
  }catch(err){status.textContent="জমা সংরক্ষণ হয়নি: "+err.message;}
  finally{save.disabled=false;save.textContent="জমা সংরক্ষণ";}
 });
}


async function renderPeriodResetWorkspace(target,ctx){
 const client=window.FourteenBackend.client;
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){
  target.innerHTML='<div class="notice">পূর্ণ হিসাব পুনর্গঠনের অনুমতি শুধু কোষাধ্যক্ষের রয়েছে।</div>';return;
 }
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">FULL FINANCIAL LEDGER RESET</div><div class="title">পূর্ণ হিসাব পুনর্গঠন</div></div><button type="button" class="btn soft" id="fullResetBack">← ফিরে যাও</button></div><p class="sub">হিসাবের নির্ধারিত শুরু ১ মে ২০২৬। মে ২০২৬ থেকে বর্তমান মাস পর্যন্ত সব সদস্যের মাসিক চাঁদা বর্তমান শেয়ারভিত্তিক মাসিক পরিমাণে পুনর্গঠিত হবে। চলতি মাসের চাঁদাও মাসের প্রথম দিন থেকেই গণ্য হবে।</p><div class="notice"><b>যা অক্ষত থাকবে:</b> সদস্য তালিকা, সিরিয়াল, ব্যক্তিগত তথ্য, বর্তমান শেয়ার, সদস্যপদ/পদবি, ছবি, স্বাক্ষর, নমিনি ও আপলোড করা ফাইল।<br><br><b>যা রিসেট হবে:</b> পুরোনো জমা, চাঁদার বরাদ্দ, বকেয়া/অগ্রিম, জরিমানা ও জরিমানার জমা, ফান্ড লেনদেন, বিনিয়োগ লেনদেন, লাভের হিসাব এবং সংশ্লিষ্ট আর্থিক অডিট ইতিহাস। রিসেটের আগে ডেটাবেজে একটি ব্যক্তিগত ব্যাকআপ তৈরি হবে।</div><div class="profile-section"><div class="profile-section-title">রিসেটের আগে বর্তমান রেকর্ড যাচাই</div><div id="fullResetPreview" class="notice">রেকর্ডের সংখ্যা যাচাই হচ্ছে…</div><button type="button" class="btn soft" id="fullResetRefresh">প্রিভিউ আবার যাচাই করো</button></div><form id="fullResetForm" class="profile-section"><div class="profile-section-title">চূড়ান্ত নিরাপত্তা যাচাই</div><label for="fullResetReason">রিসেটের কারণ (কমপক্ষে ১০ অক্ষর)</label><textarea id="fullResetReason" rows="3" required minlength="10" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit">১ মে ২০২৬ থেকে আর্থিক হিসাব পুনর্গঠন</textarea><label for="fullResetPhrase">নিশ্চিত করতে হুবহু লিখো</label><input id="fullResetPhrase" autocomplete="off" spellcheck="false" required placeholder="RESET-ALL-FINANCIAL-LEDGERS"><div class="notice">এটি সম্পূর্ণ আর্থিক হিসাব রিসেট। প্রাইভেট ব্যাকআপ তৈরি না হলে বা কোষাধ্যক্ষের অনুমতি যাচাই না হলে কোনো রেকর্ড মুছবে না। এই ধাপ সম্পন্ন হলে মে ২০২৬ থেকে বর্তমান মাস পর্যন্ত মাসিক চাঁদা তৈরি হবে।</div><button type="submit" id="fullResetSubmit" class="btn primary">ব্যাকআপ নিয়ে পূর্ণ হিসাব পুনর্গঠন করো</button><div id="fullResetStatus" class="notice" aria-live="polite"></div></form></section>';
 target.querySelector("#fullResetBack").addEventListener("click",()=>window.exitFeature?.());
 const preview=target.querySelector("#fullResetPreview"),form=target.querySelector("#fullResetForm"),submit=target.querySelector("#fullResetSubmit");
 const tables=["members","association_monthly_dues","association_payments","association_payment_allocations","association_fines","association_fine_payments","association_fine_allocations","association_fund_transactions","association_investments","association_investment_transactions","association_profit_controls","association_profit_control_history","association_audit_events"];
 const labels={members:"সদস্য",association_monthly_dues:"মাসিক চাঁদা",association_payments:"সদস্যের জমা",association_payment_allocations:"জমার বরাদ্দ",association_fines:"জরিমানা",association_fine_payments:"জরিমানার জমা",association_fine_allocations:"জরিমানার বরাদ্দ",association_fund_transactions:"ফান্ড লেনদেন",association_investments:"বিনিয়োগের মূল রেকর্ড",association_investment_transactions:"বিনিয়োগের লেনদেন",association_profit_controls:"লাভের নিয়ন্ত্রণ",association_profit_control_history:"লাভের ইতিহাস",association_audit_events:"অডিট ইভেন্ট"};
 async function loadPreview(){
  preview.textContent="রেকর্ডের সংখ্যা যাচাই হচ্ছে…";submit.disabled=true;
  const results=await Promise.all(tables.map(async name=>{const {count,error}=await client.from(name).select("*",{count:"exact",head:true});return {name,count,error};}));
  const failed=results.filter(x=>x.error);
  if(failed.length){preview.textContent="প্রিভিউ সম্পূর্ণ হয়নি: "+failed.map(x=>labels[x.name]+": "+x.error.message).join(" · ")+"। কোনো রিসেট করা হয়নি।";return;}
  preview.innerHTML='<b>হিসাবের সময়সীমা: ১ মে ২০২৬ → বর্তমান মাস</b><div class="member-list">'+results.map(x=>'<div class="member-item"><span><b>'+esc(labels[x.name])+'</b></span><strong>'+Number(x.count||0).toLocaleString("bn-BD")+'</strong></div>').join("")+'</div><div class="notice">এই তালিকা শুধু বর্তমান রেকর্ডের সংখ্যা দেখায়। রিসেটের আগে সম্পূর্ণ JSON ব্যাকআপ RPC নিজে তৈরি করবে।</div>';
  submit.disabled=false;
 }
 target.querySelector("#fullResetRefresh").addEventListener("click",loadPreview);
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const status=target.querySelector("#fullResetStatus"),reason=target.querySelector("#fullResetReason").value.trim(),phrase=target.querySelector("#fullResetPhrase").value.trim();
  if(reason.length<10){status.textContent="রিসেটের কারণ কমপক্ষে ১০ অক্ষরে লিখো।";return;}
  if(phrase!=="RESET-ALL-FINANCIAL-LEDGERS"){status.textContent="নিশ্চিতকরণ বাক্যটি হুবহু লিখতে হবে।";return;}
  if(!confirm("সদস্যদের প্রোফাইল ও শেয়ার অক্ষত রেখে সব পুরোনো আর্থিক হিসাব ব্যাকআপসহ রিসেট করে ১ মে ২০২৬ থেকে বর্তমান মাস পর্যন্ত চাঁদা তৈরি হবে। তুমি কি নিশ্চিত?"))return;
  submit.disabled=true;submit.textContent="ব্যাকআপ ও হিসাব পুনর্গঠন চলছে…";status.textContent="কাজ চলছে—অ্যাপ বন্ধ কোরো না।";
  try{
   const {data,error}=await client.rpc("reset_association_financial_ledger",{p_reason:reason,p_confirmation:phrase});
   if(error)throw error;
   if(!data||data.success!==true)throw new Error("ডেটাবেজ সফলতার নিশ্চিত ফলাফল দেয়নি।");
   status.textContent="পূর্ণ হিসাব পুনর্গঠন সফল। ব্যাকআপ আইডি: "+data.backup_id+" · অক্ষত সদস্য: "+data.members_preserved+" · নতুন মাসিক চাঁদার রেকর্ড: "+data.dues_created+" · শুরু: "+String(data.start_month)+" · বর্তমান মাস অন্তর্ভুক্ত: "+String(data.current_month_included)+".";
   form.classList.add("hidden");
   preview.innerHTML="<b>রিসেট সফলভাবে সম্পন্ন হয়েছে।</b><br>"+esc(status.textContent);
  }catch(err){status.textContent="রিসেট সম্পন্ন হয়নি: "+err.message+"। কোনো সফলতার দাবি করা হচ্ছে না।";submit.disabled=false;submit.textContent="ব্যাকআপ নিয়ে পূর্ণ হিসাব পুনর্গঠন করো";}
 });
 await loadPreview();
}

async function renderDuesWorkspace(target,ctx){
 const client=window.FourteenBackend.client;
 const role=String(ctx?.role||"member").toLowerCase(),isTreasurer=role==="treasurer",canViewAll=isTreasurer||isReadonlyOfficerRole(role);
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">MONTHLY DUES STATEMENT</div><div class="title">মাসিক চাঁদা ও হিসাব বিবরণী</div></div><button type="button" class="btn soft" id="duesBack">← ফিরে যাও</button></div>'+(canViewAll?'<label>সদস্য নির্বাচন</label><select id="duesMember"><option value="">সদস্য তালিকা লোড হচ্ছে…</option></select>':'')+'<div id="duesSummary" class="detail-grid"></div><div class="profile-section"><div class="profile-section-title">মাসভিত্তিক চাঁদার হিসাব</div><div id="duesRows" class="member-list">হিসাব লোড হচ্ছে…</div></div><div class="profile-section"><div class="profile-section-title">জমার ইতিহাস</div><div id="duesPayments" class="member-list"></div></div><div class="profile-section"><div class="profile-section-title">জরিমানার সারাংশ (পৃথক খাতা)</div><div id="duesFine" class="notice"></div></div></section>';
 target.querySelector("#duesBack").addEventListener("click",()=>window.exitFeature?.());
 const summary=target.querySelector("#duesSummary"),rows=target.querySelector("#duesRows"),payments=target.querySelector("#duesPayments"),fine=target.querySelector("#duesFine");
 const fmt=n=>money(n);
 let allMembers=[];
 async function load(id){
  summary.innerHTML="";rows.textContent="হিসাব লোড হচ্ছে…";payments.innerHTML="";fine.textContent="";
  try{
   const {data,error}=await client.rpc("get_association_member_statement",{p_member_id:id||null});if(error)throw error;
   const a=data||{},balance=Math.max(Number(a.dues_total||0)-Number(a.dues_paid||0),0);
   summary.innerHTML=[["সদস্য",a.full_name],["বর্তমান মাসিক শেয়ার",fmt(a.share_amount)],["মোট নির্ধারিত চাঁদা",fmt(a.dues_total)],["মোট পরিশোধ",fmt(a.dues_paid)],["চাঁদার বকেয়া",fmt(balance)],["অগ্রিম জমা",fmt(a.advance_total)]].map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v??"—")+'</b></div>').join("");
   const list=Array.isArray(a.dues)?a.dues:[];
   rows.innerHTML=list.map(d=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(String(d.month||"").slice(0,7))+'</b><small>নির্ধারিত '+fmt(d.due)+' · পরিশোধ '+fmt(d.paid)+'</small></span><strong class="member-amount">'+(Number(d.balance)>0?'বকেয়া '+fmt(d.balance):'পরিশোধিত')+'</strong></div>').join("")||'<div class="module-empty">এখনো কোনো মাসিক চাঁদা তৈরি হয়নি।</div>';
   let pay=Array.isArray(a.payments)?a.payments:[];
   if(isTreasurer){const pr=await client.from("association_payments").select("id,member_id,amount,paid_on,payment_method,reference,notes,advance_amount,reversed_at,reversal_note").eq("member_id",id).order("paid_on",{ascending:false});if(pr.error)throw pr.error;pay=pr.data||[];}
   payments.innerHTML=pay.map(p=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+fmt(p.amount)+'</b><small>'+esc(p.paid_on)+' · '+esc(p.payment_method||p.method)+'</small><small>রেফারেন্স: '+esc(p.reference||"—")+' · অগ্রিম: '+fmt(p.advance_amount??p.advance)+'</small></span>'+(isTreasurer?(p.reversed_at?'<small>বাতিল: '+esc(p.reversal_note||"") +'</small>':'<button type="button" class="btn soft" data-dues-payment-edit="'+p.id+'">সংশোধন</button><button type="button" class="btn soft" data-dues-payment-reverse="'+p.id+'">বাতিল</button>'):"")+'</div>').join("")||'<div class="module-empty">এখনো কোনো জমা নেই।</div>';
   if(isTreasurer){payments.querySelectorAll("[data-dues-payment-edit]").forEach(btn=>btn.addEventListener("click",()=>editDuesPayment(pay.find(p=>p.id===btn.dataset.duesPaymentEdit))));payments.querySelectorAll("[data-dues-payment-reverse]").forEach(btn=>btn.addEventListener("click",async()=>{const p=pay.find(x=>x.id===btn.dataset.duesPaymentReverse);const reason=prompt("জমা বাতিলের কারণ (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;btn.disabled=true;try{const {error}=await client.rpc("reverse_association_payment",{p_id:p.id,p_reason:reason.trim()});if(error)throw error;await load(id);}catch(e){alert("বাতিল হয়নি: "+e.message);btn.disabled=false;}}));}
   function editDuesPayment(p){const host=payments.querySelector("#duesPaymentEditHost")||document.createElement("div");host.id="duesPaymentEditHost";host.className="profile-section";host.innerHTML='<div class="profile-section-title">জমার তথ্য সংশোধন</div><form><label>সদস্য</label><select name="member_id">'+allMembers.map(m=>'<option value="'+m.id+'" '+(m.id===p.member_id?'selected':'')+'>'+esc(m.member_id||m.legacy_id||"—")+' · '+esc(m.full_name)+'</option>').join("")+'</select><label>পরিমাণ</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+esc(p.amount)+'"><label>তারিখ</label><input name="date" type="date" required value="'+esc(p.paid_on)+'"><label>মাধ্যম</label><select name="method"><option '+((p.payment_method||p.method)==="নগদ"?"selected":"")+'>নগদ</option><option '+((p.payment_method||p.method)==="বিকাশ"?"selected":"")+'>বিকাশ</option><option '+((p.payment_method||p.method)==="ব্যাংক"?"selected":"")+'>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+esc(p.reference||"")+'"><label>মন্তব্য</label><textarea name="notes">'+esc(p.notes||"")+'</textarea><button type="submit" class="btn primary">সংশোধন সংরক্ষণ</button><div class="notice" id="duesPaymentEditStatus"></div></form>';if(!host.parentNode)payments.appendChild(host);host.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),b=form.querySelector('[type=submit]'),st=host.querySelector("#duesPaymentEditStatus");b.disabled=true;try{const mid=String(v.get("member_id"));const {error}=await client.rpc("update_association_payment",{p_payment_id:p.id,p_member_id:mid,p_amount:Number(v.get("amount")),p_payment_method:String(v.get("method")),p_paid_on:String(v.get("date")),p_reference:String(v.get("reference")||""),p_notes:String(v.get("notes")||"")});if(error)throw error;st.textContent="জমা সংশোধিত এবং FIFO সমন্বয় পুনরায় হিসাব হয়েছে।";await load(mid);}catch(err){st.textContent=err.message;b.disabled=false;}});}
   if(canViewAll){await renderFineHistory(id,a);}else{fine.textContent='ধার্য জরিমানা: '+fmt(a.fine_total)+' · পরিশোধ: '+fmt(a.fine_paid)+' · বকেয়া: '+fmt(Math.max(Number(a.fine_total||0)-Number(a.fine_paid||0),0));}
  }catch(e){rows.textContent="হিসাব লোড হয়নি: "+e.message;}
 }
 async function renderFineHistory(memberId,a){
  fine.innerHTML='<div class="profile-section-title">জরিমানার হিসাব ও লেনদেনের ইতিহাস</div><div class="notice">ধার্য '+fmt(a.fine_total)+' · পরিশোধ '+fmt(a.fine_paid)+' · বকেয়া '+fmt(Math.max(Number(a.fine_total||0)-Number(a.fine_paid||0),0))+'</div><div id="fineAssessmentRows" class="member-list">লোড হচ্ছে…</div><div id="finePaymentRows" class="member-list">লোড হচ্ছে…</div><div id="fineEditHost"></div>';
  const assess=fine.querySelector("#fineAssessmentRows"),paid=fine.querySelector("#finePaymentRows"),editHost=fine.querySelector("#fineEditHost");
  const [fr,pr]=await Promise.all([client.from("association_fines").select("id,member_id,fine_month,amount,reason,reversed_at,reversal_note").eq("member_id",memberId).order("fine_month",{ascending:false}),client.from("association_fine_payments").select("id,member_id,amount,paid_on,payment_method,reference,notes,reversed_at,reversal_note").eq("member_id",memberId).order("paid_on",{ascending:false})]);
  if(fr.error)throw fr.error;if(pr.error)throw pr.error;
  const fineRows=fr.data||[],paymentRows=pr.data||[];
  assess.innerHTML='<div class="profile-section-title">ধার্য জরিমানার ইতিহাস</div>'+(fineRows.length?fineRows.map(x=>'<div class="member-item"><span style="flex:1"><b>'+esc(String(x.fine_month).slice(0,7))+'</b><small>'+esc(x.reason||"জরিমানা")+'</small></span><strong>'+fmt(x.amount)+'</strong>'+(isTreasurer?(x.reversed_at?'<small>বাতিল: '+esc(x.reversal_note||"") +'</small>':'<button type="button" class="btn soft" data-fine-edit="'+x.id+'">সংশোধন</button><button type="button" class="btn soft" data-fine-reverse="'+x.id+'">বাতিল</button>'):"")+'</div>').join(""):'<div class="module-empty">কোনো জরিমানা ধার্য নেই।</div>');
  paid.innerHTML='<div class="profile-section-title">জরিমানা পরিশোধের ইতিহাস</div>'+(paymentRows.length?paymentRows.map(x=>'<div class="member-item"><span style="flex:1"><b>'+fmt(x.amount)+'</b><small>'+esc(x.paid_on)+' · '+esc(x.payment_method)+'</small><small>রেফারেন্স: '+esc(x.reference||"—")+'</small></span>'+(isTreasurer?(x.reversed_at?'<small>বাতিল: '+esc(x.reversal_note||"") +'</small>':'<button type="button" class="btn soft" data-fine-payment-edit="'+x.id+'">সংশোধন</button><button type="button" class="btn soft" data-fine-payment-reverse="'+x.id+'">বাতিল</button>'):"")+'</div>').join(""):'<div class="module-empty">জরিমানার কোনো জমা নেই।</div>');
  if(!isTreasurer)return;
  assess.querySelectorAll("[data-fine-edit]").forEach(b=>b.addEventListener("click",()=>editFine(fineRows.find(x=>x.id===b.dataset.fineEdit))));
  paid.querySelectorAll("[data-fine-payment-edit]").forEach(b=>b.addEventListener("click",()=>editFinePayment(paymentRows.find(x=>x.id===b.dataset.finePaymentEdit))));
  assess.querySelectorAll("[data-fine-reverse]").forEach(b=>b.addEventListener("click",async()=>{const x=fineRows.find(z=>z.id===b.dataset.fineReverse),reason=prompt("জরিমানা বাতিলের কারণ (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;b.disabled=true;try{const {error}=await client.rpc("reverse_association_fine",{p_id:x.id,p_reason:reason.trim()});if(error)throw error;await load(memberId);}catch(e){alert("বাতিল হয়নি: "+e.message);b.disabled=false;}}));
  paid.querySelectorAll("[data-fine-payment-reverse]").forEach(b=>b.addEventListener("click",async()=>{const x=paymentRows.find(z=>z.id===b.dataset.finePaymentReverse),reason=prompt("জরিমানার জমা বাতিলের কারণ (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;b.disabled=true;try{const {error}=await client.rpc("reverse_association_fine_payment",{p_id:x.id,p_reason:reason.trim()});if(error)throw error;await load(memberId);}catch(e){alert("বাতিল হয়নি: "+e.message);b.disabled=false;}}));
  function options(sel){return allMembers.map(m=>'<option value="'+m.id+'" '+(m.id===sel?'selected':'')+'>'+esc(m.member_id||m.legacy_id||"—")+' · '+esc(m.full_name)+'</option>').join("");}
  function editFine(x){
   editHost.innerHTML='<div class="profile-section"><div class="profile-section-title">জরিমানা সংশোধন</div><form id="fineEditForm"><label>সদস্য</label><select name="member_id">'+options(x.member_id)+'</select><label>মাস</label><input name="month" type="month" required value="'+esc(String(x.fine_month).slice(0,7))+'"><label>পরিমাণ</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+esc(x.amount)+'"><label>কারণ</label><input name="reason" value="'+esc(x.reason||"")+'"><button class="btn primary" type="submit">সংশোধন সংরক্ষণ</button><div class="notice" id="fineEditStatus"></div></form></div>';
   editHost.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),b=form.querySelector('[type=submit]'),st=editHost.querySelector("#fineEditStatus");b.disabled=true;try{const mid=String(v.get("member_id"));const {error}=await client.rpc("update_association_fine",{p_id:x.id,p_member_id:mid,p_fine_month:String(v.get("month"))+"-01",p_amount:Number(v.get("amount")),p_reason:String(v.get("reason")||"")});if(error)throw error;st.textContent="জরিমানা সংশোধিত এবং বরাদ্দ পুনরায় হিসাব হয়েছে।";await load(mid);}catch(err){st.textContent=err.message;b.disabled=false;}});
  }
  function editFinePayment(x){
   editHost.innerHTML='<div class="profile-section"><div class="profile-section-title">জরিমানার জমা সংশোধন</div><form id="finePayEditForm"><label>সদস্য</label><select name="member_id">'+options(x.member_id)+'</select><label>পরিমাণ</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+esc(x.amount)+'"><label>তারিখ</label><input name="date" type="date" required value="'+esc(x.paid_on)+'"><label>মাধ্যম</label><select name="method"><option '+(x.payment_method==="নগদ"?"selected":"")+'>নগদ</option><option '+(x.payment_method==="বিকাশ"?"selected":"")+'>বিকাশ</option><option '+(x.payment_method==="ব্যাংক"?"selected":"")+'>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+esc(x.reference||"")+'"><label>মন্তব্য</label><textarea name="notes">'+esc(x.notes||"")+'</textarea><button class="btn primary" type="submit">সংশোধন সংরক্ষণ</button><div class="notice" id="finePayEditStatus"></div></form></div>';
   editHost.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,v=new FormData(form),b=form.querySelector('[type=submit]'),st=editHost.querySelector("#finePayEditStatus");b.disabled=true;try{const mid=String(v.get("member_id"));const {error}=await client.rpc("update_association_fine_payment",{p_id:x.id,p_member_id:mid,p_amount:Number(v.get("amount")),p_paid_on:String(v.get("date")),p_method:String(v.get("method")),p_reference:String(v.get("reference")||""),p_notes:String(v.get("notes")||"")});if(error)throw error;st.textContent="জরিমানার জমা সংশোধিত এবং FIFO বরাদ্দ পুনরায় হিসাব হয়েছে।";await load(mid);}catch(err){st.textContent=err.message;b.disabled=false;}});
  }
 }
 if(canViewAll){
  const sel=target.querySelector("#duesMember");
  try{
   const {data,error}=await client.from("members").select("id,member_id,legacy_id,full_name").order("member_id",{ascending:true});if(error)throw error;
   allMembers=sortMembersBySerial(data||[]);sel.innerHTML='<option value="">সদস্য নির্বাচন করো</option>'+allMembers.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.member_id||m.legacy_id||"—")+' · '+esc(m.full_name)+'</option>').join("");
   sel.addEventListener("change",()=>load(sel.value));
  }catch(e){rows.textContent="সদস্য তালিকা লোড হয়নি: "+e.message;}
 }else{await load(null);}
}

async function renderArrearsWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"&&!isReadonlyOfficerRole(ctx?.role)){target.innerHTML='<div class="notice">এই হিসাবের অনুমতি নেই।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">OUTSTANDING MEMBER DUES</div><div class="title">বকেয়া ও অগ্রিম ব্যবস্থাপনা</div></div><button type="button" class="btn soft" id="arrearsBack">← ফিরে যাও</button></div><div id="arrearsTotals" class="detail-grid"></div><div id="arrearsRows" class="member-list">বকেয়ার হিসাব লোড হচ্ছে…</div><div id="arrearsStatus" class="notice" aria-live="polite"></div></section>';
 target.querySelector("#arrearsBack").addEventListener("click",()=>window.exitFeature?.());
 const totals=target.querySelector("#arrearsTotals"),rows=target.querySelector("#arrearsRows"),status=target.querySelector("#arrearsStatus");
 try{
  const {data,error}=await client.rpc("get_association_arrears_overview");
  if(error)throw error;
  const records=Array.isArray(data?.members)?data.members:[];
  const dueMembers=records.filter(x=>Number(x.outstanding_amount||0)>0).sort((a,b)=>Number(b.outstanding_amount)-Number(a.outstanding_amount));
  const advanceMembers=records.filter(x=>Number(x.advance_amount||0)>0).sort((a,b)=>Number(b.advance_amount)-Number(a.advance_amount));
  const totalAmount=dueMembers.reduce((sum,x)=>sum+Number(x.outstanding_amount||0),0);
  const totalMonths=dueMembers.reduce((sum,x)=>sum+Number(x.outstanding_months||0),0);
  const totalAdvance=advanceMembers.reduce((sum,x)=>sum+Number(x.advance_amount||0),0);
  totals.innerHTML=[["বকেয়া সদস্য",dueMembers.length+" জন"],["মোট বকেয়া মাস",totalMonths+" মাস"],["সর্বমোট বকেয়া",money(totalAmount)],["অগ্রিম জমাদাতা",advanceMembers.length+" জন"],["মোট অগ্রিম",money(totalAdvance)]].map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("");
  rows.innerHTML='<div class="profile-section-title">বকেয়া থাকা সদস্যদের তালিকা</div>'+(dueMembers.length?dueMembers.map(x=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(x.full_name||"নাম নেই")+'</b><small>সদস্য নম্বর: '+esc(x.member_id||"—")+'</small><small>বকেয়া মাস: '+Number(x.outstanding_months||0)+" মাস"+((x.month_labels||[]).length?" · "+esc(x.month_labels.join(", ")):"")+'</small>'+(Array.isArray(x.outstanding_breakdown)&&x.outstanding_breakdown.length?'<small>মাসভিত্তিক হিসাব: '+x.outstanding_breakdown.map(d=>esc(d.month)+': নির্ধারিত '+money(d.due)+' − জমা '+money(d.paid)+' = বকেয়া '+money(d.outstanding)).join(' | ')+'</small>':'')+'</span><strong class="member-amount">'+money(x.outstanding_amount)+'</strong></div>').join(""):'<div class="module-empty">বর্তমানে কোনো সদস্যের মাসিক চাঁদা বকেয়া নেই।</div>')+'<div class="profile-section-title" style="margin-top:18px">অগ্রিম জমা থাকা সদস্যদের তালিকা</div>'+(advanceMembers.length?advanceMembers.map(x=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(x.full_name||"নাম নেই")+'</b><small>সদস্য নম্বর: '+esc(x.member_id||"—")+'</small></span><strong class="member-amount">'+money(x.advance_amount)+'</strong></div>').join(""):'<div class="module-empty">বর্তমানে কোনো সদস্যের অগ্রিম জমা নেই।</div>');

 }catch(e){
  rows.innerHTML='<div class="notice">হিসাব লোড করা যায়নি। আবার চেষ্টা করো।</div>';
  console.error("Outstanding dues load failed:",e);status.textContent="হিসাব লোড করা যায়নি। আবার চেষ্টা করো।";
 }
}

async function renderFundWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){target.innerHTML='<div class="notice">এই হিসাব শুধু Treasurer দেখতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">ASSOCIATION FUND</div><div class="title">আর্থিক লেনদেন ও সারসংক্ষেপ</div></div><button type="button" class="btn soft" id="fundBack">← ফিরে যাও</button></div><div class="detail-grid" id="fundSummary">হিসাব লোড হচ্ছে…</div><div class="profile-section"><div class="profile-section-title">নতুন আয় / ব্যয়</div><form id="fundForm"><label>লেনদেনের ধরন</label><select name="direction"><option value="income">অন্যান্য আয়</option><option value="expense">ব্যয়</option></select><label>খাত</label><input name="category" required maxlength="100"><label>বিবরণ</label><input name="description" required maxlength="180"><label>তারিখ</label><input name="date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"><label>পরিমাণ (টাকা)</label><input name="amount" type="number" min="0.01" step="0.01" required><label>মাধ্যম</label><select name="method"><option>নগদ</option><option>বিকাশ</option><option>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference"><label>মন্তব্য</label><textarea name="notes" rows="2"></textarea><button class="btn primary" type="submit">সংরক্ষণ</button><div class="notice" id="fundStatus"></div></form></div><div class="profile-section"><div class="profile-section-title">আর্থিক লেনদেনের পূর্ণ ইতিহাস (সর্বশেষ ২০০টি)</div><div id="fundRows" class="member-list">লোড হচ্ছে…</div><div id="fundEditHost"></div></div></section>';
 target.querySelector("#fundBack").addEventListener("click",()=>window.exitFeature?.());
 const host=target.querySelector("#fundEditHost");
 async function load(){
  const [summary,rows]=await Promise.all([client.from("association_fund_summary_v4").select("*").single(),client.from("association_fund_transactions").select("id,transaction_date,direction,category,description,amount,payment_method,reference,notes,reversed_at,reversal_note,created_at").order("transaction_date",{ascending:false}).order("created_at",{ascending:false}).limit(200)]);
  if(summary.error)throw summary.error;if(rows.error)throw rows.error;const a=summary.data;
  target.querySelector("#fundSummary").innerHTML=[["সদস্যদের মোট জমা",a.member_deposits],["অন্যান্য আয়",a.other_income],["বিনিয়োগের বাস্তব লাভ",a.investment_profit],["মোট ব্যয়",a.expenses],["বিনিয়োগে ক্ষতি",a.investment_loss],["মোট তহবিল",a.total_fund],["বর্তমানে নগদ/ব্যাংকে",a.available_cash],["বিনিয়োগে থাকা মূলধন",a.invested_asset]].map(([k,v])=>'<div class="detail-cell"><small>'+k+'</small><b>'+money(v)+'</b></div>').join("");
  const data=rows.data||[];
  target.querySelector("#fundRows").innerHTML=data.length?data.map(x=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(x.description)+'</b><small>'+esc(x.transaction_date)+' · '+esc(x.category)+' · '+esc(x.payment_method)+'</small><small>রেফারেন্স: '+esc(x.reference||"—")+(x.notes?' · '+esc(x.notes):"")+'</small></span><strong class="member-amount">'+(x.direction==="income"?"+":"−")+money(x.amount)+(x.reversed_at?" · বাতিল":"")+'</strong>'+(x.reversed_at?"":'<button type="button" class="btn soft" data-fund-edit="'+x.id+'">সংশোধন</button><button type="button" class="btn soft" data-fund-reverse="'+x.id+'">লেনদেন বাতিল</button>')+'</div>').join(""):'<div class="module-empty">এখনো কোনো লেনদেন নেই।</div>';
  target.querySelectorAll("[data-fund-edit]").forEach(b=>b.addEventListener("click",()=>edit(data.find(x=>x.id===b.dataset.fundEdit))));
  target.querySelectorAll("[data-fund-reverse]").forEach(b=>b.addEventListener("click",()=>reverse(data.find(x=>x.id===b.dataset.fundReverse))));
 }
 function reverse(x){
  if(!x||x.reversed_at)return;
  host.innerHTML='<div class="profile-section"><div class="profile-section-title">লেনদেন বাতিল</div><p>'+esc(x.description)+' · '+money(x.amount)+'</p><label>বাতিলের কারণ (কমপক্ষে ৫ অক্ষর)</label><textarea id="fundReverseReason" rows="2" required></textarea><div class="import-actions"><button type="button" class="btn soft" id="fundReverseClose">ফিরে যাও</button><button type="button" class="btn primary" id="fundReverseConfirm">বাতিল নিশ্চিত করো</button></div><div class="notice" id="fundReverseStatus"></div></div>';
  host.querySelector("#fundReverseClose").addEventListener("click",()=>host.innerHTML="");
  host.querySelector("#fundReverseConfirm").addEventListener("click",async()=>{const reason=host.querySelector("#fundReverseReason").value.trim(),st=host.querySelector("#fundReverseStatus"),btn=host.querySelector("#fundReverseConfirm");if(reason.length<5){st.textContent="বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে।";return;}btn.disabled=true;try{const {error}=await client.rpc("reverse_association_fund_transaction",{p_id:x.id,p_reason:reason});if(error)throw error;host.innerHTML='<div class="notice">লেনদেন বাতিল হয়েছে। মূল রেকর্ড ও বাতিলের কারণ অডিট ইতিহাসে সংরক্ষিত আছে।</div>';await load();}catch(err){st.textContent="বাতিল হয়নি: "+err.message;btn.disabled=false;}});
 }
 function edit(x){
  if(!x)return;host.innerHTML='<div class="profile-section"><div class="profile-section-title">আয়-ব্যয়ের লেনদেন সংশোধন</div><form id="fundEditForm"><label>ধরন</label><select name="direction"><option value="income" '+(x.direction==="income"?"selected":"")+'>আয়</option><option value="expense" '+(x.direction==="expense"?"selected":"")+' >ব্যয়</option></select><label>খাত</label><input name="category" required value="'+esc(x.category)+'"><label>বিবরণ</label><input name="description" required value="'+esc(x.description)+'"><label>তারিখ</label><input name="date" type="date" required value="'+esc(x.transaction_date)+'"><label>পরিমাণ</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+esc(x.amount)+'"><label>মাধ্যম</label><select name="method"><option '+(x.payment_method==="নগদ"?"selected":"")+'>নগদ</option><option '+(x.payment_method==="বিকাশ"?"selected":"")+'>বিকাশ</option><option '+(x.payment_method==="ব্যাংক"?"selected":"")+'>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+esc(x.reference||"")+'"><label>মন্তব্য</label><textarea name="notes">'+esc(x.notes||"")+'</textarea><div class="import-actions"><button type="button" class="btn soft" id="fundEditCancel">বাতিল</button><button class="btn primary" type="submit">সংশোধন সংরক্ষণ</button></div><div class="notice" id="fundEditStatus"></div></form></div>';
  const form=host.querySelector("form");host.querySelector("#fundEditCancel").addEventListener("click",()=>host.innerHTML="");
  form.addEventListener("submit",async e=>{e.preventDefault();const b=form.querySelector('[type=submit]'),v=new FormData(form),st=host.querySelector("#fundEditStatus");b.disabled=true;try{const {error}=await client.rpc("update_association_fund_transaction",{p_id:x.id,p_date:v.get("date"),p_direction:v.get("direction"),p_category:String(v.get("category")).trim(),p_description:String(v.get("description")).trim(),p_amount:Number(v.get("amount")),p_method:v.get("method"),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim()});if(error)throw error;host.innerHTML='<div class="notice">সংশোধন সংরক্ষিত; আগের ও নতুন তথ্য অডিট লগে আছে।</div>';await load();}catch(err){st.textContent="সংশোধন হয়নি: "+err.message;b.disabled=false;}});
 }
 try{await load();}catch(e){target.querySelector("#fundSummary").textContent="তহবিলের হিসাব লোড হয়নি: "+e.message;}
 target.querySelector("#fundForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),st=f.querySelector("#fundStatus"),v=new FormData(f);b.disabled=true;try{const {error}=await client.rpc("record_association_fund_transaction",{p_date:v.get("date"),p_direction:v.get("direction"),p_category:String(v.get("category")).trim(),p_description:String(v.get("description")).trim(),p_amount:Number(v.get("amount")),p_method:v.get("method"),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim()});if(error)throw error;f.reset();f.elements.date.value=new Date().toISOString().slice(0,10);st.textContent="লেনদেন সংরক্ষিত হয়েছে।";await load();}catch(err){st.textContent="সংরক্ষণ হয়নি: "+err.message;}finally{b.disabled=false;}});
}
async function renderInvestmentWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){target.innerHTML='<div class="notice">এই ফিচার শুধু Treasurer দেখতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">INVESTMENT REGISTER</div><div class="title">বিনিয়োগ ব্যবস্থাপনা</div></div><button type="button" class="btn soft" id="investmentBack">← ফিরে যাও</button></div><div id="investmentSummary" class="detail-grid">লোড হচ্ছে…</div><div class="profile-section"><div class="profile-section-title">বিনিয়োগের তালিকা</div><div id="investmentRows" class="member-list">লোড হচ্ছে…</div><button type="button" class="btn primary" id="showNewInvestment" style="margin-top:12px">＋ নতুন বিনিয়োগ</button></div><div id="investmentEntryArea" style="display:none"><div class="profile-section"><div class="profile-section-title">নতুন বিনিয়োগ নিবন্ধন</div><button type="button" class="btn soft" id="hideNewInvestment">← তালিকায় ফিরে যাও</button><form id="investmentForm"><label>বিনিয়োগের নাম</label><input name="title" required maxlength="150"><label>বিনিয়োগের ধরন</label><select name="investment_type"><option>ব্যবসা</option><option>ব্যাংক / সঞ্চয় স্কিম</option><option>জমি / সম্পদ</option><option>ঋণ প্রদান</option><option>অন্যান্য</option></select><label>বিনিয়োগের তারিখ</label><input name="invested_on" type="date" required value="'+new Date().toISOString().slice(0,10)+'"><label>মেয়াদ শেষের তারিখ</label><input name="maturity_on" type="date"><label>প্রাথমিক মূলধন (টাকা)</label><input name="principal" type="number" min="0.01" step="0.01" required><label>প্রত্যাশিত লাভ (টাকা, ঐচ্ছিক)</label><input name="expected_return" type="number" min="0" step="0.01" value="0"><label>মন্তব্য</label><textarea name="notes" rows="2"></textarea><button type="submit" class="btn primary">বিনিয়োগ সংরক্ষণ</button><div class="notice" id="investmentStatus"></div></form></div><div class="profile-section"><div class="profile-section-title">বিনিয়োগের লেনদেন / লাভ / মূলধন ফেরত</div><form id="investmentTxForm"><label>বিনিয়োগ নির্বাচন</label><select name="investment_id" required id="investmentSelect"><option value="">লোড হচ্ছে…</option></select><label>লেনদেনের ধরন</label><select name="type"><option value="invest">অতিরিক্ত বিনিয়োগ</option><option value="principal_return">মূলধন ফেরত</option><option value="profit">বাস্তব লাভ গ্রহণ</option><option value="loss">বিনিয়োগে ক্ষতি</option></select><label>তারিখ</label><input name="date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"><label>পরিমাণ (টাকা)</label><input name="amount" type="number" min="0.01" step="0.01" required><label>মাধ্যম</label><select name="method"><option>নগদ</option><option>বিকাশ</option><option>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference"><label>মন্তব্য</label><textarea name="notes" rows="2"></textarea><button type="submit" class="btn primary">লেনদেন সংরক্ষণ</button><div id="investmentTxStatus" class="notice"></div></form></div></div><div class="profile-section"><div id="investmentDetail"></div></div></section>';
 target.querySelector("#investmentBack").addEventListener("click",()=>window.exitFeature?.());
 const entryArea=target.querySelector("#investmentEntryArea");
 target.querySelector("#showNewInvestment").addEventListener("click",()=>{entryArea.style.display="block";target.querySelector("#showNewInvestment").style.display="none";});
 target.querySelector("#hideNewInvestment").addEventListener("click",()=>{entryArea.style.display="none";target.querySelector("#showNewInvestment").style.display="inline-flex";});
 const form=target.querySelector("#investmentForm"),txform=target.querySelector("#investmentTxForm"),rows=target.querySelector("#investmentRows"),detail=target.querySelector("#investmentDetail");
 let investments=[],transactions=[],selectedId=null;
 const txLabel={invest:"অতিরিক্ত বিনিয়োগ",principal_return:"মূলধন ফেরত",profit:"বাস্তব লাভ",loss:"ক্ষতি"};
 const statusLabel={active:"চলমান",matured:"মেয়াদ পূর্ণ",closed:"সমাপ্ত"};
 const netCapital=x=>transactions.filter(t=>t.investment_id===x.id&&!t.reversed_at).reduce((n,t)=>n+(t.transaction_type==="invest"?Number(t.amount):(["principal_return","loss"].includes(t.transaction_type)?-Number(t.amount):0)),0);
 async function load(){
  const [ir,tr,sr]=await Promise.all([client.from("association_investments").select("*").order("invested_on",{ascending:false}),client.from("association_investment_transactions").select("id,investment_id,transaction_type,transaction_date,amount,distributable_profit_amount,payment_method,reference,notes,created_at,reversed_at,reversal_note").order("transaction_date",{ascending:false}),client.from("association_fund_summary_v4").select("*").single()]);
  for(const r of [ir,tr,sr])if(r.error)throw r.error;
  investments=ir.data||[];transactions=tr.data||[];const s=sr.data;
  target.querySelector("#investmentSummary").innerHTML=[["বিনিয়োগে থাকা মূলধন",s.invested_asset],["বাস্তব বিনিয়োগ লাভ",s.investment_profit],["বিনিয়োগ-পরবর্তী নগদ",s.available_cash],["প্রত্যাশিত লাভ",investments.filter(x=>x.status!=="closed").reduce((a,x)=>a+Number(x.expected_return||0),0)]].map(([k,v])=>'<div class="detail-cell"><small>'+k+'</small><b>'+money(v)+'</b></div>').join("");
  target.querySelector("#investmentSelect").innerHTML='<option value="">বিনিয়োগ নির্বাচন করো</option>'+investments.filter(x=>x.status!=="closed").map(x=>'<option value="'+x.id+'">'+esc(x.title)+' · '+esc(x.investment_type||"অন্যান্য")+'</option>').join("");
  rows.innerHTML=investments.length?investments.map(x=>'<button type="button" class="member-item investment-open" data-investment-id="'+x.id+'" style="width:100%;text-align:left;background:transparent;border:0;color:inherit"><span style="flex:1;min-width:0"><b>'+esc(x.title)+' · '+esc(x.investment_type||"অন্যান্য")+'</b><small>শুরু '+esc(x.invested_on)+' · মেয়াদ '+esc(x.maturity_on||"উল্লেখ নেই")+'</small><small>প্রাথমিক মূলধন '+money(x.principal)+' · অবশিষ্ট মূলধন '+money(netCapital(x))+' · '+(statusLabel[x.status]||esc(x.status))+'</small></span><strong>বিস্তারিত ›</strong></button>').join(""):'<div class="module-empty">এখনো কোনো বিনিয়োগ নেই।</div>';
  if(selectedId&&investments.some(x=>x.id===selectedId))renderDetail(selectedId);else{selectedId=null;detail.innerHTML="";}
 }
 function renderDetail(id){
  const x=investments.find(z=>z.id===id);if(!x)return;selectedId=id;
  const ev=transactions.filter(t=>t.investment_id===id),remaining=Math.max(0,netCapital(x));
  detail.innerHTML='<div class="profile-section"><div class="profile-section-title">'+esc(x.title)+' — বিস্তারিত হিসাব</div><div class="detail-grid">'+[['প্রাথমিক মূলধন',x.principal],['অতিরিক্ত বিনিয়োগ',ev.filter(t=>t.transaction_type==="invest").reduce((a,t)=>a+Number(t.amount),0)],['ফেরত মূলধন',ev.filter(t=>t.transaction_type==="principal_return").reduce((a,t)=>a+Number(t.amount),0)],['অনাদায়ী মূলধন',remaining],['বাস্তব লাভ',ev.filter(t=>t.transaction_type==="profit").reduce((a,t)=>a+Number(t.amount),0)],['শেয়ারযোগ্য লাভ',ev.filter(t=>t.transaction_type==="profit").reduce((a,t)=>a+Number(t.distributable_profit_amount||0),0)]].map(([k,v])=>'<div class="detail-cell"><small>'+k+'</small><b>'+money(v)+'</b></div>').join("")+'</div><p>তারিখ: '+esc(x.invested_on)+' · মেয়াদ: '+esc(x.maturity_on||"উল্লেখ নেই")+' · অবস্থা: '+(statusLabel[x.status]||esc(x.status))+'</p><p>'+esc(x.notes||"")+'</p><div class="profile-section-title">লেনদেনের ইতিহাস</div>'+ (ev.length?ev.map(t=>'<div class="member-item"><span><b>'+txLabel[t.transaction_type]+'</b><small>'+esc(t.transaction_date)+' · '+esc(t.payment_method||"")+(t.reference?' · '+esc(t.reference):'')+'</small>'+(t.notes?'<small>'+esc(t.notes)+'</small>':'')+(t.reversed_at?'<small>বাতিল: '+esc(t.reversal_note||'')+'</small>':'')+'</span><strong>'+money(t.amount)+(t.transaction_type==="profit"?'<small>শেয়ারযোগ্য '+money(t.distributable_profit_amount||0)+'</small>':'')+'</strong>'+(t.reversed_at?'':'<button type="button" class="btn soft" data-investment-tx-edit="'+t.id+'">সংশোধন</button><button type="button" class="btn soft" data-investment-tx-reverse="'+t.id+'">বাতিল</button>')+'</div>').join(""):'<div class="module-empty">কোনো লেনদেন নেই।</div>')+(x.status!=="closed"?'<div class="profile-section-title">বিনিয়োগ সমাপ্তি</div><form id="investmentCompleteForm"><label>সমাপ্তির তারিখ</label><input name="date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"><label>ফেরত পাওয়া মূলধন (সর্বোচ্চ '+money(remaining)+')</label><input name="principal_return" type="number" min="0" max="'+remaining+'" step="0.01" value="'+remaining+'" required><label>প্রাপ্ত বাস্তব লাভ (টাকা)</label><input name="profit" type="number" min="0" step="0.01" value="0" required><label>মাধ্যম</label><select name="method"><option>নগদ</option><option>বিকাশ</option><option>ব্যাংক</option></select><label>রেফারেন্স / মন্তব্য</label><textarea name="notes" rows="2"></textarea><button class="btn primary" type="submit">বিনিয়োগ সমাপ্ত করুন</button><div class="notice" id="investmentCompleteStatus"></div></form>':'<div class="notice">এই বিনিয়োগ সমাপ্ত করা হয়েছে। অনাদায়ী মূলধন হিসাবের ইতিহাসে সংরক্ষিত আছে।</div>')+'</div>';
  detail.querySelectorAll("[data-investment-tx-edit]").forEach(b=>b.addEventListener("click",()=>editInvestmentTx(ev.find(t=>t.id===b.dataset.investmentTxEdit))));
  detail.querySelectorAll("[data-investment-tx-reverse]").forEach(b=>b.addEventListener("click",async()=>{const t=ev.find(z=>z.id===b.dataset.investmentTxReverse),reason=prompt("বিনিয়োগের লেনদেন বাতিলের কারণ (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;b.disabled=true;try{const {error}=await client.rpc("reverse_association_investment_transaction",{p_id:t.id,p_reason:reason.trim()});if(error)throw error;await load();}catch(e){alert("বাতিল হয়নি: "+e.message);b.disabled=false;}}));
  function editInvestmentTx(t){
   if(!t)return;
   detail.querySelector("#investmentTxEditHost")?.remove();
   const box=document.createElement("div");box.id="investmentTxEditHost";box.className="profile-section";
   box.innerHTML='<div class="profile-section-title">বিনিয়োগের লেনদেন সংশোধন</div><form><label>বিনিয়োগ</label><select name="investment_id">'+investments.map(z=>'<option value="'+z.id+'" '+(z.id===t.investment_id?'selected':'')+'>'+esc(z.title)+'</option>').join("")+'</select><label>লেনদেনের ধরন</label><select name="type">'+Object.entries(txLabel).map(([k,v])=>'<option value="'+k+'" '+(k===t.transaction_type?'selected':'')+'>'+v+'</option>').join("")+'</select><label>তারিখ</label><input name="date" type="date" required value="'+esc(t.transaction_date)+'"><label>পরিমাণ</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+esc(t.amount)+'"><label>শেয়ারযোগ্য লাভ (শুধু লাভ হলে)</label><input name="distributable_profit" type="number" min="0" step="0.01" value="'+esc(t.distributable_profit_amount||0)+'"><label>মাধ্যম</label><select name="method"><option '+(t.payment_method==="নগদ"?"selected":"")+'>নগদ</option><option '+(t.payment_method==="বিকাশ"?"selected":"")+'>বিকাশ</option><option '+(t.payment_method==="ব্যাংক"?"selected":"")+'>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+esc(t.reference||"")+'"><label>মন্তব্য</label><textarea name="notes">'+esc(t.notes||"")+'</textarea><div class="import-actions"><button type="button" class="btn soft" id="investmentTxEditCancel">বাতিল</button><button type="submit" class="btn primary">সংশোধন সংরক্ষণ</button></div><div class="notice" id="investmentTxEditStatus"></div></form>';
   detail.appendChild(box);box.querySelector("#investmentTxEditCancel").addEventListener("click",()=>box.remove());
   box.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),v=new FormData(f),st=box.querySelector("#investmentTxEditStatus");b.disabled=true;try{const type=String(v.get("type")),amount=Number(v.get("amount")),share=type==="profit"?Number(v.get("distributable_profit")||0):0;const {error}=await client.rpc("update_association_investment_transaction",{p_id:t.id,p_investment_id:String(v.get("investment_id")),p_type:type,p_date:String(v.get("date")),p_amount:amount,p_method:String(v.get("method")),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim(),p_distributable_profit:share});if(error)throw error;st.textContent="সংশোধন সংরক্ষিত; অডিট লগে আগের ও নতুন তথ্য আছে।";await load();}catch(err){st.textContent="সংশোধন হয়নি: "+err.message;b.disabled=false;}});
  }
  const cf=detail.querySelector("#investmentCompleteForm");if(cf)cf.addEventListener("submit",async e=>{e.preventDefault();const btn=cf.querySelector('[type=submit]'),v=new FormData(cf),st=cf.querySelector("#investmentCompleteStatus");btn.disabled=true;try{const {error}=await client.rpc("complete_association_investment",{p_investment_id:id,p_date:v.get("date"),p_principal_return:Number(v.get("principal_return")),p_profit:Number(v.get("profit")),p_method:v.get("method"),p_notes:String(v.get("notes")||"").trim()});if(error)throw error;st.textContent="বিনিয়োগ সমাপ্ত হয়েছে। অনাদায়ী মূলধন আলাদা হিসাবে দেখা যাবে।";await load();}catch(err){st.textContent="সমাপ্ত করা যায়নি: "+err.message;}finally{btn.disabled=false;}});
 }
 rows.addEventListener("click",e=>{const btn=e.target.closest("[data-investment-id]");if(btn)renderDetail(btn.dataset.investmentId);});
 try{await load();}catch(e){rows.textContent="তথ্য লোড হয়নি: "+e.message;}
 form.addEventListener("submit",async e=>{e.preventDefault();const b=form.querySelector('[type=submit]'),v=new FormData(form),st=form.querySelector("#investmentStatus");b.disabled=true;try{const {error}=await client.rpc("save_association_investment",{p_id:null,p_title:String(v.get("title")).trim(),p_institution:"",p_invested_on:v.get("invested_on"),p_maturity_on:v.get("maturity_on")||null,p_principal:Number(v.get("principal")),p_expected_return:Number(v.get("expected_return")||0),p_status:"active",p_notes:String(v.get("notes")||"").trim(),p_investment_type:v.get("investment_type")});if(error)throw error;st.textContent="বিনিয়োগ ও নগদ থেকে মূলধন স্থানান্তর সংরক্ষিত হয়েছে।";form.reset();form.elements.invested_on.value=new Date().toISOString().slice(0,10);await load();}catch(err){st.textContent="সংরক্ষণ হয়নি: "+err.message;}finally{b.disabled=false;}});
 txform.addEventListener("submit",async e=>{e.preventDefault();const b=txform.querySelector('[type=submit]'),v=new FormData(txform),st=txform.querySelector("#investmentTxStatus");b.disabled=true;try{const amount=Number(v.get("amount")),shareable=v.get("type")==="profit"?Math.round(amount*0.9*100)/100:0;const {error}=await client.rpc("record_association_investment_transaction",{p_investment_id:v.get("investment_id"),p_type:v.get("type"),p_date:v.get("date"),p_amount:amount,p_method:v.get("method"),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim(),p_distributable_profit:shareable});if(error)throw error;st.textContent=v.get("type")==="profit"?"বাস্তব লাভের ৯০% শেয়ারযোগ্য হিসেবে সংরক্ষিত হয়েছে।":"বিনিয়োগের লেনদেন সংরক্ষিত হয়েছে।";txform.reset();txform.elements.date.value=new Date().toISOString().slice(0,10);await load();}catch(err){st.textContent="সংরক্ষণ হয়নি: "+err.message;}finally{b.disabled=false;}});
}



async function renderMonthlyDepositReport(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"&&!isReadonlyOfficerRole(ctx?.role)){target.innerHTML='<div class="notice">মাসিক জমা রিপোর্ট দেখার অনুমতি নেই।</div>';return;}
 const client=window.FourteenBackend.client,today=new Date(),nowYear=today.getFullYear(),nowMonth=today.getMonth()+1,years=Array.from({length:Math.max(1,nowYear-2025+1)},(_,i)=>nowYear-i),months=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
 target.innerHTML=`<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">MONTHLY DEPOSIT REPORT</div><div class="title">মাসিক জমা রিপোর্ট</div></div><button type="button" class="btn soft" id="monthlyDepositBack">← ফিরে যাও</button></div><p class="sub">শুধু প্রকৃত জমার লেজার থেকে মাসভিত্তিক রিপোর্ট।</p><div class="profile-section"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0"><div style="background:var(--pale);padding:12px;border-radius:10px"><label for="monthlyDepositMonth" style="display:block;font-weight:700;margin-bottom:8px">রিপোর্টের মাস নির্বাচন</label><select id="monthlyDepositMonth" style="display:block;width:100%;min-height:46px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-size:16px">${months.map((name,i)=>'<option value="'+(i+1)+'" '+((i+1)===nowMonth?'selected':'')+'>'+name+'</option>').join("")}</select></div><div style="background:var(--pale);padding:12px;border-radius:10px"><label for="monthlyDepositYear" style="display:block;font-weight:700;margin-bottom:8px">রিপোর্টের বছর নির্বাচন</label><select id="monthlyDepositYear" style="display:block;width:100%;min-height:46px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-size:16px">${years.map(y=>'<option value="'+y+'" '+(y===nowYear?'selected':'')+'>'+y.toLocaleString("bn-BD")+'</option>').join("")}</select></div></div><button type="button" class="btn primary" id="monthlyDepositGenerate">মাসিক জমা রিপোর্ট PDF তৈরি</button><div class="notice" id="monthlyDepositStatus" aria-live="polite">প্রতি মাসের মোট জমা, সদস্যের নাম, জমার পরিমাণ ও মাধ্যম থাকবে।</div></div></section>`;
 const monthEl=target.querySelector("#monthlyDepositMonth"),yearEl=target.querySelector("#monthlyDepositYear"),status=target.querySelector("#monthlyDepositStatus"),btn=target.querySelector("#monthlyDepositGenerate");
 target.querySelector("#monthlyDepositBack").addEventListener("click",()=>window.exitFeature?.());
 const fmt=n=>money(Math.round((Number(n)||0)*100)/100);
 const escHtml=esc;
 const dateBn=d=>d?new Date(String(d).slice(0,10)+"T00:00:00").toLocaleDateString("bn-BD",{day:"2-digit",month:"long",year:"numeric"}):"—";
 btn.addEventListener("click",async()=>{
  const y=Number(yearEl.value),month=Number(monthEl.value),start=y+"-"+String(month).padStart(2,"0")+"-01",last=new Date(y,month,0),end=y+"-"+String(month).padStart(2,"0")+"-"+String(last.getDate()).padStart(2,"0");
  btn.disabled=true;btn.textContent="রিপোর্ট তৈরি হচ্ছে…";status.textContent="জমার তথ্য সংগ্রহ হচ্ছে…";
  try{
   const all=[];let from=0;const size=1000;
   while(true){
    const {data,error}=await client.from("association_payments").select("id,member_id,amount,payment_method,paid_on,reference,created_at,members(full_name,member_id,legacy_id)").gte("paid_on",start).lte("paid_on",end).order("paid_on",{ascending:true}).order("created_at",{ascending:true}).range(from,from+size-1);
    if(error)throw error;const batch=data||[];all.push(...batch);if(batch.length<size)break;from+=size;
   }
   const selectedMonth=months[month-1],total=all.reduce((a,p)=>a+Number(p.amount||0),0),monthMethods={};all.forEach(p=>{const k=p.payment_method||"উল্লেখ নেই";monthMethods[k]=(monthMethods[k]||0)+Number(p.amount||0);});
   const groups=[{name:selectedMonth,rows:all,total,methods:monthMethods}];
   const table=(heads,rows)=>'<table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+(rows.length?rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+heads.length+'" class="empty">এই মাসে কোনো জমা নেই</td></tr>')+'</tbody></table>';
   const monthHtml=groups.map(g=>{
    const entries=g.rows.map((p,i)=>{const mem=Array.isArray(p.members)?p.members[0]:(p.members||{});return[String(i+1).toLocaleString("bn-BD"),escHtml(mem.full_name||"নাম পাওয়া যায়নি"),escHtml(mem.member_id||mem.legacy_id||"—"),escHtml(dateBn(p.paid_on)),escHtml(fmt(p.amount)),escHtml(p.payment_method||"উল্লেখ নেই"),escHtml(p.reference||"—")];});
    const methodRows=Object.entries(g.methods).map(([k,v])=>[escHtml(k),escHtml(fmt(v))]);
    return '<section class="month"><h2>'+g.name+' '+y.toLocaleString("bn-BD")+'</h2><div class="month-total"><b>মোট জমা: '+escHtml(fmt(g.total))+'</b><span>এন্ট্রি: '+g.rows.length.toLocaleString("bn-BD")+'</span></div><h3>সদস্যভিত্তিক জমার বিবরণ</h3>'+table(["ক্রম","সদস্যের নাম","সদস্য নম্বর","জমার তারিখ","টাকা","মাধ্যম","রেফারেন্স"],entries)+'<h3>মাধ্যমভিত্তিক মোট</h3>'+table(["মাধ্যম","মোট টাকা"],methodRows)+'</section>';
   }).join("");
   const methods=Object.entries(monthMethods).map(([k,v])=>[escHtml(k),escHtml(fmt(v))]);
   const html='<!doctype html><html lang="bn"><head><meta charset="utf-8"><base href="'+location.origin+location.pathname+'"><title>মাসিক জমা রিপোর্ট '+y+'</title><style>@page{size:A4;margin:13mm}*{box-sizing:border-box}body{font-family:"Noto Sans Bengali","Nirmala UI",sans-serif;color:#17271d;font-size:10px;line-height:1.5;margin:0}body:before{content:"";position:fixed;inset:0;background:url("https://rakib97r.github.io/fourteen-association-preview/logo.svg") center/230px auto no-repeat;opacity:.04;z-index:-1}.cover{text-align:center;border-bottom:2px solid #08783b;padding:8px 0 12px;margin-bottom:14px}.cover img{width:58px;height:58px}.org{font-size:18px;font-weight:800;color:#07552d}.period{font-size:14px;font-weight:700;margin-top:6px}h1{font-size:20px;margin:3px 0;color:#07552d}h2{font-size:14px;color:#07552d;margin:12px 0 6px;border-bottom:1px solid #cddfd1;padding-bottom:4px}h3{font-size:10px;margin:9px 0 4px;color:#245a38}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:12px 0}.metric{border:1px solid #d4e4d7;border-radius:7px;padding:9px;background:#f7fbf7}.metric b{display:block;font-size:14px;color:#07552d}table{width:100%;border-collapse:collapse;margin:5px 0 9px}tr{break-inside:avoid}th,td{border:1px solid #d5e1d7;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eaf4ec;color:#17492a}.empty{text-align:center;color:#65746a;padding:10px}.month{break-inside:avoid}.month-total{display:flex;justify-content:space-between;background:#f1f7f2;border:1px solid #d4e4d7;padding:7px 9px;border-radius:6px}.month-total b{color:#07552d}.signatures{display:flex;justify-content:space-around;gap:20px;margin-top:26px;break-inside:avoid}.sig{width:28%;text-align:center}.sig-img{height:45px;display:flex;align-items:end;justify-content:center}.sig-img img{max-width:100%;max-height:42px;object-fit:contain}.sig b{display:block;border-top:1px solid #56715d;padding-top:5px}.foot{text-align:center;color:#6b786e;font-size:8px;margin-top:20px;border-top:1px solid #d5e1d7;padding-top:5px}</style></head><body><header class="cover"><img src="https://rakib97r.github.io/fourteen-association-preview/logo.svg" alt="লোগো"><div class="org">FOURTEEN ASSOCIATION</div><div>মাসিক জমা বিবরণী</div><div class="period">'+selectedMonth+' '+y.toLocaleString("bn-BD")+'</div></header><div class="summary"><div class="metric"><small>নির্বাচিত মাসের মোট জমা</small><b>'+escHtml(fmt(total))+'</b></div><div class="metric"><small>মোট জমা এন্ট্রি</small><b>'+all.length.toLocaleString("bn-BD")+'</b></div></div><h2>মাধ্যমভিত্তিক মোট জমা</h2>'+table(["মাধ্যম","মোট টাকা"],methods)+monthHtml+'<div class="foot">শুধু অ্যাসোসিয়েশনের সংরক্ষিত জমা লেজারের তথ্য ব্যবহার করা হয়েছে।</div><script>window.addEventListener("load",async()=>{try{await Promise.all(Array.from(document.images).map(x=>x.decode().catch(()=>{})));}finally{window.print();}});<\/script></body></html>';
   window.printPdfDocument(html);status.textContent="রিপোর্ট তৈরি হয়েছে। Print উইন্ডোতে Save as PDF নির্বাচন করো।";
  }catch(e){status.textContent="রিপোর্ট তৈরি হয়নি: "+e.message;}
  finally{btn.disabled=false;btn.textContent="মাসিক জমা রিপোর্ট PDF তৈরি";}
 });
}

async function renderAnnualReportWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"&&!isReadonlyOfficerRole(ctx?.role)){
  target.innerHTML='<div class="notice">বাৎসরিক রিপোর্ট দেখার অনুমতি নেই।</div>';return;
 }
 const client=window.FourteenBackend.client;
 const nowYear=new Date().getFullYear();
 const defaultStart=nowYear+"-01-01",defaultEnd=nowYear+"-12-31";
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">ANNUAL REPORT</div><div class="title">বাৎসরিক রিপোর্ট</div></div><button type="button" class="btn soft" id="annualBack">← ফিরে যাও</button></div><p class="sub">রিপোর্টের সময়সীমা নিজে নির্ধারণ করে PDF তৈরি করো।</p><div class="profile-section"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0"><div style="background:var(--pale);padding:12px;border-radius:10px"><label for="annualStart" style="display:block;font-weight:700;margin-bottom:8px">রিপোর্ট শুরুর তারিখ</label><input id="annualStart" type="date" value="'+defaultStart+'" style="display:block;width:100%;min-height:46px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-size:16px"></div><div style="background:var(--pale);padding:12px;border-radius:10px"><label for="annualEnd" style="display:block;font-weight:700;margin-bottom:8px">রিপোর্ট শেষের তারিখ</label><input id="annualEnd" type="date" value="'+defaultEnd+'" style="display:block;width:100%;min-height:46px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font-size:16px"></div></div><div class="detail-grid"><div class="detail-cell"><small>নির্বাচিত শুরুর তারিখ</small><b id="annualFromLabel"></b></div><div class="detail-cell"><small>নির্বাচিত শেষের তারিখ</small><b id="annualToLabel"></b></div></div><button type="button" class="btn primary" id="annualGenerate">বাৎসরিক রিপোর্ট PDF তৈরি</button><div class="notice" id="annualStatus" aria-live="polite">রিপোর্টে সার্ভারে সংরক্ষিত লেজারের তথ্য ব্যবহার হবে।</div></div><div class="profile-section"><div class="profile-section-title">রিপোর্টে যা থাকবে</div><div class="detail-grid">'+[['সদস্য ও শেয়ার','সদস্য সংখ্যা, নতুন যোগদান ও বর্তমান শেয়ার'],['চাঁদা ও জমা','নির্ধারিত চাঁদা, আদায়, বকেয়া ও অগ্রিম'],['জরিমানা','ধার্য, আদায় ও অনাদায়ী জরিমানা'],['আয়-ব্যয়','অন্যান্য আয়, ব্যয় ও নিট উদ্বৃত্ত'],['বিনিয়োগ','নতুন বিনিয়োগ, মূলধন ফেরত, লাভ ও ক্ষতি'],['তহবিল','শুরুর ও শেষের নগদ এবং বিনিয়োগে থাকা মূলধন'],['কার্যক্রম','নির্বাচিত সময়সীমায় রেকর্ড করা কার্যক্রম ও সিদ্ধান্ত']].map(([a,b])=>'<div class="detail-cell"><small>'+a+'</small><b>'+b+'</b></div>').join("")+'</div></div></section>';
 const startEl=target.querySelector("#annualStart"),endEl=target.querySelector("#annualEnd"),fromLabel=target.querySelector("#annualFromLabel"),toLabel=target.querySelector("#annualToLabel"),status=target.querySelector("#annualStatus"),generate=target.querySelector("#annualGenerate");
 const displayDate=d=>d?new Date(d+"T00:00:00").toLocaleDateString("bn-BD",{day:"2-digit",month:"long",year:"numeric"}):"—";
 const setPeriod=()=>{fromLabel.textContent=displayDate(startEl.value);toLabel.textContent=displayDate(endEl.value);};
 target.querySelector("#annualBack").addEventListener("click",()=>window.exitFeature?.());
 startEl.addEventListener("change",setPeriod);endEl.addEventListener("change",setPeriod);setPeriod();
 const fmt=n=>money(Math.round((Number(n)||0)*100)/100);
 const sum=(arr,fn)=>arr.reduce((a,x)=>a+(Number(fn(x))||0),0);
 const within=(d,start,end)=>!!d&&String(d)>=start&&String(d)<=end;
 const escHtml=esc;
 async function allRows(table,order="id"){
  const out=[],size=1000;let from=0;
  while(true){
   const {data,error}=await client.from(table).select("*").order(order,{ascending:true}).range(from,from+size-1);
   if(error)throw new Error(table+" টেবিল পড়া যায়নি: "+error.message);
   const batch=data||[];out.push(...batch);if(batch.length<size)break;from+=size;
  }
  return out;
 }
 generate.addEventListener("click",async()=>{
  const start=startEl.value,end=endEl.value;
  if(!start||!end||start>end){status.textContent="সঠিক শুরুর ও শেষের তারিখ নির্বাচন করো।";return;}
  const y=Number(start.slice(0,4)),reportPeriod=displayDate(start)+" – "+displayDate(end);
  
  generate.disabled=true;generate.textContent="রিপোর্ট তৈরি হচ্ছে…";status.textContent="সার্ভারের লেজার থেকে তথ্য সংগ্রহ হচ্ছে…";
  try{
   const names=["members","association_monthly_dues","association_payments","association_payment_allocations","association_fines","association_fine_payments","association_fine_allocations","association_fund_transactions","association_investment_transactions","association_investments","association_records"];
   const tables={};let done=0;
   for(const t of names){status.textContent="তথ্য সংগ্রহ হচ্ছে: "+t+" ("+(++done)+"/"+names.length+")";tables[t]=await allRows(t);}
   let settings={association_name:"FOURTEEN ASSOCIATION",association_address:""};
   const {data:settingData,error:settingError}=await client.from("association_profile_settings").select("association_name,association_address").eq("id",true).maybeSingle();
   if(settingError)throw settingError;
   if(settingData)settings={...settings,...settingData};
   let signatures=[];
   const {data:sigRows,error:sigError}=await client.from("association_officer_signatures").select("officer_role,storage_path");
   if(sigError)throw sigError;
   for(const [key,label] of [["president","সভাপতি"],["general_secretary","সাধারণ সম্পাদক"],["treasurer","কোষাধ্যক্ষ"]]){
    const rec=(sigRows||[]).find(x=>x.officer_role===key);
    if(rec?.storage_path){
     const {data,error}=await client.storage.from("association-signatures").createSignedUrl(rec.storage_path,1800);
     if(!error&&data?.signedUrl)signatures.push({key,label,url:data.signedUrl});
    }
   }
   const members=tables.members||[],dues=tables.association_monthly_dues||[],payments=tables.association_payments||[],alloc=tables.association_payment_allocations||[],fines=tables.association_fines||[],finePayments=tables.association_fine_payments||[],fineAlloc=tables.association_fine_allocations||[],fund=tables.association_fund_transactions||[],itx=tables.association_investment_transactions||[],investments=tables.association_investments||[],records=tables.association_records||[];
   const payById=new Map(payments.map(x=>[x.id,x])),finePayById=new Map(finePayments.map(x=>[x.id,x]));
   const paidDueById=new Map(),paidFineById=new Map();
   for(const a of alloc){const p=payById.get(a.payment_id);if(p&&String(p.paid_on)<=end)paidDueById.set(a.due_id,(paidDueById.get(a.due_id)||0)+Number(a.amount||0));}
   for(const a of fineAlloc){const p=finePayById.get(a.fine_payment_id);if(p&&String(p.paid_on)<=end)paidFineById.set(a.fine_id,(paidFineById.get(a.fine_id)||0)+Number(a.amount||0));}
   const yearPayments=payments.filter(x=>within(x.paid_on,start,end)),yearDues=dues.filter(x=>within(x.due_month,start,end)),yearFines=fines.filter(x=>within(x.fine_month,start,end)),yearFinePayments=finePayments.filter(x=>within(x.paid_on,start,end)),yearFund=fund.filter(x=>within(x.transaction_date,start,end)&&!x.reversed_at),yearItx=itx.filter(x=>within(x.transaction_date,start,end));
   const duesAssessed=sum(yearDues,x=>x.due_amount),duesCollected=sum(yearPayments,x=>x.amount),duesAllocated=sum(alloc.filter(a=>{const p=payById.get(a.payment_id);return p&&within(p.paid_on,start,end);}),x=>x.amount),advanceCollected=sum(yearPayments,x=>x.advance_amount);
   const arrearsAsOfEnd=sum(dues.filter(x=>String(x.due_month)<=end),x=>Math.max(0,Number(x.due_amount||0)-(paidDueById.get(x.id)||0)));
   const fineAssessed=sum(yearFines,x=>x.amount),fineCollected=sum(yearFinePayments,x=>x.amount),fineOutstanding=sum(fines.filter(x=>String(x.fine_month)<=end),x=>Math.max(0,Number(x.amount||0)-(paidFineById.get(x.id)||0)));
   const otherIncome=sum(yearFund.filter(x=>x.direction==="income"),x=>x.amount),expenses=sum(yearFund.filter(x=>x.direction==="expense"),x=>x.amount);
   const invAdded=sum(yearItx.filter(x=>x.transaction_type==="invest"),x=>x.amount),principalReturned=sum(yearItx.filter(x=>x.transaction_type==="principal_return"),x=>x.amount),investmentProfit=sum(yearItx.filter(x=>x.transaction_type==="profit"),x=>x.amount),investmentLoss=sum(yearItx.filter(x=>x.transaction_type==="loss"),x=>x.amount),shareableProfit=sum(yearItx.filter(x=>x.transaction_type==="profit"),x=>x.distributable_profit_amount);
   const cashAt=cutoff=>{
    const p=sum(payments.filter(x=>String(x.paid_on)<=cutoff),x=>x.amount);
    const f=sum(fund.filter(x=>String(x.transaction_date)<=cutoff&&!x.reversed_at),x=>x.direction==="income"?Number(x.amount):-Number(x.amount));
    const t=sum(itx.filter(x=>String(x.transaction_date)<=cutoff),x=>x.transaction_type==="invest"?-Number(x.amount):(["principal_return","profit"].includes(x.transaction_type)?Number(x.amount):0));
    return p+f+t;
   };
   const assetAt=cutoff=>sum(itx.filter(x=>String(x.transaction_date)<=cutoff),x=>x.transaction_type==="invest"?Number(x.amount):(["principal_return","loss"].includes(x.transaction_type)?-Number(x.amount):0));
   const openingDate=new Date(start+"T00:00:00Z");openingDate.setUTCDate(openingDate.getUTCDate()-1);const openingCutoff=openingDate.toISOString().slice(0,10),openingCash=cashAt(openingCutoff),closingCash=cashAt(end),openingAsset=assetAt(openingCutoff),closingAsset=assetAt(end);
   const activeNow=members.filter(m=>m.legacy_active!==false&&String(m.status||"active").toLowerCase()==="active");
   const joined=members.filter(m=>within(m.join_date,start,end));
   const activeShares=sum(activeNow,m=>m.legacy_current_share_amount);
   const activity=records.filter(r=>within(r.record_date,start,end)&&(r.status||"active")==="active");
   const activityGroups={};activity.forEach(r=>{activityGroups[r.module_key]=(activityGroups[r.module_key]||0)+1;});
   const monthNames=["জানু","ফেব্রু","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টে","অক্টো","নভে","ডিসে"];
   const monthly=[];let cursor=new Date(Number(start.slice(0,4)),Number(start.slice(5,7))-1,1),lastMonth=new Date(Number(end.slice(0,4)),Number(end.slice(5,7))-1,1);
   while(cursor<=lastMonth){const yy=cursor.getFullYear(),mi=cursor.getMonth(),monthStart=yy+"-"+String(mi+1).padStart(2,"0")+"-01",monthEnd=yy+"-"+String(mi+1).padStart(2,"0")+"-"+String(new Date(yy,mi+1,0).getDate()).padStart(2,"0"),from=monthStart<start?start:monthStart,to=monthEnd>end?end:monthEnd;monthly.push({label:monthNames[mi]+" "+String(yy).slice(-2),dues:sum(yearPayments.filter(p=>String(p.paid_on).slice(0,10)>=from&&String(p.paid_on).slice(0,10)<=to),p=>p.amount),other:sum(yearFund.filter(p=>String(p.transaction_date).slice(0,10)>=from&&String(p.transaction_date).slice(0,10)<=to&&p.direction==="income"),p=>p.amount),expense:sum(yearFund.filter(p=>String(p.transaction_date).slice(0,10)>=from&&String(p.transaction_date).slice(0,10)<=to&&p.direction==="expense"),p=>p.amount)});cursor.setMonth(cursor.getMonth()+1);}
   const maxMonthly=Math.max(1,...monthly.flatMap(m=>[m.dues,m.other,m.expense]));
   const bar=(value,max)=>'<span class="bar" style="width:'+Math.max(0,Math.min(100,Number(value)/max*100))+'%"></span>';
   const section=(title,body)=>'<section class="report-section"><h2>'+title+'</h2>'+body+'</section>';
   const metric=(label,value)=>'<div class="metric"><small>'+label+'</small><b>'+value+'</b></div>';
   const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join("")+'</tr></thead><tbody>'+(rows.length?rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="'+headers.length+'" class="empty">তথ্য নেই</td></tr>')+'</tbody></table>';
   const moneyCell=n=>escHtml(fmt(n));
   const monthlyRows=monthly.map(m=>[m.label,bar(m.dues,maxMonthly)+" "+moneyCell(m.dues),bar(m.other,maxMonthly)+" "+moneyCell(m.other),bar(m.expense,maxMonthly)+" "+moneyCell(m.expense)]);
   const fundRows=yearFund.slice().sort((a,b)=>String(a.transaction_date).localeCompare(String(b.transaction_date))).map(x=>[escHtml(x.transaction_date),x.direction==="income"?"আয়":"ব্যয়",escHtml(x.category),escHtml(x.description),moneyCell(x.amount)]);
   const invRows=yearItx.slice().sort((a,b)=>String(a.transaction_date).localeCompare(String(b.transaction_date))).map(x=>[escHtml(x.transaction_date),({invest:"নতুন বিনিয়োগ",principal_return:"মূলধন ফেরত",profit:"বাস্তব লাভ",loss:"বিনিয়োগে ক্ষতি"})[x.transaction_type]||escHtml(x.transaction_type),moneyCell(x.amount),x.transaction_type==="profit"?moneyCell(x.distributable_profit_amount):"—",escHtml(x.notes||"—")]);
   const activityRows=Object.entries(activityGroups).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[escHtml(k),Number(v).toLocaleString("bn-BD")]);
   const sigHtml=signatures.map(s=>'<div class="sig"><div class="sig-img">'+(s.url?'<img src="'+s.url+'" alt="'+s.label+' স্বাক্ষর">':'')+'</div><div class="sig-line">'+s.label+'</div></div>').join("");
   const netSurplus=otherIncome+investmentProfit-expenses-investmentLoss;
   const reportHtml='<!doctype html><html lang="bn"><head><meta charset="utf-8"><base href="'+location.origin+location.pathname+'"><title>বাৎসরিক রিপোর্ট '+start+'_'+end+'</title><style>'+
    '@page{size:A4;margin:13mm}*{box-sizing:border-box}body{font-family:"Noto Sans Bengali","Nirmala UI",sans-serif;color:#17271d;font-size:10px;line-height:1.5;margin:0;position:relative}body::before{content:"";position:fixed;inset:0;background:url("https://rakib97r.github.io/fourteen-association-preview/logo.svg") center center/250px auto no-repeat;opacity:.045;pointer-events:none;z-index:0}body>*{position:relative;z-index:1}h1{font-size:24px;margin:0 0 4px}h2{font-size:15px;color:#07552d;border-bottom:1px solid #cddfd1;padding-bottom:5px;margin:0 0 10px}.cover{text-align:center;padding:20px 0 12px;border-bottom:2px solid #08783b;margin-bottom:16px}.cover img{width:62px;height:62px;object-fit:contain}.org{font-size:18px;font-weight:800;color:#07552d}.address{font-size:10px;color:#52675a}.period{font-size:14px;font-weight:700;margin-top:12px}.meta{display:flex;justify-content:space-between;margin:10px 0 16px;color:#52675a}.report-section{margin:0 0 18px;break-inside:avoid}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 15px}.metric{border:1px solid #d9e6dc;border-radius:7px;padding:8px;min-height:52px}.metric small{display:block;color:#5f7165;font-size:8px}.metric b{display:block;font-size:13px;margin-top:4px;color:#07552d}.metric.wide{grid-column:span 3}.note{font-size:8px;color:#5f7165;margin:8px 0}.report-section table{width:100%;border-collapse:collapse;font-size:8.5px;margin-top:6px}.report-section th{background:#eaf6ed;color:#17452c;text-align:left}.report-section th,.report-section td{border:1px solid #dce6df;padding:5px;vertical-align:top}.empty{text-align:center;color:#758278}.bar{display:inline-block;height:6px;min-width:2px;background:#17834a;border-radius:5px;vertical-align:middle;margin-right:4px}.legend{font-size:8px;color:#68776d;margin:4px 0 8px}.activity-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}.activity-item{border:1px solid #dce6df;border-radius:6px;padding:7px}.activity-item b{float:right;color:#07552d}.signatures{display:flex;justify-content:space-between;gap:20px;margin-top:28px;break-inside:avoid}.sig{flex:1;text-align:center;font-size:9px}.sig-img{height:42px;display:flex;align-items:flex-end;justify-content:center}.sig-img img{max-width:115px;max-height:40px;object-fit:contain}.sig-line{border-top:1px solid #53645a;padding-top:5px;margin-top:3px}.footer{margin-top:18px;padding-top:7px;border-top:1px solid #dce6df;text-align:center;color:#718077;font-size:8px}.page-break{break-before:page}.report-table-wrap{overflow:visible}@media print{.report-section{break-inside:auto}.report-section h2{break-after:avoid}tr{break-inside:avoid}button{display:none}}'+
    '</style><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700;800&display=swap" rel="stylesheet"></head><body>'+
    '<header class="cover"><img src="https://rakib97r.github.io/fourteen-association-preview/logo.svg" alt="লোগো"><div class="org">'+escHtml(settings.association_name||"FOURTEEN ASSOCIATION")+'</div><div class="address">'+escHtml(settings.association_address||"")+'</div><div class="period">বাৎসরিক প্রতিবেদন — '+reportPeriod+'</div></header>'+
    '<div class="meta"><span>প্রতিবেদনকাল: '+reportPeriod+'</span><span>প্রস্তুতের তারিখ: '+new Date().toLocaleDateString("bn-BD")+'</span></div>'+
    section("১. সার্বিক আর্থিক সারাংশ",'<div class="metrics">'+metric("সময়সীমার শুরুতে নগদ/ব্যাংক",fmt(openingCash))+metric("সময়সীমার শেষে নগদ/ব্যাংক",fmt(closingCash))+metric("সময়সীমার শুরুতে বিনিয়োগ সম্পদ",fmt(openingAsset))+metric("সময়সীমার শেষে বিনিয়োগ সম্পদ",fmt(closingAsset))+metric("নিট তহবিল উদ্বৃত্ত / (ঘাটতি)",fmt(netSurplus))+metric("সময়সীমার শেষে মোট তহবিল অবস্থান",fmt(closingCash+closingAsset))+'</div><p class="note">নগদ/ব্যাংক স্থিতি সদস্য জমা, তহবিল লেনদেন ও বিনিয়োগ লেনদেনের সংরক্ষিত রেকর্ড থেকে পুনর্গণনা করা হয়েছে। সদস্যদের জমা মূলধনী/সদস্য অবদান—আয় নয়; বিনিয়োগের ফেরত মূলধন আয় নয়। জরিমানার খাতা মূল তহবিল থেকে পৃথক। কোনো লেনদেন অ্যাপে এন্ট্রি না থাকলে তা এই রিপোর্টে আসবে না।</p>')+
    section("২. সদস্য ও শেয়ার পরিস্থিতি",'<div class="metrics">'+metric("বর্তমানে সক্রিয় সদস্য",activeNow.length.toLocaleString("bn-BD"))+metric("নির্বাচিত সময়সীমায় যোগদান",joined.length.toLocaleString("bn-BD"))+metric("বর্তমান সক্রিয় সদস্যদের শেয়ার মূল্য",fmt(activeShares))+'</div><p class="note">সক্রিয় সদস্য ও শেয়ার মূল্য রিপোর্ট তৈরির দিনের বর্তমান তথ্য; অতীত বছরের নির্দিষ্ট দিনের সদস্যপদ-অবস্থা আলাদা ইতিহাস হিসেবে সংরক্ষিত না থাকায় সেটি অনুমান করা হয়নি।</p>')+
    section("৩. চাঁদা, জমা ও বকেয়া",'<div class="metrics">'+metric("সময়সীমায় নির্ধারিত চাঁদা",fmt(duesAssessed))+metric("সময়সীমায় মোট সদস্য জমা",fmt(duesCollected))+metric("সময়সীমায় চাঁদায় সমন্বয়",fmt(duesAllocated))+metric("সময়সীমায় অগ্রিম জমা",fmt(advanceCollected))+metric("শেষ তারিখে চাঁদার বকেয়া",fmt(arrearsAsOfEnd))+metric("বছরে চাঁদা আদায়ের হার",duesAssessed>0?(duesAllocated/duesAssessed*100).toLocaleString("bn-BD",{maximumFractionDigits:1})+"%":"—")+'</div><p class="note">বছরের জমা মোট পরিমাণে চাঁদায় সমন্বয় ও অগ্রিম—দুই অংশই রয়েছে। বকেয়া হিসাব বছরশেষ পর্যন্ত নির্ধারিত চাঁদা থেকে বছরশেষ পর্যন্ত বরাদ্দকৃত অর্থ বাদ দিয়ে করা হয়েছে।</p>')+
    section("৪. জরিমানা হিসাব",'<div class="metrics">'+metric("সময়সীমায় ধার্য জরিমানা",fmt(fineAssessed))+metric("সময়সীমায় জরিমানা আদায়",fmt(fineCollected))+metric("শেষ তারিখে অনাদায়ী জরিমানা",fmt(fineOutstanding))+'</div>')+
    section("৫. মাসভিত্তিক জমা ও আয়-ব্যয়",'<div class="legend">বারের দৈর্ঘ্য নির্বাচিত বছরের সর্বোচ্চ মাসিক অঙ্কের তুলনায় দেখানো হয়েছে।</div>'+table(["মাস","সদস্য জমা","অন্যান্য আয়","ব্যয়"],monthlyRows))+
    section("৬. আয়-ব্যয় ও তহবিল লেনদেন",'<div class="metrics">'+metric("অন্যান্য আয়",fmt(otherIncome))+metric("বিনিয়োগ থেকে বাস্তব লাভ",fmt(investmentProfit))+metric("মোট ব্যয়",fmt(expenses))+metric("বিনিয়োগে ক্ষতি",fmt(investmentLoss))+metric("নিট উদ্বৃত্ত / (ঘাটতি)",fmt(netSurplus))+'</div>'+table(["তারিখ","ধরন","খাত","বিবরণ","পরিমাণ"],fundRows))+
    section("৭. বিনিয়োগ ও মুনাফা",'<div class="metrics">'+metric("নতুন বিনিয়োগ",fmt(invAdded))+metric("ফেরত মূলধন",fmt(principalReturned))+metric("বাস্তব বিনিয়োগ লাভ",fmt(investmentProfit))+metric("শেয়ারযোগ্য লাভ",fmt(shareableProfit))+metric("বিনিয়োগে ক্ষতি",fmt(investmentLoss))+'</div><p class="note">নতুন বিনিয়োগ ও ফেরত মূলধন নগদ প্রবাহের স্থানান্তর; এগুলো আয় বা ব্যয় হিসেবে গণনা করা হয়নি। শেয়ারযোগ্য লাভ বাস্তব লাভের অংশ, অতিরিক্ত আয় নয়।</p>'+table(["তারিখ","লেনদেন","পরিমাণ","শেয়ারযোগ্য লাভ","মন্তব্য"],invRows))+
    section("৮. কার্যক্রম ও সিদ্ধান্তের রেকর্ড",'<div class="activity-grid">'+(activityRows.length?activityRows.map(([k,v])=>'<div class="activity-item">'+k+'<b>'+v+'</b></div>').join(""):'<div class="activity-item">নির্বাচিত সময়সীমায় কোনো কার্যক্রম রেকর্ড পাওয়া যায়নি।</div>')+'</div><p class="note">এই অংশে অ্যাপের কার্যক্রম রেকর্ডের তারিখ অনুযায়ী গণনা দেখানো হয়েছে; আলাদা সভার কার্যবিবরণী না থাকলে সভার সিদ্ধান্ত অনুমান করে যোগ করা হয়নি।</p>')+
    '<div class="signatures">'+sigHtml+'<div class="sig"><div class="sig-img"></div><div class="sig-line">নিরীক্ষক</div></div></div><div class="footer">এই প্রতিবেদন অ্যাসোসিয়েশনের সংরক্ষিত ডিজিটাল লেজারের ভিত্তিতে স্বয়ংক্রিয়ভাবে তৈরি। হিসাব যাচাই ও অনুমোদনের জন্য সংশ্লিষ্ট কর্মকর্তাদের স্বাক্ষর প্রয়োজন।</div>'+
    '<script>window.addEventListener("load",async()=>{try{await Promise.all(Array.from(document.images).map(x=>x.decode().catch(()=>{})))}finally{setTimeout(()=>window.print(),250)}});<\/script></body></html>';
   window.printPdfDocument(reportHtml);
   status.textContent="বাৎসরিক রিপোর্ট প্রস্তুত। PDF সংরক্ষণের জন্য Print dialog-এ “Save as PDF” নির্বাচন করো।";
  }catch(err){status.textContent="রিপোর্ট তৈরি হয়নি: "+err.message;}
  finally{generate.disabled=false;generate.textContent="বাৎসরিক রিপোর্ট PDF তৈরি";}
 });
}


async function renderFinancialReport(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"&&!isReadonlyOfficerRole(ctx?.role)){target.innerHTML='<div class="notice">এই রিপোর্টের অনুমতি নেই।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="eyebrow">FINANCIAL OVERVIEW</div><div class="title">আর্থিক রিপোর্ট</div><div id="reportStats" class="detail-grid">রিপোর্ট তৈরি হচ্ছে…</div><div class="profile-section"><div class="profile-section-title">সাম্প্রতিক তহবিল লেনদেন</div><div id="reportRows" class="member-list"></div></div><button class="btn soft" id="reportBack">← ফিরে যাও</button></section>';
 target.querySelector("#reportBack").addEventListener("click",()=>window.exitFeature?.());
 try{
  const [fund,invest,pay]=await Promise.all([
   client.from("association_fund_transactions").select("direction,amount").is("reversed_at",null),
   client.from("association_investments").select("principal,expected_return,status"),
   client.from("association_payments").select("amount,advance_amount")
  ]);
  for(const r of [fund,invest,pay])if(r.error)throw r.error;
  const fr=fund.data||[],ir=invest.data||[],pr=pay.data||[];
  const income=fr.filter(x=>x.direction==="income").reduce((s,x)=>s+Number(x.amount),0),expense=fr.filter(x=>x.direction==="expense").reduce((s,x)=>s+Number(x.amount),0),capital=ir.filter(x=>x.status==="active").reduce((s,x)=>s+Number(x.principal),0),expected=ir.filter(x=>x.status==="active").reduce((s,x)=>s+Number(x.expected_return),0),payments=pr.reduce((s,x)=>s+Number(x.amount),0);
  target.querySelector("#reportStats").innerHTML=[["তহবিলের আয়",income],["তহবিলের ব্যয়",expense],["নিট তহবিল",income-expense],["চলমান বিনিয়োগ",capital],["প্রত্যাশিত বিনিয়োগ রিটার্ন",expected],["নতুন লেজারে সদস্য জমা",payments]].map(([k,v])=>'<div class="detail-cell"><small>'+k+'</small><b>'+money(v)+'</b></div>').join("");
  const {data:rows,error}=await client.from("association_fund_transactions").select("transaction_date,direction,description,amount,category").order("transaction_date",{ascending:false}).limit(20);if(error)throw error;
  target.querySelector("#reportRows").innerHTML=(rows||[]).map(x=>'<div class="member-item"><span><b>'+esc(x.description)+'</b><small>'+esc(x.transaction_date)+' · '+esc(x.category)+'</small></span><strong class="member-amount">'+(x.direction==="income"?"+":"−")+money(x.amount)+'</strong></div>').join("")||'<div class="module-empty">কোনো লেনদেন নেই।</div>';
 }catch(e){target.querySelector("#reportStats").textContent="রিপোর্ট তৈরি হয়নি: "+e.message;}
}



async function renderMemberReplacementWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){target.innerHTML='<div class="notice">সদস্য প্রতিস্থাপন শুধু Treasurer করতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">MEMBER REPLACEMENT</div><div class="title">সদস্য প্রতিস্থাপন</div></div><button type="button" class="btn soft" id="replacementBack">← ফিরে যাও</button></div><p class="sub">পুরোনো সদস্যের জমা, শেয়ার, বকেয়া, অগ্রিম, জরিমানা ও ইতিহাস নতুন সদস্যের নামে স্থানান্তর হবে। নতুন সদস্য পুরোনো সদস্যকে সরাসরি তার মোট জমাকৃত অর্থের সমপরিমাণ টাকা প্রদান করবেন।</p><form id="replacementForm" class="profile-section"><label>যে সদস্য বের হবেন</label><select name="old_member_id" id="replacementOldMember" required><option value="">সদস্য তালিকা লোড হচ্ছে…</option></select><div id="replacementPreview" class="notice">সদস্য নির্বাচন করলে তার হিসাব দেখা যাবে।</div><div class="profile-section-title">নতুন সদস্যের তথ্য</div><label>নতুন সদস্যের নাম</label><input name="full_name" required maxlength="150"><label>নতুন সদস্যের ইমেইল</label><input name="email" type="email" required maxlength="200"><label>অ্যাসোসিয়েশনে পদবি</label><input name="position" value="সাধারণ সদস্য" maxlength="100"><label>সদস্য নম্বর (ঐচ্ছিক)</label><input name="member_id" maxlength="50"><label>পিতার নাম</label><input name="father_name" maxlength="150"><label>মাতার নাম</label><input name="mother_name" maxlength="150"><label>মোবাইল</label><input name="phone" maxlength="40"><label>ঠিকানা</label><textarea name="address" rows="2"></textarea><div class="profile-section-title">পুরোনো সদস্যকে সরাসরি অর্থ প্রদান</div><label>নতুন সদস্য পুরোনো সদস্যকে যে পরিমাণ টাকা দেবেন</label><input name="settlement_amount" type="number" min="0" step="0.01" required readonly><label>নিষ্পত্তির তারিখ</label><input name="settlement_date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"><label>মাধ্যম</label><select name="settlement_method"><option>নগদ</option><option>বিকাশ</option><option>ব্যাংক</option></select><label>রেফারেন্স</label><input name="settlement_reference" maxlength="120"><label>কারণ / মন্তব্য</label><textarea name="reason" rows="2"></textarea><button class="btn primary" type="submit">প্রতিস্থাপন যাচাই ও অনুমোদন</button><div class="notice" id="replacementStatus"></div></form></section>';
 target.querySelector("#replacementBack").addEventListener("click",()=>window.exitFeature?.());
 const form=target.querySelector("#replacementForm"),select=target.querySelector("#replacementOldMember"),preview=target.querySelector("#replacementPreview"),status=target.querySelector("#replacementStatus"),amount=form.elements.settlement_amount;
 try{
  const {data,error}=await client.from("members").select("id,member_id,legacy_id,full_name,legacy_active,status").eq("legacy_active",true).eq("status","active").order("member_id",{ascending:true});
  if(error)throw error;
  select.innerHTML='<option value="">পুরোনো সদস্য নির্বাচন করো</option>'+sortMembersBySerial(data||[]).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.member_id||m.legacy_id||"আইডি নেই")+' · '+esc(m.full_name)+'</option>').join("");
 }catch(e){select.innerHTML='<option value="">সদস্য তালিকা পাওয়া যায়নি</option>';status.textContent="সদস্য তালিকা লোড হয়নি: "+e.message;}
 select.addEventListener("change",async()=>{
  amount.value="";preview.textContent="হিসাব যাচাই হচ্ছে…";
  if(!select.value){preview.textContent="সদস্য নির্বাচন করলে তার হিসাব দেখা যাবে।";return;}
  try{
   const {data,error}=await client.rpc("get_member_replacement_preview",{p_old_member_id:select.value});if(error)throw error;
   amount.value=Number(data.deposited_amount||0).toFixed(2);
   preview.innerHTML='<b>'+esc(data.full_name||"")+'</b><br>মোট জমাকৃত অর্থ: '+esc(money(data.deposited_amount))+'<br>শেয়ার মূল্য: '+esc(money(data.share_value))+'<br>চাঁদার বকেয়া: '+esc(money(Math.max(Number(data.dues_total||0)-Number(data.dues_paid||0),0)))+'<br>অগ্রিম: '+esc(money(data.advance_amount))+'<br>জরিমানার বকেয়া: '+esc(money(Math.max(Number(data.fine_total||0)-Number(data.fine_paid||0),0)))+'<br><small>বকেয়া, অগ্রিম ও জরিমানাসহ সব হিসাব নতুন সদস্যের নামে স্থানান্তর হবে।</small>';
  }catch(e){preview.textContent="হিসাব পাওয়া যায়নি: "+e.message;amount.value="";}
 });
 form.addEventListener("submit",async e=>{
  e.preventDefault();const b=form.querySelector('[type="submit"]');b.disabled=true;status.textContent="";
  try{
   if(!select.value)throw new Error("পুরোনো সদস্য নির্বাচন করো।");
   const p={full_name:form.elements.full_name.value.trim(),email:form.elements.email.value.trim(),member_id:form.elements.member_id.value.trim(),father_name:form.elements.father_name.value.trim(),mother_name:form.elements.mother_name.value.trim(),phone:form.elements.phone.value.trim(),address:form.elements.address.value.trim(),profile:{email:form.elements.email.value.trim(),position:form.elements.position.value.trim()||"সাধারণ সদস্য"}};
   const {data,error}=await client.rpc("replace_association_member",{p_old_member_id:select.value,p_new_member:p,p_settlement_amount:Number(amount.value),p_settlement_date:form.elements.settlement_date.value,p_settlement_method:form.elements.settlement_method.value,p_settlement_reference:form.elements.settlement_reference.value.trim(),p_reason:form.elements.reason.value.trim()});
   if(error)throw error;
   status.textContent="সদস্য প্রতিস্থাপন সম্পন্ন হয়েছে। নতুন সদস্য নম্বর: "+(data.member_no||"—")+" · স্থানান্তরিত জমার পরিমাণ: "+money(data.settlement_amount);
   form.reset();amount.value="";preview.textContent="প্রতিস্থাপন সম্পন্ন হয়েছে। নতুন সদস্যের তথ্য সদস্য তালিকায় পাওয়া যাবে।";
  }catch(err){status.textContent="প্রতিস্থাপন সম্পন্ন হয়নি: "+err.message;}
  finally{b.disabled=false;}
 });
}

async function renderMemberInvestmentWorkspace(target,ctx){
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">MEMBER INVESTMENT & ENTITLEMENT</div><div class="title">বিনিয়োগ ও প্রাপ্য</div></div><button type="button" class="btn soft" id="memberInvestmentBack">← ফিরে যাও</button></div><div id="memberInvestmentStatus" class="notice">হিসাব লোড হচ্ছে…</div><div id="memberInvestmentContent"></div></section>';
 target.querySelector("#memberInvestmentBack").addEventListener("click",()=>window.exitFeature?.());
 const status=target.querySelector("#memberInvestmentStatus"),host=target.querySelector("#memberInvestmentContent");
 try{
  const {data,error}=await client.rpc("get_member_investment_entitlement");
  if(error)throw error;
  const a=data||{},o=a.organization||{},m=a.member||{},fmt=n=>money(n),pct=Number(m.share_ratio||0)*100;
  status.textContent="সর্বশেষ হিসাব: "+(a.as_of||"—")+" · কার্যকর তারিখ: "+(a.effective_date||"—");
  host.innerHTML='<div class="profile-section"><div class="profile-section-title">সংগঠনের বর্তমান আর্থিক অবস্থা</div><div class="detail-grid">'+[
   ["বণ্টনযোগ্য মূলধন",fmt(o.distributable_capital)],
   ["মোট অর্জিত মুনাফা",fmt(o.total_earned_profit)],
   ["বণ্টনযোগ্য মুনাফা",fmt(o.distributable_profit)],
   ["সংরক্ষিত মুনাফা",fmt(o.retained_profit)],
   ["বিনিয়োগে থাকা মূলধন",fmt(o.invested_asset)]
  ].map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("")+'</div></div><div class="profile-section"><div class="profile-section-title">আমার সম্ভাব্য প্রাপ্য</div><div class="detail-grid">'+[
   ["আমার শেয়ার মূল্য",fmt(m.share_value)],
   ["মোট যোগ্য শেয়ার মূল্য",fmt(o.total_eligible_share_value)],
   ["আমার শেয়ার অনুপাত",pct.toLocaleString("bn-BD",{maximumFractionDigits:4})+"%"],
   ["মূলধনে আমার অংশ",fmt(m.capital_entitlement)],
   ["মুনাফায় আমার অংশ",fmt(m.profit_entitlement)]
  ].map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("")+'</div><div class="notice"><b>সম্ভাব্য মোট প্রাপ্য: '+esc(fmt(m.estimated_total_entitlement))+'</b><br>এটি অনুমোদিত বণ্টনযোগ্য মূলধন ও মুনাফার ভিত্তিতে হিসাব করা আনুমানিক পরিমাণ; তাৎক্ষণিক নগদ পরিশোধের নিশ্চয়তা নয়।</div></div><div class="profile-section"><div class="profile-section-title">সংগঠনের বিনিয়োগসমূহ</div><div id="memberInvestmentRows" class="member-list"></div></div>';
  const investments=Array.isArray(a.investments)?a.investments:[];
  const list=host.querySelector("#memberInvestmentRows");
  list.innerHTML=investments.length?investments.map(i=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(i.title||"নাম নেই")+'</b><small>'+esc(i.investment_type||"অন্যান্য")+' · '+esc(i.institution||"প্রতিষ্ঠান উল্লেখ নেই")+'</small><small>বিনিয়োগ: '+esc(fmt(i.principal))+' · বর্তমান মূলধন: '+esc(fmt(i.current_principal))+'</small><small>তারিখ: '+esc(i.invested_on||"—")+' · মেয়াদ: '+esc(i.maturity_on||"উল্লেখ নেই")+'</small><small>প্রত্যাশিত লাভ: '+esc(fmt(i.expected_return))+' · বাস্তব লাভ: '+esc(fmt(i.realized_profit))+'</small><small>অবস্থা: '+esc(({active:"চলমান",matured:"মেয়াদ পূর্ণ",closed:"বন্ধ"}[i.status]||i.status||"—"))+'</small></span></div>').join(""):'<div class="module-empty">এখনো কোনো বিনিয়োগের তথ্য প্রকাশিত হয়নি।</div>';
 }catch(e){status.textContent="তথ্য লোড হয়নি: "+e.message;host.innerHTML="";}
}
async function renderProfitControlWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){target.innerHTML='<div class="notice">এই নিয়ন্ত্রণ শুধু Treasurer ব্যবহার করতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">DIVIDEND MANAGEMENT</div><div class="title">লভ্যাংশ ম্যানেজমেন্ট</div></div><button type="button" class="btn soft" id="dividendControlBack">← ফিরে যাও</button></div><div id="dividendControlSummary" class="detail-grid">লোড হচ্ছে…</div></section>';
 target.querySelector("#dividendControlBack").addEventListener("click",()=>window.exitFeature?.());
 const summary=target.querySelector("#dividendControlSummary");
 async function load(){
  const {data,error}=await client.from("association_profit_controls").select("total_earned_profit,distributable_profit,updated_at").eq("control_key","current").maybeSingle();
  if(error)throw error;
  const c=data||{total_earned_profit:0,distributable_profit:0};
  summary.innerHTML=[["মোট অর্জিত লাভ",c.total_earned_profit],["শেয়ারযোগ্য লাভ",c.distributable_profit]].map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(money(v))+'</b></div>').join("");
 }
 try{await load();}catch(e){summary.textContent="তথ্য লোড হয়নি: "+e.message;}
}



async function renderMyProfileWorkspace(target,ctx){
 const client=window.FourteenBackend.client;
 const role=String(ctx?.role||"member").toLowerCase();
 target.innerHTML='<style>#myProfileWorkspace{display:flex;flex-direction:column;min-height:calc(100dvh - 110px);gap:18px}#myProfileWorkspace #myProfileFormHost{flex:0 0 auto}#myProfileWorkspace #myProfileEditForm{display:flex;flex-direction:column;gap:22px;padding-bottom:8px}#myProfileWorkspace #myProfileEditForm .profile-grid{display:grid;gap:22px 24px;align-content:start}#myProfileWorkspace #myProfileEditForm .profile-field{display:flex;flex-direction:column;gap:9px;margin:0}#myProfileWorkspace #myProfileEditForm .profile-field input,#myProfileWorkspace #myProfileEditForm .profile-field select{min-height:50px;padding:12px 14px}#myProfileWorkspace #myProfileEditForm .profile-section-title{margin:0!important;padding:8px 0 6px;border-bottom:1px solid #e1eae3}#myProfileWorkspace #myProfileHistory{margin-bottom:0}#myProfileWorkspace .electronic-form-notice{margin-top:auto;padding:14px 16px;border:1px solid #d5e4d8;border-left:4px solid #328451;border-radius:10px;background:#f5faf6;color:#43574a;line-height:1.65;font-size:13px}@media(max-width:600px){#myProfileWorkspace{min-height:calc(100dvh - 90px);gap:16px}#myProfileWorkspace #myProfileEditForm{gap:19px}#myProfileWorkspace #myProfileEditForm .profile-grid{gap:18px}}</style><section id="myProfileWorkspace" class="card module-panel"><div class="module-head"><div><div class="eyebrow">MY MEMBER PROFILE</div><div class="title">আমার প্রোফাইল</div></div><button type="button" class="btn soft" id="myProfileBack">← ফিরে যাও</button></div><div id="myProfileFormHost" class="profile-section">তথ্য লোড হচ্ছে…</div><div class="profile-section"><div class="profile-section-title">আমার আবেদনের অবস্থা</div><div id="myProfileHistory" class="member-list">লোড হচ্ছে…</div></div></section>';
 target.querySelector("#myProfileBack").addEventListener("click",()=>window.exitFeature?.());
 const host=target.querySelector("#myProfileFormHost"),history=target.querySelector("#myProfileHistory");
 const pdfButton=document.createElement("button");
 pdfButton.type="button";pdfButton.className="btn soft";pdfButton.textContent="প্রোফাইল PDF ডাউনলোড";pdfButton.disabled=true;
 pdfButton.style.margin="0 0 12px";host.before(pdfButton);
 pdfButton.addEventListener("click",()=>{
  (async()=>{
   try{
    const ownShare=Number(member.legacy_current_share_amount||0);
    const memberNumber=member.member_id||member.legacy_id||"—";
    const profileRows=[
     ["নাম",member.full_name],["পিতার নাম",member.father_name],["মাতার নাম",member.mother_name],["রক্তের গ্রুপ",p.blood_group||p.bloodGroup],
     ["জন্ম তারিখ",p.date_of_birth],["এনআইডি",p.nid_number],["মোবাইল",member.phone],
     ["ইমেইল",user.email],["পেশা",p.occupation],["স্থায়ী ঠিকানা",member.address],
     ["শেয়ারের পরিমাণ",money(ownShare)],["সদস্য হওয়ার তারিখ",member.join_date],
    ];
    const nomineeRows=[["নাম",n.name],["সম্পর্ক",n.relationship],["NID",n.nid_number],["মোবাইল",n.phone],["প্রাপ্য অংশ",n.share_percent==null||n.share_percent===""?"":String(n.share_percent)+"%"],["ঠিকানা",n.address]];
    const n2=(p.nominee2&&typeof p.nominee2==="object"?p.nominee2:p.nominee_2&&typeof p.nominee_2==="object"?p.nominee_2:p.second_nominee&&typeof p.second_nominee==="object"?p.second_nominee:Array.isArray(p.nominees)?p.nominees[1]||{}:raw.nominee2&&typeof raw.nominee2==="object"?raw.nominee2:{});
    const nominee2Rows=[["নাম",n2.name||n2.full_name],["সম্পর্ক",n2.relationship],["NID",n2.nid_number||n2.nid],["মোবাইল",n2.phone||n2.mobile],["প্রাপ্য অংশ",n2.share_percent==null||n2.share_percent===""?"":String(n2.share_percent)+"%"],["ঠিকানা",n2.address]];
    const rowHtml=(rows,keepEmpty=false,memberName=false)=>rows.filter(x=>keepEmpty||(x[1]!==null&&x[1]!==undefined&&String(x[1]).trim()!=="")).map(([k,v],i)=>'<div class="info-item'+(memberName&&i===0?' member-name':'')+'"><small>'+esc(k)+'</small><b>'+(v===null||v===undefined||String(v).trim()===""?"&nbsp;":esc(String(v)))+'</b></div>').join("");
    const [{data:org},{data:signatureRows,error:signatureError}]=await Promise.all([
     client.from("association_profile_settings").select("association_name,association_address").eq("id",true).maybeSingle(),
     client.from("association_officer_signatures").select("officer_role,storage_path")
    ]);
    if(signatureError)throw signatureError;
    const signDefs=[["president","সভাপতি"],["general_secretary","সাধারণ সম্পাদক"],["treasurer","কোষাধ্যক্ষ"]];
    const signatureCards=await Promise.all(signDefs.map(async([key,label])=>{
     const item=(signatureRows||[]).find(x=>x.officer_role===key);
     let img="";
     if(item?.storage_path){const {data:url,error:urlError}=await client.storage.from("association-signatures").createSignedUrl(item.storage_path,1800);if(urlError)throw urlError;img='<img src="'+esc(url.signedUrl)+'" alt="'+label+'র স্বাক্ষর">';}
     return '<div class="signature">'+img+'<div class="line">'+label+'</div></div>';
    }));
    let memberSignature="";
    if(p.signature_path){const {data:url,error:urlError}=await client.storage.from("member-files").createSignedUrl(p.signature_path,1800);if(urlError)throw urlError;memberSignature='<img src="'+esc(url.signedUrl)+'" alt="সদস্যের স্বাক্ষর">';}
    signatureCards.unshift('<div class="signature">'+memberSignature+'<div class="line">সদস্যের স্বাক্ষর</div></div>');
    const orgName=org?.association_name||"FOURTEEN ASSOCIATION";
    const orgAddress=org?.association_address||"";
    const html='<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(orgName)+' - Member Profile</title><style>@page{size:A4;margin:9mm}*{box-sizing:border-box}body{font-family:"Noto Sans Bengali","Nirmala UI",Arial,sans-serif;color:#17251c;font-size:10px;line-height:1.32;margin:0;position:relative}body:before{content:"";position:fixed;left:18%;top:18%;width:64%;height:64%;background:url("https://rakib97r.github.io/fourteen-association-preview/logo.svg") center/contain no-repeat;opacity:.075;z-index:0;pointer-events:none}body>*{position:relative;z-index:1}.brand-logo{width:54px;height:54px;object-fit:contain;display:block;margin:0 auto 4px}header{text-align:center;border-bottom:2px solid #245c3b;padding-bottom:6px;margin-bottom:7px}h1{font-size:19px;margin:0 0 2px;color:#245c3b}h2{font-size:11px;background:#edf5ef;padding:5px 7px;margin:9px 0 5px;border-left:3px solid #245c3b}.meta{display:flex;justify-content:space-between;gap:12px;font-weight:700;margin:5px 0 10px;padding:3px 0}.date-blank{display:inline-block;min-width:100px;border-bottom:1px solid #78877c}.info-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.info-item{border:1px solid #d7e1d9;border-radius:4px;padding:6px 7px;min-width:0;min-height:44px}.info-item small{display:block;color:#52645a;font-size:8px;margin-bottom:3px}.info-item b{display:block;overflow-wrap:anywhere;font-size:10px;line-height:1.35;min-height:15px}.member-name{grid-column:1/-1;min-height:48px}.member-name small{font-size:9px}.member-name b{font-size:13px!important}.signatures{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:13px;break-inside:avoid;position:fixed;left:0;right:0;bottom:9mm;background:#fff;padding-top:8px}.signature{min-height:54px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end}.signature img{max-width:100%;height:36px;object-fit:contain;margin:0 auto 3px}.line{border-top:1px solid #78877c;padding-top:6px}.note{font-size:7px;color:#66756b;text-align:center;position:fixed;left:0;right:0;bottom:0;margin:0;padding-top:3px;background:#fff}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><header><img class="brand-logo" src="https://rakib97r.github.io/fourteen-association-preview/logo.svg" alt="FOURTEEN ASSOCIATION লোগো"><h1>'+esc(orgName)+'</h1><div>'+esc(orgAddress)+'</div></header><div class="meta"><span>সদস্য নম্বর: '+esc(memberNumber)+'</span><span>তারিখ: <span class="date-blank">&nbsp;</span></span></div><h2>সদস্যের ব্যক্তিগত তথ্য</h2><div class="info-grid">'+rowHtml(profileRows,false,true)+'</div><h2>নমিনি–১ এর তথ্য</h2><div class="info-grid">'+rowHtml(nomineeRows,true)+'</div><h2>নমিনি–২ এর তথ্য</h2><div class="info-grid">'+rowHtml(nominee2Rows,true)+'</div><div class="signatures">'+signatureCards.join("")+'</div><div class="note">এই ফর্মটি অ্যাসোসিয়েশনের সংরক্ষিত সদস্যতথ্যের ভিত্তিতে স্বয়ংক্রিয়ভাবে তৈরি।</div><script>window.addEventListener("load",async()=>{try{await Promise.all(Array.from(document.images).map(img=>img.decode().catch(()=>{})));}finally{window.print();}});<\/script></body></html>';
    window.printPdfDocument(html);
   }catch(err){alert("PDF তৈরি করা যায়নি: "+(err?.message||err));}
  })();
 });
 const clientUser=await client.auth.getUser();
 if(clientUser.error)throw clientUser.error;
 const user=clientUser.data?.user;
 if(!user?.email){host.textContent="লগইন ইমেইল পাওয়া যায়নি।";return;}
 const officerSignatureHost=document.createElement("div");officerSignatureHost.style.marginTop="14px";
 let member;
 try{
  const result=await client.from("members").select("id,member_id,legacy_id,full_name,father_name,mother_name,phone,address,join_date,status,legacy_current_share_amount,legacy_active,legacy_payload").ilike("legacy_payload->profile->>email",user.email).maybeSingle();
  if(result.error)throw result.error;
  member=result.data;
 }catch(e){host.textContent="প্রোফাইল লোড হয়নি: "+e.message;return;}
 if(!member){host.textContent="এই ইমেইলের সঙ্গে সদস্য প্রোফাইল পাওয়া যায়নি।";return;}
 pdfButton.disabled=false;
 let raw=member.legacy_payload||{};
 if(typeof raw==="string"){try{raw=JSON.parse(raw)}catch{raw={}}}
 const p=raw.profile&&typeof raw.profile==="object"?raw.profile:raw;
 const n=p.nominee&&typeof p.nominee==="object"?p.nominee:{};
 const n2=p.nominee2&&typeof p.nominee2==="object"?p.nominee2:p.nominee_2&&typeof p.nominee_2==="object"?p.nominee_2:p.second_nominee&&typeof p.second_nominee==="object"?p.second_nominee:Array.isArray(p.nominees)?p.nominees[1]||{}:raw.nominee2&&typeof raw.nominee2==="object"?raw.nominee2:{};
 const fields=[
  ["full_name","সদস্যের পূর্ণ নাম",member.full_name||"","text",true],
  ["father_name","পিতার নাম",member.father_name||"","text",false],
  ["mother_name","মাতার নাম",member.mother_name||"","text",false],
  ["date_of_birth","জন্মতারিখ",p.date_of_birth||"","date",false],
  ["blood_group","রক্তের গ্রুপ",p.blood_group||p.bloodGroup||"","select",false],
  ["occupation","পেশা",p.occupation||"","text",false],
  ["nid_number","জাতীয় পরিচয়পত্র (NID) নম্বর",p.nid_number||"","text",false],
  ["phone","মোবাইল নম্বর",member.phone||"","tel",false],
  ["address","সম্পূর্ণ ঠিকানা",member.address||"","text",false],
  ["notes","অতিরিক্ত মন্তব্য",p.notes||"","text",false],
  ["email","নতুন ইমেইল ঠিকানা",user.email||"","email",false]
 ];
 const nomineeFields=[
  ["name","নমিনির নাম",n.name||"","text"],
  ["relationship","সদস্যের সঙ্গে সম্পর্ক",n.relationship||"","text"],
  ["nid_number","নমিনির NID নম্বর",n.nid_number||"","text"],
  ["phone","নমিনির মোবাইল নম্বর",n.phone||"","tel"],
  ["address","নমিনির ঠিকানা",n.address||"","text"],
  ["share_percent","প্রাপ্য অংশ (%)",n.share_percent??"","number"]
 ];
 const nominee2Fields=[["name","নমিনির নাম",n2.name||n2.full_name||"","text"],["relationship","সদস্যের সঙ্গে সম্পর্ক",n2.relationship||"","text"],["nid_number","নমিনির NID নম্বর",n2.nid_number||n2.nid||"","text"],["phone","নমিনির মোবাইল নম্বর",n2.phone||n2.mobile||"","tel"],["address","নমিনির ঠিকানা",n2.address||"","text"],["share_percent","প্রাপ্য অংশ (%)",n2.share_percent??"","number"]];
 const escAttr=v=>esc(v);
 const photoSection=document.createElement("div");
 photoSection.className="profile-section";
 photoSection.innerHTML='<div class="profile-section-title">প্রোফাইল ছবি</div><div id="myProfilePhotoPreview" style="width:112px;height:112px;border-radius:50%;overflow:hidden;background:#eaf6ed;border:2px solid #cfe3d4;display:grid;place-items:center;font-size:36px;font-weight:800;color:#08783b;margin:8px 0 12px">ছবি</div><label for="myProfilePhotoFile">নিজের ছবি আপলোড বা পরিবর্তন (JPG/PNG/WEBP, সর্বোচ্চ ৫ MB)</label><input id="myProfilePhotoFile" type="file" accept="image/jpeg,image/png,image/webp"><div id="myProfilePhotoStatus" class="notice" aria-live="polite"></div>';

 const photoPreview=photoSection.querySelector("#myProfilePhotoPreview"),photoStatus=photoSection.querySelector("#myProfilePhotoStatus");
 const existingPhoto=String(p.photo_path||"").trim();
 if(existingPhoto){try{const {data:urlData,error:urlError}=await client.storage.from("member-files").createSignedUrl(existingPhoto,3600);if(urlError)throw urlError;if(urlData?.signedUrl){const img=document.createElement("img");img.src=urlData.signedUrl;img.alt="প্রোফাইল ছবি";img.style.cssText="width:100%;height:100%;object-fit:cover";photoPreview.replaceChildren(img);if(heroPhoto){const heroImg=img.cloneNode();heroPhoto.replaceChildren(heroImg);}}}catch(err){photoStatus.textContent="আগের ছবি দেখানো যায়নি: "+err.message;}}
 else photoPreview.textContent=(member.full_name||"14").trim().charAt(0).toUpperCase();
 const signatureSection=document.createElement("div");
 signatureSection.className="profile-section";
 signatureSection.innerHTML='<div class="profile-section-title">আমার স্বাক্ষর</div><div id="myMemberSignaturePreview" class="notice">স্বাক্ষর লোড হচ্ছে…</div><label for="myMemberSignatureFile">নিজের স্বাক্ষর আপলোড বা পরিবর্তন (JPG/PNG/WEBP, সর্বোচ্চ ৫ MB)</label><input id="myMemberSignatureFile" type="file" accept="image/jpeg,image/png,image/webp"><div id="myMemberSignatureStatus" class="notice" aria-live="polite"></div>';

 const memberSignaturePreview=signatureSection.querySelector("#myMemberSignaturePreview"),memberSignatureStatus=signatureSection.querySelector("#myMemberSignatureStatus");
 if(p.signature_path){try{const {data:urlData,error:urlError}=await client.storage.from("member-files").createSignedUrl(p.signature_path,3600);if(urlError)throw urlError;const img=document.createElement("img");img.src=urlData.signedUrl;img.alt="আমার স্বাক্ষর";img.style.cssText="max-width:240px;max-height:90px;object-fit:contain;display:block;background:#fff;padding:6px;border:1px solid #dbe7dd;border-radius:6px";memberSignaturePreview.replaceChildren(img);}catch(err){memberSignaturePreview.textContent="আগের স্বাক্ষর দেখানো যায়নি: "+err.message;}}else memberSignaturePreview.textContent="এখনো কোনো স্বাক্ষর আপলোড করা হয়নি।";
 signatureSection.querySelector("#myMemberSignatureFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024){memberSignatureStatus.textContent="JPG, PNG বা WEBP ছবি দিতে হবে; সর্বোচ্চ ৫ MB।";e.target.value="";return;}
  const input=e.target,clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_")||"signature.png";input.disabled=true;memberSignatureStatus.textContent="স্বাক্ষর আপলোড হচ্ছে…";
  try{
   const path=member.id+"/signature/"+Date.now()+"_"+clean;
   const {error:uploadError}=await client.storage.from("member-files").upload(path,file,{upsert:false,contentType:file.type});if(uploadError)throw uploadError;
   const {error:saveError}=await client.rpc("set_my_member_signature",{p_signature_path:path});if(saveError)throw saveError;
   const {data:urlData,error:urlError}=await client.storage.from("member-files").createSignedUrl(path,3600);if(urlError)throw urlError;
   const img=document.createElement("img");img.src=urlData.signedUrl;img.alt="আমার স্বাক্ষর";img.style.cssText="max-width:240px;max-height:90px;object-fit:contain;display:block;background:#fff;padding:6px;border:1px solid #dbe7dd;border-radius:6px";memberSignaturePreview.replaceChildren(img);
   p.signature_path=path;memberSignatureStatus.textContent="স্বাক্ষর নিরাপদে সার্ভারে সংরক্ষিত হয়েছে। PDF-তে এই স্বাক্ষর ব্যবহার হবে।";
  }catch(err){memberSignatureStatus.textContent="স্বাক্ষর সংরক্ষণ হয়নি: "+err.message;}
  finally{input.disabled=false;input.value="";}
 }); photoSection.querySelector("#myProfilePhotoFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024){photoStatus.textContent="JPG, PNG বা WEBP ছবি দিতে হবে; সর্বোচ্চ ৫ MB।";e.target.value="";return;}
  const input=e.target,clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_")||"profile.webp";
  photoStatus.textContent="ছবি আপলোড হচ্ছে…";input.disabled=true;
  try{
   const path=member.id+"/photo/"+Date.now()+"_"+clean;
   const {error:uploadError}=await client.storage.from("member-files").upload(path,file,{upsert:false,contentType:file.type});if(uploadError)throw uploadError;
   const {error:saveError}=await client.rpc("set_my_member_photo",{p_photo_path:path});if(saveError)throw saveError;
   const {data:urlData,error:urlError}=await client.storage.from("member-files").createSignedUrl(path,3600);if(urlError)throw urlError;if(!urlData?.signedUrl)throw new Error("ছবির লিংক তৈরি হয়নি।");
   const img=document.createElement("img");img.src=urlData.signedUrl;img.alt="প্রোফাইল ছবি";img.style.cssText="width:100%;height:100%;object-fit:cover";photoPreview.replaceChildren(img);
   const homeAvatar=document.querySelector("#homeAvatar");if(homeAvatar){const homeImg=img.cloneNode();homeAvatar.replaceChildren(homeImg);}
   photoStatus.textContent="প্রোফাইল ছবি সংরক্ষিত হয়েছে।";p.photo_path=path;
  }catch(err){photoStatus.textContent="ছবি সংরক্ষণ হয়নি: "+err.message;}
  finally{input.disabled=false;input.value="";}
 });
 host.innerHTML='<div class="profile-section-title">ব্যক্তিগত ও যোগাযোগের তথ্য</div><form id="myProfileEditForm" lang="bn"><div class="profile-grid">'+fields.map(([k,l,v,t,req])=>'<div class="profile-field"><label for="mp_'+k+'">'+l+'</label>'+(t==="select"?'<select id="mp_'+k+'" name="'+k+'"><option value="">নির্বাচন করো</option>'+["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(g=>'<option value="'+g+'" '+(v===g?"selected":"")+' >'+g+'</option>').join("")+'</select>':'<input id="mp_'+k+'" name="'+k+'" lang="bn" dir="auto" spellcheck="true" type="'+t+'" value="'+escAttr(v)+'" '+(req?'required':'')+' >')+'</div>').join("")+'</div><div class="profile-section-title" style="margin-top:16px">নমিনি–১ এর তথ্য</div><div class="profile-grid">'+nomineeFields.map(([k,l,v,t])=>'<div class="profile-field"><label for="mp_nominee_'+k+'">'+l+'</label><input id="mp_nominee_'+k+'" name="nominee_'+k+'" type="'+t+'" value="'+escAttr(v)+'" '+(t==="number"?'min="0" max="100" step="0.01"':'')+'></div>').join("")+'</div><div class="profile-section-title" style="margin-top:16px">নমিনি–২ এর তথ্য</div><div class="profile-grid">'+nominee2Fields.map(([k,l,v,t])=>'<div class="profile-field"><label for="mp_nominee2_'+k+'">'+l+'</label><input id="mp_nominee2_'+k+'" name="nominee2_'+k+'" type="'+t+'" value="'+escAttr(v)+'" '+(t==="number"?'min="0" max="100" step="0.01"':'')+'></div>').join("")+'</div><div class="import-actions"><button type="submit" class="btn primary" id="myProfileSubmit">সংশোধনের আবেদন জমা দাও</button></div><div class="notice" id="myProfileStatus" aria-live="polite"></div></form>';
 const profileHero=document.createElement("div");
 profileHero.className="profile-section";
 profileHero.style.cssText="display:flex;align-items:center;gap:16px;margin-bottom:14px";
 profileHero.innerHTML='<div id="myProfileHeroPhoto" style="width:88px;height:88px;flex:0 0 88px;border-radius:50%;overflow:hidden;background:#eaf6ed;border:2px solid #cfe3d4;display:grid;place-items:center;font-size:30px;font-weight:800;color:#08783b">ছবি</div><div style="min-width:0"><div class="profile-section-title">আমার পরিচয়</div><h2 style="margin:5px 0;font-size:20px">'+esc(member.full_name||"নাম পাওয়া যায়নি")+'</h2><div class="profile-hint">সদস্য নম্বর: '+esc(member.member_id||member.legacy_id||"—")+'</div></div>';
 host.prepend(profileHero);
 const heroPhoto=profileHero.querySelector("#myProfileHeroPhoto");
 if(existingPhoto){try{const {data:heroUrl,error:heroErr}=await client.storage.from("member-files").createSignedUrl(existingPhoto,3600);if(heroErr)throw heroErr;const heroImg=document.createElement("img");heroImg.src=heroUrl.signedUrl;heroImg.alt="নিজের ছবি";heroImg.style.cssText="width:100%;height:100%;object-fit:cover";heroPhoto.replaceChildren(heroImg);}catch(e){heroPhoto.textContent=(member.full_name||"14").trim().charAt(0).toUpperCase();}}
 else heroPhoto.textContent=(member.full_name||"14").trim().charAt(0).toUpperCase();
 const attachmentsHeading=document.createElement("div");
 attachmentsHeading.className="profile-section";
 attachmentsHeading.innerHTML='<div class="profile-section-title">ছবি, স্বাক্ষর ও সদস্য ফরম</div><p class="profile-hint">ব্যক্তিগত তথ্য ও নমিনির তথ্যের পর প্রয়োজনীয় ফাইলগুলো এখানে আপলোড বা পরিবর্তন করো।</p>';
 host.append(attachmentsHeading,signatureSection,photoSection);
 const membershipFormSection=document.createElement("div");
 membershipFormSection.className="profile-section";
 membershipFormSection.innerHTML='<div class="profile-section-title">সদস্য ফরম আপলোড</div><div id="myMembershipFormState" class="notice">আগের ফরম যাচাই হচ্ছে…</div><label for="myMembershipFormFile">সদস্য ফরম (PDF/JPG/PNG/WEBP, সর্বোচ্চ ৫ MB)</label><input id="myMembershipFormFile" type="file" accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"><div id="myMembershipFormStatus" class="notice" aria-live="polite"></div>';
 host.append(membershipFormSection);
 const formState=membershipFormSection.querySelector("#myMembershipFormState"),formStatus=membershipFormSection.querySelector("#myMembershipFormStatus");
 if(p.membership_form_path){try{const {data:formUrl,error:formUrlError}=await client.storage.from("member-files").createSignedUrl(p.membership_form_path,3600);if(formUrlError)throw formUrlError;formState.innerHTML='<a href="'+esc(formUrl.signedUrl)+'" target="_blank" rel="noopener">আগের সদস্য ফরম দেখুন</a>';}catch(e){formState.textContent="আগের সদস্য ফরমের লিংক পাওয়া যায়নি: "+e.message;}}else formState.textContent="এখনো কোনো সদস্য ফরম আপলোড করা হয়নি।";
 membershipFormSection.querySelector("#myMembershipFormFile").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  const validType=/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type);
  if(!validType||file.size>5*1024*1024){formStatus.textContent="PDF, JPG, PNG বা WEBP ফাইল দিতে হবে; সর্বোচ্চ ৫ MB।";e.target.value="";return;}
  const input=e.target,clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_")||"member-form.pdf";input.disabled=true;formStatus.textContent="সদস্য ফরম আপলোড হচ্ছে…";
  try{
   const path=member.id+"/membership-form/"+Date.now()+"_"+clean;
   const {error:uploadError}=await client.storage.from("member-files").upload(path,file,{upsert:false,contentType:file.type});if(uploadError)throw uploadError;
   const {error:saveError}=await client.rpc("set_my_member_form",{p_form_path:path});if(saveError)throw saveError;
   const {data:urlData,error:urlError}=await client.storage.from("member-files").createSignedUrl(path,3600);if(urlError)throw urlError;
   p.membership_form_path=path;formState.innerHTML='<a href="'+esc(urlData.signedUrl)+'" target="_blank" rel="noopener">সদস্য ফরম দেখুন</a>';formStatus.textContent="সদস্য ফরম নিরাপদে সংরক্ষিত হয়েছে।";
  }catch(err){formStatus.textContent="সদস্য ফরম সংরক্ষণ হয়নি: "+err.message;}
  finally{input.disabled=false;input.value="";}
 });
 pdfButton.style.margin="12px 0 0";host.append(pdfButton);
 if(["president","general_secretary","treasurer"].includes(role)){officerSignatureHost.className="profile-section";officerSignatureHost.innerHTML='<div class="profile-section-title">পরিচালনা পরিষদের নিজস্ব স্বাক্ষর</div>';host.append(officerSignatureHost);try{await renderOfficerSignatureWorkspace(officerSignatureHost,ctx,true);}catch(e){console.warn("Self-service officer signature panel unavailable:",e.message);}}

 const formNotice=document.createElement("div");formNotice.className="electronic-form-notice";formNotice.innerHTML="<strong>ইলেকট্রনিক ফরম সংক্রান্ত নোটিস:</strong> এই ফরমে দেওয়া তথ্য সংশোধনের আবেদন হিসেবে জমা হবে। কোষাধ্যক্ষ যাচাই করে অনুমোদন করলে তবেই মূল সদস্যতথ্য হালনাগাদ হবে।";
 target.querySelector("#myProfileWorkspace").append(formNotice);
 async function loadHistory(){
  try{
   const {data,error}=await client.from("association_records").select("id,title,status,created_at,data").eq("module_key","profile_requests").order("created_at",{ascending:false}).limit(20);
   if(error)throw error;
   history.innerHTML=(data||[]).length?(data||[]).map(r=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(r.title||"প্রোফাইল সংশোধন")+'</b><small>'+esc(new Date(r.created_at).toLocaleString("bn-BD"))+' · '+esc(({pending:"অপেক্ষমাণ",approved:"অনুমোদিত",rejected:"প্রত্যাখ্যাত"}[r.status]||r.status))+'</small>'+(r.data?.review_note?'<small>মন্তব্য: '+esc(r.data.review_note)+'</small>':'')+'</span></div>').join(""):'<div class="module-empty">এখনো কোনো আবেদন জমা দেওয়া হয়নি।</div>';
  }catch(e){history.textContent="আবেদনের তালিকা লোড হয়নি: "+e.message;}
 }
 await loadHistory();

 host.querySelector("#myProfileEditForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget,btn=form.querySelector('[type="submit"]'),status=form.querySelector("#myProfileStatus");
  const val=k=>String(new FormData(form).get(k)||"").trim();
  if(!val("full_name")){status.textContent="সদস্যের নাম লিখতে হবে।";return;}
  const pct1=val("nominee_share_percent"),pct2=val("nominee2_share_percent");
  const validPct=x=>x===""||(Number.isFinite(Number(x))&&Number(x)>=0&&Number(x)<=100);
  if(!validPct(pct1)||!validPct(pct2)){status.textContent="প্রত্যেক নমিনির প্রাপ্য অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে।";return;}
  if((pct1===""?0:Number(pct1))+(pct2===""?0:Number(pct2))>100){status.textContent="দুই নমিনির মোট প্রাপ্য অংশ ১০০%-এর বেশি হতে পারবে না।";return;}
  const next={
   full_name:val("full_name"),father_name:val("father_name"),mother_name:val("mother_name"),email:val("email").toLowerCase(),
   date_of_birth:val("date_of_birth"),blood_group:val("blood_group"),occupation:val("occupation"),nid_number:val("nid_number"),
   phone:val("phone"),address:val("address"),notes:val("notes"),
   nominee:{name:val("nominee_name"),relationship:val("nominee_relationship"),nid_number:val("nominee_nid_number"),phone:val("nominee_phone"),address:val("nominee_address"),share_percent:pct1===""?"":Number(pct1)},
   nominee2:{name:val("nominee2_name"),relationship:val("nominee2_relationship"),nid_number:val("nominee2_nid_number"),phone:val("nominee2_phone"),address:val("nominee2_address"),share_percent:pct2===""?"":Number(pct2)}
  };
  const old={
   full_name:member.full_name||"",father_name:member.father_name||"",mother_name:member.mother_name||"",email:user.email||"",
   date_of_birth:p.date_of_birth||"",blood_group:p.blood_group||p.bloodGroup||"",occupation:p.occupation||"",nid_number:p.nid_number||"",
   phone:member.phone||"",address:member.address||"",notes:p.notes||"",
   nominee:p.nominee&&typeof p.nominee==="object"?p.nominee:{},
   nominee2:p.nominee2&&typeof p.nominee2==="object"?p.nominee2:p.nominee_2&&typeof p.nominee_2==="object"?p.nominee_2:{}
  };
  const labels={full_name:"পূর্ণ নাম",father_name:"পিতার নাম",mother_name:"মাতার নাম",email:"লগইন ইমেইল",date_of_birth:"জন্মতারিখ",blood_group:"রক্তের গ্রুপ",occupation:"পেশা",nid_number:"NID নম্বর",phone:"মোবাইল",address:"ঠিকানা",notes:"মন্তব্য"};
  const requests=[];
  for(const key of Object.keys(labels)){
   const before=String(old[key]??"").trim(),after=String(next[key]??"").trim();
   if(before!==after)requests.push({field_key:key,field_label:labels[key],old_value:before,new_value:after});
  }
  for(const group of ["nominee","nominee2"]){
   const groupLabel=group==="nominee"?"নমিনি–১":"নমিনি–২";
   const fieldLabels={name:"নাম",relationship:"সম্পর্ক",nid_number:"NID নম্বর",phone:"মোবাইল",address:"ঠিকানা",share_percent:"প্রাপ্য অংশ"};
   for(const key of Object.keys(fieldLabels)){
    const before=String(old[group]?.[key]??"").trim(),after=String(next[group]?.[key]??"").trim();
    if(before!==after)requests.push({field_key:group+"."+key,field_label:groupLabel+" · "+fieldLabels[key],old_value:before,new_value:after});
   }
  }
  if(!requests.length){status.textContent="কোনো তথ্য পরিবর্তন করা হয়নি।";return;}
  btn.disabled=true;btn.textContent="জমা হচ্ছে…";status.textContent="";
  try{
   const rows=requests.map(change=>({module_key:"profile_requests",member_id:member.id,title:"প্রোফাইল সংশোধন — "+change.field_label,record_date:new Date().toISOString().slice(0,10),data:change}));
   const {error}=await client.from("association_records").insert(rows);
   if(error)throw error;
   status.textContent=requests.length+"টি পরিবর্তিত তথ্য আলাদা আবেদন হিসেবে কোষাধ্যক্ষের কাছে জমা হয়েছে। শুধু অনুমোদিত তথ্যই প্রোফাইলে যুক্ত হবে।";
   await loadHistory();
  }catch(err){status.textContent="আবেদন জমা হয়নি: "+err.message;}
  finally{btn.disabled=false;btn.textContent="সংশোধনের আবেদন জমা দাও";}
 });
}
async function renderProfileRequestsWorkspace(target,ctx){
 if(String(ctx?.role||"member").toLowerCase()!=="treasurer"){target.innerHTML='<div class="notice">এই তালিকা শুধু কোষাধ্যক্ষ দেখতে পারবেন।</div>';return;}
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">PROFILE REQUESTS</div><div class="title">প্রোফাইল সংশোধনের আবেদন</div></div><button type="button" class="btn soft" id="profileRequestsBack">← ফিরে যাও</button></div><div id="profileRequestList" class="member-list">আবেদন লোড হচ্ছে…</div></section>';
 target.querySelector("#profileRequestsBack").addEventListener("click",()=>window.exitFeature?.());
 const list=target.querySelector("#profileRequestList");
 const labels={full_name:"পূর্ণ নাম",father_name:"পিতার নাম",mother_name:"মাতার নাম",email:"লগইন ইমেইল",date_of_birth:"জন্মতারিখ",blood_group:"রক্তের গ্রুপ",occupation:"পেশা",nid_number:"NID নম্বর",phone:"মোবাইল",address:"ঠিকানা",position:"পদবি",notes:"মন্তব্য"};
 async function load(){
  list.textContent="আবেদন লোড হচ্ছে…";
  try{
   const [reqRes,memRes]=await Promise.all([
    client.from("association_records").select("id,title,member_id,record_date,status,data,created_at").eq("module_key","profile_requests").order("created_at",{ascending:false}).limit(200),
    client.from("members").select("id,member_id,legacy_id,full_name,father_name,mother_name,phone,address,legacy_payload")
   ]);
   if(reqRes.error)throw reqRes.error;if(memRes.error)throw memRes.error;
   const members=new Map((memRes.data||[]).map(m=>[m.id,m]));
   const rows=reqRes.data||[];
   if(!rows.length){list.innerHTML='<div class="module-empty">এখনো কোনো প্রোফাইল সংশোধনের আবেদন নেই।</div>';return;}
   list.innerHTML=rows.map(r=>{
    const m=members.get(r.member_id)||{},d=r.data||{};let oldRaw=m.legacy_payload||{};
    let old={};try{if(typeof oldRaw==="string")oldRaw=JSON.parse(oldRaw);old=oldRaw.profile||oldRaw;}catch{old={};}
    const oldValues={full_name:m.full_name,father_name:m.father_name,mother_name:m.mother_name,email:(old.profile||old).email,date_of_birth:old.date_of_birth,blood_group:old.blood_group||old.bloodGroup,occupation:old.occupation,nid_number:old.nid_number,phone:m.phone,address:m.address,position:old.position,notes:old.notes};
    const isFieldRequest=!!d.field_key;
    const changes=Object.keys(labels).filter(k=>String(oldValues[k]??"")!==String(d[k]??""));
    const diff=isFieldRequest?'<div class="member-item" style="align-items:flex-start"><span style="flex:1"><b>'+esc(d.field_label||d.field_key)+'</b><small>আগে: '+esc(d.old_value??"—")+'</small><small>প্রস্তাবিত: '+esc(d.new_value??"—")+'</small></span></div>':changes.map(k=>'<div class="member-item" style="align-items:flex-start"><span style="flex:1"><b>'+labels[k]+'</b><small>আগে: '+esc(oldValues[k]||"—")+'</small><small>প্রস্তাবিত: '+esc(d[k]||"—")+'</small></span></div>').join("");
    const nominee=d.nominee||{},oldNominee=old.nominee||{};
    const nomineeDiff=[["নমিনির নাম","name"],["সম্পর্ক","relationship"],["NID নম্বর","nid_number"],["মোবাইল","phone"],["ঠিকানা","address"],["প্রাপ্য অংশ","share_percent"]].filter(([l,k])=>String(oldNominee[k]??"")!==String(nominee[k]??"")).map(([l,k])=>'<div class="member-item"><span style="flex:1"><b>নমিনি–১ · '+l+'</b><small>আগে: '+esc(oldNominee[k]??"—")+'</small><small>প্রস্তাবিত: '+esc(nominee[k]??"—")+(k==="share_percent"&&nominee[k]!==""?"%":"")+'</small></span></div>').join("");
    const nominee2=d.nominee2||{},oldNominee2=old.nominee2||old.nominee_2||old.second_nominee||{};
    const nominee2Diff=[["নমিনির নাম","name"],["সম্পর্ক","relationship"],["NID নম্বর","nid_number"],["মোবাইল","phone"],["ঠিকানা","address"],["প্রাপ্য অংশ","share_percent"]].filter(([l,k])=>String(oldNominee2[k]??"")!==String(nominee2[k]??"")).map(([l,k])=>'<div class="member-item"><span style="flex:1"><b>নমিনি–২ · '+l+'</b><small>আগে: '+esc(oldNominee2[k]??"—")+'</small><small>প্রস্তাবিত: '+esc(nominee2[k]??"—")+(k==="share_percent"&&nominee2[k]!==""?"%":"")+'</small></span></div>').join("");
    const status=({pending:"অপেক্ষমাণ",approved:"অনুমোদিত",rejected:"প্রত্যাখ্যাত"}[r.status]||r.status);
    return '<article class="profile-section"><div class="profile-section-title">'+esc(m.full_name||"সদস্যের নাম পাওয়া যায়নি")+' · '+esc(m.member_id||m.legacy_id||"আইডি নেই")+'</div><div class="notice">'+esc(r.record_date||"")+' · '+esc(status)+'</div>'+(isFieldRequest?diff:(changes.length?diff:'<div class="module-empty">সাধারণ তথ্যের পরিবর্তন নেই।</div>')) +nomineeDiff+nominee2Diff+(r.status==="pending"?'<div class="profile-field" style="margin-top:10px"><label for="pr_note_'+r.id+'">কোষাধ্যক্ষের মন্তব্য (ঐচ্ছিক)</label><input id="pr_note_'+r.id+'" type="text" placeholder="মন্তব্য"></div><div class="import-actions"><button type="button" class="btn primary" data-approve-profile="'+r.id+'">অনুমোদন</button><button type="button" class="btn soft" data-reject-profile="'+r.id+'">প্রত্যাখ্যান</button></div>':'')+(d.review_note?'<div class="notice">মন্তব্য: '+esc(d.review_note)+'</div>':'')+'</article>';
   }).join("");
   list.querySelectorAll("[data-approve-profile],[data-reject-profile]").forEach(btn=>btn.addEventListener("click",async()=>{
    const id=btn.dataset.approveProfile||btn.dataset.rejectProfile,decision=btn.dataset.approveProfile?"approved":"rejected";
    const note=target.querySelector("#pr_note_"+id)?.value.trim()||"";
    btn.disabled=true;const oldText=btn.textContent;btn.textContent="সংরক্ষণ হচ্ছে…";
    const article=btn.closest("article"),feedback=document.createElement("div");feedback.className="notice";feedback.setAttribute("role","status");feedback.textContent="সিদ্ধান্ত সংরক্ষণ হচ্ছে…";article.append(feedback);
    try{const {error}=await client.rpc("decide_member_profile_request",{p_request_id:id,p_decision:decision,p_status_note:note});if(error)throw error;feedback.textContent="সিদ্ধান্ত সংরক্ষিত হয়েছে।";await load();}
    catch(e){feedback.textContent="অনুমোদন হয়নি: "+(e?.message||"অজানা সমস্যা");btn.disabled=false;btn.textContent=oldText;}
   }));
  }catch(e){list.textContent="আবেদন লোড হয়নি: "+e.message;}
 }
 await load();
}


async function renderOfficerSignatureWorkspace(target,ctx,embedded=false){
 const client=window.FourteenBackend.client;
 const currentRole=String(ctx?.role||"").toLowerCase();
 const allRoles={president:"সভাপতি",general_secretary:"সাধারণ সম্পাদক",treasurer:"কোষাধ্যক্ষ"};
 if(embedded&&!allRoles[currentRole]){target.replaceChildren();return;}
 if(!embedded&&currentRole!=="treasurer"){target.innerHTML='<div class="notice">এই অংশটি আর আলাদা মেনুতে নেই। নিজের প্রোফাইল থেকে স্বাক্ষর আপলোড করো।</div>';return;}
 const roles=embedded?{[currentRole]:allRoles[currentRole]}:allRoles;
 if(embedded){target.innerHTML='<div class="profile-section"><div class="profile-section-title">আমার পদভিত্তিক স্বাক্ষর</div><div id="officerSignPanel">লোড হচ্ছে…</div></div>';}
 else{target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">OFFICIAL SIGNATURE</div><div class="title">আমার পদভিত্তিক স্বাক্ষর</div></div><button type="button" class="btn soft" id="officerSignBack">← ফিরে যাও</button></div><div id="officerSignPanel" class="profile-section">লোড হচ্ছে…</div></section>';target.querySelector("#officerSignBack").addEventListener("click",()=>window.exitFeature?.());}
 const panel=target.querySelector("#officerSignPanel");
 panel.innerHTML=(embedded?'':'<label for="officerSignatureRole">কর্মকর্তার পদবি</label>')+'<select id="officerSignatureRole" '+(embedded?'disabled':'')+'>'+Object.entries(roles).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join("")+'</select><div id="officerSignatureCurrent" class="notice">স্বাক্ষর লোড হচ্ছে…</div><form id="officerSignatureForm"><label for="officerSignatureFile">স্বাক্ষরের ছবি (JPG/PNG/WEBP, সর্বোচ্চ ৫ MB)</label><input id="officerSignatureFile" type="file" accept="image/jpeg,image/png,image/webp" required><div class="import-actions"><button type="submit" class="btn primary">স্বাক্ষর সংরক্ষণ</button></div><div id="officerSignatureStatus" class="notice" aria-live="polite"></div></form>';
 const select=panel.querySelector("#officerSignatureRole"),current=panel.querySelector("#officerSignatureCurrent"),form=panel.querySelector("#officerSignatureForm"),status=panel.querySelector("#officerSignatureStatus");
 async function loadCurrent(){
  current.textContent="স্বাক্ষর লোড হচ্ছে…";
  const {data,error}=await client.from("association_officer_signatures").select("storage_path,updated_at").eq("officer_role",select.value).maybeSingle();
  if(error){current.textContent="স্বাক্ষর লোড হয়নি: "+error.message;return;}
  if(!data?.storage_path){current.textContent="এখনো স্বাক্ষর আপলোড করা হয়নি।";return;}
  const {data:url,error:urlError}=await client.storage.from("association-signatures").createSignedUrl(data.storage_path,1800);
  if(urlError){current.textContent="স্বাক্ষর দেখানো যাচ্ছে না: "+urlError.message;return;}
  current.innerHTML='<b>'+roles[select.value]+'</b><img src="'+esc(url.signedUrl)+'" alt="সংরক্ষিত স্বাক্ষর" style="max-width:220px;max-height:80px;object-fit:contain;display:block;margin:8px 0"><small>সর্বশেষ হালনাগাদ: '+esc(data.updated_at||"")+'</small>';
 }
 select.addEventListener("change",loadCurrent);
 form.addEventListener("submit",async e=>{
  e.preventDefault();const btn=form.querySelector('[type="submit"]'),file=panel.querySelector("#officerSignatureFile").files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024){status.textContent="JPG, PNG বা WEBP ছবি দিতে হবে; সর্বোচ্চ ৫ MB।";return;}
  btn.disabled=true;status.textContent="স্বাক্ষর আপলোড হচ্ছে…";
  try{
   const {data:{user},error:authError}=await client.auth.getUser();if(authError)throw authError;
   const role=select.value,clean=file.name.replace(/[^a-zA-Z0-9._-]/g,"_")||"signature.png",path=user.id+"/"+role+"/"+Date.now()+"_"+clean;
   const {error:uploadError}=await client.storage.from("association-signatures").upload(path,file,{upsert:false,contentType:file.type});if(uploadError)throw uploadError;
   const {error:saveError}=await client.rpc("set_my_officer_signature",{p_officer_role:role,p_storage_path:path});if(saveError)throw saveError;
   status.textContent=roles[role]+"-এর স্বাক্ষর সংরক্ষিত হয়েছে।";form.reset();await loadCurrent();
  }catch(err){status.textContent="স্বাক্ষর সংরক্ষণ হয়নি: "+err.message;}finally{btn.disabled=false;}
 });
 await loadCurrent();
}
async function renderAssociationSettingsWorkspace(target,ctx){
 const client=window.FourteenBackend.client,isTreasurer=String(ctx?.role||"member").toLowerCase()==="treasurer";
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">ASSOCIATION PROFILE</div><div class="title">অ্যাসোসিয়েশনের পরিচিতি</div></div><button type="button" class="btn soft" id="assocSettingsBack">← ফিরে যাও</button></div><div id="assocSettingsPanel" class="profile-section">লোড হচ্ছে…</div></section>';
 target.querySelector("#assocSettingsBack").addEventListener("click",()=>window.exitFeature?.());
 const panel=target.querySelector("#assocSettingsPanel");
 try{
  const {data,error}=await client.from("association_profile_settings").select("association_name,association_address").eq("id",true).maybeSingle();
  if(error)throw error;
  const name=data?.association_name||"FOURTEEN ASSOCIATION",address=data?.association_address||"";
  if(!isTreasurer){panel.innerHTML='<div class="profile-view-item"><small>সংগঠনের নাম</small><b>'+esc(name)+'</b></div><div class="profile-view-item"><small>সংগঠনের ঠিকানা</small><b>'+esc(address||"ঠিকানা যোগ করা হয়নি")+'</b></div>';return;}
  panel.innerHTML='<form id="assocSettingsForm"><label for="assocName">সংগঠনের নাম</label><input id="assocName" maxlength="160" required value="'+esc(name)+'"><label for="assocAddress">সংগঠনের পূর্ণ ঠিকানা</label><textarea id="assocAddress" rows="3" maxlength="500" style="width:100%;padding:12px;border:1px solid #d5e2d8;border-radius:12px;font:inherit">'+esc(address)+'</textarea><div class="import-actions"><button type="submit" class="btn primary">সংরক্ষণ</button></div><div id="assocSettingsStatus" class="notice" aria-live="polite"></div></form>';
  panel.querySelector("#assocSettingsForm").addEventListener("submit",async e=>{
   e.preventDefault();const btn=e.currentTarget.querySelector('[type="submit"]'),status=panel.querySelector("#assocSettingsStatus");btn.disabled=true;
   try{const {data:{user}}=await client.auth.getUser();const {error:saveError}=await client.from("association_profile_settings").upsert({id:true,association_name:panel.querySelector("#assocName").value.trim(),association_address:panel.querySelector("#assocAddress").value.trim(),updated_by:user?.id,updated_at:new Date().toISOString()},{onConflict:"id"});if(saveError)throw saveError;status.textContent="সংগঠনের নাম ও ঠিকানা সংরক্ষিত হয়েছে।";}
   catch(err){status.textContent="সংরক্ষণ হয়নি: "+err.message;}finally{btn.disabled=false;}
  });
 }catch(e){panel.textContent="সেটিংস লোড হয়নি: "+e.message;}
}

const isReadonlyOfficerRole = role => ["president","general_secretary","advisor"].includes(String(role||"").toLowerCase());
async function renderAssociationSummaryWorkspace(target){
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="title">সংগঠনের সারসংক্ষেপ</div><div id="summaryStats" class="detail-grid">লোড হচ্ছে…</div></section>';
 const host=target.querySelector("#summaryStats");
 try{const {data,error}=await client.rpc("get_association_public_summary");if(error)throw error;
 const rows=[["মোট সক্রিয় সদস্য",Number(data.member_count||0).toLocaleString("bn-BD")+" জন"],["মোট জমা",money(data.total_deposits)],["মোট অগ্রিম",money(data.total_advance)],["চাঁদার বকেয়া",money(data.total_arrears)],["মোট আয়",money(data.income)],["মোট ব্যয়",money(data.expense)]];
 host.innerHTML=rows.map(([k,v])=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("");
 }catch(e){host.textContent="সারসংক্ষেপ লোড হয়নি: "+e.message;}
}
async function renderOfficerAccessWorkspace(target,ctx){
 if(String(ctx?.role||"").toLowerCase()!=="treasurer"){target.textContent="শুধু কোষাধ্যক্ষ এই অংশ দেখতে পারবেন।";return;}
 const client=window.FourteenBackend.client;
 const roleNames={president:"সভাপতি",general_secretary:"সাধারণ সম্পাদক",treasurer:"কোষাধ্যক্ষ",advisor:"উপদেষ্টা"};
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">EXECUTIVE COMMITTEE</div><div class="title">দায়িত্বশীল অ্যাকাউন্ট</div></div><button type="button" class="btn soft" id="officerAccessBack">← ফিরে যাও</button></div><p class="sub">সদস্যের প্রোফাইলে ইমেইল ও পরিচালনা পরিষদের পদবি নির্ধারণ করলে এখানে স্বয়ংক্রিয়ভাবে নাম দেখা যাবে।</p><div id="roleRows" class="member-list">লোড হচ্ছে…</div><div id="roleStatus" class="notice"></div></section>';
 target.querySelector("#officerAccessBack").addEventListener("click",()=>window.exitFeature?.());
 const rows=target.querySelector("#roleRows"),status=target.querySelector("#roleStatus");
 try{
  const [{data,error},{data:memberRows,error:memberError}]=await Promise.all([
   client.rpc("get_association_user_directory"),
   client.from("members").select("full_name,legacy_payload")
  ]);
  if(error)throw error;if(memberError)throw memberError;
  const nameByEmail=new Map((memberRows||[]).map(m=>{
   let raw=m.legacy_payload||{};if(typeof raw==="string"){try{raw=JSON.parse(raw)}catch{raw={}}}
   const p=raw.profile&&typeof raw.profile==="object"?raw.profile:raw;
   return [String(p.email||"").trim().toLowerCase(),m.full_name||""];
  }).filter(([email])=>email));
  const officers=(data||[]).filter(u=>Object.prototype.hasOwnProperty.call(roleNames,String(u.role||"").toLowerCase()))
   .map(u=>({...u,display_name:u.full_name||nameByEmail.get(String(u.email||"").trim().toLowerCase())||"নাম সেট করা হয়নি"}))
   .sort((a,b)=>Object.keys(roleNames).indexOf(String(a.role).toLowerCase())-Object.keys(roleNames).indexOf(String(b.role).toLowerCase())||String(a.display_name||"").localeCompare(String(b.display_name||""),"bn"));
  rows.innerHTML=officers.length?officers.map(u=>'<div class="member-item"><span style="flex:1;min-width:0"><b>'+esc(u.display_name)+'</b><small>'+esc(roleNames[String(u.role).toLowerCase()])+'</small><small>'+esc(u.email||"")+'</small></span><span class="tag">পরিচালনা পরিষদ</span></div>').join(""):'<div class="module-empty">এখনো কোনো পরিচালনা পরিষদের অ্যাকাউন্ট নির্ধারণ করা হয়নি। সদস্যের প্রোফাইলে ইমেইল ও পদবি সেট করো।</div>';
  status.textContent="মোট "+officers.length.toLocaleString("bn-BD")+" জন দায়িত্বশীল অ্যাকাউন্ট। সাধারণ সদস্যদের এখানে দেখানো হয় না।";
 }catch(e){rows.textContent="তালিকা লোড হয়নি: "+e.message;status.textContent="দায়িত্বশীল অ্যাকাউন্টের তালিকা পাওয়া যায়নি।";}
}

async function renderTransactionHistoryWorkspace(target,ctx){
 const client=window.FourteenBackend.client;
 const role=String(ctx?.role||"member").toLowerCase(),canEdit=role==="treasurer";
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div><div class="eyebrow">TRANSACTION HISTORY</div><div class="title">লেনদেনের ইতিহাস</div></div><button class="btn soft" id="txHistoryBack" type="button">← ফিরে যাও</button></div><p class="sub">সকল সদস্যের জমার লেনদেনের তালিকা।'+(canEdit?' প্রতিটি জমা সংশোধন বা বাতিল করতে পারবে।':'')+'</p><div id="txHistoryRows" class="member-list">লেনদেন লোড হচ্ছে…</div><div id="txHistoryEditor"></div></section>';
 target.querySelector("#txHistoryBack").addEventListener("click",()=>window.exitFeature?.());
 const rowsHost=target.querySelector("#txHistoryRows"),editor=target.querySelector("#txHistoryEditor");
 async function load(){
  rowsHost.textContent="লেনদেন লোড হচ্ছে…";editor.innerHTML="";
  try{
   const [p,m]=await Promise.all([
    client.from("association_payments").select("id,member_id,amount,paid_on,payment_method,reference,notes,advance_amount,reversed_at,reversal_note,created_at").order("paid_on",{ascending:false}).order("created_at",{ascending:false}).limit(1000),
    client.from("members").select("id,full_name,member_id,legacy_id")
   ]);
   if(p.error)throw p.error;if(m.error)throw m.error;
   const members=new Map((m.data||[]).map(x=>[x.id,x])),payments=p.data||[];
   rowsHost.innerHTML=payments.length?payments.map(x=>{
    const mem=members.get(x.member_id)||{},name=esc(mem.full_name||"নাম পাওয়া যায়নি"),number=esc(mem.member_id||mem.legacy_id||"—");
    const status=x.reversed_at?'<small>বাতিল: '+esc(x.reversal_note||"কারণ উল্লেখ নেই")+'</small>':'';
    const actions=canEdit?(x.reversed_at?'<strong>বাতিল</strong>':'<button type="button" class="btn soft" data-tx-edit="'+x.id+'">সংশোধন</button><button type="button" class="btn soft" data-tx-reverse="'+x.id+'">বাতিল</button>'):'';
    return '<div class="member-item" style="align-items:center"><span style="flex:1;min-width:0"><b>'+name+' · সদস্য '+number+'</b><small>'+esc(x.paid_on)+' · '+esc(x.payment_method||"")+' · রেফারেন্স: '+esc(x.reference||"—")+'</small>'+(x.notes?'<small>'+esc(x.notes)+'</small>':'')+status+'</span><strong>'+money(x.amount)+'</strong>'+actions+'</div>';
   }).join(""):'<div class="module-empty">এখনো কোনো সদস্য জমা এন্ট্রি নেই।</div>';
   if(canEdit){
    rowsHost.querySelectorAll("[data-tx-edit]").forEach(b=>b.addEventListener("click",()=>edit(payments.find(x=>x.id===b.dataset.txEdit),members)));
    rowsHost.querySelectorAll("[data-tx-reverse]").forEach(b=>b.addEventListener("click",async()=>{
     const pmt=payments.find(x=>x.id===b.dataset.txReverse);if(!pmt)return;
     const reason=prompt("এই জমা বাতিলের কারণ লিখো (কমপক্ষে ৫ অক্ষর):");if(!reason||reason.trim().length<5)return;
     b.disabled=true;try{const {error}=await client.rpc("reverse_association_payment",{p_id:pmt.id,p_reason:reason.trim()});if(error)throw error;await load();}catch(e){alert("লেনদেন বাতিল হয়নি: "+e.message);b.disabled=false;}
    }));
   }
   function edit(pmt,memberMap){
    editor.innerHTML='<div class="profile-section"><div class="profile-section-title">জমার লেনদেন সংশোধন</div><form id="txHistoryEditForm"><label>সদস্য</label><select name="member_id" required>'+[...(memberMap.values())].sort((a,b)=>String(a.member_id||a.legacy_id||"").localeCompare(String(b.member_id||b.legacy_id||""),undefined,{numeric:true})).map(x=>'<option value="'+x.id+'" '+(x.id===pmt.member_id?'selected':'')+'>'+esc(x.member_id||x.legacy_id||"—")+' · '+esc(x.full_name||"")+'</option>').join("")+'</select><label>পরিমাণ (টাকা)</label><input name="amount" type="number" min="0.01" step="0.01" required value="'+Number(pmt.amount)+'"><label>তারিখ</label><input name="paid_on" type="date" required value="'+esc(pmt.paid_on)+'"><label>মাধ্যম</label><select name="method"><option '+(pmt.payment_method==="নগদ"?"selected":"")+'>নগদ</option><option '+(pmt.payment_method==="বিকাশ"?"selected":"")+'>বিকাশ</option><option '+(pmt.payment_method==="ব্যাংক"?"selected":"")+'>ব্যাংক</option></select><label>রেফারেন্স</label><input name="reference" value="'+esc(pmt.reference||"")+'"><label>মন্তব্য</label><textarea name="notes" rows="2">'+esc(pmt.notes||"")+'</textarea><div class="import-actions"><button type="button" class="btn soft" id="txEditCancel">ফিরে যাও</button><button type="submit" class="btn primary">সংশোধন সংরক্ষণ</button></div><div class="notice" id="txEditStatus"></div></form></div>';
    editor.querySelector("#txEditCancel").addEventListener("click",()=>editor.innerHTML="");
    editor.querySelector("form").addEventListener("submit",async e=>{
     e.preventDefault();const form=e.currentTarget,button=form.querySelector('[type="submit"]'),status=editor.querySelector("#txEditStatus"),v=new FormData(form);button.disabled=true;
     try{const {error}=await client.rpc("update_association_payment",{p_payment_id:pmt.id,p_member_id:String(v.get("member_id")),p_amount:Number(v.get("amount")),p_payment_method:String(v.get("method")),p_paid_on:String(v.get("paid_on")),p_reference:String(v.get("reference")||"").trim(),p_notes:String(v.get("notes")||"").trim()});if(error)throw error;status.textContent="জমা সংশোধিত হয়েছে; FIFO সমন্বয় পুনরায় হিসাব করা হয়েছে।";await load();}
     catch(err){status.textContent="সংশোধন হয়নি: "+err.message;button.disabled=false;}
    });
   }
  }catch(e){rowsHost.textContent="লেনদেনের ইতিহাস লোড হয়নি: "+e.message;}
 }
 await load();
}

async function renderOfficerReadOnlyRecords(target,ctx,title){
 const client=window.FourteenBackend.client;
 target.innerHTML='<section class="card module-panel"><div class="module-head"><div class="title">'+esc(title)+'</div><button class="btn soft" id="officerBack">← ফিরে যাও</button></div><div id="officerRows" class="member-list">তথ্য লোড হচ্ছে…</div></section>';
 target.querySelector("#officerBack").addEventListener("click",()=>window.exitFeature?.());
 const host=target.querySelector("#officerRows");
 try{
  if(title==="জমা এন্ট্রি"){
   const [p,m]=await Promise.all([client.from("association_payments").select("member_id,amount,payment_method,paid_on,reference").order("paid_on",{ascending:false}).limit(200),client.from("members").select("id,full_name,member_id,legacy_id")]);
   if(p.error)throw p.error;if(m.error)throw m.error;const byId=new Map((m.data||[]).map(x=>[x.id,x]));
   host.innerHTML=(p.data||[]).map(x=>{const a=byId.get(x.member_id)||{};return '<div class="member-item"><span><b>'+esc(a.full_name||"সদস্য")+' · '+esc(a.member_id||a.legacy_id||"")+'</b><small>'+esc(x.paid_on)+' · '+esc(x.payment_method)+' · '+esc(x.reference||"")+'</small></span><strong>'+money(x.amount)+'</strong></div>';}).join("")||"কোনো জমা নেই।";return;
  }
  if(title==="আর্থিক লেনদেন"){
   const r=await client.from("association_fund_transactions").select("transaction_date,direction,category,description,amount").is("reversed_at",null).order("transaction_date",{ascending:false}).limit(200);if(r.error)throw r.error;
   host.innerHTML=(r.data||[]).map(x=>'<div class="member-item"><span><b>'+esc(x.description)+'</b><small>'+esc(x.transaction_date)+' · '+esc(x.category)+'</small></span><strong>'+(x.direction==="income"?"+":"−")+money(x.amount)+'</strong></div>').join("")||"কোনো লেনদেন নেই।";return;
  }
  if(title==="বিনিয়োগ ব্যবস্থাপনা"){
   const [r,t]=await Promise.all([client.from("association_investments").select("id,title,institution,invested_on,principal,expected_return,status").order("invested_on",{ascending:false}),client.from("association_investment_transactions").select("investment_id,transaction_type,transaction_date,amount,reference,notes").order("transaction_date",{ascending:false}).limit(500)]);if(r.error)throw r.error;if(t.error)throw t.error;
   const txById=new Map();(t.data||[]).forEach(x=>{const a=txById.get(x.investment_id)||[];a.push(x);txById.set(x.investment_id,a);});
   host.innerHTML=(r.data||[]).map(x=>'<div class="member-item" style="display:block"><b>'+esc(x.title)+'</b><small>'+esc(x.institution||"")+' · '+esc(x.invested_on)+' · '+esc(x.status)+'</small><strong>'+money(x.principal)+'</strong>'+((txById.get(x.id)||[]).map(t=>'<small style="display:block">'+esc(t.transaction_date)+' · '+esc(t.transaction_type)+' · '+money(t.amount)+' · '+esc(t.reference||"")+'</small>').join(""))+'</div>').join("")||"কোনো বিনিয়োগ নেই।";return;
  }
  if(title==="লভ্যাংশ ম্যানেজমেন্ট"){
   const [r,h]=await Promise.all([client.from("association_profit_controls").select("total_earned_profit,distributable_profit,distributable_capital,effective_date,notes").eq("control_key","current").maybeSingle(),client.from("association_profit_control_history").select("reason,occurred_at,old_values,new_values").order("occurred_at",{ascending:false}).limit(100)]);if(r.error)throw r.error;if(h.error)throw h.error;const x=r.data||{};
   host.innerHTML='<div class="detail-grid">'+[["মোট অর্জিত লাভ",money(x.total_earned_profit)],["বণ্টনযোগ্য লাভ",money(x.distributable_profit)],["বণ্টনযোগ্য মূলধন",money(x.distributable_capital)],["কার্যকর তারিখ",x.effective_date||"—"]].map(([a,b])=>'<div class="detail-cell"><small>'+a+'</small><b>'+esc(b)+'</b></div>').join("")+'</div><div class="profile-section-title">পরিবর্তনের ইতিহাস</div>'+((h.data||[]).map(x=>'<div class="member-item"><span><b>'+esc(new Date(x.occurred_at).toLocaleString("bn-BD"))+'</b><small>'+esc(x.reason||"")+'</small></span></div>').join("")||"কোনো পরিবর্তনের ইতিহাস নেই।");return;
  }
  if(title==="অডিট লগ"){
   const r=await client.from("association_audit_events").select("table_name,record_id,action,actor_id,occurred_at").order("occurred_at",{ascending:false}).limit(200);if(r.error)throw r.error;
   host.innerHTML=(r.data||[]).map(x=>'<div class="member-item"><span><b>'+esc(x.action)+' · '+esc(x.table_name)+'</b><small>'+esc(new Date(x.occurred_at).toLocaleString("bn-BD"))+'</small></span></div>').join("")||"অডিট ইতিহাস নেই।";return;
  }
  if(title==="সদস্য প্রতিস্থাপন"){
   const [r,ms]=await Promise.all([client.from("association_member_replacements").select("outgoing_member_id,incoming_member_id,settlement_amount,settlement_date,settlement_method,reason,created_at").order("created_at",{ascending:false}),client.from("members").select("id,full_name,member_id,legacy_id")]);if(r.error)throw r.error;if(ms.error)throw ms.error;const byId=new Map((ms.data||[]).map(x=>[x.id,x]));
   host.innerHTML=(r.data||[]).map(x=>{const a=byId.get(x.outgoing_member_id)||{},b=byId.get(x.incoming_member_id)||{};return '<div class="member-item"><span><b>'+esc(a.full_name||"পুরোনো সদস্য")+' → '+esc(b.full_name||"নতুন সদস্য")+'</b><small>'+esc(x.settlement_date)+' · '+esc(x.settlement_method)+' · '+esc(x.reason||"")+'</small></span><strong>'+money(x.settlement_amount)+'</strong></div>';}).join("")||"কোনো প্রতিস্থাপন রেকর্ড নেই।";return;
  }
  const cfg=C[title]||{sections:[]},keys=(cfg.sections||[]).map(x=>x[1]).filter(Boolean);
  if(keys.length){const r=await client.from("association_records").select("title,record_date,amount,status,data,created_at").in("module_key",keys).order("created_at",{ascending:false}).limit(200);if(r.error)throw r.error;host.innerHTML=(r.data||[]).map(x=>'<div class="member-item"><span><b>'+esc(x.title||title)+'</b><small>'+esc(x.record_date||"")+' · '+esc(x.status||"")+'</small><small>'+esc(JSON.stringify(x.data||{}))+'</small></span><strong>'+(x.amount==null?"":money(x.amount))+'</strong></div>').join("")||"এখনো কোনো রেকর্ড নেই।";return;}
  host.textContent="এই অংশে তথ্য দেখানোর জন্য কোনো রেকর্ড নেই।";
 }catch(e){host.textContent="তথ্য লোড হয়নি: "+e.message;}
}

function render(title,target,ctx){
 if(title==="আমার প্রোফাইল"){renderMyProfileWorkspace(target,ctx);return;}
 if(title==="অডিট লগ"){renderTransactionHistoryWorkspace(target,ctx);return;}
 const role=String(ctx?.role||"member").toLowerCase(),isTreasurer=role==="treasurer",isOfficer=isReadonlyOfficerRole(role);
 const cfg=C[title]||{desc:"এই মডিউলের তথ্য ও কার্যক্রম।",sections:[]};
 if(title==="প্রোফাইল আবেদন"){renderProfileRequestsWorkspace(target,ctx);return;}
 if(title==="দায়িত্বশীল অ্যাকাউন্ট"){renderOfficerAccessWorkspace(target,ctx);return;}
 if(title==="সংগঠনের সারসংক্ষেপ"){renderAssociationSummaryWorkspace(target);return;}
 if(isOfficer&&["জমা এন্ট্রি","আর্থিক লেনদেন","বিনিয়োগ ব্যবস্থাপনা","লভ্যাংশ ম্যানেজমেন্ট","অডিট লগ","ডেটা ব্যাকআপ","অফিসিয়াল স্বাক্ষর","সদস্য প্রতিস্থাপন"].includes(title)){renderOfficerReadOnlyRecords(target,ctx,title);return;}
 if(title==="সংগঠনের সারসংক্ষেপ"){renderAssociationSummaryWorkspace(target,ctx);return;}
 if(title==="সদস্য প্রতিস্থাপন"&&isOfficer){target.textContent="সদস্য প্রতিস্থাপনের ইতিহাস Read-only";return;}
 if(title==="সদস্য প্রতিস্থাপন"){renderMemberReplacementWorkspace(target,ctx);return;}
 
 if(title==="অ্যাসোসিয়েশন সেটিংস"){renderAssociationSettingsWorkspace(target,ctx);return;}
 if(title==="বিনিয়োগ ও প্রাপ্য"){renderMemberInvestmentWorkspace(target,ctx);return;}
 if(title==="লভ্যাংশ ম্যানেজমেন্ট"){renderProfitControlWorkspace(target,ctx);return;}
 if(title==="জমা এন্ট্রি"){renderDepositWorkspace(target,ctx);return;}
 if(title==="হিসাব পুনঃসেট"){renderPeriodResetWorkspace(target,ctx);return;}
 if(["মাসিক চাঁদা","হিসাব বিবরণী"].includes(title)){renderDuesWorkspace(target,ctx);return;}
 if(title==="আর্থিক লেনদেন"){renderFundWorkspace(target,ctx);return;}
 if(title==="বকেয়া ও অগ্রিম ব্যবস্থাপনা"){renderArrearsWorkspace(target,ctx);return;}
 if(title==="বিনিয়োগ ব্যবস্থাপনা"){renderInvestmentWorkspace(target,ctx);return;}
 if(title==="মাসিক জমা রিপোর্ট"){renderMonthlyDepositReport(target,ctx);return;}
 if(title==="বাৎসরিক রিপোর্ট"){renderAnnualReportWorkspace(target,ctx);return;}
 if(["রিপোর্ট বিবরণী","আর্থিক লেনদেন"].includes(title)){renderFinancialReport(target,ctx);return;}
 if(isOfficer){renderOfficerReadOnlyRecords(target,ctx,title);return;}
 let sectionIndex=0;
 target.innerHTML="";
 const shell=document.createElement("section");shell.className="card module-panel";
 const head=document.createElement("div");head.className="module-head";
 const left=document.createElement("div");left.innerHTML='<div class="eyebrow">FOURTEEN ASSOCIATION</div><div class="title">'+esc(title)+'</div>';
 const back=document.createElement("button");back.type="button";back.className="btn soft";back.textContent="← ফিরে যাও";back.addEventListener("click",()=>window.exitFeature?.());
 head.append(left,back);shell.append(head);

 const tabs=document.createElement("div");tabs.className="grid";tabs.style.margin="14px 0";shell.append(tabs);
 const area=document.createElement("div");shell.append(area);target.append(shell);
 if(title==="আমার প্রোফাইল"){
  const own=document.createElement("div");own.className="profile-section";own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">তথ্য লোড হচ্ছে…</div>';shell.insertBefore(own,tabs);
  (async()=>{
   try{
    const {data:{user},error:authError}=await window.FourteenBackend.client.auth.getUser();
    if(authError)throw authError;
    if(!user?.email)throw new Error("লগইন ইমেইল পাওয়া যায়নি।");
    const {data:m,error}=await window.FourteenBackend.client.from("members").select("id,member_id,legacy_id,full_name,father_name,mother_name,phone,address,join_date,status,legacy_current_share_amount,legacy_active,legacy_payload").ilike("legacy_payload->profile->>email",user.email).maybeSingle();
    if(error)throw error;
    if(!m){own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">এই ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল মেলেনি। Treasurer-কে তোমার সদস্য প্রোফাইলে একই ইমেইল যুক্ত করতে বলো।</div>';return;}
    let raw=m.legacy_payload||{};if(typeof raw==="string"){try{raw=JSON.parse(raw)}catch{raw={}}}
    const p=raw.profile&&typeof raw.profile==="object"?raw.profile:raw;
    const n=p.nominee&&typeof p.nominee==="object"?p.nominee:{};
    const item=(k,v)=>'<div class="detail-cell"><small>'+esc(k)+'</small><b>'+esc(v||"—")+'</b></div>';
    let body="";
    if(title==="আমার প্রোফাইল"){
     body=[["নমিনির নাম",n.name],["সম্পর্ক",n.relationship],["NID",n.nid_number],["মোবাইল",n.phone],["ঠিকানা",n.address],["প্রাপ্য অংশ",n.share_percent==null||n.share_percent===""?"":n.share_percent+"%"]].map(x=>item(...x)).join("");
    }else if(title==="আমার হিসাব"){
     body=[["সদস্য নম্বর",m.member_id||m.legacy_id],["বর্তমান শেয়ার",m.legacy_current_share_amount],["সদস্যপদ",m.status||(m.legacy_active===false?"নিষ্ক্রিয়":"সক্রিয়")],["মোবাইল",m.phone]].map(x=>item(...x)).join("");
    }else{
     body=[["নাম",m.full_name],["পদবি",p.position||"সাধারণ সদস্য"],["পিতা",m.father_name],["মাতা",m.mother_name],["জন্মতারিখ",p.date_of_birth],["পেশা",p.occupation],["NID",p.nid_number],["মোবাইল",m.phone],["ইমেইল",user.email],["ঠিকানা",m.address],["সদস্য নম্বর",m.member_id||m.legacy_id],["বর্তমান শেয়ার",m.legacy_current_share_amount],["সদস্যপদ",m.status||(m.legacy_active===false?"নিষ্ক্রিয়":"সক্রিয়")],["যোগদানের তারিখ",m.join_date],["নমিনির নাম",n.name],["নমিনির সঙ্গে সম্পর্ক",n.relationship],["নমিনির NID",n.nid_number],["নমিনির মোবাইল",n.phone],["নমিনির ঠিকানা",n.address],["নমিনির প্রাপ্য অংশ",n.share_percent==null||n.share_percent===""?"":n.share_percent+"%"]].map(x=>item(...x)).join("");
    }
    own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="detail-grid">'+body+'</div>';
   }catch(e){own.innerHTML='<div class="profile-section-title">আমার সংরক্ষিত তথ্য</div><div class="notice">তথ্য আনা যায়নি: '+esc(e.message)+'</div>';}
  })();
 }
 if(!cfg.sections.length){area.innerHTML='<div class="notice">এই ফিচারের কাঠামো প্রস্তুত হচ্ছে।</div>';return;}
 cfg.sections.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.className="module-option-card"+(i===0?" active":"");b.innerHTML='<span class="module-option-icon" aria-hidden="true">'+(["▤","＋","◷","◎","⚙","✉","▣","↗"][i%8])+'</span><span class="module-option-label">'+esc(s[0])+'</span><span class="module-option-arrow" aria-hidden="true">›</span>';b.setAttribute("aria-pressed",i===0?"true":"false");b.addEventListener("click",()=>{sectionIndex=i;[...tabs.children].forEach((x,j)=>{x.classList.toggle("active",j===i);x.setAttribute("aria-pressed",j===i?"true":"false");});loadSection();});tabs.append(b);});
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
   const {data,error}=await window.FourteenBackend.client.from("association_audit_events").select("id,table_name,record_id,action,actor_id,occurred_at,old_data,new_data").order("occurred_at",{ascending:false}).limit(500);
   if(error)throw error;
   const rows=data||[];
   const memberIds=[...new Set(rows.flatMap(x=>[x.new_data?.member_id,x.old_data?.member_id]).filter(Boolean))];
   let memberMap=new Map();
   if(memberIds.length){const m=await window.FourteenBackend.client.from("members").select("id,full_name,member_id,legacy_id").in("id",memberIds);if(m.error)throw m.error;memberMap=new Map((m.data||[]).map(x=>[x.id,x]));}
   const tableNames={association_payments:"সদস্যের জমা",association_fund_transactions:"তহবিল লেনদেন",association_investment_transactions:"বিনিয়োগ লেনদেন",association_fine_payments:"জরিমানা পরিশোধ",association_fines:"জরিমানা ধার্য",association_investments:"বিনিয়োগ রেকর্ড",association_records:"সাধারণ রেকর্ড",association_period_reset:"হিসাব পুনঃসেট"};
   const actionNames={INSERT:"নতুন এন্ট্রি",UPDATE:"সংশোধন",DELETE:"মুছে ফেলা",RESET:"হিসাব পুনঃসেট"};
   const detailFor=x=>{
    const a=x.old_data||{},b=x.new_data||{},v=Object.keys(b).length?b:a,mid=v.member_id||a.member_id,m=memberMap.get(mid);
    const parts=[];
    if(x.table_name==="association_period_reset"){
     const p=x.old_data||{},q=x.new_data||{};
     parts.push("সময়: "+(p.start_month||q.start_month||"—")+" থেকে "+(p.latest_month||"—"));
     parts.push("কারণ: "+(q.reason||"—"));
     parts.push("মুছে ফেলা: জমা "+(q.deleted_payments||0)+", জরিমানা "+(q.deleted_fines||0)+", জরিমানা পরিশোধ "+(q.deleted_fine_payments||0)+", তহবিল "+(q.deleted_fund_transactions||0));
    }
    if(m)parts.push("সদস্য: "+m.full_name+" · #"+(m.member_id||m.legacy_id||"—"));
    const amountA=a.amount,amountB=b.amount;
    if(amountA!==undefined||amountB!==undefined)parts.push("পরিমাণ: "+(amountA===undefined?"—":money(amountA))+" → "+(amountB===undefined?"—":money(amountB)));
    const dateA=a.paid_on||a.transaction_date||a.fine_month,dateB=b.paid_on||b.transaction_date||b.fine_month;
    if(dateA||dateB)parts.push("তারিখ/মাস: "+(dateA||"—")+" → "+(dateB||"—"));
    const desc=b.description||a.description||b.reason||a.reason||b.title||a.title;
    if(desc)parts.push("বিবরণ: "+desc);
    if(x.actor_id)parts.push("এন্ট্রিদাতা ID: "+x.actor_id);
    return parts.join(" · ")||("রেকর্ড ID: "+x.record_id);
   };
   const counts=rows.reduce((a,x)=>(a[x.action]=(a[x.action]||0)+1,a),{});
   area.innerHTML='<div class="detail-grid">'+[["দেখানো কার্যক্রম",rows.length],["নতুন এন্ট্রি",counts.INSERT||0],["সংশোধন",counts.UPDATE||0],["মুছে ফেলা",counts.DELETE||0]].map(([k,v])=>'<div class="detail-cell"><small>'+k+'</small><b>'+Number(v).toLocaleString("bn-BD")+'</b></div>').join("")+'</div><div class="section">সাম্প্রতিক পরিবর্তন (সর্বশেষ ৫০০টি)</div>'+(rows.map(x=>'<div class="member-item"><span><b>'+esc(actionNames[x.action]||x.action)+' · '+esc(tableNames[x.table_name]||x.table_name)+'</b><small>'+esc(new Date(x.occurred_at).toLocaleString("bn-BD"))+'</small><small>'+esc(detailFor(x))+'</small></span></div>').join("")||'<div class="module-empty">এখনো অডিট রেকর্ড নেই। নতুন এন্ট্রি বা সংশোধনের পর এখানে দেখা যাবে।</div>');
  }catch(e){area.innerHTML='<div class="notice">অডিট লগ দেখা যাচ্ছে না: '+esc(e.message)+'<br>Supabase migration, অডিট টেবিলের অনুমতি ও Treasurer/দায়িত্বশীল অ্যাকাউন্ট যাচাই প্রয়োজন।</div>';}
 }
 loadSection();
}
window.FourteenModules={render};
})();