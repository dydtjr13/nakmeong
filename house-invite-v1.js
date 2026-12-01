// ─────────────────────────────────────────────
// 💌 집에 친구 초대 (같은 하우징 섬에 있는 사람) — v281
//  · 집 안에서 「👥 친구 초대」 → 섬에 있는 사람 목록 → 「초대」
//  · 서버는 바꾸지 않아요: 기존 위치 방송(pose ex)에 실어 보내요
//    집주인 ex: hin(들어간 집) · hd(방 장식 15칸 글자) · hiv(초대한 사람 짧은 id, 최대 2명) · hit(초대 번호)
//    손님 ex: hin(놀러 간 집) · hno(거절한 집주인 짧은 id, 잠깐)
//  · 받은 사람: 초대 카드(30초) → 「놀러 가기」면 같은 방에 함께 · 꾸미기는 집주인만
//  · 집주인이 나가면 손님도 3초 뒤 집 앞으로 나와요
//  · 저장 데이터는 바꾸지 않아요
// ─────────────────────────────────────────────
(function(){'use strict';const W=window;
const G=k=>{const h=W.__nkHF;if(!h)return undefined;try{return h[k];}catch(e){return undefined;}};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mini=(h,ms)=>{try{G('mini')(h,ms||1800);}catch(e){}};
const HR=()=>W.NK_HROOM;
const RT=()=>{const r=W.NK_RT;try{return r&&r.status&&r.status()==='on'?r:null;}catch(e){return null;}};
const sid=id=>String(id||'').replace(/[^0-9a-z]/gi,'').slice(0,8).toLowerCase();
const hinOf=p=>Math.round(+(p&&p.ex&&p.ex.hin)||0);
// 방 장식 ↔ 글자 (칸 순서 = ROOM_SLOTS, 소품 순서는 고정 — 새 소품은 뒤에만 붙여요)
const IT=['bed','table','chair','rug','fishTank','trophy','painting','shelf','net','bunting','rodRack','plant','plantTall','lanternF','stove','bookshelf','crate','bench','mailbox','lampPost','barrel','flowerBed','birdbath','smallTree','dryRack','sign'];
const CH='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function enc(deco){const N=W.NK_HOUSE;let s='';for(const sl of N.ROOM_SLOTS){const i=IT.indexOf(deco&&deco[sl.id]);s+=i<0?'0':CH[i];}return s;}
function dec(s){const N=W.NK_HOUSE,o={};s=String(s||'');N.ROOM_SLOTS.forEach((sl,j)=>{const i=CH.indexOf(s[j]);if(i>=0&&IT[i]&&N.ITEMS[IT[i]])o[sl.id]=IT[i];});return o;}
const INV_MS=30000;
const I={inv:[],seq:0,invited:new Set(),here:new Set(),noSeen:new Set(),seen:new Set(),card:null,guest:null,lost:0,no:null,list:false};
const peers=()=>{const r=RT();try{return r?(r.peers()||[]):[];}catch(e){return [];}};
const peerById=id=>peers().find(p=>p&&p.id===id)||null;
const nk=p=>esc(String((p&&p.nick)||'이웃').slice(0,10));
// ── 집주인: 초대 목록 ──
function listHtml(){const R=HR().R,r=RT();if(!r)return '<div class="none">혼자 플레이 중이라 초대할 사람이 없어요.<br>실시간으로 함께 할 때 같은 섬에 있는 사람을 초대할 수 있어요.</div>';
 const t=Date.now(),rows=[];for(const p of peers()){if(!p||!p.id)continue;const h=hinOf(p);if(h===R.lot)continue;const sent=I.inv.find(v=>v.id===p.id&&t-v.at<INV_MS);const busy=h&&h!==R.lot;
  rows.push(`<div class="row"><b>${nk(p)} <small>Lv.${(p.lv|0)||1}${busy?' · 다른 집 안':''}</small></b>${sent?`<button disabled>보냄 ${Math.ceil((INV_MS-(t-sent.at))/1000)}초</button>`:busy?'<button disabled>집 안</button>':`<button data-id="${esc(p.id)}">💌 초대</button>`}</div>`);}
 return rows.length?rows.join(''):'<div class="none">지금 이 섬에 초대할 사람이 없어요.</div>';}
function inviteUI(){let el=$('hrList');if(el){closeList();return;}el=document.createElement('div');el.id='hrList';el.innerHTML='<h4><span>👥 같은 섬 친구 초대</span><button data-x="1" aria-label="닫기">✕</button></h4><div class="ls"></div>';
 el.addEventListener('click',e=>{if(e.target.closest('[data-x]')){closeList();return;}const b=e.target.closest('button[data-id]');if(!b)return;const p=peerById(b.dataset.id);if(p)invite(p);drawList();});document.body.appendChild(el);I.list=true;drawList();}
function drawList(){const el=$('hrList');if(!el)return;const h=listHtml(),ls=el.querySelector('.ls');if(ls._h!==h)ls.innerHTML=ls._h=h;}
function closeList(){const el=$('hrList');if(el)el.remove();I.list=false;}
function invite(p){const s=sid(p.id);if(!s)return;const t=Date.now();I.inv=I.inv.filter(v=>v.s!==s&&t-v.at<INV_MS);I.inv.push({s,id:p.id,at:t});I.invited.add(s);I.seq=(I.seq%9999)+1;mini(`💌 <b>${nk(p)}</b>님에게 초대를 보냈어요`,1800);}
// ── 받는 사람: 초대 카드 ──
function showCard(p){closeCard();const el=document.createElement('div');el.id='hrInv';el.dataset.id=p.id;el.innerHTML=`<span class="hd">💌 집 초대</span><p><b>${nk(p)}</b>님이 집에 초대했어요</p><small class="tm">30초 안에 골라 주세요</small><div class="bt"><button data-a="no">다음에</button><button data-a="ok" class="ok">🏠 놀러 가기</button></div>`;
 el.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=el.dataset.id;closeCard();if(b.dataset.a==='ok')accept(id);else decline(id);});document.body.appendChild(el);I.card={id:p.id,at:Date.now()};}
