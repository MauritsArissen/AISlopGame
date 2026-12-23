// Ogres carry their weight in front. The paunch hangs over the belt, the
// head sits low between the shoulders and the jaw is wider than the brow.
import {brute,armFrame,armLength,gripFrame,hoop,strap,hanging,dome,wraps,mix,sat,fall,steps,tuft,mandible,spikes,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold} from './brute.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs,max}=Math
const looks={
 // Skin, shadow, warm parts, iris, cloth, leather, metal, horn
 ogre:['b98a5e','6f4636','c96f52','ffc23f','7b3a2d','4d3024','8b8078','d9c79c'],
 mireogre:['7f9a63','3e5644','a9885a','ffe25a','4c5a3a','3f3226','7c7a5a','cbbd86'],
 frostogre:['93a9bf','4b5e80','a87f95','9ff2ff','3b4a78','4a3b3a','a9b9c6','e8f0ee'],
 ogrelord:['a8654a','55282c','c4573f','ffdf4c','8c1f2d','3a2022','d09a45','f0dcae']
}
const plan={
 root:.92,chest:[1.24,-.03],neck:[1.72,.06],crown:[1.8,.16],jaw:[1.83,.3],style:0,heavy:1,
 eye:[.092,1.9,.565,.031,.34,-.05],
 torso:[
  [.16,.72,-.12,.7,.09,0,'seat'],[.33,.8,-.24,.78,.21,0,'seat'],[.43,.91,-.29,.88,.33,0,'seat'],
  [.478,1.03,-.28,.99,.44,mix(0,2,.22)],[.49,1.16,-.265,1.11,.475,mix(0,2,.5)],[.472,1.29,-.275,1.24,.43,mix(0,2,.8)],
  [.46,1.41,-.3,1.37,.36,2],[.47,1.52,-.325,1.48,.335,2],[.462,1.63,-.32,1.58,.33,2],[.42,1.735,-.285,1.655,.325,2],
  [.325,1.81,-.2,1.7,.335,mix(2,17,.5)]
 ],
 head:[
  ['nape',.262,1.86,-.105,1.715,.375,mix(17,1,.45)],['skull',.245,1.915,-.01,1.72,.42,1],
  ['skull',.247,1.985,.075,1.715,.475,1],['skull',.246,2.03,.17,1.72,.53,1],['skull',.236,2.035,.27,1.735,.565,1],
  ['skull',.217,2.01,.37,1.76,.585,1],['face',.187,1.965,.455,1.79,.59,1],['face',.12,1.92,.53,1.83,.592,1]
 ],
 arm:{rows:[6,9],shoulder:[.45,1.6,-.03],spread:.5,upper:.43,lower:.42,bulk:[.185,.15,.112,.147,.098]},
 leg:{rows:[0,2],hip:[.245,.86,.02],knee:[.292,.49,.055],ankle:[.3,.125,-.045],bulk:[.19,.14,.128,.14,.1]},
 ear:{row:3,col:5,at:[.225,1.95,.2],axis:.35,shape:[[.03,.0,-.01,.052,.03],[.09,.03,-.03,.06,.026],[.15,.045,-.05,.038,.02],[.2,.06,-.06,.006,.005]]},
 blend:[.17,.14,1.66]
}
function club(m,tier,[,,,,,strap_,steel,horn]){
 const wood=tier>1?'4a2b26':'6b4a32'
 // A tree root, bound where the hands go and shod with whatever was found.
 m.tube([[0,0,-.3,.04],[0,.005,-.27,.052],[0,0,-.1,.042],[.004,0,.14,.046],[-.006,.01,.34,.072],[.008,-.004,.55,.118],[0,.008,.76,.15],[.01,0,.92,.132],[0,0,1,.06]],wood,-16,11,.94)
 for(let i=0;i<5;i++)m.at(chain(T(0,0,-.13+i*.055),Z(i*.7)),()=>m.tube(Array.from({length:13},(_,j)=>[.047*cos(j/12*TAU),.047*sin(j/12*TAU),.006*sin(j),.016]),strap_,leather,5))
 for(const z of [.44,.8])m.tube(Array.from({length:21},(_,j)=>{const r=z<.5?.1:.152;return [r*cos(j/20*TAU),r*sin(j/20*TAU),z,.022]}),steel,metal,6,1.5)
 for(let i=0;i<11;i++){
  const t=i*2.4,z=.52+(i%4)*.115,r=.1+.12*(z-.5)
  m.tube([[r*cos(t),r*sin(t),z,.028],[(r+.07)*cos(t),(r+.07)*sin(t),z+.02,.021],[(r+.15)*cos(t),(r+.15)*sin(t),z+.05,.002]],i%3?horn:steel,i%3?leather:metal,6)
 }
}
export function ogre(kind){
 const p=looks[kind],[flesh,dark,warm,iris,cloth,belt,steel,horn]=p,lord=kind==='ogrelord',ice=kind==='frostogre'
 const cfg={...plan,iris,brow:null,levels:2,
  arm:{...plan.arm,hand:{size:.25,skin:hue(flesh,dark,.12),nail:hue(horn,dark,.25),fingers:4}},
  leg:{...plan.leg,foot:{length:.36,wide:.15,toes:4,nail:hue(horn,dark,.25),skin:hue(flesh,dark,.12),heel:.3}},
  sculpt(v){
   const [x,y,z]=v.pos,head=(v.weights[1]||0)
   if(head>.6){
    // A shelf of bone over the eyes, hollows below it and heavy cheeks.
    const front=sat((z-.36)*7)
    v.pos[2]+=front*(.05*fall(y-1.945,.026)*sat(1.5-abs(x)*5.5)-.05*fall(y-1.895,.03)*fall(abs(x)-.095,.05)+.022*fall(y-1.83,.04)*fall(abs(x)-.15,.05))
    v.pos[1]-=front*.012*fall(x,.05)*fall(y-1.95,.03)
    v.light*=1-front*.3*fall(y-1.9,.022)*fall(abs(x)-.095,.06)
   }else if(z>.1&&abs(x)<.4){
    // The breast folds onto the belly. A navel is all that is left of a waist.
    const chest=fall(y-1.455,.07)*fall(abs(x)-.17,.12),crease=fall(y-1.35-.25*(abs(x)-.17)**2*6,.022)*sat((.36-abs(x))*8)
    v.pos[2]+=.05*chest-.022*crease
    v.light*=1-.24*crease-.2*fall(x,.012)*fall(y-1.45,.07)
    const d=Math.hypot(x,(y-1.08)*.8)
    v.pos[2]-=.05*fall(d,.022);v.light*=1-.4*fall(d,.02)
    v.light*=1-.09*fall(Math.abs(cos(y*26)),.18)*fall(y-1.2,.12)*sat(abs(x)*5-.7)
   }
  },
  paint(g,{x,y,z,nx,ny,nz}){
   const base=hue(flesh,dark,sat(.42-.62*ny-.34*nz)*.55),patchy=sat(sin(x*13+y*9)*cos(y*11-z*8)*1.6-.55)
   switch(g){
    case 'seat':return [cloth,fabric,.8]
    case 'body':return hue(hue(base,warm,.32*fall(y-1.12,.17)*sat(nz*1.4-.2)),dark,.3*patchy*sat(-nz+.6))
    case 'nape':return hue(base,dark,.25)
    case 'skull':case 'face':return hue(hue(base,warm,.5*fall(y-1.83,.06)*sat(nz)),dark,.55*sat((y-1.985)*12)*sat(.7-nz))
    case 'arm':return hue(base,dark,.35*patchy)
    case 'forearm':return hue(base,dark,.18)
    case 'hand':return hue(base,warm,.22)
    case 'leg':return [hue(cloth,dark,.3),fabric,.82+.1*sin(y*44+x*13)]
    case 'shin':return hue(base,dark,.12)
    case 'foot':return hue(base,warm,.2)
    case 'ear':return warm
   }
   return base
  },
  dress(a){
   a.attach(1,m=>{
    // Nose, broad and broken once.
    surface(m,18,10,(u,v)=>{
     const t=u*TAU,w=.028+.05*v**1.4+.02*fall(v-.86,.12),l=sin(t)*w*(1+.18*max(0,-cos(t))),h=max(-.3,cos(t))*(.03+.055*v)
     return [l+.012*sin(v*3)+.0,1.955-.135*v-.012*max(0,-cos(t)),.6+h*(1-.35*fall(v-1,.16))+.018*v]
    },(u,v)=>hue(hue(flesh,dark,.12),warm,.55*v),hair,{closed:true,flip:-1})
    for(const s of sides){
     m.tube([[s*.03,1.815,.655,.016],[s*.052,1.818,.645,.022],[s*.066,1.835,.615,.013]],hue(flesh,warm,.5),hair,8)
     m.tube([[s*.026,1.813,.668,.0145],[s*.04,1.807,.664,.012]],'2a1218',ink,7)
     lock(m,[[s*.02,1.957,.602,.012],[s*.09,1.952,.612,.03],[s*.165,1.968,.545,.024],[s*.205,1.985,.47,.002]],hue(dark,'1a1014',.4),[0,0,1],hair)
    }
    if(!lord)for(let i=0;i<9;i++){
     // A strip of coarse hair tied up with a bone.
     const s=i%2?1:-1,k=(i>>1)*.035
     tuft(m,[[s*.012*(i%3),2.0,.28-k,.03],[s*.03*(i%3),2.1,.23-k,.036],[s*.05*(i%3),2.2+.03*(i%4),.1-k*1.4,.028],[s*.05*(i%3),2.17+.04*(i%3),-.03-k*1.6,.002]],hue('24161a',ice?'dfe9f2':'5b2c20',.25+.1*(i%4)),[0,.6,.8])
    }
    if(!lord){
     m.tube([[-.1,2.06,.18,.022],[-.06,2.075,.18,.013],[.06,2.075,.18,.013],[.1,2.06,.18,.022]],horn,leather,7)
     const s=1
     m.tube([[s*.1,2.02,.34,.05],[s*.12,2.1,.38,.038],[s*.12,2.17,.44,.02],[s*.11,2.2,.5,.002]],horn,leather,9)
    }
    // Ears pierced with whatever shines.
    m.loop(-.385,1.98,.14,.026,.007,gold,metal,12)
    if(lord){
     // The crown was a chandelier. Its candles are out.
     for(const [y,r] of [[2.03,.225],[2.075,.232]])m.tube(Array.from({length:33},(_,i)=>[r*sin(i/32*TAU),y+.012*sin(i*1.9),.2+r*1.02*cos(i/32*TAU),.018]),'d9a441',metal,7,1.3)
     for(let i=0;i<9;i++)m.at(chain(T(0,2.07,.2),Y(i/9*TAU)),()=>{
      m.tube([[0,-.03,.225,.024],[0,.05,.262,.019],[0,.13,.256,.014],[0,i%3?.19:.26,.232,.026]],'e8b84f',metal,7)
      if(i%3===0)jewel(m,0,.05,.285,.036,i?'3fd7c0':'ff4b4b')
      m.tube([[0,i%3?.19:.26,.232,.018],[0,i%3?.25:.33,.232,.016]],'efe2c4',leather,7)
     })
    }
   })
   mandible(a,{rows:[[.3,.232,1.835,1.7],[.4,.236,1.822,1.678],[.5,.215,1.808,1.67],[.58,.17,1.802,1.684],[.64,.11,1.8,1.705],[.665,.05,1.795,1.735]],skin:hue(flesh,warm,.2),
    teeth:[[.128,1.795,.585,lord?.2:.145,.034,.02],[.045,1.79,.64,.05,.019],[.088,1.79,.62,.045,.018],[0,1.79,.648,.045,.017]],upper:[[.03,1.815,.615,-.04,.017],[.08,1.815,.6,-.04,.018]],fang:horn})
   // Belt, buckle, loincloth and a trophy or two.
   a.attach(0,m=>{
    strap(m,cfg,2.45,.062,belt,{grow:.03})
    m.at(chain(T(0,.905,.44),X(-.28)),()=>{
     m.loft([[-.1,.09,.02,0,0],[-.06,.13,.034,0,0],[.06,.13,.034,0,0],[.1,.09,.02,0,0]],16,steel,metal)
     surface(m,16,9,(u,v)=>{const t=u*TAU,k=v*PI*.5;return [.075*sin(t)*sin(k),.075*cos(t)*sin(k),.03+.05*cos(k)]},horn,leather,{closed:true,flip:-1})
     for(const s of sides)m.tube([[s*.028,.012,.076,.017],[s*.03,.01,.083,.012]],'20151a',ink,7)
    })
    for(const s of sides){
     m.tube([[s*.31,.88,.31,.022],[s*.33,.8,.335,.03],[s*.335,.72,.33,.042],[s*.33,.65,.31,.02]],s<0?horn:'8c5a34',leather,9)
     band(m,[[s*.3,.92,.3],[s*.32,.86,.325],[s*.33,.8,.33]],.012,belt,leather)
    }
   })
   a.attach(15,m=>{
    hanging(m,u=>[(u-.5)*.46,.865-.02*cos((u-.5)*5),.345-.3*(u-.5)**2],.42,cloth,{seed:1.3,torn:.09,trim:lord?gold:hue(cloth,'1b1416',.4)})
    hanging(m,u=>[(u-.5)*.26,.86,.372-.2*(u-.5)**2],.3,hue(belt,cloth,.25),{seed:2.6,torn:.07,mat:leather,folds:2})
   })
   a.attach(16,m=>hanging(m,u=>[(u-.5)*.62,.9,-.285+.3*(u-.5)**2],.4,cloth,{seed:3.7,torn:.1}))
   a.attach(2,m=>{
    // A hide strap crosses the chest and carries a shoulder plate.
    const front=hoop(cfg,8.4,.02),low=hoop(cfg,4.2,.03)
    const path=steps(15,t=>{const k=4.2+4.6*t,at=hoop(cfg,k,.025);return at(.95-1.85*t)})
    m.tube(path.map(p=>[...p,.052]),belt,leather,8,.34)
    for(let i=1;i<7;i++){const [x,y,z]=path[i*2];stud(m,x,y,z+.018,.022,steel)}
    m.tube(steps(13,t=>{const k=4.2+4.6*t,at=hoop(cfg,k,.02);const [x,y,z]=at(PI+.95-1.85*t+.0);return [x,y,z,.05]}),belt,leather,8,.34)
   })
   for(const [i,s] of sides.entries())a.attach(3+3*i,m=>m.at(armFrame(cfg,s),()=>{
    if(s<0||lord)m.at(chain(T(s*.03,.02,0),Z(-s*.55)),()=>{
     dome(m,[.245,.2,.235],lord?'7d2a2f':steel,{trim:lord?gold:hue(steel,'3a2a20',.4),ridges:3,rivets:9})
     for(let j=0;j<3;j++)m.tube([[s*(.02+j*.05),.18-j*.035,(j-1)*.1,.05],[s*(.06+j*.07),.28-j*.03,(j-1)*.13,.034],[s*(.12+j*.09),.36-j*.05,(j-1)*.16,.002]],horn,leather,8)
    })
   }))
   for(const [i,s] of sides.entries())a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{
    const from=-(plan.arm.upper+.19),to=-(plan.arm.upper+plan.arm.lower-.02)
    if(s<0)wraps(m,from,to,.15,.112,hue(cloth,'d9c3a0',.55),6)
    else m.loft([[to,.12,.125],[to+.02,.134,.14],[from-.02,.166,.172],[from,.156,.162]],20,belt,leather,{cap:false})
    if(s>0)for(let j=0;j<8;j++){const t=j/8*TAU;m.tube([[.155*sin(t),(from+to)/2,.16*cos(t),.026],[.2*sin(t),(from+to)/2,.21*cos(t),.016],[.25*sin(t),(from+to)/2+.01,.26*cos(t),.002]],steel,metal,6)}
   }))
   for(const [i,s] of sides.entries())a.attach(10+3*i,m=>{
    const [x,y,z]=plan.leg.ankle
    m.loft([[y+.03,.108,.115,s*x,z+.005],[y+.06,.128,.135,s*x,z+.008],[y+.2,.15,.158,s*(x-.004),z+.05],[y+.225,.138,.146,s*(x-.004),z+.055]],18,belt,leather,{cap:false})
    for(let j=0;j<9;j++)tuft(m,[[s*x+.145*sin(j*.7),y+.2,z+.05+.15*cos(j*.7),.04],[s*x+.17*sin(j*.7),y+.25,z+.05+.175*cos(j*.7),.045],[s*x+.17*sin(j*.7),y+.31+.02*(j%2),z+.05+.18*cos(j*.7),.002]],hue('6a4b36',cloth,.2*(j%3)),[sin(j*.7),0,cos(j*.7)])
   })
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>club(m,lord?2:1,p)))
  }
 }
 if(ice)cfg.style=0
 return brute(kind,cfg)
}
