// 공용: 솔로 모드로 게임에 들어가기 (로컬/라이브)
const {chromium}=require('/workspace/work-admin-followup/pw/node_modules/playwright-core');
const fs=require('fs');
const PLAY=fs.readFileSync('/workspace/pip-check/play.json','utf8');
const AND_UA='Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36';
async function launch(){return chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']});}
async function enter(b,{w,h,base,save,errs,live}){
  const mob=w<800;
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:mob?(+process.env.MDPR||2):(+process.env.PDPR||1),isMobile:mob,hasTouch:mob,userAgent:mob?AND_UA:undefined,serviceWorkers:'block'});
  await ctx.route('**/*',r=>{const q=r.request(),u=q.url();
    if(q.method()!=='GET'&&q.method()!=='HEAD')return r.abort();
    const ok=live?/^(https:\/\/(fishcozy\.com|guide\.fishcozy\.com|fonts\.(googleapis|gstatic)\.com)|data:|blob:)/:/^(https?:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/;
    if(ok.test(u))return r.continue();return r.abort();});
  if(ctx.routeWebSocket)await ctx.routeWebSocket(/.*/,ws=>ws.close());
  const p=await ctx.newPage();
  p.on('pageerror',e=>errs&&errs.push('pageerror: '+(e.message||'').slice(0,300)));
  p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/Failed to load resource|ERR_FAILED|net::|favicon|WebSocket|Content Security Policy/.test(t))errs&&errs.push('console: '+t.slice(0,300));if(/\[farm\]/.test(t))console.log('  >',t.slice(0,300));});
  await p.goto(base+'?solo=1',{timeout:120000,waitUntil:'domcontentloaded'});
  await p.evaluate(([pl,sv])=>{try{localStorage.clear();localStorage.setItem('nk_solo','1');localStorage.setItem('nk_tut25',JSON.stringify({i:99,chk:1}));localStorage.setItem('nk_play_cache',pl);localStorage.setItem('nakmeong_solo',sv);}catch(e){}},[PLAY,JSON.stringify(save||{nick:'낚시왕곰'})]);
  await p.reload({timeout:120000,waitUntil:'domcontentloaded'});
  await startGame(p);
  return {ctx,p};
}
async function startGame(p){
  await p.waitForFunction(()=>document.getElementById('go')&&!document.getElementById('go').disabled,null,{timeout:200000});
  await p.evaluate(()=>{const n=document.getElementById('stNick');if(n){n.value='낚시왕곰';n.dispatchEvent(new Event('input',{bubbles:true}));}document.getElementById('go').click();});
  for(let i=0;i<60;i++){await p.waitForTimeout(1000);
    const st=await p.evaluate(()=>{const s=document.getElementById('start');if(!s||getComputedStyle(s).display==='none'||!s.classList.contains('show'))return 'in';for(const q of ['[data-sx="guest"]','[data-sx="ch"]','[data-sx="start"]:not([disabled])','[data-sx="cont"]']){const e=document.querySelector(q);if(e&&e.offsetParent){e.click();return q;}}return 'wait';});
    if(st==='in')break;}
  await p.waitForTimeout(3000);
  await clean(p);
}
async function clean(p){await p.evaluate(()=>{document.querySelectorAll('[id^=gd],#tq>*').forEach(e=>e.style.display='none');const st=document.getElementById('start');if(st){st.classList.remove('show');st.style.display='none';}document.querySelectorAll('.modal.show').forEach(m=>{if(m.id!=='confirm')m.classList.remove('show');});});}
module.exports={launch,enter,startGame,clean};
