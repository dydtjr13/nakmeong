// 메뉴 항목 클릭 시 메뉴가 닫히는지 (PC 드롭다운 · 휴대폰 menu-open)
const {launch,game}=require('./lib.js');
(async()=>{const b=await launch();const [w,h]=(process.argv[2]||'1280x720').split('x').map(Number);const mob=w<800;
const {p,errs}=await game(b,w,h,{});const R={size:w+'x'+h,items:{}};
const isOpen=()=>p.evaluate(()=>({pc:document.getElementById('mDrop51').classList.contains('open'),mob:document.body.classList.contains('menu-open')}));
let ids=await p.evaluate(()=>[...document.querySelectorAll('#mDrop51>button')].map(e=>e.id));if(process.env.IDS)ids=process.env.IDS.split(',');
for(const id of ids){
 await p.evaluate(()=>{document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'));document.body.classList.remove('menu-open');document.getElementById('mDrop51').classList.remove('open');});await p.waitForTimeout(150);
 for(let t=0;t<3;t++){if(mob)await p.mouse.click(w-30,28);else await p.evaluate(()=>document.getElementById('bMenu51').click());await p.waitForTimeout(450);const vis=await p.evaluate(id=>{const e=document.getElementById(id);return !!(e&&e.getBoundingClientRect().width);},id);if(vis)break;await p.evaluate(()=>{document.body.classList.remove('menu-open');document.getElementById('mDrop51').classList.remove('open');});await p.waitForTimeout(300);}
 const before=await isOpen();
 const r=await p.evaluate(id=>{const e=document.getElementById(id);if(!e)return [0,0,0];const q=e.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,q.width]},id);
 if(!r[2]){R.items[id]={skip:'안 보임'};continue;}
 await p.mouse.click(r[0],r[1]);await p.waitForTimeout(600);
 const after=await isOpen();const modals=await p.evaluate(()=>[...document.querySelectorAll('.modal.show')].map(m=>m.id));
 R.items[id]={beforeOpen:mob?before.mob:before.pc,afterOpen:mob?after.mob:after.pc,modals};
}
R.bad=Object.entries(R.items).filter(([k,v])=>!v.skip&&(!v.beforeOpen||v.afterOpen)).map(x=>x[0]);R.errs=errs;
console.log(JSON.stringify(R));await b.close();})();
