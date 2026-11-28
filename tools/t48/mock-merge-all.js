// 3번 시안: 합성판 「한 번에 합성」 버튼 (실제 합성판 화면에 시안용 요소만 끼워 넣어 찍어요 · 코드에는 적용 안 함)
const {launch,game}=require('./lib.js');const fs=require('fs');
const OUT='/workspace/work-t48/mock/';
const CSS=`
#mbd .mkBtn{border:0;border-radius:15px;font-weight:900;font-size:15px;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 10px;background:linear-gradient(#f6b76b,#e8784a);box-shadow:0 3px 0 #b85a2a,0 6px 14px rgba(232,120,74,.28);white-space:nowrap;font-family:inherit}
#mbd .mkBtn b{font-size:12px;background:rgba(255,255,255,.28);border-radius:999px;padding:2px 9px;font-weight:900}
#mbd .mkBtn.lock{background:linear-gradient(#cfc6d8,#b3a8c2);box-shadow:0 3px 0 #8f84a0;color:#fff}
#mbd .mkBtn.off{opacity:.55;box-shadow:0 3px 0 #b85a2a55;cursor:default}
#mbd .mkBtn.lock b{background:rgba(60,40,90,.28)}
#mbd .mkChip{font-size:10.5px;font-weight:900;color:#fff;background:#8a63d2;border-radius:999px;padding:2px 9px}
#mbd .mkChip.lock{background:#a08a70}
#mbd .mkTx{margin:0 0 9px;font-size:12.5px;font-weight:700;color:#6a5a4c;line-height:1.45;white-space:normal}
#mbd .mkSub{margin-top:7px;text-align:center;font-size:11.5px;font-weight:800;color:#a08a70}
#mbd .mkSub em{font-style:normal;color:#e8784a}
#mbd .mbbb.mkWrap{flex-wrap:wrap}
#mbd .mbbb .mkM{flex:0 0 100%;position:relative}
#mbd .mbbb .mkM .mkChip{position:absolute;right:10px;top:50%;transform:translateY(-50%)}
`;
(async()=>{const b=await launch();const sz=process.argv[2];const state=process.argv[3];const [w,h]=sz.split('x').map(Number);const pc=w>=900;
const {p}=await game(b,w,h,{tankSpec:[['crucian',0,0,25],['carp',1,0,5],['trout',4,0,3],['bass',0,0,4]]});
await p.evaluate(()=>NK_MB.open());await p.waitForTimeout(1500);
for(let i=0;i<25;i++){await p.evaluate(()=>{const t=document.querySelector('#mbd .mbti');t&&t.click();});await p.waitForTimeout(60);}
await p.waitForTimeout(3800);
if(state==='after'){await p.evaluate(()=>{const S=__nkHF.S,cells=S.mb.cells;const ids=cells.filter(x=>x!=null);const keep=ids.slice(0,13),drop=ids.slice(13);const set=new Set(drop);
  // 12짝 → ★2 12마리 + 남은 ★1 1마리 (남은 12칸은 비어요)
  keep.slice(0,12).forEach(id=>{const f=S.tank.find(x=>x.id===id);if(f)f.st=1;});
  S.tank=S.tank.filter(f=>!set.has(f.id)||false);
  // 12쌍의 반대쪽 칸은 사라진 것 → 나머지 12마리를 tank 에서 제거했으므로 cells 에서도 비움
  for(let i=0;i<cells.length;i++){if(cells[i]!=null&&set.has(cells[i]))cells[i]=null;}
  // 보기 좋게: 남은 13마리를 앞에서부터 모아요
  const left=cells.filter(x=>x!=null);for(let i=0;i<cells.length;i++)cells[i]=left[i]!=null?left[i]:null;});
  await p.evaluate(()=>dispatchEvent(new Event('resize')));await p.waitForTimeout(600);}
const locked=state==='locked';
await p.evaluate(([pc,locked,after,CSS])=>{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const pairs=after?0:12;
  if(pc){const side=document.getElementById('mbSide');const sec=document.createElement('div');sec.className='mbsec mkAll';
   sec.innerHTML=`<h4><span>⚡ 한 번에 합성</span>${locked?'<span class="mkChip lock">🔒 진주 패키지</span>':'<span class="mkChip">관리자</span>'}</h4><p class="mkTx">판 위의 <b>같은 물고기 · 같은 단계</b> 짝을 가능한 만큼 모두 합쳐요.</p><button type="button" class="mkBtn${locked?' lock':''}${after?' off':''}" ${after?'disabled':''}>${locked?'🔒 한 번에 합성':'⚡ 한 번에 합성'}<b>${after?'합칠 짝 없음':pairs+'쌍'}</b></button><div class="mkSub">${locked?'진주 패키지를 사면 열려요':after?'방금 <em>12쌍</em> 합성 · 횟수 12회 · 골드 0':'골드 <em>0</em> · 합성 횟수 <em>12회</em> 사용'}</div>`;
   side.appendChild(sec);}
  else{const bb=document.getElementById('mbBB');bb.classList.add('mkWrap');const btn=document.createElement('button');btn.type='button';btn.className='mkM mkBtn'+(locked?' lock':'')+(after?' off':'');if(after)btn.disabled=true;btn.innerHTML=(locked?'🔒 한 번에 합성':'⚡ 한 번에 합성')+(locked?'':`<b>${after?'합칠 짝 없음':pairs+'쌍'}</b>`)+(locked?'<span class="mkChip lock">진주 패키지</span>':'');bb.insertBefore(btn,bb.firstChild);}
  dispatchEvent(new Event('resize'));},[pc,locked,state==='after',CSS]);
await p.waitForTimeout(900);
if(state==='after'){await p.evaluate(()=>{const w=document.getElementById('mbWood').getBoundingClientRect(),d=document.createElement('div');d.className='mbtoast';d.innerHTML='⚡ 12쌍 합성! <b>★1 → ★2</b> ×12';d.style.left=(w.left+w.width/2)+'px';d.style.top=(w.top+Math.min(64,w.height*.18))+'px';document.getElementById('mbd').appendChild(d);});await p.waitForTimeout(300);}
// 수치: 버튼 가운데·잘림·겹침
const M=await p.evaluate(()=>{const W=innerWidth,H=innerHeight;const q=e=>{const r=e.getBoundingClientRect();return {l:+r.left.toFixed(1),t:+r.top.toFixed(1),r:+r.right.toFixed(1),b:+r.bottom.toFixed(1)}};
 const btn=document.querySelector('#mbd .mkBtn'),wood=document.getElementById('mbWood'),bb=document.getElementById('mbBB');const bq=q(btn),wq=q(wood);const out={btn:bq,wood:wq,
  btnCenterX:+((bq.l+bq.r)/2-W/2).toFixed(1),woodCenterX:+((wq.l+wq.r)/2-W/2).toFixed(1)};
 const pcSide=document.getElementById('mbSide');if(btn.closest('#mbSide')){const sq=q(btn.closest('.mkAll')),sd=q(pcSide);out.cardCenterInSide=+((sq.l+sq.r)/2-(sd.l+sd.r)/2).toFixed(1);out.btnCenterInCard=+((bq.l+bq.r)/2-(sq.l+sq.r)/2).toFixed(1);out.cardBottom=sq.b;out.sideBottom=sd.b;out.cardInView=sq.b<=H&&sq.r<=W;
  const secs=[...pcSide.querySelectorAll('.mbsec')].filter(e=>e.offsetParent).map(q);out.secOverlap=secs.some((a,i)=>secs.some((c,j)=>j>i&&a.r>c.l&&c.r>a.l&&a.b>c.t+1&&c.b>a.t+1));}
 else{const bbq=q(bb);out.footer=bbq;out.btnCenterInFooter=+((bq.l+bq.r)/2-(bbq.l+bbq.r)/2).toFixed(1);out.footerBottom=bbq.b;
  const others=[...bb.querySelectorAll('button')].filter(e=>e!==btn).map(q);out.overlapWithOthers=others.some(o=>bq.r>o.l&&o.r>bq.l&&bq.b>o.t+1&&o.b>bq.t+1);
  const sec=q(document.querySelector('#mbd .mbsec.mbq.mob'));out.gapSecToBtn=+(bq.t-sec.b).toFixed(1);out.woodToSec=+(sec.t-wq.b).toFixed(1);out.btnW=bq.r-bq.l;}
 // 글자 잘림
 out.textCut=btn.scrollWidth>btn.clientWidth+1;out.clipBtn=bq.l<0||bq.r>W||bq.t<0||bq.b>H;out.mbcmp=document.getElementById('mbd').classList.contains('mbcmp');out.cs=document.getElementById('mbGrid').children[0].getBoundingClientRect().width;return out;});
const name=`${OUT}mock-${w}-${state}.png`;await p.screenshot({path:name});fs.writeFileSync(`${OUT}mock-${w}-${state}.json`,JSON.stringify(M,null,1));console.log(name,JSON.stringify(M));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
