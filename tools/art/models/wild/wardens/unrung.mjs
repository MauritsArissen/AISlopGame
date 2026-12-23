// The Unrung. Bellhaven cast it, hung it and never dared to pull the rope.
// It got down by itself. The clapper it tore out of its own mouth is the
// hammer it carries, and the wheel that should have swung it turns alone.
import {Warden,T,X,Y,Z,chain,TAU,ball,egg,cone,rope,join,spun,brick,plate,torus,sections,set,rough,noise,cloud,hand,palm,limbWeights,carry,touch,orb,facing,stretch,brushed,burn,embers,hue,shade,spline,blend,pair,ramp,sat,fall,wild,steps,sides,add3,bronze,husk,steel,cloth} from './kit.mjs'
const {sin,cos,min,max,abs,hypot,atan2}=Math
const H=.25
const joints={
 0:[0,1.00,0],2:[0,1.30,0],17:[0,1.90,.03],1:[0,1.98,.08],20:[0,2.03,.13],
 3:[-.60,1.74,-.02],4:[-.86,1.30,-.10],5:[-.95,.86,.06],
 6:[.60,1.74,-.02],7:[.86,1.30,-.10],8:[.95,.86,.06],
 9:[-.23,.94,0],10:[-.33,.55,.07],11:[-.37,.17,-.02],
 12:[.23,.94,0],13:[.33,.55,.07],14:[.37,.17,-.02],
 15:[0,1.42,0],16:[0,2.03,-.36],18:[-.80,1.99,-.17],19:[.80,1.99,-.17],
 22:add3([-.95,.86,.06],palm(-1,H)),23:[-.95,.86,-.30],24:[-.60,1.02,.20],25:[.60,1.02,.20],
 26:[-.066,2.098,.235],27:[.066,2.098,.235],28:[-.90,1.10,-.14],29:[.90,1.10,-.14]
}
// The bell itself, from the lip to the crown: [radius, height].
const outside=[[.700,.885],[.722,.915],[.708,.955],[.640,1.02],[.575,1.11],[.525,1.22],[.492,1.35],[.470,1.48],[.448,1.60],[.405,1.70],[.320,1.775],[.200,1.815],[0,1.825]]
const inside=[[.655,.86],[.640,.93],[.575,1.02],[.515,1.12],[.465,1.24],[.432,1.38],[.408,1.52],[.360,1.64],[.250,1.71],[0,1.73]]
const radius=y=>{for(let i=1;i<outside.length;i++)if(outside[i][1]>=y){const [a,b]=outside[i-1],[c,d]=outside[i];return a+(c-a)*(y-b)/(d-b)}return 0}

