const {launch,enter}=require('./boot.js');
const BASE=process.env.BASEURL||(process.env.LIVE?'https://fishcozy.com/':'http://127.0.0.1:18480/nakmeong.html');
function tank(spec){ // spec: [[k,g,st,count]]
  const L=[];let id=91000;for(const [k,g,st,n] of spec)for(let i=0;i<n;i++)L.push({id:id++,k,g,cm:30+i,st,v:100,sale:false,t:Date.now()});return L;}
async function game(b,w,h,{tankSpec=null,coins=500000,xp=0}={}){const errs=[];
  const {ctx,p}=await enter(b,{w,h,base:BASE,save:{nick:'낚시왕곰',coins},errs,live:!!process.env.LIVE});
  if(tankSpec)await p.evaluate(([t,xp])=>{const S=__nkHF.S;S.tank=t;S.dex=S.dex||{};t.forEach(f=>{S.dex[f.k]=S.dex[f.k]||{n:0,max:0,gr:[0,0,0,0,0]};S.dex[f.k].n+=40;});if(xp)S.xp=xp;__nkHF.save(1);},[tank(tankSpec),xp]);
  await p.waitForTimeout(800);return {ctx,p,errs};}
module.exports={launch,game,tank};
