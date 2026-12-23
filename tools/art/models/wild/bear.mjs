// Bears stand on the whole foot. The hump over the shoulders is the highest
// point of the back, the rump falls away and the head hangs in front of it.
import {fourfoot,mandible,pelt,tuft,muzzle,mix,sat,fall,sides,coatline,hue,band,lock,ink,cream,leather,hair,surface,T,X,Y,S,chain,TAU,PI,girth} from './fourfoot.mjs'
import {jewel} from '../people/insignia.mjs'
import {metal,gold,stud,fabric} from '../people/sculpt.mjs'
const {cos,sin,abs}=Math
const coats={
 // Coat, back, muzzle and chest, iris, claws
 bramble:['7a4a2c','3b2119','c79460','ffb347','d9c6a0'],
 grizzle:['8b6844','4a3426','d8b98a','ffc65c','e6d6b2'],
 floe:['cfd9dc','8ba0b4','f5f1e2','6fd2f0','3b4654'],
 ashbear:['4a3d45','1f1a24','a0573a','ff7a2e','c98a4c'],
 matriarch:['5e3a26','2a1716','b98452','ffd25a','ead7a8'],
 thaw:['b9ccd8','5c7a9c','eef6f4','8ff0ff','30435c'],
 // What a Thornkeeper turns into, and the pale kin that answers its roar.
 thornbear:['74502e','352a1b','cda169','a9ff6a','e2d5ae'],
 denkin:['9fbfd8','5673a3','f1fbff','8dffee','eaf7ff']
}
// A leaf that bends over its own weight. It grows from p towards d.
const leaf=(m,[x,y,z],[u,v,w],l,c)=>lock(m,[[x,y,z,l*.1,l*.04],[x+u*l*.5,y+v*l*.5+l*.09,z+w*l*.5,l*.4,l*.06],[x+u*l,y+v*l+l*.02,z+w*l,l*.28,l*.05],[x+u*l*1.4,y+v*l*1.4-l*.14,z+w*l*1.4,.002,.001]],c,[0,1,.2],hair,true)
const greens=['4d7a30','6f9a3a','a3b64a']
const ring=t=>[.42*sin(t),.97-.35*cos(t),.55+.21*cos(t)]
function briar(m){
 // Two canes twisted round the neck, with thorns, leaves and three lilies.
 for(const k of [0,1])m.tube(Array.from({length:49},(_,i)=>{const t=i/48*TAU,[x,y,z]=ring(t),q=t*9+k*PI;return [x+.026*sin(q)*sin(t),y+.03*cos(q),z+.03*sin(q),.026]}),k?'5b4326':'466130',leather,7)
 for(let i=0;i<26;i++){
  const t=i/26*TAU,[x,y,z]=ring(t),d=[sin(t),-.55*cos(t),.55*cos(t)+.12]
  if(i%2)m.tube([[x,y,z,.02],[x+d[0]*.06,y+d[1]*.06+.02,z+d[2]*.06,.012],[x+d[0]*.11,y+d[1]*.11+.05,z+d[2]*.11,.001]],'d9c08a',leather,5)
  else for(const e of [-1,1])leaf(m,[x+d[0]*.02,y+d[1]*.02,z+d[2]*.02],[d[0]*.8+e*.35*cos(t),d[1]*.6+.15,d[2]*.8+e*.3],.1+.03*((i*5)%3),greens[(i+(e>0))%3])
 }
 for(const [k,t] of [PI*.8,PI*1.04,PI*1.27].entries()){
  const [x,y,z]=ring(t)
  m.at(chain(T(x*1.1,y+.02,z+.09),Y(sin(t)*1.1),X(-.25)),()=>{
   for(let j=0;j<6;j++){const q=j*TAU/6+k;lock(m,[[0,0,0,.02],[.045*cos(q),.045*sin(q),.03,.03],[.1*cos(q),.1*sin(q),.03,.022],[.125*cos(q),.125*sin(q),.0,.002]],j%2?'fff6e4':'f7e2cf',[0,0,1],hair,true)}
   for(let j=0;j<3;j++)m.tube([[0,0,.01,.008],[.016*cos(j*2.1),.016*sin(j*2.1),.075,.009]],'f2b63c',hair,5)
  })
 }
}
function undergrowth(m){
 // Moss cushions over the hump, ferns along the spine, two small toadstools.
 const back=z=>1.19+.24*fall(z-.3,.24)
 for(let i=0;i<15;i++){
  const z=.42-i*.085,s=[-1,1,0][i%3],x=s*(.1+.05*(i%2)),y=back(z)-.02-.5*x*x
  for(let j=0;j<5;j++){const t=j*TAU/5+i;leaf(m,[x+.03*cos(t),y,z+.03*sin(t)],[.8*cos(t),.55,.8*sin(t)-.25],.085+.025*((i+j)%3),greens[(i+j)%3])}
 }
 for(const [x,z,h] of [[.15,.13,.1],[-.17,-.16,.075]]){
  const y=back(z)-.05
  m.tube([[x,y,z,.022],[x*1.05,y+h*.6,z,.018],[x*1.08,y+h,z-.01,.02]],'f0e2c4',hair,7)
  m.at(T(x*1.08,y+h,z-.01),()=>m.loft([[-.012,.03],[.0,.062],[.025,.055],[.045,.032],[.053,.004]],11,'c9482f',hair))
 }
}
// The coat hangs down behind in three layers, around a short round tail. A
// player who turned into a bear looks at this side of it all day.
function breeches(a,coat,mantle,pale){
 const at=(t,y,out=0)=>{const low=sat((1.02-y)*2.2),w=.375-.05*low+out,d=.29+out;return [w*sin(t),y,-.63-d*cos(t)+.03*low]}
 a.attach(0,m=>{
  for(let row=0;row<4;row++){
   const y=1.19-row*.125,n=row%2?6:7
   for(let i=0;i<n;i++){
    const t=(i-(n-1)/2)*.42,long=.2+.05*((i*3+row)%3),sway=.05*sin(i*2.3+row)
    const spot=(k,out)=>at(t+sway*k,y-long*k,out)
    const [x0,y0,z0]=spot(0,-.03),[x1,y1,z1]=spot(.35,.016),[x2,y2,z2]=spot(.72,.03),[x3,y3,z3]=spot(1.12,.045)
    tuft(m,[[x0,y0,z0,.05],[x1,y1,z1,.082],[x2,y2,z2,.07],[x3,y3,z3,.004]],hue(hue(mantle,coat,.3+.18*row),pale,.05*((i+row)%3)),[sin(t),.1,-cos(t)])
   }
  }
 })
 a.attach(16,m=>{
  // The tail is a ball of fur, lighter underneath.
  for(let row=0;row<3;row++)for(let i=0;i<7;i++){
   const t=i*TAU/7+row*.45,r=.03+.034*row,l=.13-.02*row
   const [x,y,z]=[r*sin(t),1.0+r*cos(t)*.9,-1.0+.028*row]
   tuft(m,[[x*.6,y,z+.05,.022],[x*1.25,y+.012*cos(t),z-.02,.042],[x*1.6,y+.02*cos(t)-.03,z-.06,.034],[x*1.7,y-.07-.02*row,z-.05-l*.3,.003]],hue(row?mantle:coat,pale,cos(t)<-.2?.45:.12),[sin(t),cos(t),-1])
  }
 })
}
function trailers(m){
 // Ivy has come down over both haunches, and flowers where nobody combs it.
 for(const s of sides){
  const path=k=>{const t=s*(.52+.5*k+.12*sin(k*5));return [(.4+.02*k)*sin(t)*1.02,1.24-.5*k,-.62-.33*cos(t)]}
  m.tube(Array.from({length:15},(_,i)=>[...path(i/14),.017-.008*i/14]),'4d6a30',leather,6)
  for(let i=0;i<11;i++){
   const [x,y,z]=path((i+.4)/11),e=i%2?1:-1
   leaf(m,[x,y,z],[.5*e+.4*s,-.1-.25*(i%3),-.75],.1+.022*((i*5)%3),greens[(i+(s>0))%3])
  }
  const [x,y,z]=path(.44)
  m.at(chain(T(x,y,z-.03),Y(PI-s*.75)),()=>{
   for(let j=0;j<6;j++){const q=j*TAU/6;lock(m,[[0,0,0,.016],[.036*cos(q),.036*sin(q),.024,.026],[.078*cos(q),.078*sin(q),.02,.018],[.096*cos(q),.096*sin(q),.0,.002]],j%2?'fff6e4':'f7e2cf',[0,0,1],hair,true)}
   m.tube([[0,0,.01,.012],[0,0,.05,.012]],'f2b63c',hair,6)
  })
 }
 for(let i=0;i<9;i++){
  const t=(i-4)*.36,y=1.22+.02*cos(i*2.4)
  for(let j=0;j<3;j++){const q=j*TAU/3+i;leaf(m,[.3*sin(t)+.02*cos(q),y,-.6-.2*cos(t)+.02*sin(q)],[.7*cos(q),.4,.6*sin(q)-.45],.085+.02*((i+j)%3),greens[(i+j)%3])}
 }
}
const plan={
 root:.86,head:[1.06,.92],neck:[.96,.56],scruff:11,
 eye:[.15,1.212,1.09,.036,.56,.3],
 ear:{at:[.2,1.3,.86],axis:.62,shape:[[.026,.014,-.02,.092,.06],[.052,.052,-.026,.102,.054],[.07,.086,-.022,.088,.044],[.078,.106,-.016,.05,.024],[.08,.112,-.014,.012,.008]]},
 legs:[[.236,.8,.36,.4,.33,.35],[.232,.8,-.56,.37,-.62,-.52]],
 limb:{thigh:[.182,.208],shin:.13,top:[.56,.58],tilt:[.17,.12,.07,.02]},
 foot:{kind:'paw',pad:.115,length:.2,wide:.15,toes:5,claw:.085},
 tail:[['tail',.03,1.02,-.97,.94,-.965,16],['tail',.07,1.09,-.93,.9,-.93,mix(15,16,.4)],['tail',.085,1.12,-.89,.88,-.87,mix(14,0,.4)]],
 torso:[
  [.2,1.1,-.88,.66,-.83],[.315,1.19,-.78,.5,-.75],[.385,1.235,-.64,.44,-.64],[.41,1.245,-.5,.44,-.5],
  [.405,1.23,-.36,.45,-.35],[.4,1.215,-.21,.44,-.2],[.402,1.23,-.06,.42,-.05],[.412,1.285,.08,.4,.08],
  [.42,1.375,.2,.39,.2],[.42,1.435,.31,.41,.34],[.4,1.43,.42,.48,.49],[.37,1.385,.51,.565,.6],
  [.342,1.345,.585,.635,.68],[.322,1.315,.655,.69,.74]
 ],
 face:[
  ['scruff',.312,1.318,.715,.74,.81,mix(17,1,.35)],['cheek',.312,1.342,.78,.775,.88,mix(17,1,.7)],
  ['cheek',.303,1.35,.86,.81,.95,1],['cheek',.274,1.32,.95,.845,1.015,1],
  ['cheek',.226,1.245,1.03,.875,1.075,1],['muzzle',.17,1.155,1.095,.895,1.125,1],
  ['muzzle',.143,1.115,1.17,.905,1.185,1],['muzzle',.133,1.1,1.24,.91,1.245,1],
  ['nose',.112,1.078,1.292,.925,1.29,1],['nose',.07,1.05,1.316,.95,1.313,1]
 ],
 jaw:[.94,.96],blend:[.27,.05,1.27]
}
export function bear(kind){
 const p=coats[kind],[coat,mantle,pale,iris,claws]=p
 const elder=kind==='matriarch'||kind==='thaw'||kind==='thornbear'
 const cfg={...plan,iris,toe:hue(coat,mantle,.55),foot:{...plan.foot,horn:claws,claw:elder?.12:.085},
  brow:m=>tuft(m,[[-.06,.012,-.03,.006],[0,.034,.0,.02],[.06,.036,-.035,.02],[.1,.028,-.09,.002]],hue(mantle,coat,.3)),
  paint(g,{x,y,z,nx,ny,nz}){
   let c=coatline(coat,mantle,ny)
   switch(g){
    case 'flank':c=hue(c,mantle,sat(-ny*1.5-.3)*.5)
     if(kind==='thornbear')c=hue(c,'5d7c34',.85*sat((ny*1.15-.5+.24*sin(z*11+x*9)+.2*cos(x*17-z*7))*2.1))
     return hue(c,mantle,.35*fall(z-.28,.2)*sat(ny+.3)+.12*sat(cos(z*13-y*17+abs(x)*8)))
    case 'leg':return hue(coat,mantle,sat(1.25-1.7*y))
    case 'paw':case 'cuff':return hue(mantle,coat,.12)
    case 'ear':return hue(pale,mantle,.35)
    case 'rim':case 'tuft':return hue(coat,mantle,.6)
    case 'scruff':return hue(c,pale,.75*fall(z-.62,.1)*sat(nz*.8-ny*.8)*sat(y*4-2.6))
    case 'cheek':{
     const roof=sat(-ny*3-1.7)*sat((z-.96)*12)
     const mask=sat(1.3-abs(x)*7.5)*sat((z-1.02)*9)
     return hue(hue(hue(coat,mantle,sat(ny*.8-.1)*.6),pale,mask*.85),'6a2530',roof)
    }
    case 'muzzle':case 'nose':{
     const roof=sat(-ny*3-1.7)
     return hue(hue(pale,coat,sat(ny*.7-.35)),'6a2530',roof)
    }
   }
   return c
  },
  dress(a){
   a.attach(1,m=>{
    muzzle(m,1.03,1.308,.1,.062,'2a1c22')
    for(const s of sides){
     // Flat cheeks brushed back over the ruff.
     for(let i=0;i<4;i++){
      const y=1.12-i*.075
      tuft(m,[[s*.205,y+.03,1.02-i*.02,.03],[s*(.272+i*.004),y,.93,.062],[s*(.318-i*.01),y-.052,.82,.054],[s*(.33-i*.016),y-.115,.7-i*.015,.004]],
       hue(i%2?coat:mantle,pale,.12+.1*i),[s*.9,.1,.4])
     }
     band(m,[[s*.162,.905,1.07],[s*.142,.9,1.16],[s*.122,.908,1.24],[s*.056,.922,1.302],[0,.935,1.316]],.009,'2a171d',ink)
    }
   })
   mandible(a,{rows:[[.91,.212,.87,.75],[1.0,.18,.885,.765],[1.09,.146,.895,.785],[1.17,.12,.902,.802],[1.235,.1,.906,.82],[1.275,.066,.908,.845]],
    skin:hue(pale,coat,.35),teeth:[[.086,.9,1.222,.085,.021],[.055,.9,1.257,.035,.012],[.02,.9,1.267,.032,.012],[.108,.892,1.14,.034,.017],[.116,.892,1.09,.03,.018]],
    upper:[[.096,.915,1.245,-.1,.024],[.055,.92,1.282,-.034,.012],[.019,.92,1.292,-.032,.012],[.12,.91,1.15,-.036,.018],[.13,.905,1.09,-.032,.018]]})
   // Long guard hairs over the hump and shoulders. They lie on the coat.
   pelt(a,{from:.62,to:-.2,rows:8,turn:1.25,across:8,core:.95,length:.2,width:.068,joint:z=>z>.56?17:0,color:(j,i,t,w)=>hue(mantle,coat,.35+.3*abs(t)+.25*w)})
   pelt(a,{from:-.3,to:-.7,rows:4,turn:.8,across:4,core:.9,length:.2,width:.06,lift:[-.03,.006,.008,.016],color:(j,i,t,w)=>hue(mantle,coat,.45+.3*abs(t)+.2*w)})
   breeches(a,coat,mantle,pale)
   a.attach(17,m=>{
    for(const s of sides)for(let j=0;j<4;j++)
     tuft(m,[[s*(.06+j*.055),.86+j*.02,.72-j*.02,.06],[s*(.075+j*.06),.76+j*.03,.74-j*.03,.075],[s*(.07+j*.06),.65+j*.05,.7-j*.04,.055],[s*(.05+j*.05),.56+j*.07,.65-j*.04,.003]],hue(j%2?coat:pale,mantle,.25),[s*.4,-.2,.9])
   })
   if(kind==='matriarch')a.attach(17,m=>{
    // A garland of briar roses, worn for as long as anyone remembers.
    const at=t=>[.4*sin(t),.98-.33*cos(t),.55+.2*cos(t)]
    band(m,Array.from({length:33},(_,i)=>at(i/32*TAU)),.03,'3f5a2a',leather)
    for(let i=0;i<15;i++){
     const [x,y,z]=at(i/15*TAU),r=.05+.016*(i%3)
     m.at(chain(T(x*1.04,y,z+.02),Y(i/15*TAU),X(-.3)),()=>{
      for(let j=0;j<5;j++)lock(m,[[0,0,0,r*.4],[r*.7*cos(j*1.257),r*.7*sin(j*1.257),.02,r*.62],[r*1.25*cos(j*1.257+.2),r*1.25*sin(j*1.257+.2),.012,.004]],i%3?'d8455c':'f0d9c0',[0,0,1],hair,true)
      stud(m,0,0,.03,r*.36,'f6c45a')
     })
    }
   })
   if(kind==='thaw')a.attach(0,m=>{
    // Ice grows through the coat along the spine.
    for(let i=0;i<9;i++){
     const z=.44-i*.12,h=.16+.17*fall(z-.24,.24),s=i%2?1:-1,x=.05*s
     m.tube([[x,1.18+.18*fall(z-.28,.25),z,.055],[x*1.6,1.24+.19*fall(z-.28,.25)+h*.5,z-.05,.04],[x*2.2,1.24+.2*fall(z-.28,.25)+h,z-.11,.002]],i%2?'a8ecff':'e6fbff',-17,5,.7)
    }
   })
   if(kind==='thornbear'){
    a.attach(17,briar);a.attach(0,undergrowth);a.attach(0,trailers)
    // Twigs that were hair once.
    a.attach(1,m=>{for(const s of sides){
     m.tube([[s*.13,1.31,.82,.03],[s*.2,1.44,.77,.024],[s*.31,1.53,.71,.018],[s*.36,1.66,.66,.003]],'7a5a38',leather,7)
     m.tube([[s*.21,1.45,.765,.017],[s*.19,1.56,.79,.011],[s*.23,1.64,.82,.002]],'8d6b43',leather,6)
     for(let i=0;i<6;i++){const t=i*2.4;leaf(m,[s*(.21+.026*i),1.45+.03*i,.765-.018*i],[.7*cos(t)*s,.5,.7*sin(t)],.085,greens[i%3])}
    }})
   }
   if(kind==='denkin'){
    // Moonlight burns along the back instead of fur.
    const flame=(m,x,y,z,h,k)=>m.tube([[x,y-.03,z,.03],[x*1.15,y+h*.45,z-.05,.036],[x*1.3,y+h*.8,z-.12,.018],[x*1.2,y+h*1.15,z-.2,.001]],k?'d8fff8':'9fe8ff',-2,6,.5)
    a.attach(0,m=>{for(let i=0;i<11;i++){const z=.4-i*.11,x=.05*(i%2?1:-1);flame(m,x,1.2+.22*fall(z-.28,.25),z,.13+.1*fall(z-.24,.3)+.03*(i%3),i%3)}})
    a.attach(17,m=>{for(const s of sides)for(let i=0;i<5;i++)flame(m,s*(.12+i*.055),1.34-i*.085,.6-i*.02,.12,i%2)})
   }
   if(kind==='ashbear')a.attach(17,m=>{
    const at=t=>[.385*sin(t),.99-.32*cos(t),.55+.18*cos(t)]
    band(m,Array.from({length:33},(_,i)=>at(i/32*TAU)),.045,'4a2a24',leather)
    for(let i=0;i<13;i++){const [x,y,z]=at(i/13*TAU);m.at(chain(T(x,y,z),Y(i/13*TAU)),()=>m.tube([[0,0,.03,.03],[0,.005,.07,.02],[0,.01,.13,.002]],'c9833f',metal,6))}
   })
  }
 }
 return fourfoot(kind,cfg)
}
