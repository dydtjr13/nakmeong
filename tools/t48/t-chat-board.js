const {launch,game}=require('./lib.js');const fs=require('fs');
(async()=>{const b=await launch();const sz=process.argv[2]||'1280x720';const [w,h]=sz.split('x').map(Number);
const {p,errs}=await game(b,w,h,{tankSpec:[['crucian',0,0,12],['carp',1,0,3],['trout',4,1,2]]});const R={size:sz};
R.parentBefore=await p.evaluate(()=>document.getElementById('chat').parentNode.id);
await p.evaluate(()=>NK_MB.open());await p.waitForTimeout(1500);
R.open=await p.evaluate(()=>{
 const c=document.getElementById('chat'),cr=c.getBoundingClientRect(),W=innerWidth,H=innerHeight;const cs=getComputedStyle(c);
 const mid=[cr.left+cr.width/2,cr.top+cr.height/2];const top=document.elementFromPoint(mid[0],mid[1]);
 // 합성판 안에서 눈에 보이는 조각들과 겹침
 const ov=[];document.querySelectorAll('#mbd *').forEach(e=>{if(e.children.length)return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const st=getComputedStyle(e);if(st.visibility==='hidden'||st.display==='none'||+st.opacity<.05)return;if(r.right>cr.left+1&&r.left<cr.right-1&&r.bottom>cr.top+1&&r.top<cr.bottom-1)ov.push((e.id||e.className||e.tagName)+'');});
 const bd=document.querySelector('#mbd .mbboard,#mbBoard,#mbd canvas');
 return {parent:c.parentNode.tagName+'#'+c.parentNode.id,vis:cs.visibility,disp:cs.display,rect:[cr.left,cr.top,cr.right,cr.bottom].map(Math.round),inView:cr.left>=0&&cr.top>=0&&cr.right<=W&&cr.bottom<=H,topIsChat:!!(top&&top.closest('#chat')),ov:[...new Set(ov)].slice(0,8)};});
await p.screenshot({path:`/workspace/work-t48/shots/chat-board-${sz}.png`});
if(w>=900){await p.click('#msg');await p.keyboard.type('합성판에서 안녕');await p.keyboard.press('Enter');await p.waitForTimeout(500);
 R.said=await p.evaluate(()=>document.getElementById('log').textContent.includes('합성판에서 안녕'));R.mbStillOpen=await p.evaluate(()=>NK_MB.isOpen());
 await p.screenshot({path:`/workspace/work-t48/shots/chat-board-${sz}-typed.png`});}
await p.evaluate(()=>NK_MB.close());await p.waitForTimeout(500);
R.parentAfter=await p.evaluate(()=>{const c=document.getElementById('chat');return c.parentNode.id+' onMb='+c.classList.contains('onMb')+' vis='+getComputedStyle(c).visibility});
R.errs=errs;console.log(JSON.stringify(R));fs.writeFileSync(`/workspace/work-t48/shots/chat-board-${sz}.json`,JSON.stringify(R));await b.close();})();
