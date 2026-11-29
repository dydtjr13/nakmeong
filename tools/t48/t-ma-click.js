const {launch,game}=require('./lib.js');
const fs=require('fs');const OUT=process.env.OUT||'/workspace/work-t48/shots/ma/';
(async()=>{
  const sz=process.argv[2]||'1280x720';const [w,h]=sz.split('x').map(Number);
  const b=await launch();
  const {p,errs}=await game(b,w,h,{tankSpec:[['crucian',0,0,25]]});
  await p.evaluate(()=>{const S=__nkHF.S,cr=S.tank.filter(f=>f.k==='crucian');S.mb={n:5,cells:Array(25).fill(null)};cr.slice(0,25).forEach((f,i)=>S.mb.cells[i]=f.id);S.mbSeen={};S.xp=3000;__nkHF.save(1);NK_MB.open();});
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{NK_RT.isAdmin=()=>true;NK_RT.status=()=>'on';NK_MB.draw();document.querySelectorAll('.mbhint').forEach(e=>e.classList.remove('mbhint'));});
  await p.waitForTimeout(400);
  const st=()=>p.evaluate(()=>{const S=__nkHF.S,P=new Map(S.tank.map(f=>[f.id,f]));const cnt={};S.mb.cells.forEach(id=>{if(id==null)return;const f=P.get(id);const k='★'+(f.st+1);cnt[k]=(cnt[k]|0)+1;});const b4=document.querySelector('#mbBB .mb4');return {cnt,empty:S.mb.cells.filter(x=>x==null).length,btn:b4&&b4.textContent.replace(/\s+/g,' ').trim(),mbTot:S.mbTot,tank:S.tank.length,toast:[...document.querySelectorAll('.mbtoast')].map(e=>e.textContent)};});
  console.log('before',JSON.stringify(await st()));
  const click=async()=>{await p.evaluate(()=>{const l=document.getElementById('lvUp');if(l)l.remove();});const r=await p.evaluate(()=>{const e=document.querySelector('#mbBB .mb4').getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2];});if(w<800)await p.touchscreen.tap(r[0],r[1]);else await p.mouse.click(r[0],r[1]);};
  await click();await p.waitForTimeout(250);
  await p.screenshot({path:`${OUT}click-${sz}-mid.png`,timeout:120000});
  await p.waitForTimeout(2600);
  console.log('after1',JSON.stringify(await st()));
  await p.screenshot({path:`${OUT}click-${sz}-after.png`,timeout:120000});
  await p.waitForTimeout(800);
  console.log('direct',JSON.stringify(await p.evaluate(()=>{const e=document.querySelector('#mbBB .mb4').getBoundingClientRect();const top=document.elementFromPoint(e.left+e.width/2,e.top+e.height/2);return {top:top&&(top.id||top.className||top.tagName),r:[e.left,e.top,e.width,e.height]};})));await click();await p.waitForTimeout(300);console.log('toast2',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.mbtoast')].map(e=>e.textContent))));await p.waitForTimeout(2900);
  console.log('after2',JSON.stringify(await st()));
  // 판매 모드 줄 폭
  await p.evaluate(()=>document.querySelector('#mbBB .mb3').click());await p.waitForTimeout(400);
  const sm=await p.evaluate(()=>{const bb=document.getElementById('mbBB'),wd=document.getElementById('mbWood').getBoundingClientRect();const bs=[...bb.querySelectorAll('button')].map(x=>{const r=x.getBoundingClientRect();return {t:x.textContent.trim(),l:r.left,r:r.right,cut:x.scrollWidth>x.clientWidth+.5};});return {wood:[wd.left,wd.right],btns:bs,has4:!!bb.querySelector('.mb4')};});
  console.log('sell',JSON.stringify(sm));
  await p.screenshot({path:`${OUT}click-${sz}-sell.png`,timeout:120000});
  console.log('errs',errs.length,errs.slice(0,3));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