export function unrung(){
 const w=new Warden('unrung',joints,13),limb={}
 for(const s of sides){const a=s<0?3:6,l=s<0?9:12;limb[a]=limbWeights(2,[0,1,2].map(i=>[a+i,...joints[a+i]]),[.05,.045,.03]);limb[l]=limbWeights(0,[0,1,2].map(i=>[l+i,...joints[l+i]]),[.05,.045,.03])}
 const hammered=(x,y,z)=>.007*(noise(x*11,y*11,z*11)-.5)

 // Its body, with the crack that kept it silent.
 const crack=spline([[-.30,.84,.66],[-.245,.95,.70],[-.30,1.05,.62],[-.20,1.16,.58],[-.235,1.27,.52],[-.13,1.38,.52],[-.165,1.47,.48],[-.08,1.55,.50]],3)
 const bell=w.lump(.0215,c=>{
  c.add(rough(spun(spline(outside.slice(0,-1),2).concat([[0,1.825],[0,.885]])),hammered,.02),{bone:2,tone:'bronze',k:.01})
  c.carve(spun(spline(inside,2).concat([[0,.80],[.655,.80]])),{tone:'inside',k:.012})
  // Bites out of the lip.
  for(const [t,r] of [[1.9,.05],[3.6,.075],[4.4,.04],[5.6,.05]])c.carve(egg(.71*sin(t),.875,.71*cos(t),r*1.3,r,r*1.3),{tone:'broken',k:.01})
  c.carve(rope(crack.map(([x,y,z],i)=>[x,y,z,.050*(1-i/crack.length)+.012]),.0),{tone:'crack',k:.008})
  for(const [i,a,b] of [[5,.10,.03],[9,-.085,.045],[13,.09,.04],[16,-.06,.05]]){const [x,y,z]=crack[i];c.carve(rope([[x,y,z,.018],[x+a*.6,y+b*.4,z*.99,.014],[x+a,y+b,z*.965,.008]]),{tone:'crack',k:.006})}
  // Iron staples: somebody did try to mend it.
  for(const [i,q] of [[8,.12],[14,-.2]]){const [x,y]=crack[i],r=radius(y);for(const o of [-.085,.085]){const t=atan2(x+o,Math.sqrt(max(.01,r*r-(x+o)**2)));c.add(egg((r+.012)*sin(t),y+o*q,(r+.012)*cos(t),.027,.027,.022),{bone:2,tone:'iron',k:.004})}
   c.add(rope(steps(5,u=>{const a=x-.085+.17*u,t=Math.asin(a/(r+.03));return [a,y+(a-x)*q,(r+.030)*cos(t),.0165]})),{bone:2,tone:'iron',k:.004})}
 })
 // The founder's mouldings. The crack went straight through them.
 for(const [y,r] of [[.905,.024],[.965,.020],[1.005,.013],[1.215,.013],[1.247,.021],[1.475,.021],[1.507,.013],[1.655,.013],[1.687,.019]]){
  let near=crack[0];for(const q of crack)if(abs(q[1]-y)<abs(near[1]-y))near=q
  const t=atan2(near[0],near[2]),gap=.075*(1-crack.indexOf(near)/crack.length)+.03
  w.hoop(T(0,y,0),radius(y)+.004,r,{n:88,bone:2,tone:'band',skip:a=>y<1.56&&abs((a-t+Math.PI*3)%TAU-Math.PI)<gap||y<.92&&[1.9,3.6,4.4,5.6].some(b=>abs(a-b)<.10)})
 }
 // What was written round it, and the ropes of cast laurel over the waist.
 w.lump(.0128,c=>{
  const n=26,y=1.36
  for(let i=0;i<n;i++){
   const t=(i+.5)*TAU/n
   if(abs(((t+Math.PI)%TAU)-Math.PI+.40)<.26)continue
   const r=radius(y)+.004,f=chain(Y(t),T(0,y,r),X(-.10)),bars=[[0,0,.010,.052]]
   const k=Math.floor(wild(i,3)*6)
   if(k===0)bars.push([.026,.034,.018,.009],[.026,0,.014,.009]);if(k===1)bars.push([.022,.043,.022,.009],[.022,-.043,.022,.009]);if(k===2)bars.push([-.026,.0,.009,.052],[-.013,0,.014,.009])
   if(k===3)bars.push([.030,-.018,.009,.034],[.015,.012,.016,.009]);if(k===4)bars.push([0,.043,.032,.009]);if(k===5)bars.push([.026,.043,.022,.009],[.030,.018,.009,.026],[.018,-.004,.016,.009])
   c.add(join(bars.map(([x,v,a,b])=>set(chain(f,T(x,v,0)),brick(a,b,.014,.004)))),{bone:2,tone:'rune',k:.003})
  }
  for(let i=0;i<11;i++){const t=(i+.5)*TAU/11,p=steps(7,u=>{const a=t-.26+.52*u,v=1.64-.075*sin(u*Math.PI);return [(radius(v)+.005)*sin(a),v,(radius(v)+.005)*cos(a),.011+.008*sin(u*Math.PI)]});w.line(p,{bone:2,tone:'band',out:([a,,b])=>[a,0,b]});c.add(egg((radius(1.64)+.008)*sin(t-.286),1.64,(radius(1.64)+.008)*cos(t-.286),.022,.026,.016),{bone:2,tone:'band',k:.004})}
 })
 // Under the bell: hips and legs of the iron that used to hang it.
 const legs=w.lump(.0215,c=>{
  const slag=(x,y,z)=>.022*(cloud(x*6,y*6,z*6)-.5)+.010*(noise(x*17,y*17,z*17)-.5)
  const put=(s,bone,k=.05,tone='slag')=>c.add(rough(s,slag,.03),{bone,tone,k,soft:.03})
  put(egg(0,1.03,0,.30,.16,.25),0);put(cone([0,1.0,0],[0,1.45,0],.17,.14),(x,y)=>pair(0,2,ramp(1.15,1.3,y)),.08)
  for(const s of sides){
   const l=s<0?9:12,leg=limb[l],[u,v,g]=[l,l+1,l+2].map(j=>joints[j])
   put(cone(u,add3(v,[0,.03,0]),.185,.135),leg,.07);put(cone(add3(v,[0,-.02,0]),add3(g,[0,.08,0]),.130,.115),leg,.05)
   put(egg(s*.325,.56,.13,.115,.125,.085),leg,.03,'plate')
   for(const y of [.77,.40])w.hoop(chain(T(s*(y>.6?.275:.35),y,.03),Z(s*.2)),y>.6?.168:.126,.028,{n:36,bone:leg,tone:'band'})
   for(const [a,b] of [[.35,.20],[-.5,.05]])c.carve(rope([[s*.30+.13*sin(a),.80,.02+.16*cos(a),.014],[s*.32+.12*sin(a+b),.72,.03+.17*cos(a+b),.018],[s*.33+.13*sin(a),.65,.05+.15*cos(a),.010]]),{tone:'crack',k:.01})
   // Each foot is a bell that will not lift without a sound.
   const f=T(s*.38,0,.035)
   c.add(set(f,rough(set(stretch(1,1,1.18),spun([[0,.02],[.215,.02],[.226,.045],[.205,.085],[.168,.14],[.145,.21],[.132,.265],[.095,.30],[0,.30]],.004)),hammered,.02)),{bone:l+2,tone:'bronze',k:.012})
   for(const [y,r,q] of [[.032,.222,.018],[.098,.201,.014],[.225,.145,.014]])w.hoop(chain(f,T(0,y,0)),r,q,{n:44,squash:1.18,bone:l+2,tone:'band'})
  }
 })
 // Arms: iron bones, banded, with a bell for each cuff and one per shoulder.
 w.lump(.0205,c=>{
  const slag=(x,y,z)=>.020*(cloud(x*6,y*6,z*6)-.5)+.009*(noise(x*17,y*17,z*17)-.5)
  for(const s of sides){
   const a=s<0?3:6,arm=limb[a],[p,q,r]=[a,a+1,a+2].map(j=>joints[j]),put=(z,k=.05,tone='slag',bone=arm)=>c.add(rough(z,slag,.03),{bone,tone,k,soft:.03})
   put(cone([s*.40,1.70,-.01],p,.13,.14),.06,'slag',x=>pair(2,a,ramp(.44,.58,abs(x))))
   put(cone(p,q,.128,.100),.06);put(egg(s*.75,1.50,-.03,.125,.17,.135),.06)
   put(ball(...q,.112),.03,'plate');put(cone(q,add3(r,[0,.05,0]),.102,.098),.05);put(egg(s*.90,1.13,-.05,.13,.16,.135),.06)
   for(const t of [.35,.70])w.hoop(facing(p.map((v,i)=>v+(q[i]-v)*t),[0,0,1],p.map((v,i)=>v-q[i])),.137-.02*t,.022,{n:36,bone:arm,tone:'band'})
   // The shoulder bell sits on top and rides with the arm.
   const cap=chain(T(s*.655,1.80,-.02),Z(s*-.52))
   c.add(set(cap,rough(spun([[.0,.135],[.075,.132],[.140,.100],[.182,.030],[.205,-.055],[.250,-.130],[.268,-.150],[.262,-.172],[.228,-.166],[.170,-.06],[.0,-.02]],.005),hammered,.02)),{bone:a,tone:'bronze',k:.006})
   for(const [y,R,q] of [[-.158,.264,.018],[-.045,.205,.014],[.055,.171,.014]])w.hoop(chain(cap,T(0,y,0)),R,q,{n:48,bone:a,tone:'band'})
   c.add(set(chain(cap,T(0,.165,0),X(TAU/4)),torus(.045,.017)),{bone:a,tone:'band',k:.008})
   const cuff=facing(add3(r,[-s*.006,.085,-.01]),[0,0,1],[r[0]-q[0],r[1]-q[1],r[2]-q[2]].map(v=>-v))
   c.add(set(cuff,rough(spun([[.10,.17],[.128,.165],[.142,.10],[.160,.02],[.200,-.055],[.214,-.075],[.208,-.095],[.178,-.085],[.10,.0]],.005),hammered,.02)),{bone:arm,tone:'bronze',k:.006,soft:.02})
   for(const [y,R,q] of [[.115,.140,.013],[.0,.167,.013],[-.084,.207,.017]])w.hoop(chain(cuff,T(0,y,0)),R,q,{n:44,bone:arm,tone:'band'})
   c.carve(rope([[s*.80,1.60,.08,.012],[s*.77,1.52,.105,.018],[s*.82,1.43,.075,.012]]),{tone:'crack',k:.008})
  }
 })
 // Head: the calm face founders put on a bell for the dead.
 const head=w.lump(.0125,c=>{
  const put=(s,bone=1,k=.02,tone='mask')=>c.add(s,{bone,tone,k,soft:.02})
  put(rope([[0,1.80,.0,.16],[0,1.93,.05,.115],[0,2.02,.06,.11]]),(x,y)=>pair(2,17,ramp(1.80,1.90,y)),.03,'slag')
  put(egg(0,2.105,.055,.155,.205,.165),1,.03,'mask')
  put(egg(0,2.06,.155,.118,.175,.098),1,.03)
  put(egg(0,1.935,.165,.062,.062,.065),20,.03)
  put(rope([[-.118,2.135,.175,.013],[-.066,2.158,.222,.017],[-.016,2.128,.246,.013]],.01),1,.012);put(rope([[.118,2.135,.175,.013],[.066,2.158,.222,.017],[.016,2.128,.246,.013]],.01),1,.012)
  put(rope([[0,2.14,.236,.018],[0,2.075,.262,.020],[0,2.035,.276,.024]],.01),1,.016)
  for(const s of sides){
   put(egg(s*.064,2.036,.212,.040,.032,.030),1,.03)
   c.carve(set(chain(T(s*.066,2.098,.240),Z(s*.13)),egg(0,0,0,.043,.0145,.045)),{tone:'glow',k:.008})
   // Cheek guards sweep back into the crown.
   put(set(chain(T(s*.142,2.05,.085),Y(s*.35),Z(s*.06)),plate([[-.05,-.15],[.035,-.12],[.055,.05],[.04,.20],[-.05,.23]],.018,.01)),1,.012,'band')
  }
  put(rope([[-.05,1.990,.236,.012],[0,2.004,.256,.014],[.05,1.990,.236,.012]],.01),1,.012);put(rope([[-.045,1.950,.216,.012],[0,1.940,.232,.014],[.045,1.950,.216,.012]],.01),20,.012)
  c.carve(egg(0,1.972,.225,.042,.026,.055),{tone:'glow',k:.008})
  // Its crown is what it once hung by.
  put(set(T(0,2.255,.035),torus(.128,.026)),1,.014,'band')
  for(let i=0;i<6;i++){const t=i*TAU/6+TAU/12,d=[sin(t),cos(t)],h=i===0||i===5?.24:.19;put(rope(spline([[d[0]*.125,2.25,.035+d[1]*.125,.026],[d[0]*.165,2.25+h*.55,.035+d[1]*.165,.025],[d[0]*.115,2.25+h,.035+d[1]*.115,.026],[d[0]*.045,2.25+h*.72,.035+d[1]*.045,.024],[d[0]*.055,2.26,.035+d[1]*.055,.024]],2),.01),1,.01,'mask')}
  put(egg(0,2.30,.035,.075,.09,.075),1,.02,'mask')
 })
 for(const s of sides)w.piece(s<0?26:27,m=>orb(m,s*.066,2.098,.232,.016,burn('9fd8ff',1.35),bronze,[2.2,.72,1]))
 w.piece(1,m=>orb(m,0,1.972,.168,.026,burn('5cb0ff',.5),bronze,[1.4,.8,.5]))
 // Two tears on either cheek, laid on the metal the way rain finds it.
 for(const s of sides)for(const [x,l,r] of [[.050,.125,.0050],[.084,.085,.0042]]){
  const path=steps(9,t=>{const p=touch(head,[s*(x+.006*sin(t*3)),2.070-l*t,.45],[0,0,-1],.5)||[s*x,2.07-l*t,.2];return [p[0],p[1],p[2]+.0005,r*(.55+.6*sin(t*2.6+.3))]})
  w.line(path,{bone:1,tone:'tear',round:6,out:()=>[0,0,1]})
 }
 // The headstock still lies across its shoulders, bolts and all.
 w.lump(.0185,c=>{
  const grain=(x,y,z)=>.014*(noise(x*3,y*28,z*28)-.5)+.010*(noise(x*8,y*8,z*8)-.5)
  c.add(rough(set(T(0,1.955,-.17),brick(.90,.085,.080,.016)),grain,.02),{bone:2,tone:'timber',k:.01})
  c.add(rough(set(T(0,2.055,-.17),brick(.50,.055,.066,.014)),grain,.02),{bone:2,tone:'timber',k:.008})
  for(const x of [-.86,-.42,.42,.86])c.add(set(T(x,abs(x)<.5?2.00:1.955,-.17),brick(.030,abs(x)<.5?.125:.098,.093,.010)),{bone:2,tone:'iron',k:.004})
  for(const x of [-.42,.42])for(const y of [1.90,2.07])c.add(egg(x,y,-.072,.022,.022,.018),{bone:2,tone:'iron',k:.003})
  for(const s of sides)c.add(rope([[s*.42,1.88,-.13,.026],[s*.40,1.76,-.10,.026],[s*.33,1.68,-.04,.026]],.01),{bone:2,tone:'iron',k:.01})
  for(const [x,z] of [[-.70,-.088],[.15,-.10],[.64,-.09]])c.carve(rope([[x-.12,1.965,z,.010],[x,1.950,z,.013],[x+.13,1.958,z,.008]]),{tone:'timber',k:.004})
 })
 // The wheel. Nobody has held its rope for a hundred years.
 {const m=chain(T(...joints[16]),X(TAU/4))
 w.lump(.0195,c=>{
  const grain=(x,y,z)=>.010*(noise(x*22,y*22,z*22)-.5),o={bone:16,tone:'timber',k:.008}
  c.add(set(m,rough(spun([[.585,-.055],[.665,-.055],[.665,-.022],[.632,-.018],[.632,.018],[.665,.022],[.665,.055],[.585,.055]],.006),grain,.02)),o)
  c.add(set(m,spun([[0,-.085],[.085,-.085],[.105,-.05],[.105,.05],[.085,.085],[0,.085]],.006)),{...o,tone:'bronze'})
  for(let i=0;i<8;i++){const t=i*TAU/8;c.add(rough(set(chain(T(...joints[16]),Z(t)),set(T(0,.34,0),brick(.030-.0*i,.265,.026,.007))),grain,.02),o);c.add(set(chain(T(...joints[16]),Z(t),T(0,.592,0)),brick(.052,.050,.066,.008)),{...o,tone:'iron',k:.004})}
  c.add(set(m,torus(.640,.017)),{...o,tone:'rope',k:.004})
  // Two spans of the rim are gone, broken off on the way down.
  c.carve(set(chain(T(...joints[16]),Z(2.02),T(0,.63,0)),egg(0,0,0,.155,.085,.12)),{tone:'timber',k:.008})
  for(const [t,l] of [[2.26,.10],[1.80,.07]])c.add(set(chain(T(...joints[16]),Z(t),T(0,.615,0)),cone([0,0,0],[t>2?-l:l,-.012,0],.026,.007)),o)
 })}
 // Small bells swing from both ends of the beam, chains from the belt.
 const link=(c,m,bone,n,size=.027)=>{for(let i=0;i<n;i++)c.add(set(chain(m,T(0,-size*1.45*i,0),Y(i%2*TAU/4),X(TAU/4),stretch(.72,1,1.15)),torus(size,size*.30)),{bone,tone:'iron',k:.002,soft:.01})}
 for(const s of sides){
  const j=s<0?18:19,[x,y,z]=joints[j]
  w.lump(.0135,c=>{
   link(c,T(x,y-.10,z),j,4)
   const b=T(x,y-.32,z)
   c.add(set(b,rough(spun([[0,.075],[.045,.070],[.070,.040],[.082,-.02],[.098,-.075],[.128,-.118],[.130,-.134],[.108,-.130],[.070,-.02],[0,.02]],.004),hammered,.01)),{bone:j,tone:'bronze',k:.004})
   for(const [v,R] of [[-.075,.099],[-.126,.128]])w.hoop(chain(b,T(0,v,0)),R,.009,{n:28,bone:j,tone:'band'})
   c.add(set(b,rope([[0,.02,0,.009],[0,-.11,0,.010],[0,-.145,0,.028]])),{bone:j,tone:'iron',k:.004})
  })
  const k=s<0?24:25,[u,v,q]=joints[k]
  w.lump(.0135,c=>{link(c,chain(T(u,v,q),Z(s*.1)),k,7,.030);c.add(set(T(u,v-.36,q),spun([[0,.045],[.03,.04],[.045,.0],[.068,-.045],[.052,-.045],[0,-.01]],.004)),{bone:k,tone:'bronze',k:.004})})
  const f=s<0?28:29,[a,b,d]=joints[f]
  w.lump(.0135,c=>link(c,T(a,b,d),f,6,.026))
 }
 // Its hands were cast in one pour.
 w.lump(.0150,c=>{
  for(const s of sides){const a=s<0?5:8;hand(c,T(...joints[a]),s,H,{bone:a,tone:'mask',nail:'band',open:s<0?0:.45,spread:s<0?0:.5,claw:.12,fat:1.12});const [x,y,z]=joints[a];c.add(cone([x,y+.06,z-.01],[x,y-.05,z],.10,.095),{bone:a,tone:'slag',k:.03})}
 })
 // The clapper. In the hand its shaft runs forward to the ball.
 const [gx,gy,gz]=joints[22]
 w.lump(.0185,c=>{
  const o={bone:22,k:.012},dent=(x,y,z)=>.016*(cloud(x*7,y*7,z*7)-.5),at=(...m)=>chain(T(gx,gy,gz),...m,X(TAU/4))
  c.add(rough(rope([[gx,gy,gz-.46,.040],[gx,gy,gz-.1,.032],[gx,gy,gz+.3,.036],[gx,gy,gz+.78,.058]],.02),dent,.02),{...o,tone:'iron'})
  c.add(rough(egg(gx,gy,gz+.98,.225,.225,.215),dent,.03),{...o,tone:'iron',k:.06})
  c.add(rough(cone([gx,gy,gz+1.12],[gx,gy,gz+1.36],.115,.050),dent,.02),{...o,tone:'iron',k:.06})
  w.hoop(at(T(0,0,1.0)),.220,.030,{n:52,bone:22,tone:'band'})
  for(const z of [.70,.60])w.hoop(at(T(0,0,z)),.060,.021,{n:28,bone:22,tone:'band'})
  for(let i=0;i<8;i++)w.hoop(at(T(0,0,-.16+.040*i),X(.12*(i%2?1:-1))),.037,.017,{n:20,bone:22,tone:'rope'})
  c.add(set(chain(T(gx,gy,gz-.54),Y(TAU/4)),set(X(TAU/4),torus(.080,.028))),{...o,tone:'iron',k:.02})
  for(const [a,t] of [[.3,.2],[2.6,-.3],[4.4,.3]])c.carve(rope(steps(5,u=>[gx+.225*sin(a+t*u),gy+.225*cos(a+t*u)*.98,gz+.80+.36*u+.03*sin(u*9),.011+.010*sin(u*Math.PI)])),{tone:'crack',k:.006})
 })
 {const [x,y,z]=[gx,gy,gz-.64];w.joint(23,x,y,z);w.lump(.0135,c=>link(c,T(x,y,z),23,6,.034))}
 // The sound it never made is still in there.
 w.lump(.024,c=>{c.add(rough(egg(0,1.42,0,.17,.20,.17),(x,y,z)=>.07*(cloud(x*7,y*5,z*7)-.5),.08),{bone:15,tone:'core',k:.02})})

 const paint=p=>{
  const [x,y,z]=p.pos,[,ny]=p.normal,t=p.tone
  if(t==='core')return [embers('16407a','58b4ff',.55+1.1*(cloud(x*9,y*9,z*9)-.35)),bronze]
  if(t==='crack')return [embers('123a66','4aa8ff',.34+.62*sat((1-p.open)*1.3-.25)),husk]
  if(t==='tear')return [embers('1c4a6e','6cc0ff',.52),husk]
  if(t==='glow')return [embers('10182c','3f98ee',.10+.35*sat((1-p.open)*1.2-.2)),husk]
  if(t==='inside'){const k=fall(hypot(x,y-1.35,z)-.42,.20);return [embers(brushed(p,'4a3c34','161214','7a6450'),'3f98ee',.24+.42*k*(.6+.8*cloud(x*5,y*5,z*5))),husk]}
  if(t==='iron')return [brushed(p,hue('4c4b52','7a4a30',ramp(.52,.68,cloud(x*6,y*6,z*6))*.55),'141318','b4b2ba',{wear:.9,size:8}),steel]
  if(t==='slag'||t==='plate')return [brushed(p,hue(t==='slag'?'4a474e':'5c565a','6a4632',ramp(.54,.7,cloud(x*5,y*5,z*5))*.5),'131216','a7a3ad',{wear:.8,deep:1.3,size:6}),husk]
  if(t==='timber')return [brushed(p,'6a4a32','1e130d','a98560',{wear:.8,grain:.26,size:11}),husk]
  if(t==='rope')return [brushed(p,shade('9a8055',.8+.4*(.5+.5*sin((x+y+z*1.6)*120))),'33271a','d8c08c',{size:14}),cloth]
  if(t==='broken')return [brushed(p,'d09a58','5c3a1c','ffe0a4',{wear:.8}),bronze]
  // Bronze. Rain ran down it for years, so it is green below every ledge.
  const runs=noise(x*13,y*1.5,z*13)*.6+noise(x*27,y*2.6,z*27)*.4,shelter=sat((1-p.open)*1.5)
  const green=sat(ramp(.46,.70,runs*.72+shelter*.42+.10*(cloud(x*4,y*4,z*4)-.5)))*(t==='mask'?.55:.82)*(1-ramp(.5,1.1,p.edge)*.8)
  let c=t==='rune'?'d8a860':t==='band'?'c0904e':'a87440'
  c=brushed(p,c,'3f2616','ffdf9e',{wear:.85,deep:1.1,grain:.2,size:4})
  c=hue(c,shade(hue('3f8a78','7cc0a4',sat(p.edge+.3*ny+.25)),.55+.45*p.open),green)
  if(t==='rune')c=embers(c,'5ab2ff',.30*(1-green))
  return [c,bronze]
 }
 for(const l of w.lumps)l.paint=paint
 return w.done()
}
