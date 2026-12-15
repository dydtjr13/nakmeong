// v303: 🧢 새 캐릭터 2종 — 비니 소년 · 비니 소녀 (힉스필드 3D 모델 · 뼈대 있음)
// 🧪 테스트 기능 「ch2」를 켜면 캐릭터 고르기에 나와요. 다른 유저 화면에는 LAB과 상관없이 보여요.
// 동물 캐릭터와 같은 길(NK_CHARS.buildAnimal)로 만들고, 움직임은 아래 anim()이 매 프레임 직접 잡아요.
// 자세는 '캐릭터 기준 회전'(앞 = +z, 앞으로 숙이기 = x축 음수)으로 적어요 → 팔·다리가 몸 안쪽으로 꺾이지 않아요.
(function(){if(!window.NK_CHARS||!window.THREE||window.NK_CH2)return;const T=THREE,V=T.Vector3,Q=T.Quaternion;
const LIST=[
 {id:'ch2-boy',n:'비니 소년',d:'파란 비니 · 털 후드 패딩',url:'assets/chars2/ch2-boy.glb?v303',hx:1.75},
 {id:'ch2-girl',n:'비니 소녀',d:'분홍 방울 비니 · 노란 패딩',url:'assets/chars2/ch2-girl.glb?v303',hx:1.7}];
const BY={};LIST.forEach(x=>BY[x.id]=x);
const H=1.7;/* 키 (월드 단위 · 의자·낚싯대와 맞춘 값) */
const CACHE={};function load(id){if(!CACHE[id])CACHE[id]=new Promise((ok,no)=>new T.GLTFLoader().load(BY[id].url,ok,undefined,no));return CACHE[id];}
// 자세 표 (캐릭터 기준 회전: [x,y,z] 라디안, z를 먼저 돌리고 x, 마지막에 y)
const P=window.NK_CH2P={
 armDown:.55,           // 팔 내리기 (A자 → 차렷에서 살짝 벌림)
 walkLeg:.5,walkKnee:.75,walkArm:.42,walkElb:.3,walkSpd:9,bob:.03,
 sitLeg:-1.45,sitKnee:-.05,sitY:-.12,sitSpread:.1,
 holdArm:[-.45,.22,0],holdFore:[-1.45,.55,0],   // 오른팔(왼팔은 좌우 거울): 위팔 살짝 앞 · 아래팔 배 앞으로 모아요
};
const _e=new T.Euler(),_q=new Q(),_q2=new Q();
function rq(out,x,y,z,zArm){/* Ry * Rx * Rz */out.setFromAxisAngle(new V(0,0,1),zArm||0);_q.setFromAxisAngle(new V(1,0,0),x);out.premultiply(_q);_q.setFromAxisAngle(new V(0,1,0),y);out.premultiply(_q);if(z){_q.setFromAxisAngle(new V(0,0,1),z);out.premultiply(_q);}return out;}
function setup(g,gl){const id=g.userData.ch2,o=T.SkeletonUtils.clone(gl.scene);o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true;const mt=m.material;if(mt){if(mt.map)mt.map.encoding=T.sRGBEncoding;mt.metalness=0;mt.roughness=.78;}}});
 o.updateMatrixWorld(true);const B=new T.Box3(),bn={},list=[];o.traverse(m=>{if(m.isBone){bn[m.name]=m;list.push(m);B.expandByPoint(m.getWorldPosition(new V()));}});
 const h=Math.max(.1,B.max.y-B.min.y),k=H/h*.955;o.scale.multiplyScalar(k);g.add(o);o.updateMatrixWorld(true);
 const oi=new Q();o.getWorldQuaternion(oi).invert();const Wr=new Map(),Lr=new Map(),Wp=new Map();
 list.forEach(b=>{const w=new Q();b.getWorldQuaternion(w);w.premultiply(oi);Wr.set(b,w);Lr.set(b,b.quaternion.clone());if(!(b.parent&&b.parent.isBone)){const pw=new Q();b.parent.getWorldQuaternion(pw);pw.premultiply(oi);Wp.set(b,pw);}});
 const st={o,bn,list,Wr,Lr,Wp,R:new Map(),cur:new Map(),Wc:new Map(),ph:0,y:0};g.userData.st=st;
 // 헬멧·배낭 수치: 머리·몸통 꼭짓점(기본 자세)을 rig 기준으로 모아 둬요 → 나중 아이템이 바로 맞아요
 try{const inv=new T.Matrix4().copy(g.matrixWorld).invert(),hi=list.indexOf(bn.Head),body=[bn.Spine,bn.Spine01,bn.Spine02,bn.Hips].map(b=>list.indexOf(b)),HP=[],BP=[],v=new V();
  o.traverse(m=>{if(!m.isSkinnedMesh)return;const sk=m.skeleton,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,pa=m.geometry.attributes.position;const ix=b=>sk.bones.indexOf(list[b]);const hI=ix(hi),bI=body.map(ix);
   for(let i=0;i<pa.count;i+=2){let wh=0,wb=0;const SI=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],SW=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];for(let j=0;j<4;j++){const s=SI[j],w=SW[j];if(s===hI)wh+=w;if(bI.includes(s))wb+=w;}if(wh<.5&&wb<.6)continue;v.fromBufferAttribute(pa,i);m.boneTransform(i,v);v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);(wh>=.5?HP:BP).push(v.x,v.y,v.z);}});
  g.userData._fit={h:[HP],b:[BP]};}catch(e){console.warn('ch2 fit',e);}
 g.userData.ready=1;}
