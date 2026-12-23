// Old Tallow. The chandler of the founders kept pouring until he had poured
// himself. What walks is a hill of wax around a hearth, with every candle he
// still owes somebody burning on his back.
import {Warden,T,X,Y,Z,chain,TAU,ball,egg,cone,rope,join,spun,sheet,torn,set,rough,noise,cloud,hand,palm,limbWeights,carry,trickle,ride,touch,strap,flame,orb,brushed,embers,burn,hue,shade,blend,pair,ramp,sat,fall,wild,steps,sides,add3,wax,leather,bronze} from './kit.mjs'
const {sin,cos,min,max,abs,hypot}=Math
const H=.235
const joints={
 0:[0,.80,-.02],2:[0,1.24,-.02],17:[0,1.60,.12],1:[0,1.68,.20],20:[0,1.71,.30],
 3:[-.52,1.46,-.02],4:[-.74,1.02,-.08],5:[-.83,.60,.08],
 6:[.52,1.46,-.02],7:[.74,1.02,-.08],8:[.83,.60,.08],
 9:[-.24,.72,-.02],10:[-.32,.42,.05],11:[-.34,.13,-.02],
 12:[.24,.72,-.02],13:[.32,.42,.05],14:[.34,.13,-.02],
 15:[0,1.02,.16],16:[0,.80,.40],18:[0,.80,-.36],19:[0,1.05,.42],
 22:add3([-.83,.60,.08],palm(-1,H)),23:[0,2.06,.18],24:[0,1.63,.40],25:[0,1.45,.45],
 26:[-.085,1.862,.415],27:[.085,1.862,.415],28:[-.46,.84,.10],29:[.45,.84,.12]
}
const heart=[0,1.02,.36]
const runs=(x,y,z)=>.022*(noise(x*15,y*1.9,z*15)-.5)+.036*(noise(x*4.3,y*3.1,z*4.3+7)-.5)

