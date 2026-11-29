// 한 번에 합성 — 크기별 수치 (PC·모바일)
const {launch,game}=require('./lib.js');
const fs=require('fs');
const OUT=process.env.OUT||'/workspace/work-t48/shots/ma/';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const sz=process.argv[2]||'1280x720', state=process.argv[3]||'admin', shot=process.argv[4]||'';
  const [w,h]=sz.split('x').map(Number);
  const b=await launch();
  const {p,errs}=await game(b,w,h,{tankSpec:[['crucian',0,0,25],['carp',1,0,5],['trout',4,0,3],['bass',0,0,4]]});
  await p.evaluate(([state])=>{
    const S=__nkHF.S, cr=S.tank.filter(f=>f.k==='crucian');
    S.mb=S.mb||{}; S.mb.n=5; S.mb.cells=Array(25).fill(null);
    cr.slice(0,25).forEach((f,i)=>S.mb.cells[i]=f.id);
    __nkHF.save(1);
  },[state]);
  await p.evaluate(()=>NK_MB.open());
  if(state==="admin")await p.evaluate(()=>{NK_RT.isAdmin=()=>true;NK_RT.status=()=>"on";NK_MB.draw();});
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{document.querySelectorAll('#mbd .mbcell.mbhint, #mbd .mbti.mbhint').forEach(e=>{e.classList.remove('mbhint')});});
  await p.evaluate(()=>dispatchEvent(new Event('resize')));
  await p.waitForTimeout(500);
  const hov=w>=900;
  if(hov){const bx=await p.evaluate(()=>{const r=document.querySelector('#mbBB .mb4').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});await p.mouse.move(bx[0],bx[1]);await p.waitForTimeout(300);}
  const M=await p.evaluate(()=>{
    const W=innerWidth,H=innerHeight;
    const vis=e=>{if(!e||!e.getClientRects().length)return false;const c=getComputedStyle(e);return c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>0.05;};
    const q=e=>{const r=e.getBoundingClientRect();return {l:+r.left.toFixed(1),t:+r.top.toFixed(1),r:+r.right.toFixed(1),b:+r.bottom.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)};};
    const ix=(a,c)=>a.r>c.l+0.5&&a.l<c.r-0.5&&a.b>c.t+0.5&&a.t<c.b-0.5;
    const wood=q(document.getElementById('mbWood')), bbE=document.getElementById('mbBB'), row=q(bbE);
    const btns=[...bbE.querySelectorAll('button')].map(x=>({c:x.className.trim(),txt:x.textContent.replace(/\s+/g,' ').trim(),...q(x),cut:x.scrollWidth>x.clientWidth+.5}));
    const b4=btns.find(x=>/mb4/.test(x.c)), others=btns.filter(x=>!/mb4/.test(x.c));
    // 버튼들이 이루는 실제 범위
    const bl=Math.min(...btns.map(x=>x.l)), br=Math.max(...btns.map(x=>x.r)), bt=Math.min(...btns.map(x=>x.t)), bbm=Math.max(...btns.map(x=>x.b));
    const rowsY=[...new Set(btns.map(x=>x.t))].sort((a,c)=>a-c);
    const rowsInfo=rowsY.map(y=>{const L=btns.filter(x=>x.t===y);return {y,n:L.length,l:Math.min(...L.map(x=>x.l)),r:Math.max(...L.map(x=>x.r)),ctr:+(((Math.min(...L.map(x=>x.l))+Math.max(...L.map(x=>x.r)))/2)-(wood.l+wood.r)/2).toFixed(1)};});
    const gapsH=[];rowsY.forEach(y=>{const L=btns.filter(x=>x.t===y).sort((a,c)=>a.l-c.l);for(let i=0;i<L.length-1;i++)gapsH.push(+(L[i+1].l-L[i].r).toFixed(1));});
    const hs=[...new Set(btns.map(x=>x.h))];
    // 겹침
    const ovBtn=[];for(let i=0;i<btns.length;i++)for(let j=i+1;j<btns.length;j++)if(ix(btns[i],btns[j]))ovBtn.push(btns[i].txt+'|'+btns[j].txt);
    const ids=['chat','mbSide','mbSide2','mbLvP','mbWood','mbCntM','mbTfM'];
    const ov={};ids.forEach(id=>{const e=document.getElementById(id);if(!vis(e))return;const a=q(e);if(a.w<8||a.h<8)return;const hit=btns.some(x=>ix(x,a));if(hit)ov[id]=a;});
    const mq=document.querySelector('#mbd .mbq.mob');const qm=vis(mq)?q(mq):null;
    const ovQ=qm&&btns.some(x=>ix(x,qm));
    const tip=document.getElementById('mbTip');let tipM=null;
    if(tip&&tip.classList.contains('show')){const tq=q(tip);const o=[];['chat','mbSide','mbSide2','mbBB'].forEach(id=>{const e=document.getElementById(id);if(!vis(e))return;const a=q(e);if(ix(tq,a))o.push(id);});
      tipM={...tq,clip:tq.l<-.5||tq.t<-.5||tq.r>W+.5||tq.b>H+.5,ov:o,ovWood:ix(tq,wood),txt:tip.textContent.slice(0,80)};}
    const chat=document.getElementById('chat');
    return {size:W+'x'+H,
      wood,row,woodCtrOff:+(((wood.l+wood.r)/2)-W/2).toFixed(1),
      rowW:row.w,woodW:wood.w,rowLeWood:row.w<=wood.w+.5,
      btnSpan:{l:+bl.toFixed(1),r:+br.toFixed(1),w:+(br-bl).toFixed(1)},
      spanInWood:bl>=wood.l-.5&&br<=wood.r+.5,
      rowsInfo,gapsH,gapsUniform:gapsH.every(g=>Math.abs(g-gapsH[0])<=.5),hs,
      wrap:bbE.classList.contains('wrap'),fs:getComputedStyle(bbE.querySelector('.mb4')||bbE.querySelector('button')).fontSize,
      textCut:btns.filter(x=>x.cut).map(x=>x.txt),
      clip:btns.filter(x=>x.l<-.5||x.r>W+.5||x.t<-.5||x.b>H+.5).map(x=>x.txt),
      ovBtn,ovOther:Object.keys(ov),ovQ:!!ovQ,
      b4:b4&&{c:b4.c,txt:b4.txt,w:b4.w,h:b4.h},
      woodBelowRow:wood.b<=row.t+.5,
      docScrollX:document.documentElement.scrollWidth>W+1,docScrollY:document.documentElement.scrollHeight>H+1,
      tip:tipM,chat:vis(chat)?q(chat):null,errs:0};
  });
  M.errs=errs.length;M.errList=errs.slice(0,3);
  if(shot){await p.screenshot({path:`${OUT}ma-${sz}-${state}.png`,timeout:120000});}
  fs.writeFileSync(`${OUT}ma-${sz}-${state}.json`,JSON.stringify(M,null,1));
  console.log(sz,state,JSON.stringify({rowW:M.rowW,woodW:M.woodW,le:M.rowLeWood,span:M.btnSpan.w,spanIn:M.spanInWood,rows:M.rowsInfo,wrap:M.wrap,fs:M.fs,cut:M.textCut,clip:M.clip,ovB:M.ovBtn,ovO:M.ovOther,ovQ:M.ovQ,hs:M.hs,gapU:M.gapsUniform,tip:M.tip&&{clip:M.tip.clip,ov:M.tip.ov},errs:M.errs}));
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
