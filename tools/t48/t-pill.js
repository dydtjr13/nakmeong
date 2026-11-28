const {launch,game}=require('./lib.js');const fs=require('fs');
(async()=>{const b=await launch();const sz=process.argv[2]||'1280x720';const [w,h]=sz.split('x').map(Number);const mob=w<800;
const {p,errs}=await game(b,w,h,{});const R={size:sz};
await p.evaluate(()=>{const RT=window.NK_RT;RT.status=()=> 'on';RT.by={1:3,2:2,7:4,20:1,21:5};RT.serverId=()=>21;RT.count=()=>5;});
await p.waitForFunction(()=>{const e=document.getElementById('rtPill');return e&&e.classList.contains('rpvT');},null,{timeout:20000});
await p.waitForTimeout(600);
const M=()=>p.evaluate(()=>{const W=innerWidth,H=innerHeight;const vis=e=>{if(!e||!e.getClientRects().length)return false;const c=getComputedStyle(e);return c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>.05;};
 const el=document.getElementById('rtPill'),pop=document.getElementById('rtPop');const r=e=>{const q=e.getBoundingClientRect();return {l:+q.left.toFixed(1),t:+q.top.toFixed(1),r:+q.right.toFixed(1),b:+q.bottom.toFixed(1),w:+q.width.toFixed(1),h:+q.height.toFixed(1)}};
 const ids=['fishBtn','bShop','bTank','bAutoFish','bBox','bBag','chatBtn','emoFab','mStat','mSys','ssBtn','bMore','mMain','joy','equip','chat','wxCard','tq','tq25','mchTick','bDex','sitBtn','hfAct','hfCont','dcBtn','tutCard','annBar'];
 const hit=(a,r0)=>{const o=[];ids.forEach(id=>{const e=document.getElementById(id);if(!vis(e))return;const q=e.getBoundingClientRect();if(q.width<2||q.height<2)return;if(a===e)return;if(q.right>r0.l+1&&q.left<r0.r-1&&q.bottom>r0.t+1&&q.top<r0.b-1)o.push(id);});return o;};
 const out={pill:null,pillTxt:el&&el.textContent,popShown:false};
 if(vis(el)){const q=r(el);out.pill=q;out.pillOverlap=hit(el,q);out.pillClip=q.l<-.5||q.t<-.5||q.r>W+.5||q.b>H+.5;{const k=[...el.children].map(c=>c.getBoundingClientRect());const l=Math.min(...k.map(x=>x.left)),rr=Math.max(...k.map(x=>x.right));out.innerPadDiff=+((l-q.l)-(q.r-rr)).toFixed(1);out.textCut=el.scrollWidth>el.clientWidth+1;}}
 if(pop&&pop.classList.contains('show')){const q=r(pop);out.popShown=true;out.pop=q;out.popClip=q.l<-.5||q.t<-.5||q.r>W+.5||q.b>H+.5;out.popTxt=pop.innerText.replace(/\n+/g,' | ');out.popOverlapPill=!(q.r<=out.pill.l||q.l>=out.pill.r||q.b<=out.pill.t||q.t>=out.pill.b);out.popOverlap=hit(pop,q);{const ax=parseFloat(pop.style.getPropertyValue('--ax'));out.arrowOffset=+((q.l+ax)-(out.pill.l+out.pill.r)/2).toFixed(1);}out.popCenterOffset=Math.round(((q.l+q.r)/2)-(out.pill.l+out.pill.r)/2);}
 return out;});
R.idle=await M();await p.screenshot({path:`/workspace/work-t48/shots/pill-${sz}-0.png`});
const c=R.idle.pill;const cx=c.l+c.w/2,cy=c.t+c.h/2;
if(!mob){await p.mouse.move(cx,cy);await p.waitForTimeout(500);R.hover=await M();await p.screenshot({path:`/workspace/work-t48/shots/pill-${sz}-1.png`});
 await p.mouse.move(w/2,h/3);await p.waitForTimeout(400);R.afterLeave=await M();}
else{await p.touchscreen.tap(cx,cy);await p.waitForTimeout(500);R.tap=await M();await p.screenshot({path:`/workspace/work-t48/shots/pill-${sz}-1.png`});
 await p.touchscreen.tap(w/2,h/3);await p.waitForTimeout(400);R.afterOut=await M();
 await p.touchscreen.tap(cx,cy);await p.waitForTimeout(300);await p.touchscreen.tap(cx,cy);await p.waitForTimeout(300);R.tapTwice=await M();}
R.errs=errs;console.log(JSON.stringify(R));fs.writeFileSync(`/workspace/work-t48/shots/pill-${sz}.json`,JSON.stringify(R,null,1));await b.close();})().catch(e=>{console.error(e);process.exit(1)});