export function tallow(){
 const w=new Warden('tallow',joints,11),flames=[]
 const lit=(bone,x,y,z,h,seed)=>flames.push([bone,x,y,z,h,seed])
 // Sways and sags: the belly hangs from the ribs and swings a little behind.
 const middle=(x,y,z)=>{
  const up=ramp(.78,1.28,y),b=sat(1.2*fall(hypot(x/.52,(y-1)/.42),.95)*ramp(-.08,.3,z))
  return blend({0:1-up,2:up},{15:1},b*.86)
 }
 const limb={}
 for(const s of sides){const a=s<0?3:6,l=s<0?9:12;limb[a]=limbWeights(2,[0,1,2].map(i=>[a+i,...joints[a+i]]),[.12,.1,.05]);limb[l]=limbWeights(0,[0,1,2].map(i=>[l+i,...joints[l+i]]),[.12,.08,.06])}

 const candle=(c,x,y,z,h,r,bone,{lean=[0,0],deep=.05,tone='candle'}={})=>{
  const m=chain(T(x,y,z),Z(lean[0]),X(lean[1]))
  c.add(set(m,rough(spun([[0,-deep],[r*1.9,-deep],[r*1.5,.0],[r*1.14,.035],[r,h*.4],[r*.95,h-.02],[r*1.12,h],[r*.78,h+.004],[r*.5,h-.016],[0,h-.02]]),(a,b,d)=>.009*(noise(a*40,b*7,d*40)-.5),.01)),{bone,tone,k:.035,soft:.015})
  // One side has burnt lower and runs over.
  const t=x*9+z*5
  c.add(set(m,rope([[r*.9*sin(t),h-.004,r*.9*cos(t),r*.3],[r*1.06*sin(t),h*.72,r*1.06*cos(t),r*.27],[r*1.1*sin(t),h*.45,r*1.1*cos(t),r*.38]])),{bone,tone,k:.012,soft:.015})
  const top=[m[4]*h+x,m[5]*h+y,m[6]*h+z]
  lit(typeof bone==='number'?bone:2,...top,min(.19,.075+r*1.6),x*7+z*13)
 }

 const body=w.lump(.025,c=>{
  const put=(s,bone,k=.12,tone='wax')=>c.add(rough(s,runs,.06),{bone,tone,k,soft:.06})
  put(egg(0,.80,-.04,.42,.25,.36),middle)
  put(egg(0,1.00,.08,.53,.40,.45),middle,.16)
  put(egg(0,1.34,-.05,.55,.33,.37),middle,.16)
  put(egg(0,1.54,-.20,.45,.27,.30),2,.14)
  put(cone([0,1.44,-.02],[0,1.70,.17],.29,.19),(x,y,z)=>pair(2,17,ramp(1.46,1.72,y)),.12)
  for(const s of sides){
   const a=s<0?3:6,l=s<0?9:12,arm=limb[a],leg=limb[l],[p,q,r]=[a,a+1,a+2].map(j=>joints[j]),[u,v,g]=[l,l+1,l+2].map(j=>joints[j])
   put(egg(s*.50,1.50,-.03,.27,.25,.27),(x,y,z)=>blend({2:1},{[a]:1},ramp(.34,.56,abs(x))),.13)
   put(cone(p,q,.20,.155),arm,.09)
   put(egg(s*.665,1.20,.0,.165,.21,.18),arm,.07)
   put(cone(q,add3(r,[0,.03,0]),.165,.118),arm,.07)
   put(egg(s*.80,.88,-.05,.185,.21,.19),arm,.08)
   put(egg(s*.77,1.01,-.17,.10,.10,.09),arm,.06)
   put(cone(u,v,.255,.205),leg,.12)
   put(cone(v,add3(g,[0,.0,0]),.205,.19),leg,.08)
   put(egg(s*.33,.45,.17,.15,.13,.12),leg,.07)
   // The feet have run out over the floor and set again.
   put(egg(s*.35,.075,.08,.235,.10,.33),l+2,.1)
   for(const [x,z,e] of [[-.13,.31,.085],[.0,.37,.095],[.13,.33,.09],[.22,.14,.08],[-.20,.05,.07],[.04,-.25,.09]])put(egg(s*(.35+x),.045,z+.03,e,.055,e*1.1),l+2,.06)
  }
  // The hearth, and what is left of the front of him, hanging across it.
  c.carve(egg(0,1.00,.40,.275,.255,.30),{tone:'hearth',k:.05})
  c.carve(egg(0,1.09,.22,.21,.20,.22),{tone:'hearth',k:.05})
  for(let i=0;i<13;i++){
   const t=i*2.4,q=.19*Math.sqrt(wild(i,3))
   c.add(egg(q*sin(t),.845+.04*wild(i,5),.30+q*cos(t)*.9,.055+.03*wild(i,1),.045+.02*wild(i,2),.055),{bone:15,tone:'coal',k:.008,soft:.02})
  }
 })
 // Everything that runs down over the body, each drip from its own spot.
 const under=carry(body),drip=(from,l,r,o={},run=trickle(body,from,l,r,o))=>body.add(run,{bone:o.bone??ride(run,under),tone:o.tone||'run',k:o.k??.035,soft:.03})
 for(const [i,x] of [-.235,-.13,-.02,.075,.185].entries()){
  const top=touch(body,[x*.95,1.27,1],[0,0,-1])
  if(!top)continue
  const low=[.80,1.02,.79,1.08,.86][i],z=top[2]-.012,out=.028*sin(i*2+1)
  body.add(rope([[top[0],1.275,z-.02,.043],[x,1.20,z+.012,.032],[x+out,1.12,z+.028,.0225],[x+out*1.5,(1.08+low)/2,z+.03,.019],[x+out,low+.05,z+.018,low<.9?.026:.02],[x+out*.6,low,z+.0,low<.9?.05:.024]],.02),{bone:15,tone:'run',k:.045,soft:.03})
 }
 const from=(x,y,z,d=[0,0,-1])=>touch(body,[x,y,z],d)
 for(let i=0;i<34;i++){
  const t=i*2.39996,front=cos(t),side=sin(t),y=1.60-.62*wild(i,7)**1.4
  if(front>.35&&abs(side)<.62&&y<1.36)continue
  const p=from(side*1.1,y,front*1.1,[-side,0,-front])
  if(p)drip(p,.12+.5*wild(i,8)**1.6,.012+.03*wild(i,9)**2.2,{sink:.42,k:.06})
 }
 for(const s of sides){
  // Curtains below the forearms and the elbows.
  for(let i=0;i<7;i++){const u=(i+.7*wild(i,s,3))/7,x=s*(.765+.07*u),y=1.02-.36*u,p=from(x,y,-.6,[0,0,1]);if(p)drip([p[0],p[1],p[2]+.02],.07+.26*wild(i,s,4)**1.5,.012+.016*wild(i,s,5),{k:.05})}
  for(let i=0;i<6;i++){const t=(i/6-.5+.09*wild(i,s,1))*4.4,p=from(s*.52+sin(t)*.8,1.52,cos(t)*.8,[-sin(t),0,-cos(t)]);if(p)drip(p,.12+.42*wild(i,s,6),.014+.026*wild(i,s,7)**2,{sink:.45,k:.06})}
  for(let i=0;i<5;i++){const t=(i/5-.5)*5+s,p=from(s*.31+sin(t)*.7,.56,cos(t)*.7,[-sin(t),0,-cos(t)]);if(p)drip(p,.2+.2*wild(i,s,8),.018+.01*wild(i,s,9))}
 }
 // Candles over the hump and the shoulders, small ones by the big ones.
 const stand=(x,z,h,r,bone)=>{const p=from(x,2.6,z,[0,-1,0]);if(p)candle(body,p[0],p[1],p[2],h,r,bone,{lean:[-x*.24,z*.3],deep:.07})}
 for(const [x,z,h,r] of [[-.30,-.26,.30,.050],[-.17,-.38,.20,.040],[-.40,-.14,.15,.042],[.0,-.33,.34,.056],[.15,-.42,.17,.038],[.27,-.24,.25,.046],[.40,-.20,.13,.040],[-.10,-.20,.12,.034],[.12,-.17,.19,.038],[-.26,-.08,.10,.034],[.27,-.06,.13,.036]])stand(x,z,h,r,2)
 for(const [x,z,h,r] of [[-.60,.0,.20,.046],[-.52,.12,.11,.036],[-.66,-.13,.12,.036]])stand(x,z,h,r,3)
 for(const [x,z,h,r] of [[.61,-.06,.17,.044],[.54,.10,.23,.044],[.68,.05,.10,.034]])stand(x,z,h,r,6)

 // A girdle of old leather over all of it, an iron plate for a buckle.
 const belt=w.lump(.023,c=>{
  const y=(x,z)=>.815+.035*z-.02*x
  const trunk=({bone,box:[a,,,b]})=>bone!==limb[3]&&bone!==limb[6]&&a<.57&&b>-.57
  c.add(strap(body,.032,(x,v,z)=>(v-y(x,z))/.062,{half:.062,lip:.012,around:trunk,box:[-.74,.62,-.66,.74,1.00,.74]}),{bone:middle,tone:'belt',k:0,soft:.03})
  const z=.545
  c.add(set(chain(T(0,.815,z),X(.12)),join([spun([[.062,-.02],[.105,-.02],[.105,.02],[.062,.02]],.006)].map(s=>set(X(TAU/4),s)))),{bone:0,tone:'iron',k:.004})
  c.add(cone([0,.90,z+.012],[0,.735,z+.02],.015,.012),{bone:0,tone:'iron',k:.004})
 })
 // The apron. Every spark of a long working life has gone through it.
 w.lump(.0185,c=>{
  const line=[[-.27,.83],[.27,.83],[.31,.62],[.30,.40],...torn(.29,-.29,.30,13,.13,4),[-.30,.42],[-.31,.62]]
  const z=(x,y)=>.50-.75*x*x+.05*(.83-y)+.018*sin(x*24+y*5)*ramp(.83,.45,y)+.03*(cloud(x*5,y*4,2)-.5)
  c.add(sheet(line,.0125,z,.008,.32),{bone:(x,y)=>pair(0,16,ramp(.82,.70,y)),tone:'apron',k:0})
  const back=[[-.24,.82],[.24,.82],[.28,.56],...torn(.27,-.27,.42,11,.15,9),[-.28,.56]]
  c.add(sheet(back,.0125,(x,y)=>-.44+.7*x*x-.07*(.82-y)+.02*sin(x*21+2)*ramp(.83,.5,y),.008,.32),{bone:(x,y)=>pair(0,18,ramp(.81,.68,y)),tone:'apron',k:0})
 })

 // The head has sunk forward. Brow, cheeks and beard all want to go down.
 const head=w.lump(.0132,c=>{
  const put=(s,bone=1,k=.05,tone='wax')=>c.add(rough(s,(x,y,z)=>.012*(noise(x*19,y*4,z*19)-.5)+.012*(noise(x*8,y*6,z*8)-.5),.03),{bone,tone,k,soft:.03})
  put(egg(0,1.90,.17,.205,.215,.225))
  put(cone([0,1.62,.10],[0,1.82,.17],.20,.19),(x,y)=>pair(17,1,ramp(1.6,1.78,y)),.08)
  put(rope([[-.20,1.925,.27,.040],[-.125,1.945,.39,.060],[-.04,1.902,.440,.052],[.04,1.902,.440,.052],[.125,1.945,.39,.060],[.20,1.925,.27,.040]],.02),1,.045)
  for(const s of sides){
   put(egg(s*.140,1.765,.315,.078,.125,.095),1,.05)
   put(rope([[s*.07,1.80,.43,.018],[s*.125,1.755,.415,.024],[s*.145,1.68,.37,.02]],.02),1,.03)
   put(egg(s*.155,1.665,.30,.052,.10,.07),(x,y)=>pair(1,24,.6*ramp(1.74,1.58,y)),.05)
   put(egg(s*.215,1.86,.13,.035,.10,.065),1,.05)
   put(cone([s*.225,1.80,.13],[s*.235,1.70,.14],.03,.018),1,.03)
  }
  put(rope([[0,1.90,.425,.036],[0,1.845,.475,.047],[.004,1.79,.505,.062],[.006,1.755,.505,.05]],.03),1,.03)
  put(egg(0,1.645,.30,.145,.085,.135),20,.045)
  put(rope([[-.115,1.70,.36,.024],[0,1.685,.425,.030],[.115,1.70,.36,.024]],.02),20,.025)
  put(rope([[-.12,1.755,.365,.024],[0,1.765,.44,.026],[.12,1.755,.365,.024]],.02),1,.025)
  c.carve(rope([[-.10,1.722,.40,.024],[0,1.728,.43,.034],[.10,1.722,.40,.024]]),{tone:'maw',k:.02})
  c.carve(egg(0,1.72,.34,.10,.045,.10),{tone:'maw',k:.02})
  for(const s of sides)c.carve(set(chain(T(s*.088,1.862,.418),Z(s*.30)),egg(0,0,0,.058,.033,.075)),{tone:'socket',k:.02})
  for(const [x,y,b] of [[-.07,1.738,1],[-.028,1.742,1],[.05,1.74,1],[-.05,1.706,20],[.02,1.706,20],[.075,1.71,20]])put(cone([x,b===1?y+.02:y-.02,.415-abs(x)*.4],[x,b===1?y-.008:y+.014,.42-abs(x)*.4],.0135,.009),b,.004,'tooth')
 })
 const hood=carry(head,.03)
 // Beard: a wall of drips that all left from the jaw.
 for(let i=0;i<13;i++){
  const u=(i+.5*wild(i,17))/12.5*2-1,l=(.13+.30*(1-u*u))*(.42+.85*wild(i,11)),x=.165*u,z=.445-.17*u*u+.022*(i%2)
  head.add(rope([[x*.95,1.69,z-.05,.030],[x,1.64,z-.004,.031],[x*1.04,1.64-l*.4,z+.010,.022+.01*wild(i,12)],[x*1.03,1.64-l*.78,z+.014,.013],[x*1.02,1.64-l,z+.010,.009]],.012),{bone:(a,y)=>y>1.62?pair(1,24,ramp(1.70,1.62,y)):pair(24,25,ramp(1.56,1.40,y)),tone:'run',k:.02,soft:.02})
 }
 for(let i=0;i<22;i++){
  const t=i*2.39996,p=touch(head,[sin(t)*.8,1.98+.08*wild(i,13),.17+cos(t)*.8],[-sin(t),0,-cos(t)])
  if(!p)continue
  const face=cos(t)>.45&&abs(sin(t))<.75
  const run=trickle(head,p,face?.05+.05*wild(i,14):.16+.2*wild(i,14),.012+.009*wild(i,15),{step:.022})
  head.add(run,{bone:ride(run,hood),tone:'run',k:.022,soft:.02})
 }
 // His crown: the tallest are the oldest.
 for(const [i,[x,z,h,r]] of [[0,.17,.30,.048],[-.10,.23,.21,.038],[.105,.22,.24,.040],[-.155,.12,.15,.034],[.16,.11,.13,.034],[-.08,.06,.25,.040],[.085,.045,.19,.036],[0,.31,.13,.032],[-.02,-.02,.14,.034]].entries()){
  const p=touch(head,[x,2.5,z],[0,-1,0])
  if(p)candle(head,p[0],p[1],p[2],h,r,1,{lean:[-x*.9+.05*sin(i*5),(z-.17)*.7],deep:.05})
 }
 for(const s of sides)w.piece(s<0?26:27,m=>{m.at(chain(T(s*.088,1.862,.418),Z(s*.30)),()=>{orb(m,0,-.004,.0,.021,burn('ffb648',1.0),wax,[1.5,.86,1]);orb(m,0,-.004,.014,.011,burn('fff0b0',1.5))})})

 // Hands like shovels. The wax between the fingers never quite sets.
 w.lump(.0165,c=>{
  for(const s of sides){
   const a=s<0?5:8,[x,y,z]=joints[a]
   hand(c,T(x,y,z),s,H,{bone:a,tone:'wax',nail:'nail',fat:1.12,claw:.2,open:s<0?0:.55,spread:s<0?0:.5})
   c.add(rough(cone([x-s*.012,y+.16,z-.02],[x,y-.02,z],.128,.112),runs,.04),{bone:(p,q)=>pair(a-1,a,ramp(y+.09,y+.0,q)),tone:'wax',k:.05,soft:.03})
   for(let i=0;i<7;i++){const t=i*TAU/7+s,l=.07+.12*wild(i,s,21);c.add(rope([[x+.112*sin(t),y+.04,z+.112*cos(t),.022],[x+.13*sin(t),y-.02,z+.13*cos(t),.02],[x+.13*sin(t),y-.02-l,z+.13*cos(t),.015],[x+.13*sin(t),y-.035-l,z+.13*cos(t),.019]],.01),{bone:(p,q)=>pair(a-1,a,ramp(y+.09,y,q)),tone:'run',k:.02,soft:.02})}
  }
 })

 // The ladle he pours with. In the hand its shaft runs forward.
 const [gx,gy,gz]=joints[22],L=1.12
 w.lump(.0165,c=>{
  const o={bone:22,tone:'iron',k:.012}
  c.add(rope([[gx,gy,gz-.52,.026],[gx,gy,gz,.024],[gx,gy+.01,gz+L*.6,.023],[gx,gy+.05,gz+L-.17,.026]],.01),o)
  c.add(rope([[gx,gy,gz-.52,.026],[gx,gy+.04,gz-.60,.022],[gx,gy+.10,gz-.60,.020],[gx,gy+.12,gz-.54,.016]],.01),o)
  for(const z of [-.34,-.20,.18,.22,.62])c.add(set(chain(T(gx,gy+.008*(z>0),gz+z),X(TAU/4)),spun([[0,-.016],[.036,-.016],[.036,.016],[0,.016]],.004)),o)
  const cup=chain(T(gx,gy-.05,gz+L),X(.06))
  c.add(set(cup,spun([[0,-.17],[.075,-.165],[.135,-.12],[.168,-.04],[.178,.055],[.198,.075],[.196,.095],[.155,.085],[.146,-.02],[.115,-.09],[0,-.12]],.004)),o)
  c.add(set(cup,cone([0,.02,-.17],[0,.07,-.235],.034,.028)),o)
  for(let i=0;i<8;i++){const t=i*TAU/8+.2;c.add(set(cup,ball(.176*sin(t),.0,.176*cos(t),.016)),{...o,k:.004})}
  c.add(set(cup,rough(spun([[0,-.12],[.13,-.06],[.152,.04],[.15,.058],[0,.066]]),(x,y,z)=>.012*(noise(x*22,1,z*22)-.4),.02)),{bone:22,tone:'melt',k:.004})
  for(const [t,l] of [[.4,.20],[1.3,.11],[2.9,.16],[3.6,.24],[4.6,.10],[5.6,.15]])c.add(set(cup,rope([[.17*sin(t),.085,.17*cos(t),.022],[.20*sin(t),.075,.20*cos(t),.022],[.196*sin(t),.03,.196*cos(t),.02],[.176*sin(t),.08-l,.176*cos(t),.017],[.166*sin(t),.066-l,.166*cos(t),.022]],.01)),{bone:22,tone:'melt',k:.012})
 })
 // Two bundles of candles, dipped, tied and never delivered.
 for(const s of sides){
  const j=s<0?28:29,[x,y,z]=joints[j]
  w.lump(.0145,c=>{
   for(let i=0;i<7;i++){const t=i*TAU/6,r=i<6?.040:0,l=.25+.07*wild(i,s,31);c.add(rope([[x+r*.7*sin(t),y-.06,z+r*.7*cos(t),.005],[x+r*sin(t),y-.10,z+r*cos(t),.015],[x+r*1.1*sin(t),y-.10-l,z+r*1.1*cos(t),.023]],.004),{bone:j,tone:'candle',k:.004,soft:.01})}
   for(const h of [.17,.185])c.add(set(T(x,y-h,z),spun([[.048,-.009],[.069,-.009],[.069,.009],[.048,.009]],.004)),{bone:j,tone:'cord',k:.004})
   c.add(rope([[x,y+.015,z,.013],[x+s*.012,y-.05,z,.010],[x,y-.09,z,.012]]),{bone:j,tone:'cord',k:.01})
  })
 }
 for(const [i,x] of [-.13,.0,.12].entries())flames.push([15,x,.90,.32-.05*(i%2),.17+.05*i%2,i*3+1])
 for(const j of [1,2,3,6,15]){
  const own=flames.filter(f=>f[0]===j)
  if(own.length)w.piece(j,m=>{for(const [,x,y,z,h,seed] of own){if(j!==15)m.tube([[x,y-.02,z,.006],[x+.003,y+.022,z,.004]],'2a1610',-13,5);flame(m,x,y+(j===15?0:.008),z,h*1.25,h*.24,j===15?'ff7a22':'ffa84a',seed)}})
 }

 const paint=p=>{
  const [x,y,z]=p.pos,t=p.tone,warm=fall(hypot(x-heart[0],(y-heart[1])*.9,z-heart[2]-.05),.36)
  if(t==='hearth')return [embers('6a230c','ff7a1e',.30+.72*sat((.52-z)*2.0)*sat(1.45-(y-.8)*2.2)+.5*(cloud(x*8,y*5,z*8)-.5)),wax]
  if(t==='coal')return [embers('1d100c','ff6a1a',sat(1.7*(cloud(x*17,y*17,z*17)-.42)*4*sat((1-p.open)+.35))),wax]
  if(t==='melt')return [embers('c9702a','ffb04a',.36+.4*sat((1-p.edge)*.5)+.3*(noise(x*18,y*18,z*18)-.5)),wax]
  if(t==='maw')return [embers('3a1207','ff7a20',.28+.6*sat((.43-z)*8)),wax]
  if(t==='socket')return [embers('2a0e07','ff6a18',.05+.3*sat((.40-z)*14)),wax]
  if(t==='iron')return [brushed(p,'5b5350','1d1a1c','b8aba0',{wear:.8,size:7}),-12]
  if(t==='belt'||t==='apron'){
   const hem=ramp(.52,.28,y),burnt=ramp(.56,.70,cloud(x*7,y*7,z*3+4))
   return [brushed(p,hue(t==='belt'?'5c3420':'6a4028','2a1812',sat(hem*.7+burnt*.75)),'190d0a','b07a4c',{wear:.7,size:6}),leather]
  }
  if(t==='cord')return [brushed(p,'a88a5c','4c3620','e0c896',{size:20}),-11]
  if(t==='tooth')return [brushed(p,'f0d9a4','8a5a2c','fff4d8'),wax]
  // Wax. Tallow yellow, amber in the hollows and nearly white where it is new.
  const fresh=t==='candle'?.62:t==='run'?.38:.0,grime=ramp(.42,.02,y)*.55,soot=ramp(.55,.74,cloud(x*2.2+3,y*2.2,z*2.2))*.42
  let c=hue('dcbd84','f6e8c4',sat(fresh+.35*ramp(1.35,1.9,y)-.1))
  c=hue(c,'8a5528',sat(grime+soot))
  if(t==='nail')c=hue(c,'6d3a18',.7)
  c=brushed(p,c,hue('8d4a1c','5a2c12',grime),'fff3d2',{wear:.42,deep:1.05,grain:.13,size:2.6})
  // Light shows through where the wall is thin.
  const k=sat(warm*1.12-.16)*(.42+.4*p.open)
  c=embers(c,'ff9a3c',k*.74)
  return [c,wax]
 }
 for(const l of w.lumps)l.paint=paint
 return w.done()
}