function closeCard(){const el=$('hrInv');if(el)el.remove();I.card=null;}
function decline(id){I.no={s:sid(id),at:Date.now()};}
function accept(id){const hp=peerById(id);const ex=(hp&&hp.ex)||{};const lot=hinOf(hp);if(!hp||!lot){mini('🏠 집주인이 벌써 집에서 나왔어요',1800);return;}
 let st=(+ex.hh|0);if(!st)try{for(const r of W.NK_HSTAGE.PH.values())if((r.lot|0)===lot)st=r.st|0;}catch(e){}st=Math.max(1,Math.min(5,st||1));
 I.guest={id:hp.id,lot,hd:String(ex.hd||'')};I.lost=0;const ok=HR().enter({lot,st,deco:dec(ex.hd),nick:hp.nick||'이웃'});if(!ok)I.guest=null;}
// ── 위치 방송에 실어 보낼 것 ──
function exMore(){const o={},H=HR(),R=H&&H.R,t=Date.now();if(R&&R.in&&R.host){o.hd=enc(R.deco);const live=I.inv.filter(v=>t-v.at<INV_MS).slice(-2);if(live.length){o.hiv=live.map(v=>v.s).join('.');o.hit=I.seq;}}if(I.no&&t-I.no.at<6000)o.hno=I.no.s;return o;}
function peerOk(p){const R=HR().R;if(!R.in)return true;if(!R.host)return true;return I.invited.has(sid(p&&p.id));}
function onExit(wasHost){closeList();if(wasHost){I.inv=[];I.invited.clear();I.here.clear();}I.guest=null;I.lost=0;}
// ── 4번/초 확인 ──
function tick(){const H=HR();if(!H)return;const R=H.R,r=RT(),t=Date.now();
 if(I.card){const el=$('hrInv'),left=Math.ceil((INV_MS-(t-I.card.at))/1000);const hp=peerById(I.card.id);if(left<=0||R.in||!hp||!hinOf(hp)){const id=I.card.id;closeCard();if(left<=0)decline(id);}else if(el){const tm=el.querySelector('.tm');if(tm)tm.textContent=`${left}초 안에 골라 주세요`;}}
 if(R.in&&R.host){if(I.list)drawList();const me=r?sid(r.id):'';for(const p of peers()){if(!p||!p.id)continue;const s=sid(p.id);
   if(me&&p.ex&&p.ex.hno===me){const k=p.id+':'+I.seq;if(!I.noSeen.has(k)&&I.inv.some(v=>v.id===p.id)){I.noSeen.add(k);I.inv=I.inv.filter(v=>v.id!==p.id);mini(`🙂 <b>${nk(p)}</b>님은 다음에 놀러 온대요`,2000);}}
   if(hinOf(p)===R.lot&&I.invited.has(s)&&!I.here.has(p.id)){I.here.add(p.id);I.inv=I.inv.filter(v=>v.id!==p.id);try{H.ui();}catch(e){}mini(`👋 <b>${nk(p)}</b>님이 놀러 왔어요`,2000);}
   if(I.here.has(p.id)&&hinOf(p)!==R.lot)I.here.delete(p.id);}}
 if(r&&!R.in&&!R.busy&&!I.card){const me=sid(r.id);for(const p of peers()){const ex=p&&p.ex;if(!ex||!ex.hiv||!hinOf(p))continue;if(String(ex.hiv).split('.').indexOf(me)<0)continue;const k=p.id+':'+ex.hit;if(I.seen.has(k))continue;I.seen.add(k);showCard(p);break;}}
 if(R.in&&!R.host&&I.guest){const hp=peerById(I.guest.id);if(!hp||hinOf(hp)!==R.lot){I.lost+=.25;if(I.lost>=3){I.guest=null;mini('🏠 집주인이 나가서 집 앞으로 나왔어요',2000);H.exit();}}
  else{I.lost=0;const hd=String(hp.ex.hd||''),st=Math.max(1,Math.min(5,(+hp.ex.hh|0)||R.st));if(hd&&(hd!==I.guest.hd||st!==R.st)){I.guest.hd=hd;H.setRoom(st,dec(hd));}}}}
let booted=false;function boot(){if(booted)return;if(!W.__nkHOUSEBOOT)return;const H=HR();if(!H||!H.R||!W.NK_HOUSE||W.__nkHouseReady!==1)return setTimeout(boot,600);booted=true;
 Object.assign(H,{inviteUI,exMore,peerOk,onExit});setInterval(()=>{try{tick();}catch(e){if(!tick._e){tick._e=1;console.warn('[invite]',e);}}},250);}
W.NK_HINV={enc,dec,sid,I,invite,accept,decline,tick,get boot(){return booted;}};
if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>setTimeout(boot,900));else setTimeout(boot,900);
})();
