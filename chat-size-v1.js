/* 💬 채팅창 크기 조절 (t195)
   PC: 채팅창 오른쪽 위 손잡이(⤢)를 끌면 너비·높이가 바뀌어요. 두 번 누르면 원래 크기로. 크기는 이 기기에 저장돼요 (nk_chatSz).
   휴대폰(아래에서 올라오는 채팅 시트): 시트 위 손잡이를 위아래로 끌면 높이가 바뀌어요. 살짝 누르면 기본 ↔ 크게. (nk_chatSzM)
   다른 UI와 겹치지 않게: PC는 아래 메뉴 왼쪽 끝·위쪽 목표 카드 자리까지만, 휴대폰은 위 상단바 아래까지만 커져요. */
(function(){'use strict';
 const $=id=>document.getElementById(id),LS=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}},SV=(k,v)=>{try{if(v)localStorage.setItem(k,JSON.stringify(v));else localStorage.removeItem(k);}catch(e){}};
 const st=document.createElement('style');st.id='chatSzCss';st.textContent=`
#chatRz{position:absolute;z-index:3;touch-action:none;user-select:none;-webkit-user-select:none;display:none}
body.chatRzPc #chatRz{display:grid;place-items:center;right:-8px;top:-9px;width:22px;height:22px;border-radius:50%;background:#fffdf8;color:#7a5a3a;font:900 13px/1 system-ui,sans-serif;box-shadow:0 1px 5px #0005;cursor:nesw-resize;opacity:.55;transition:opacity .15s,transform .15s}
body.chatRzPc #chat:hover #chatRz,body.chatRzPc #chatRz.on{opacity:1}body.chatRzPc #chatRz.on{transform:scale(1.12)}
body.chatRzM #chatRz{display:block;left:0;right:0;top:0;height:20px;cursor:ns-resize;background:transparent}
body.chatRzDrag,body.chatRzDrag *{user-select:none!important;-webkit-user-select:none!important}
body.chatRzDrag.chatRzPc{cursor:nesw-resize!important}body.chatRzDrag.chatRzM{cursor:ns-resize!important}
html body.mchB.chat-open [id^="wishBtn"]{visibility:hidden!important}`;document.head.appendChild(st);
 const mob=()=>innerWidth<700;
 // PC: 화면 상태에 따라 최대 크기 (아래 메뉴 왼쪽 끝 · 위 상단 정보 + 목표 카드 자리)
 function pcLim(ch,lg){const r=ch.getBoundingClientRect(),lr=lg.getBoundingClientRect();const extra=Math.max(40,r.height-lr.height);
  let right=innerWidth*.5;const mm=$('mMain');if(mm&&mm.getClientRects().length){const q=mm.getBoundingClientRect();if(q.width&&q.top<r.bottom)right=Math.min(right,q.left-14);}
  const maxW=Math.max(240,Math.min(620,right-r.left));
  const tq=$('tq25');let tqH=0;if(tq&&tq.getClientRects().length&&getComputedStyle(tq).display!=='none'&&tq.classList.contains('p-bl'))tqH=tq.getBoundingClientRect().height+12;
  const topSafe=104;/* 위 상단 정보·장비 줄 */const maxH=Math.max(70,Math.min(520,r.bottom-extra-tqH-topSafe-8));
  return {minW:240,maxW,minH:60,maxH};}
 function applyPc(){const ch=$('chat'),lg=$('log');if(!ch||!lg)return;if(!sz){ch.style.removeProperty('width');lg.style.removeProperty('max-height');lg.style.removeProperty('height');return;}
  const L=pcLim(ch,lg);const w=Math.round(Math.max(L.minW,Math.min(L.maxW,sz.w||330))),h=Math.round(Math.max(L.minH,Math.min(L.maxH,sz.h||130)));
  ch.style.setProperty('width',w+'px');lg.style.setProperty('max-height',h+'px');lg.style.setProperty('height',h+'px');}
 function clearPc(){const ch=$('chat'),lg=$('log');if(ch)ch.style.removeProperty('width');if(lg){lg.style.removeProperty('max-height');lg.style.removeProperty('height');}}
 // 휴대폰 시트
 const vh=()=>(window.visualViewport&&visualViewport.height)||innerHeight;
 function mLim(){const H=vh();return {min:Math.round(H*.3),max:Math.round(H-72)};}
 function applyM(){const ch=$('chat');if(!ch)return;if(!szm){ch.style.removeProperty('height');return;}const L=mLim();const h=Math.round(Math.max(L.min,Math.min(L.max,szm.r*vh())));ch.style.setProperty('height',h+'px','important');}
 let sz=LS('nk_chatSz'),szm=LS('nk_chatSzM'),mode='';
 function sync(){const ch=$('chat');if(!ch)return;const B=document.body.classList;let g=$('chatRz');
  if(!g){g=document.createElement('div');g.id='chatRz';g.setAttribute('role','separator');g.setAttribute('aria-label','채팅창 크기 조절');g.textContent='⤢';ch.appendChild(g);bind(g);}
  else if(g.parentNode!==ch)ch.appendChild(g);
  const pcOk=!mob()&&getComputedStyle(ch).display!=='none'&&!B.contains('mchB');const mOk=mob()&&B.contains('mchB')&&B.contains('chat-open');
  const nm=pcOk?'pc':mOk?'m':'';if(nm!==mode){if(mode==='pc')clearPc();if(mode==='m')ch.style.removeProperty('height');mode=nm;}
  B.toggle('chatRzPc',nm==='pc');B.toggle('chatRzM',nm==='m');g.textContent=nm==='pc'?'⤢':'';g.title=nm==='pc'?'끌어서 채팅창 크기 바꾸기 · 두 번 누르면 원래대로':'위아래로 끌어서 채팅창 높이 바꾸기';
  if(nm==='pc')applyPc();else if(nm==='m')applyM();}
 function bind(g){let d=null;
  g.addEventListener('pointerdown',e=>{if(!mode)return;e.preventDefault();e.stopPropagation();const ch=$('chat'),lg=$('log');try{g.setPointerCapture(e.pointerId);}catch(_){}
   d={x:e.clientX,y:e.clientY,w:ch.getBoundingClientRect().width,h:lg.getBoundingClientRect().height,H:ch.getBoundingClientRect().height,mv:0,t:performance.now()};g.classList.add('on');document.body.classList.add('chatRzDrag');});
  g.addEventListener('pointermove',e=>{if(!d)return;e.preventDefault();const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.mv=1;if(!d.mv)return;
   if(mode==='pc'){sz={w:Math.round(d.w+dx),h:Math.round(d.h-dy)};applyPc();}else if(mode==='m'){const L=mLim();const h=Math.max(L.min,Math.min(L.max,d.H-dy));szm={r:+(h/vh()).toFixed(3)};applyM();}});
  const end=e=>{if(!d)return;const was=d;d=null;g.classList.remove('on');document.body.classList.remove('chatRzDrag');try{g.releasePointerCapture(e.pointerId);}catch(_){}
   if(mode==='m'&&!was.mv){/* 살짝 누르기: 기본 ↔ 크게 */szm=szm&&szm.r>.6?null:{r:.78};applyM();}
   if(mode==='pc'&&was.mv){const ch=$('chat'),lg=$('log');sz={w:Math.round(ch.getBoundingClientRect().width),h:Math.round(lg.getBoundingClientRect().height)};}
   SV('nk_chatSz',sz);SV('nk_chatSzM',szm);const lg=$('log');if(lg)lg.scrollTop=1e6;};
  g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
  g.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();if(mode!=='pc')return;sz=null;SV('nk_chatSz',null);clearPc();});
  g.addEventListener('click',e=>e.stopPropagation());}
 const kick=()=>{try{sync();}catch(e){}};
 new MutationObserver(kick).observe(document.body,{attributes:true,attributeFilter:['class']});addEventListener('resize',kick);if(window.visualViewport)visualViewport.addEventListener('resize',kick);setInterval(kick,1000);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kick);else kick();
 window.NK_CHATSZ={get pc(){return sz;},get m(){return szm;},sync:kick};
})();
