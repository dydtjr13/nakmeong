// 한 번에 합성 = 하나씩 합성? (같은 시작 상태·같은 난수로 두 방식을 따로 돌려서 비교)
const {launch,game}=require('./lib.js');
const fs=require('fs');
const OUT='/workspace/work-t48/shots/ma/eq/';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const sc=process.argv[2], mode=process.argv[3]; // mode: seq | all
  const b=await launch();
  const spec=[['crucian',0,0,16],['crucian',0,1,5],['carp',1,0,5],['trout',4,3,4],['bass',2,0,2]];
  const {p,errs}=await game(b,1280,720,{tankSpec:spec,coins:500000});
  const R=await p.evaluate(async([sc,mode])=>{
    const S=__nkHF.S;
    S.nid=500000;const mk=(k,g,st,vr,cm)=>({id:S.nid++,k,g,cm,st,v:100+cm,price:130,sale:false,t:1,...(vr?{vr}:{})});
    const extra=[];
    if(sc==='variants'){extra.push(mk('crucian',0,4,'black',50),mk('crucian',0,4,'black',55),mk('carp',1,4,'pink',60),mk('carp',1,4,'pink',61),mk('trout',4,4,'gold',70),mk('trout',4,4,'gold',71),mk('bass',2,4,'rainbow',80),mk('bass',2,4,'rainbow',81),mk('crucian',0,4,'rainbow',82),mk('crucian',0,4,'rainbow',83));}
    S.tank.push(...extra);
    const byK=(k,st)=>S.tank.filter(f=>f.k===k&&f.st===st&&!f.vr);
    const cr0=byK('crucian',0),cr1=byK('crucian',1),ca0=byK('carp',0),tr3=byK('trout',3),ba0=byK('bass',0);
    let ids=[...cr0.slice(0,13),...cr1.slice(0,4),...ca0.slice(0,5),...tr3.slice(0,3)].map(f=>f.id);
    if(sc==='variants')ids=[...extra.map(f=>f.id),...tr3.slice(0,4).map(f=>f.id),...cr0.slice(0,3).map(f=>f.id)];
    if(sc==='tier4'){const t4=S.tank.filter(f=>f.k==='trout');t4.forEach(f=>f.st=4);ids=t4.map(f=>f.id).concat(cr0.slice(0,4).map(f=>f.id));}
    S.mb={n:5,cells:Array(25).fill(null)};
    let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
    const order=[...Array(25).keys()].sort(()=>rnd()-.5);
    ids.forEach((id,i)=>S.mb.cells[order[i]]=id);
    S.coins=500000;S.mbSeen={};S.xp=0;S.mbTot=sc==='grow'?996:0;
    NK_MB.cfg.luck=sc==='luck'?0.5:NK_MB.cfg.luck;
    if(sc==='count'||sc==='conn'||sc==='countconn'){S.mbInf='off';}
    const info={};info.c1=S.mb.cells.filter(x=>x!=null).length;info.ids=ids.length;
    if(sc==='count'){NK_MB.left();S.mbd.used=S.mbd.used+0;info.total=NK_MB.total();S.mbd.used=info.total-5;}
    NK_MB.draw&&0;
    const pl0=NK_MB.allPlan();info.pairs0=pl0.all;info.n0=pl0.n;
    if(sc==='coin'){// 앞 3쌍 값만큼의 골드
      const P=new Map(S.tank.map(f=>[f.id,f]));const costs=pl0.pairs.map(pr=>NK_MB.mergeCost(P.get(S.mb.cells[pr.from]),P.get(S.mb.cells[pr.to])));info.costs=costs;
      S.coins=costs.slice(0,3).reduce((a,c)=>a+c,0)+1;info.coins=S.coins;}
    // 서버 연결 흉내 (conn): 보낸 횟수 기록
    info.ops=[];
    if(sc==='locked'){}
    NK_MB.open();
    await new Promise(r=>setTimeout(r,800));
    if(sc==='conn'){NK_RT.mode='on';NK_RT.clockSkew=0;NK_RT.mbSync=op=>{info.ops.push(JSON.stringify(op));return true;};
      const d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);dispatchEvent(new CustomEvent('nk-rt-mb',{detail:{d,used:0,fish:0,ads:0,sup:false}}));info.left0=NK_MB.left();info.total=NK_MB.total();}
    await new Promise(r=>setTimeout(r,300));
    info.c2=S.mb.cells.filter(x=>x!=null).length;info.openState=NK_MB.isOpen();
    if(sc!=='locked'){NK_MB.setAllOn(true);}
    // 난수 고정
    let a=123456789;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    // 저장 횟수 세기
    let saves=0;const sv=window.__nkMB.save;window.__nkMB.save=function(){saves++;return sv.apply(this,arguments);};
    const plan=NK_MB.allPlan();info.pairs=plan.pairs.map(x=>x.from+'>'+x.to);info.planN=plan.n;info.planAll=plan.all;info.planCost=plan.cost;info.planWhy=plan.why;
    let done=0,ret=null;
    if(mode==='seq'){for(const pr of plan.pairs){if(!NK_MB.mergeOne(pr.from,pr.to))break;done++;}}
    else{ret=NK_MB.mergeAll();done=ret.done;}
    info.done=done;info.ret=ret;info.savesSync=saves;
    await new Promise(r=>setTimeout(r,3500));
    window.__nkMB.save=sv;
    // 비교용 덤프
    const SKIP=new Set(['t','ts','at','sdt','last','sd','_t','updated','ver']);
    const strip=(o)=>JSON.parse(JSON.stringify(o,(k,v)=>SKIP.has(k)?undefined:v));
    const norm=o=>{let t=JSON.stringify(o);const nw=[...new Set((t.match(/\b5\d{5}\b/g)||[]))].map(Number).sort((a,b)=>a-b);nw.forEach((id,i)=>{t=t.replace(new RegExp('\\b'+id+'\\b','g'),String(900000+i+1));});return JSON.parse(t);};
    const dump0={tank:strip([...S.tank].sort((x,y)=>x.id-y.id)),mb:strip(S.mb),coins:S.coins,earned:S.earned,mbTot:S.mbTot,mbd:strip(S.mbd),mbOff:strip(S.mbOff||null),mbSeen:strip(S.mbSeen),xp:S.xp,titles:strip(S.myTitles||[]),dex:strip(S.dex),fz:strip(S.fz||null),nSell:S.sold,ilog:null};
    const dump=norm(dump0);try{dump.ilog=norm(strip((S.ilog||S.ilogs||[]).slice(-60)));}catch(e){}
    info.nidDelta=S.nid-500000;info.cells=S.mb.cells.filter(x=>x!=null).length;info.n=S.mb.n;
    info.left1=NK_MB.left();
    info.locked=sc==='locked'?NK_MB.allOpen():null;
    return {info,dump};
  },[sc,mode]);
  fs.writeFileSync(OUT+sc+'-'+mode+'.json',JSON.stringify(R,null,1));
  console.log(sc,mode,JSON.stringify(R.info).slice(0,500),'errs',errs.length);
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