function build(id){const g=new T.Group();g.userData.ch2=id;
 const fit=()=>g.userData._fit;Object.defineProperty(g.userData,'fitHead',{get:()=>fit()&&fit().h,set:()=>{},configurable:true});Object.defineProperty(g.userData,'fitBody',{get:()=>fit()&&fit().b,set:()=>{},configurable:true});
 const arm=new T.Object3D();arm.name='arm-right';arm.position.set(-.3,1.05,0);g.add(arm);const head=new T.Object3D();head.name='head';head.position.set(0,1.35,0);g.add(head);
 g.userData.anim=anim;load(id).then(gl=>setup(g,gl)).catch(e=>console.warn('ch2 load',id,e));return g;}
// 낚싯대 쥐는 곳: 오른손을 매 프레임 따라가는 빈 축
function paw(rig){const pv=new T.Group();pv.name='paw';pv.userData.tip=new V();pv.userData.qUp=new Q();rig.add(pv);rig.userData.pawN=pv;return pv;}
function tgt(st,n,x,y,z,zArm){const b=st.bn[n];if(!b)return;let q=st.R.get(b);if(!q){q=new Q();st.R.set(b,q);}rq(q,x,y,z,zArm);}
function anim(c,dt){const g=c.rig,st=g&&g.userData.st;if(!st)return;dt=Math.min(.1,dt||0);
 const walk=c.cur==='walk',sit=c.cur==='sit',hold=!!(c.rod&&c.rod.visible)&&!walk,a=P.armDown,t=performance.now()/1000;st.R.forEach(q=>q.identity());
 if(walk)st.ph+=dt*P.walkSpd;const s=Math.sin(st.ph),cL=Math.cos(st.ph);
 // 다리
 if(sit){tgt(st,'LeftUpLeg',P.sitLeg,P.sitSpread,0);tgt(st,'RightUpLeg',P.sitLeg,-P.sitSpread,0);tgt(st,'LeftLeg',P.sitKnee,0,0);tgt(st,'RightLeg',P.sitKnee,0,0);}
 else if(walk){const l=-P.walkLeg*s,r=P.walkLeg*s;tgt(st,'LeftUpLeg',l,0,0);tgt(st,'RightUpLeg',r,0,0);tgt(st,'LeftLeg',l+P.walkKnee*Math.max(0,-cL),0,0);tgt(st,'RightLeg',r+P.walkKnee*Math.max(0,cL),0,0);}
 // 팔 (오른팔 = -x 쪽, 왼팔 = +x 쪽 · 왼팔은 y·z 부호를 뒤집어요)
 if(hold){const A=P.holdArm,F=P.holdFore;tgt(st,'RightArm',A[0],A[1],A[2],a);tgt(st,'RightForeArm',F[0],F[1],F[2],a);tgt(st,'LeftArm',A[0],-A[1],-A[2],-a);tgt(st,'LeftForeArm',F[0],-F[1],-F[2],-a);}
 else{const w=walk?P.walkArm*s:0,e=walk?P.walkElb:.12;tgt(st,'RightArm',-w,0,0,a);tgt(st,'LeftArm',w,0,0,-a);tgt(st,'RightForeArm',-w-e,0,0,a);tgt(st,'LeftForeArm',w-e,0,0,-a);}
 if(!walk&&!sit&&!hold)tgt(st,'Spine',Math.sin(t*1.7)*.02,0,0);if(walk)tgt(st,'Spine',.04,.05*s,0);
 // 부드럽게 이어요
 const k=Math.min(1,dt*14);st.R.forEach((q,b)=>{let cu=st.cur.get(b);if(!cu){cu=q.clone();st.cur.set(b,cu);}cu.slerp(q,k);});
 for(const b of st.list){const pw=b.parent&&b.parent.isBone?st.Wc.get(b.parent):st.Wp.get(b);const cu=st.cur.get(b);let lq;
  if(cu&&pw){lq=b.quaternion.copy(pw).invert().multiply(_q2.copy(cu).multiply(st.Wr.get(b)));}else b.quaternion.copy(st.Lr.get(b));
  let w=st.Wc.get(b);if(!w){w=new Q();st.Wc.set(b,w);}w.copy(pw||st.Wr.get(b)).multiply(b.quaternion);}
 const ty=sit?P.sitY:walk?Math.abs(cL)*P.bob:0;st.y+=(ty-st.y)*k;g.position.y=st.y;g.rotation.z=0;
 // 낚싯대: 오른손 위치로
 const pv=g.userData.pawN,hd=st.bn.RightHand;if(pv&&hd){hd.updateWorldMatrix(true,false);const v=hd.getWorldPosition(new V());g.worldToLocal(v);pv.position.copy(v);}}
const orig=NK_CHARS.buildAnimal;NK_CHARS.buildAnimal=function(id){return BY[id]?build(id):orig.apply(this,arguments);};
if(window.NK_RODHAND){const op=NK_RODHAND.paw;NK_RODHAND.paw=function(rig,id){return BY[id]?paw(rig):op.apply(this,arguments);};}
window.NK_CH2={LIST,P,
 // KINDS 맨 뒤에 붙여요 (번호가 밀리지 않게) · lab:'ch2' = 테스트 기능에서 켜야 고를 수 있어요
 kinds(K){LIST.forEach(x=>{if(K.some(k=>k.oid===x.id))return;K.push({k:'character-male-a',n:x.n,d:x.d,s:1,animal:x.id,oid:x.id,th:x.id,lv:1,grp:'b',lab:'ch2',hx:x.hx});});},
 preload(){LIST.forEach(x=>load(x.id));}};
})();
