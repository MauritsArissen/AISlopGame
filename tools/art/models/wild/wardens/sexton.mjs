// Sexton Grimble. He dug for the whole of Bellhaven and nobody ever told him
// to stop. Bent double, dry as a root, with his trade tied to his back.
import {Warden,T,X,Y,Z,chain,TAU,ball,egg,cone,rope,join,spun,sheet,torn,sections,brick,plate,torus,set,rough,noise,cloud,hand,palm,limbWeights,carry,touch,strap,orb,facing,brushed,burn,embers,hue,shade,spline,blend,pair,ramp,sat,fall,wild,steps,sides,add3,husk,cloth,leather,steel,bronze} from './kit.mjs'
const {sin,cos,min,max,abs,hypot,atan2}=Math
const H=.215
const joints={
 0:[0,1.02,-.05],2:[0,1.34,-.10],17:[0,1.70,.08],1:[0,1.77,.20],20:[0,1.76,.25],
 3:[-.43,1.62,-.06],4:[-.63,1.21,-.14],5:[-.70,.80,.03],
 6:[.43,1.62,-.06],7:[.63,1.21,-.14],8:[.70,.80,.03],
 9:[-.17,.98,-.05],10:[-.235,.56,.055],11:[-.26,.13,-.05],
 12:[.17,.98,-.05],13:[.235,.56,.055],14:[.26,.13,-.05],
 15:[0,1.00,.17],16:[0,.98,-.26],18:[-.29,.98,-.10],19:[.29,.98,-.10],
 22:add3([-.70,.80,.03],palm(-1,H)),23:[0,.70,-.36],24:[0,1.67,.36],25:[0,1.46,.42],
 26:[-.062,1.842,.342],27:[.062,1.842,.342],28:[.335,.99,.13],29:[-.33,.97,.10]
}
export function sexton(){
 const w=new Warden('sexton',joints,12),limb={}
 for(const s of sides){const a=s<0?3:6,l=s<0?9:12;limb[a]=limbWeights(2,[0,1,2].map(i=>[a+i,...joints[a+i]]),[.09,.08,.05]);limb[l]=limbWeights(0,[0,1,2].map(i=>[l+i,...joints[l+i]]),[.1,.08,.05])}
 const spine=(x,y)=>pair(0,2,ramp(1.02,1.30,y))
 const upper=(x,y)=>pair(2,17,ramp(1.62,1.80,y))

 // Dry flesh over a big frame. The ribs show where the shirt has gone.
 const body=w.lump(.0205,c=>{
  const put=(s,bone,k=.08,tone='skin')=>c.add(s,{bone,tone,k,soft:.05})
  put(egg(0,1.02,-.05,.215,.15,.16),0)
  put(egg(0,1.18,-.05,.185,.21,.145),spine)
  put(egg(0,1.44,-.09,.325,.275,.225),2,.09)
  put(egg(0,1.60,-.15,.36,.17,.20),2,.09)
  put(rope([[0,1.60,-.04,.15],[0,1.70,.06,.105],[0,1.78,.14,.092]]),upper,.07)
  for(const s of sides){
   const a=s<0?3:6,arm=limb[a],[p,q,r]=[a,a+1,a+2].map(j=>joints[j])
   put(egg(s*.42,1.63,-.06,.155,.145,.15),(x,y,z)=>blend({2:1},{[a]:1},ramp(.28,.46,abs(x))),.08)
   put(rope([[s*.05,1.60,.09,.026],[s*.20,1.665,.075,.027],[s*.36,1.68,.0,.03]],.02),2,.04)
   put(rope([[s*.035,1.60,.085,.022],[s*.055,1.70,.11,.021],[s*.085,1.79,.13,.024]],.02),upper,.03)
   put(cone(p,q,.105,.076),arm,.05)
   put(cone(q,r,.078,.052),arm,.03)
   put(egg(s*.655,1.07,-.10,.07,.135,.08),arm,.04)
   put(egg(s*.64,1.215,-.19,.045,.05,.045),arm,.03)
   for(const t of [-.028,.012,.04])put(rope([[s*.66+t,1.10,-.045,.013],[s*.69+t*.8,.92,.02,.011],[s*.70+t*.8,.80,.066,.012]],.01),arm,.012)
  }
  // Seven ribs a side, and the hollow under them.
  for(let i=0;i<6;i++)for(const s of sides){
   const y=1.555-.058*i,k=1-.035*i
   c.add(rope([[s*.022,y-.015,.135-.005*i,.016],[s*.12,y+.004,.128-.006*i,.0155],[s*.225*k,y+.03,.065,.015],[s*.285*k,y+.06,-.03,.014]],.012),{bone:2,tone:'skin',k:.018})
  }
  c.add(rope([[0,1.57,.118,.024],[0,1.25,.098,.02]]),{bone:2,tone:'skin',k:.025})
  c.carve(egg(0,1.20,.15,.13,.10,.075),{k:.07})
 })
 // Trousers that were good ones once, held up by a bell rope.
 w.lump(.0205,c=>{
  const folds=(x,y,z)=>.013*sin(y*41+atan2(x,z)*2+9*noise(x*6,y*4,z*6))*ramp(.98,.7,y)+.02*(noise(x*9,y*5,z*9)-.5)
  const put=(s,bone,k=.05,tone='trousers')=>c.add(rough(s,folds,.04),{bone,tone,k,soft:.05})
  put(egg(0,1.00,-.05,.245,.135,.185),0)
  for(const s of sides){
   const l=s<0?9:12,leg=limb[l],[u,v,g]=[l,l+1,l+2].map(j=>joints[j])
   put(cone(u,v,.150,.108),leg,.07);put(cone(v,[g[0],.36,g[2]+.03],.106,.108),leg,.05)
   put(egg(s*.235,.565,.115,.075,.08,.05),leg,.03,'patch')
   const o={bone:l+2,tone:'boot',k:.03,soft:.04},shaft=(x,y)=>pair(l+1,l+2,ramp(.20,.12,y))
   c.add(rough(sections([[.08,.095,.13,.12,s*.26,-.045],[.22,.094,.10,.105,s*.257,-.03],[.36,.115,.112,.118,s*.25,.0],[.405,.128,.124,.13,s*.247,.01]]),(x,y,z)=>.009*(noise(x*15,y*15,z*15)-.5)+.008*sin(y*62),.02),{...o,bone:shaft})
   c.add(rough(egg(s*.275,.085,.10,.108,.085,.185),(x,y,z)=>.01*(noise(x*17,y*17,z*17)-.5),.02),o)
   c.add(set(chain(T(s*.272,.027,.055),Y(s*.07)),brick(.115,.027,.215,.02)),{...o,tone:'sole',k:.008})
   for(const y of [.17,.30])c.add(set(chain(T(s*.257,y,-.03),X(.12)),torus(.108,.016)),{...o,bone:shaft,tone:'strap',k:.006})
   c.add(egg(s*.257,.17,.085,.024,.024,.014),{...o,tone:'iron',k:.004})
  }
  const y=.985
  for(const d of [0,.032])c.add(set(chain(T(0,y+d,-.05),Z(.05-d*3),S3(1,1,.80)),torus(.262,.019)),{bone:0,tone:'rope',k:.006,soft:.03})
  c.add(egg(-.05,y+.01,.165,.038,.035,.035),{bone:0,tone:'rope',k:.01})
  c.add(rope([[-.06,y,.18,.019],[-.085,y-.12,.20,.017],[-.08,y-.27,.205,.017],[-.082,y-.31,.205,.026],[-.08,y-.38,.205,.010]],.01),{bone:(x,b)=>pair(0,15,ramp(y,y-.10,b)),tone:'rope',k:.012})
  c.add(rope([[-.04,y,.185,.018],[-.01,y-.10,.21,.016],[-.02,y-.17,.21,.016],[-.02,y-.20,.21,.024],[-.02,y-.26,.21,.009]],.01),{bone:(x,b)=>pair(0,15,ramp(y,y-.10,b)),tone:'rope',k:.012})
 })
 // The coat. It opens in front and splits behind, so its tails can fly.
 w.lump(.0215,c=>{
  const fold=(x,y,z)=>{const t=atan2(x,z+.1);return ramp(1.14,.62,y)*(.030*sin(t*9+1.2+y*2)+.014*sin(t*17+y*3))+.018*(noise(x*7,y*4,z*7)-.5)}
  const tails=(x,y,z)=>{
   const top=ramp(1.08,.88,y),back=ramp(.21,.10,abs(x))*ramp(-.05,-.2,z),low=ramp(.80,.56,y)*back
   const base=pair(0,2,ramp(1.0,1.26,y)),side=x<0?18:19
   let t={[side]:1-back,[16]:back*(1-low),[23]:back*low}
   return blend(base,t,top)
  }
  const outer=[[.38,.40,.30,.43,0,-.13],[.60,.375,.27,.385,0,-.12],[.82,.325,.235,.315,0,-.11],[1.00,.288,.20,.255,0,-.09],[1.18,.292,.20,.245,0,-.09],[1.42,.375,.235,.30,0,-.10],[1.60,.415,.185,.30,0,-.10],[1.72,.285,.13,.235,0,-.07],[1.79,.155,.115,.15,0,.02]]
  const inner=outer.map(([y,a,f,b,x,z])=>[y,a-.036,f-.034,b-.036,x,z]);inner[0][0]=.30;inner.at(-1)[0]=1.84
  c.add(rough(sections(outer,2.15),fold,.05),{bone:tails,tone:'coat',k:.02,soft:.05})
  c.carve(rough(sections(inner,2.15),fold,.05),{tone:'lining',k:.01})
  // Lapels fall open to the ribs. Below the rope the front swings free.
  c.carve(set(chain(T(0,1.17,.30),Y(0)),plate([[-.10,.66],[.10,.66],[.185,.30],[.165,.02],[.20,-.18],[.30,-.90],[-.30,-.90],[-.20,-.18],[-.165,.02],[-.185,.30]],.36,.01)),{tone:'coat',k:.012})
  c.carve(set(T(0,.60,-.55),plate([[0,.24],[.055,-.30],[-.055,-.30]],.4)),{tone:'coat',k:.012})
  // Years of thorns along the hem.
  for(let i=0;i<26;i++){const t=i/26*TAU+.2*wild(i,2),h=.03+.13*wild(i,5)**1.6;c.carve(egg(.43*sin(t),.38,-.13+.42*cos(t),.028+.02*wild(i,6),h,.09),{tone:'coat',k:.012})}
  for(const [t,y,r] of [[1.0,.66,.030],[-1.5,.72,.034],[2.5,.84,.026],[-2.3,.60,.032],[-.95,.56,.024]])c.carve(egg(.36*sin(t),y,-.12+.34*cos(t),r,r*1.5,.09),{tone:'coat',k:.008})
  for(const s of sides){
   const a=s<0?3:6,arm=limb[a]
   const sleeve=(x,y,z)=>.017*sin(y*48+5*noise(x*8,y*8,z*8))*ramp(.98,1.2,y)*ramp(1.5,1.3,y)+.016*(noise(x*9,y*9,z*9)-.5)
   c.add(rough(egg(s*.435,1.635,-.07,.19,.165,.185),sleeve,.04),{bone:(x)=>blend({2:1},{[a]:1},ramp(.28,.47,abs(x))),tone:'coat',k:.07,soft:.04})
   c.add(rough(cone([s*.44,1.60,-.07],[s*.625,1.21,-.135],.150,.125),sleeve,.04),{bone:arm,tone:'coat',k:.05,soft:.04})
   c.add(rough(cone([s*.625,1.21,-.135],[s*.675,.985,-.05],.122,.145),sleeve,.04),{bone:arm,tone:'coat',k:.03,soft:.04})
   c.carve(cone([s*.66,1.06,-.08],[s*.682,.93,-.03],.095,.135),{tone:'lining',k:.01})
   for(let i=0;i<8;i++){const t=i*TAU/8+s;c.carve(egg(s*.678+.13*sin(t),.965,-.04+.13*cos(t),.022,.03+.055*wild(i,s,2),.03),{tone:'coat',k:.008})}
   // Collar and lapel, turned up against the damp.
   c.add(rough(set(chain(T(s*.175,1.50,.135),Y(s*.42),Z(s*-.16),X(-.16)),plate([[-.055,-.27],[.03,-.22],[.075,.06],[.05,.17],[-.035,.19],[-.07,.05]],.020,.012)),(x,y,z)=>.01*(noise(x*12,y*12,z*12)-.5),.02),{bone:2,tone:'coat',k:.03,soft:.04})
   c.add(rough(rope([[s*.16,1.70,.09,.032],[s*.225,1.76,-.02,.037],[s*.18,1.79,-.15,.04],[0,1.80,-.215,.04]],.03),(x,y,z)=>.012*(noise(x*12,y*12,z*12)-.5),.02),{bone:2,tone:'coat',k:.05,soft:.04})
  }
  for(const y of [1.30,1.19,1.08])c.add(egg(-.20,y,.115,.021,.021,.014),{bone:spine,tone:'brass',k:.003})
 })
 // On his right shoulder he wears a stone nobody came to collect.
 w.lump(.0175,c=>{
  const crackle=(x,y,z)=>.012*(cloud(x*9,y*9,z*9)-.5)
  const slab=facing([-.655,1.655,-.02],[-.86,.34,.40],[.34,.94,-.02])
  const line=[[-.165,-.20],[.165,-.20],[.170,.07],...steps(9,t=>[.165*cos(t*TAU/2),.09+.15*sin(t*TAU/2)]),[-.170,.07]]
  c.add(set(slab,rough(plate(line,.042,.012),crackle,.02)),{bone:3,tone:'stone',k:.01})
  c.carve(set(chain(slab,T(0,0,.050)),plate(line.map(([x,y])=>[x*.76,y*.76+.004]),.018)),{tone:'cutstone',k:.004})
  // The bell of Tollgrave, still proud of the face.
  c.add(set(chain(slab,T(0,.07,.034)),set(S3(1,1,.32),spun([[0,.085],[.028,.082],[.038,.03],[.052,-.03],[.075,-.052],[0,-.052]],.003))),{bone:3,tone:'stone',k:.004})
  for(const [y,l] of [[-.035,.10],[-.075,.075],[-.115,.09]])c.carve(set(chain(slab,T(0,y,.036)),brick(l,.008,.014,.003)),{tone:'cutstone',k:.003})
  c.carve(set(chain(slab,T(.16,.17,0),Z(-.7)),brick(.09,.045,.2,.004)),{tone:'stone',k:.01})
  c.carve(set(slab,rope([[.10,.24,.05,.010],[.045,.12,.05,.011],[.075,.02,.05,.010],[.02,-.09,.05,.009],[.05,-.2,.05,.008]])),{tone:'cutstone',k:.004})
  // Bound across the chest and under the other arm.
  c.add(rope([[-.52,1.79,.02,.017],[-.34,1.755,.13,.017],[-.12,1.58,.185,.017],[.08,1.44,.185,.017],[.25,1.32,.15,.017],[.33,1.26,.02,.017]],.01),{bone:2,tone:'rope',k:.008})
  c.add(rope([[-.50,1.82,-.05,.016],[-.30,1.80,.10,.016],[-.09,1.62,.195,.016],[.10,1.49,.195,.016],[.27,1.37,.15,.016],[.35,1.31,.02,.016]],.01),{bone:2,tone:'rope',k:.008})
  // His own supply on his back: two crosses, a board and a stake.
  const post=(x,y,z,lean,tip,l,half,o={})=>chain(T(x,y,z),Z(lean),X(tip))
  const grain=(x,y,z)=>.010*(noise(x*30,y*4,z*30)-.5)
  const a=post(.13,1.72,-.40,-.30,-.12)
  c.add(set(a,rough(join([brick(.038,.52,.025,.006),set(T(0,.27,0),brick(.185,.036,.022,.006))]),grain,.02)),{bone:2,tone:'timber',k:.004})
  const b=post(-.16,1.66,-.45,.34,-.10)
  c.add(set(b,rough(join([brick(.034,.50,.023,.006),set(chain(T(0,.29,0),Z(.13)),brick(.15,.032,.02,.006))]),grain,.02)),{bone:2,tone:'timber2',k:.004})
  const d=post(.0,1.60,-.36,.03,-.10)
  c.add(set(d,rough(plate([[-.10,-.42],[.10,-.42],[.11,.42],[.06,.50],[.0,.53],[-.06,.50],[-.11,.42]],.022,.006),grain,.02)),{bone:2,tone:'timber',k:.004})
  for(const y of [1.50,1.62])c.add(set(chain(T(0,y,-.24),X(-.05),S3(1,1,.86)),torus(.285,.017)),{bone:2,tone:'rope',k:.006})
 })
 // Face: all nose and hollows. Something has taken root in his chin.
 const head=w.lump(.0118,c=>{
  const put=(s,bone=1,k=.035,tone='skin')=>c.add(rough(s,(x,y,z)=>.010*(noise(x*21,y*21,z*21)-.5),.015),{bone,tone,k,soft:.02})
  put(egg(0,1.875,.20,.128,.145,.150))
  put(egg(0,1.80,.27,.095,.09,.09))
  put(rope([[-.115,1.892,.27,.022],[-.065,1.883,.335,.029],[0,1.872,.352,.026],[.065,1.883,.335,.029],[.115,1.892,.27,.022]],.015),1,.025)
  put(rope([[0,1.868,.345,.021],[.006,1.838,.392,.025],[.010,1.80,.428,.024],[.004,1.762,.440,.030],[-.004,1.738,.430,.020]],.015),1,.016)
  for(const s of sides){
   put(egg(s*.026,1.762,.405,.020,.017,.022),1,.012)
   put(egg(s*.092,1.808,.300,.034,.026,.042),1,.022)
   put(rope([[s*.032,1.772,.375,.012],[s*.070,1.735,.365,.014],[s*.080,1.690,.340,.012]],.01),1,.018)
   put(set(chain(T(s*.135,1.835,.17),Z(s*-.3),Y(s*.35)),egg(0,0,0,.018,.062,.042)),1,.015)
   c.carve(egg(s*.062,1.842,.350,.036,.024,.045),{tone:'socket',k:.018})
   c.carve(egg(s*.112,1.750,.300,.030,.052,.045),{k:.035})
  }
  put(egg(0,1.705,.285,.082,.052,.085),20,.025)
  put(egg(0,1.672,.345,.042,.034,.036),20,.025)
  c.carve(rope([[-.062,1.722,.352,.010],[0,1.729,.385,.015],[.062,1.722,.352,.010]]),{tone:'mouth',k:.012})
  c.carve(egg(0,1.728,.33,.055,.022,.05),{tone:'mouth',k:.01})
  for(const [x,b] of [[-.036,1],[.008,1],[.04,1],[-.018,20],[.026,20]])put(cone([x,b===1?1.752:1.700,.366],[x+.003,b===1?1.728:1.724,.369],.0095,.0065),b,.002,'tooth')
 })
 const roots=(x,y)=>y>1.66?pair(20,24,ramp(1.72,1.65,y)):pair(24,25,ramp(1.55,1.38,y))
 w.lump(.0128,c=>{
  for(let i=0;i<15;i++){
   const u=(i+.5*wild(i,3))/14.5*2-1,l=(.17+.33*(1-u*u))*(.55+.6*wild(i,4)),x=.09*u,z=.355-.10*u*u,wig=a=>.030*sin(a*5+i*2.1)
   const line=spline([[x,1.72,z-.03,.013],[x*1.15,1.675,z+.012,.018],[x*1.5+wig(.3),1.67-l*.35,z+.04+.02*wild(i,6),.0145],[x*1.7+wig(.7),1.67-l*.7,z+.045,.011],[x*1.6+wig(1.1),1.67-l,z+.035,.006]],3)
   c.add(rope(line,.006),{bone:roots,tone:'root',k:.010,soft:.02})
   if(i%2)c.add(rope([[x*1.5+wig(.3),1.67-l*.35,z+.045,.011],[x*1.5+wig(.3)+.045*(u<0?-1:1),1.67-l*.55,z+.06,.008],[x*1.5+wig(.3)+.050*(u<0?-1:1),1.67-l*.72,z+.05,.005]],.006),{bone:roots,tone:'root',k:.008,soft:.02})
  }
  for(const s of sides)for(let i=0;i<4;i++)c.add(rope([[s*.125,1.88-.01*i,.16-.05*i,.012],[s*(.155+.01*i),1.78,.15-.06*i,.011],[s*(.15+.02*i),1.66-.05*wild(i,s,8),.13-.05*i,.006]],.01),{bone:1,tone:'hair',k:.012})
 })
 // The hat keeps off nothing any more. Moss likes it.
 w.lump(.0165,c=>{
  const tilt=chain(T(0,1.968,.150),X(-.10),Z(.07)),droop=(x,z)=>{const r=hypot(x,z),t=atan2(x,z);return -.55*max(0,r-.15)**1.5*(1+.35*cos(2*t))+.022*sin(t*5+1)*ramp(.16,.36,r)}
  const brim={box:[-.42,-.22,-.42,.42,.12,.42],d:(x,y,z)=>{const t=atan2(x,z),r=hypot(x,z),R=.345+.018*sin(t*3+.5)+.022*(noise(t*3.1+9,2,3)-.5)*2-.05*fall(abs(t-2.1),.13)-.035*fall(abs(t+.9),.09);return max(abs(y-droop(x,z))-.0165,r-R)*.8}}
  c.add(set(tilt,brim),{bone:1,tone:'hat',k:.02})
  c.add(set(tilt,rough(rope([[0,-.01,0,.160],[0,.07,-.005,.150],[.006,.16,-.02,.124],[.02,.235,-.055,.092],[.035,.275,-.115,.062],[.04,.262,-.175,.036]],.05),(x,y,z)=>.012*sin(y*52+3*noise(x*8,y*5,z*8))+.014*(noise(x*9,y*9,z*9)-.5),.03)),{bone:1,tone:'hat',k:.03})
  c.carve(set(chain(tilt,T(0,-.05,0)),egg(0,0,0,.125,.09,.135)),{tone:'lining',k:.01})
  c.add(set(chain(tilt,T(0,.030,0)),torus(.157,.019)),{bone:1,tone:'strap',k:.006})
  c.add(set(chain(tilt,T(.095,.035,.128),Y(.64),Z(.2)),brick(.030,.026,.010,.004)),{bone:1,tone:'brass',k:.003})
  for(const [t,h] of [[-1.2,.085],[-1.45,.055],[-1.0,.045]]){const p=[.21*sin(t),.0,.21*cos(t)];c.add(set(tilt,rope([[p[0],-.05,p[2],.011],[p[0]*1.03,h*.6,p[2],.009],[p[0]*1.05,h,p[2],.009]])),{bone:1,tone:'stalk',k:.01});c.add(set(chain(tilt,T(p[0]*1.05,h,p[2]),Z(.2)),spun([[0,.026],[.026,.012],[.036,-.008],[.02,-.004],[0,.004]],.003)),{bone:1,tone:'cap',k:.003})}
 })
 for(const s of sides)w.piece(s<0?26:27,m=>{orb(m,s*.062,1.841,.340,.0165,burn('9dff4a',1.15),husk,[1.25,.9,1]);orb(m,s*.062,1.841,.351,.008,burn('eaffc0',1.5),husk)})
 // Hands for a spade: wrapped, split and far too large.
 w.lump(.0128,c=>{
  for(const s of sides){
   const a=s<0?5:8,[x,y,z]=joints[a]
   hand(c,T(x,y,z),s,H,{bone:a,tone:'skin',nail:'nail',open:0,claw:.24,fat:.88})
   c.add(cone([x-s*.02,y+.13,z-.03],[x,y-.02,z],.060,.062),{bone:(p,q)=>pair(a-1,a,ramp(y+.07,y,q)),tone:'skin',k:.03,soft:.02})
   for(let i=0;i<6;i++){const h=y+.10-.034*i;c.add(set(chain(T(x-s*.012*(5-i)*.4,h,z-.012*(5-i)*.3),Z(.18*(i%2?1:-1)),X(.12)),torus(.060+.004*(i%3),.0155)),{bone:(p,q)=>pair(a-1,a,ramp(y+.07,y,q)),tone:'wrap',k:.010,soft:.02})}
   c.add(rope([[x+s*.05,y+.02,z-.045,.012],[x+s*.07,y-.07,z-.075,.011],[x+s*.062,y-.18,z-.08,.007]],.01),{bone:a,tone:'wrap',k:.01})
  }
 })
 // His spade has the outline of what it is for.
 const [gx,gy,gz]=joints[22]
 w.lump(.0145,c=>{
  const at=(...m)=>chain(T(gx,gy,gz),...m),o={bone:22,k:.008},lay_=at(X(TAU/4))
  c.add(rough(rope([[gx,gy,gz-.72,.024],[gx,gy+.006,gz-.2,.026],[gx,gy-.004,gz+.3,.026],[gx,gy,gz+.68,.030]],.01),(x,y,z)=>.007*(noise(x*30,y*30,z*5)-.5),.01),{...o,tone:'timber'})
  c.add(set(at(T(0,0,-.74)),rough(cone([-.105,0,0],[.105,0,0],.026,.026),(x,y,z)=>.006*(noise(x*8,y*30,z*30)-.5),.01)),{...o,tone:'timber'})
  for(const z of [-.05,.04,.13])c.add(set(at(T(0,0,z),X(TAU/4)),torus(.029,.0095)),{...o,tone:'wrap',k:.006})
  const line=[[-.115,.0],[.115,.0],[.225,.215],[.120,.66],[-.120,.66],[-.225,.215]]
  const blade={box:[-.25,-.09,-.03,.25,.09,.70],d:(x,y,z)=>{const e=plateOf(line,x,z),bow=y+.075*x*x*9*.12-.02*ramp(.1,.5,z);return max(e,abs(bow)-.0165+.010*ramp(-.055,.0,e))*.85}}
  c.add(set(at(T(0,0,.60)),blade),{...o,tone:'blade',k:.01})
  c.add(set(at(T(0,0,.56)),cone([0,0,-.02],[0,.012,.34],.040,.012)),{...o,tone:'iron',k:.02})
  for(const [x,z] of [[-.055,.64],[.055,.64],[0,.70]])c.add(set(at(T(x,.022,z)),egg(0,0,0,.014,.010,.014)),{...o,tone:'iron',k:.003})
  c.add(set(at(T(0,.014,.93)),join([brick(.010,.006,.115,.002),set(T(0,0,-.045),brick(.062,.006,.010,.002))])),{...o,tone:'iron',k:.004})
 })
 // A lantern on one hip burns with something that isn't oil. Keys on the other.
 {const [x,y,z]=joints[28]
 w.lump(.0112,c=>{
  const o={bone:28,tone:'iron',k:.004}
  c.add(rope([[x,y,z,.009],[x+.012,y-.07,z,.0085],[x+.012,y-.10,z,.0085]]),o)
  const m=T(x+.012,y-.24,z)
  c.add(set(m,spun([[0,.135],[.018,.13],[.026,.105],[.088,.075],[.092,.062],[0,.062]],.003)),o)
  c.add(set(m,spun([[0,-.10],[.086,-.10],[.090,-.075],[0,-.072]],.004)),o)
  for(let i=0;i<5;i++){const t=i*TAU/5;c.add(set(m,cone([.076*sin(t),-.09,.076*cos(t)],[.076*sin(t),.068,.076*cos(t)],.0085,.0085)),o)}
  c.add(set(m,rough(egg(0,-.012,0,.052,.066,.052),(a,b,d)=>.02*(noise(a*30,b*20,d*30)-.5),.02)),{bone:28,tone:'ghost',k:.002})
 })}
 {const [x,y,z]=joints[29]
 w.lump(.0112,c=>{
  const o={bone:29,tone:'brass',k:.003}
  c.add(rope([[x,y+.02,z,.009],[x-.008,y-.05,z,.0085]]),{...o,tone:'strap'})
  c.add(set(chain(T(x-.01,y-.095,z),Z(TAU/4),Y(.3)),torus(.048,.0085)),o)
  for(const [i,a] of [-.34,-.08,.20,.42].entries()){const k=chain(T(x-.01,y-.14,z+.03*sin(a)),X(-a),Y(i*1.3));c.add(set(k,join([cone([0,0,0],[0,-.125,0],.0088,.008),set(T(0,-.115,.018),brick(.007,.016,.017,.002)),set(chain(T(0,.012,0),Z(TAU/4)),torus(.017,.0075))])),o)}
 })}

 const paint=p=>{
  const [x,y,z]=p.pos,[,ny]=p.normal,t=p.tone
  const moss=(k=1)=>sat(ramp(.35,.85,ny)*ramp(.40,.58,cloud(x*6+2,y*6,z*6))*k)
  if(t==='ghost')return [embers('3c6b22','a8ff5c',.72+.6*(noise(x*30,y*18,z*30)-.3)),husk]
  if(t==='socket')return [brushed(p,'2c3322','0c100a','4d5a3a'),husk]
  if(t==='mouth')return [brushed(p,'2a1a16','0c0706','4a302a'),husk]
  if(t==='tooth')return [brushed(p,'c9bd8a','5c4a2a','eee4b8'),husk]
  if(t==='cap')return [embers('8fae6a','d8ff9a',.34),husk]
  if(t==='stalk')return [brushed(p,'b9b48a','5c5a3a','e8e4c0'),husk]
  if(t==='iron')return [brushed(p,'56524e','1a1819','b9b2a8',{wear:.9,size:8}),steel]
  if(t==='blade'){const mud=ramp(.40,.62,cloud(x*7,y*7,z*7))*ramp(1.35,.72,z-gz+.0)*.8;return mud>.45?[brushed(p,'4a3626','20150e','7a5c40'),husk]:[brushed(p,'7c7f82','2a2a2e','e6e6e0',{wear:1.2,size:9}),steel]}
  if(t==='brass')return [brushed(p,'b0843c','4a3216','f2d28a',{wear:.9,size:12}),bronze]
  if(t==='rope'||t==='wrap')return [brushed(p,shade(t==='rope'?'a88c5a':'9a9172',.8+.4*(.5+.5*sin((x+y*1.4+z)*150))),'3a2c1a','dcc592',{size:14}),cloth]
  if(t==='stone'||t==='cutstone')return [brushed(p,hue(t==='stone'?'8b8d88':'6a6d6a','5d7a34',moss(.95)),'33363a','c9cbc4',{wear:.7,size:5}),husk]
  if(t==='timber'||t==='timber2')return [brushed(p,hue(t==='timber'?'7a5c3e':'6b6252','566f32',moss(.7)),'2a1c12','b89a72',{wear:.7,size:9}),husk]
  if(t==='root')return [brushed(p,'7b5a3a','2a1a10','b8946a',{size:16}),husk]
  if(t==='hair')return [brushed(p,'a5a48c','4b4c3e','deddc4'),husk]
  if(t==='nail')return [brushed(p,'5a4c34','1e170e','8c7a56'),husk]
  if(t==='boot'||t==='sole'||t==='strap'){const mud=ramp(.20,.02,y);return [brushed(p,hue(t==='boot'?'5a3f2c':t==='sole'?'3a2a20':'4a2f20','6d5236',mud*.7),'160e0a','a2805a',{wear:.8,size:7}),leather]}
  if(t==='trousers'||t==='patch'){const mud=ramp(.66,.34,y)*.6;return [brushed(p,hue(t==='patch'?'7a6248':'575446','5a4630',mud),'1f1d19','8d8873',{wear:.5,size:7}),cloth]}
  if(t==='hat')return [brushed(p,hue('4b453a','6d8a35',moss(1.1)*.9),'17140f','8f836b',{wear:.6,size:6}),cloth]
  if(t==='lining')return [brushed(p,'33251f','0f0a08','5a463a'),cloth]
  if(t==='coat'){
   const mud=ramp(.78,.40,y)*(.35+.6*cloud(x*6,y*6,z*6)),worn=ramp(.55,.72,cloud(x*4,y*3,z*4+8))
   let c=hue('36413f','545a4e',worn);c=hue(c,'4a3a28',sat(mud*1.25));c=hue(c,'5f7a38',moss(.85)*ramp(1.35,1.6,y)*.7)
   return [brushed(p,c,'0f1413','8b9182',{wear:.6,deep:1.3,grain:.3,size:5}),cloth]
  }
  // Skin like old candle ends and bog oak.
  let c=hue('99a07e','7d7f6a',ramp(.42,.62,cloud(x*5,y*5,z*5)))
  c=hue(c,'8a6a56',fall(hypot(x,(y-1.755),z-.44),.055)*.7)
  return [brushed(p,c,'2b3024','d6d8b4',{wear:.55,deep:1.2,size:6}),husk]
 }
 for(const l of w.lumps)l.paint=paint
 return w.done()
}
const S3=(a,b,c)=>{const m=T(0,0,0);m[0]=a;m[5]=b;m[10]=c;return m}
function plateOf(points,x,y){
 let d=1e9,s=1
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[i],[bx,by]=points[j],ex=bx-ax,ey=by-ay,wx=x-ax,wy=y-ay,t=min(1,max(0,(wx*ex+wy*ey)/(ex*ex+ey*ey)))
  d=min(d,hypot(wx-ex*t,wy-ey*t))
  const a=y>=ay,b=y<by,c=ex*wy>ey*wx
  if(a&&b&&c||!a&&!b&&!c)s=-s
 }
 return s*d
}
