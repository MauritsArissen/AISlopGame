// Two scavenging peoples who walk upright. The Tatterpelts have a hyena's
// slope from high shoulders to low hips. Tunnel rats are all nose, ears and
// pockets, and never dig without a light.
import {brute,armFrame,gripFrame,brush,hoop,strap,hanging,dome,wraps,mix,sat,fall,steps,tuft,mandible,sides,TAU,PI,T,X,Y,Z,S,chain,surface,hue,shade,lock,band,stud,hair,leather,ink,cream,metal,fabric,gold} from './brute.mjs'
import {muzzle} from './sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs,max}=Math
const looks={
 // Fur, back, throat, iris, cloth, leather, metal, marks
 cutpurse:['b98a4f','5b3a2a','ecd3a0','ffe04a','8c3a2e','4a2f25','9a8d7c','33222a'],
 howler:['8d7b66','3f3338','d9cbb0','ff7f3a','4a4a7a','3f2a28','8793a0','241c28'],
 tatterqueen:['c79a63','6d3b2b','f8e2b2','8cf0d0','6a2a63','4a2a2c','e0ad4c','3b1f2c'],
 tunnelrat:['8a7466','4d3b3d','d3b9a0','ffd24a','4c6a6a','5a3b28','8f8a86','2c2228'],
 foreman:['a39a95','5b5158','e6d8cc','ff9c3a','8a4a2a','4a2f25','c9964a','2c2228']
}
const hyena={
 root:.86,chest:[1.14,-.05],neck:[1.52,.06],crown:[1.62,.24],jaw:[1.6,.41],style:0,heavy:.45,
 eye:[.078,1.735,.545,.03,.8,.28],
 torso:[
  [.11,.7,-.12,.68,.05,0,'seat'],[.215,.77,-.205,.75,.13,0,'seat'],[.25,.87,-.225,.85,.17,0,'seat'],
  [.232,.98,-.215,.95,.175,mix(0,2,.3)],[.236,1.09,-.225,1.05,.2,mix(0,2,.65)],[.268,1.2,-.26,1.15,.235,2],
  [.3,1.31,-.295,1.25,.265,2],[.315,1.42,-.3,1.34,.28,2],[.3,1.52,-.27,1.42,.285,2],[.25,1.6,-.2,1.485,.29,mix(2,17,.35)],
  [.2,1.665,-.11,1.53,.3,mix(2,17,.8)]
 ],
 head:[
  ['nape',.176,1.735,-.01,1.555,.335,mix(17,1,.4)],['nape',.178,1.8,.09,1.575,.375,mix(17,1,.8)],
  ['skull',.186,1.848,.19,1.592,.415,1],['skull',.183,1.855,.29,1.608,.46,1],['skull',.158,1.81,.39,1.62,.51,1],
  ['snout',.118,1.735,.48,1.628,.565,1],['snout',.093,1.695,.575,1.634,.625,1],['snout',.084,1.688,.665,1.636,.69,1],
  ['nose',.068,1.68,.72,1.645,.725,1],['nose',.038,1.67,.742,1.655,.74,1]
 ],
 arm:{rows:[5,8],shoulder:[.285,1.42,-.02],spread:.46,upper:.36,lower:.37,bulk:[.12,.082,.064,.078,.05],
  hand:{size:.155,fingers:4,claw:.045}},
 leg:{rows:[0,2],hip:[.135,.8,-.02],knee:[.165,.47,.13],ankle:[.17,.17,-.12],bulk:[.125,.082,.074,.074,.047],
  foot:{length:.27,wide:.082,toes:3,pad:.15,claw:.03,heel:.1}},
 ear:{row:2,col:5,at:[.125,1.82,.2],axis:.5,shape:[[.025,.03,-.02,.066,.04],[.052,.1,-.036,.072,.038],[.074,.17,-.04,.05,.026],[.084,.22,-.036,.008,.005]]},
 blend:[.12,.12,1.55]
}
const rat={
 root:.62,chest:[.84,-.05],neck:[1.1,.03],crown:[1.17,.2],jaw:[1.17,.33],style:0,heavy:.35,
 eye:[.074,1.3,.46,.03,.72,.24],
 torso:[
  [.1,.49,-.1,.47,.05,0,'seat'],[.205,.555,-.19,.535,.14,0,'seat'],[.246,.64,-.22,.62,.2,0,'seat'],
  [.25,.74,-.225,.71,.22,mix(0,2,.35)],[.238,.84,-.235,.79,.215,mix(0,2,.75)],[.232,.93,-.245,.865,.21,2],
  [.23,1.01,-.24,.93,.215,2],[.215,1.08,-.215,.99,.225,2],[.19,1.14,-.17,1.045,.235,mix(2,17,.35)],[.165,1.19,-.105,1.085,.25,mix(2,17,.8)]
 ],
 head:[
  ['nape',.15,1.25,-.03,1.115,.275,mix(17,1,.4)],['nape',.158,1.315,.05,1.135,.31,mix(17,1,.8)],
  ['skull',.17,1.375,.13,1.15,.345,1],['skull',.172,1.392,.22,1.163,.385,1],['skull',.152,1.36,.31,1.174,.43,1],
  ['snout',.115,1.29,.4,1.182,.48,1],['snout',.082,1.248,.5,1.19,.54,1],['snout',.062,1.236,.59,1.196,.6,1],
  ['nose',.046,1.23,.64,1.204,.638,1],['nose',.024,1.222,.655,1.213,.653,1]
 ],
 arm:{rows:[4,7],shoulder:[.205,1.0,.0],spread:.48,upper:.26,lower:.265,bulk:[.082,.06,.05,.058,.038],
  hand:{size:.125,fingers:4,claw:.024}},
 leg:{rows:[0,2],hip:[.12,.57,-.01],knee:[.158,.33,.1],ankle:[.165,.1,-.06],bulk:[.105,.07,.062,.056,.038],
  foot:{length:.27,wide:.07,toes:3,pad:.09,claw:.022,heel:.12}},
 ear:{row:2,col:5,at:[.12,1.35,.13],axis:.66,shape:[[.02,.02,-.01,.07,.03],[.07,.075,-.02,.104,.026],[.112,.135,-.022,.104,.02],[.14,.18,-.02,.06,.014],[.15,.2,-.02,.01,.005]]},
 blend:[.1,.09,1.11]
}
function cleaver(m,[,,,,cloth,belt,steel]){
 // Half a cart spring, sharpened on the road.
 m.tube([[0,0,-.13,.024],[0,0,-.02,.021],[0,0,.13,.023]],'5b3a28',leather,8)
 for(let i=0;i<5;i++)m.tube(steps(9,t=>[.025*cos(t*TAU),.025*sin(t*TAU),-.09+i*.045+.004*sin(t*9),.009]),cloth,fabric,5)
 m.tube([[0,-.07,.13,.02],[0,.09,.14,.018]],steel,metal,7)
 const edge=[[-.03,.14],[-.055,.32],[-.095,.5],[-.12,.66],[-.03,.74],[.035,.6],[.045,.4],[.035,.14]]
 for(const f of [1,-1])surface(m,1,14,(u,v)=>{
  const k=v*3.999,i=Math.floor(k),q=k-i,[a,za]=edge[i],[b,zb]=edge[i+1]||edge[i],[c,zc]=edge[7-i],[d,zd]=edge[6-i]||edge[7-i]
  const y0=a+(b-a)*q,z0=za+(zb-za)*q,y1=c+(d-c)*q,z1=zc+(zd-zc)*q
  return [f*.012*(1-abs(u*2-1)*.2)*(u<.5?.25:1),y0+(y1-y0)*u,z0+(z1-z0)*u]
 },(u,v)=>hue('eef2f0',steel,.25+.75*u+.12*sin(v*31)),metal,{flip:f})
 for(const z of [.24,.36])m.tube([[-.016,.0,z,.015],[.016,.0,z,.015]],'c5894c',metal,7)
}
function pick(m,[,,,,cloth,,steel]){
 m.tube([[0,0,-.24,.02],[0,.004,0,.018],[0,-.003,.3,.019],[0,0,.46,.026]],'8a5d38',leather,8)
 for(const s of sides)m.tube([[0,0,.42,.036],[0,s*.09,.43,.03],[0,s*.2,.39,.022],[0,s*.3,.31,.003]],s>0?steel:hue(steel,'8c4a2c',.3),metal,7,.7)
 m.tube(steps(9,t=>[.03*cos(t*TAU),.03*sin(t*TAU),.42,.014]),'6b3c24',leather,5)
}
export function packfolk(kind){
 const p=looks[kind],[coat,mantle,pale,iris,cloth,belt,steel,mark]=p
 const small=kind==='tunnelrat'||kind==='foreman',queen=kind==='tatterqueen',boss=queen||kind==='foreman'
 const base=small?rat:hyena,palm=hue(small?'c98f80':mark,mantle,.3)
 const cfg={...base,iris,bald:false,soft:small,
  arm:{...base.arm,hand:{...base.arm.hand,skin:small?'d49c8a':palm,nail:'2b2126'}},
  leg:{...base.leg,foot:{...base.leg.foot,skin:small?'d49c8a':palm,nail:'2b2126'}},
  brow:m=>tuft(m,small?[[-.05,.03,-.02,.004],[0,.044,.0,.013],[.06,.04,-.03,.001]]:[[-.055,.014,-.02,.005],[0,.034,.01,.018],[.06,.052,-.02,.018],[.1,.058,-.07,.002]],hue(mantle,mark,.5)),
  paint(g,{x,y,z,nx,ny,nz}){
   const c=hue(coat,mantle,sat(-nz*.95-.1+ny*.25)),spots=small?0:sat((cos(y*31+x*17)*cos(x*37+z*21)-.38)*5)
   switch(g){
    case 'seat':return [cloth,fabric,.75]
    case 'body':return hue(hue(c,pale,.8*sat(nz*1.7-.75)*sat(1.25-abs(x)*4.4)),mark,.6*spots*sat(.75-nz))
    case 'nape':return hue(hue(c,mark,.3*spots),pale,.6*sat(-ny*1.4+nz*.5-.3))
    case 'skull':{
     const mask=fall(abs(x)-.09,.05)*fall(y-(small?1.3:1.735),.05)*sat(nz+.5)
     return hue(hue(hue(coat,mantle,sat(ny*.9-.35)),pale,.7*sat(-ny*1.5-.1)),mark,(small?.35:.6)*mask)
    }
    case 'snout':return hue(hue(hue(coat,small?pale:mark,small?.35:.4+.5*sat((z-.5)*4)),pale,sat(-ny*1.6-.1)*.6),'5d2029',sat(-ny*3-2))
    case 'nose':return small?'d98d86':'2b1f26'
    case 'ear':return small?'dba090':hue(mark,pale,.35)
    case 'rim':return hue(mantle,mark,.45)
    case 'arm':return hue(hue(coat,mantle,sat(-nz*.7+.1)),mark,.5*spots)
    case 'forearm':return hue(hue(coat,mantle,.35),mark,.4*spots)
    case 'hand':return small?'cf9786':palm
    case 'leg':return [hue(cloth,mark,.25),fabric,.84+.1*sin(y*50+x*17)]
    case 'shin':return hue(hue(coat,mantle,.4),mark,.35*spots)
    case 'foot':return small?'cf9786':hue(mark,coat,.25)
   }
   return c
  },
  dress(a){
   const [ny,nz]=small?[1.222,.65]:[1.672,.735]
   a.attach(1,m=>{
    muzzle(m,ny,nz,small?.032:.05,small?.022:.034,small?'c9736e':'2a1c22')
    if(small){
     for(const s of sides){
      for(let i=0;i<4;i++)band(m,[[s*.045,1.212-i*.007,.58],[s*(.15+i*.012),1.235-i*.024,.59],[s*(.26+i*.01),1.215-i*.045,.54,.25]],.0025,'f4e6d0',hair,4)
      for(let i=0;i<3;i++)tuft(m,[[s*.13,1.24-i*.03,.36,.026],[s*.175,1.215-i*.034,.29,.036],[s*(.205-i*.01),1.17-i*.036,.2,.002]],hue(coat,pale,.3*i),[s,0,.3])
     }
     // Two long yellow teeth that never stop growing.
     for(const s of sides)m.tube([[s*.012,1.202,.632,.012],[s*.012,1.16,.64,.0125],[s*.011,1.118,.628,.008]],'f3d88a',leather,6,.8)
    }else for(const s of sides)for(let i=0;i<4;i++)
     tuft(m,[[s*.13,1.72-i*.035,.44-i*.02,.028],[s*.18,1.69-i*.04,.36,.05],[s*(.215-i*.008),1.645-i*.044,.26,.038],[s*(.235-i*.014),1.59-i*.045,.14,.002]],hue(i%2?coat:mantle,pale,.15*i),[s,.1,.4])
   })
   if(small)mandible(a,{rows:[[.33,.11,1.172,1.112],[.42,.084,1.18,1.125],[.5,.058,1.188,1.142],[.57,.036,1.194,1.16],[.6,.02,1.197,1.175]],skin:pale,teeth:[[.009,1.192,.592,.03,.008]]})
   else mandible(a,{rows:[[.4,.142,1.602,1.5],[.49,.108,1.614,1.518],[.58,.08,1.624,1.54],[.66,.062,1.628,1.56],[.705,.038,1.63,1.585]],skin:hue(pale,mark,.25),
    teeth:[[.05,1.622,.67,.05,.012],[.022,1.625,.69,.018,.008],[.064,1.615,.6,.024,.011],[.076,1.61,.54,.024,.012]],upper:[[.062,1.645,.68,-.062,.014],[.024,1.645,.7,-.02,.008],[.074,1.64,.61,-.028,.012],[.086,1.635,.55,-.028,.013]]})
   // The crest stands from the brow to the shoulders.
   a.attach(17,m=>{
    if(small)return
    for(let j=0;j<9;j++)for(const s of [0,-1,1]){
     const k=j/8,y=1.84-.3*k,z=.16-.38*k,x=s*.05
     tuft(m,[[x,y-.05,z+.04,.045],[x*1.2,y+.03,z-.02,.05],[x*1.6,y+.14-.03*abs(s),z-.09,.036],[x*2+.02*sin(j*3),y+(queen?.27:.2)-.05*abs(s)+.03*sin(j*5),z-.17,.002]],hue(mark,mantle,.2+.35*abs(s)+.15*(j%2)),[s*.7,.3,-.2])
    }
   })
   a.attach(2,m=>{
    if(!small)for(let j=0;j<12;j++){
     const k=j/11,s=j%3-1,y=1.5-.62*k
     tuft(m,[[s*.05,y+.03,-.24+.03*k,.05],[s*.06,y-.02,-.3+.05*k,.055],[s*.08,y-.1,-.33+.08*k,.04],[s*.09,y-.18,-.33+.09*k,.002]],hue(mantle,mark,.3*(j%2)),[0,.2,-1])
    }
    // A jerkin of odd patches, laced over the chest.
    const from=small?3.2:3.4,to=small?6.4:6.7
    for(const f of [1]){
     surface(m,34,9,(u,v)=>{
      const k=from+(to-from)*v,t=.32+(TAU-.64)*u,at=hoop(cfg,k,.022+.01*sin(v*PI))
      return at(t)
     },(u,v)=>{
      const patch=(Math.floor(u*7)+Math.floor(v*2.6)*3)%4,seam=fall((u*7)%1-.5,.47)
      return shade(patch===1?hue(cloth,belt,.55):patch===2?hue(cloth,pale,.22):cloth,(.72+.28*seam)*(.92+.08*sin(v*40)))
     },leather)
    }
    for(const s of sides)band(m,steps(12,t=>hoop(cfg,from+(to-from)*t,.034)(s*.33)),small?.012:.016,belt,leather)
    for(let i=0;i<4;i++){const k=from+(to-from)*(.12+i*.24),l=hoop(cfg,k,.045)(-.33),r=hoop(cfg,k+.3,.045)(.33);band(m,[l,[0,(l[1]+r[1])/2,(l[2]+r[2])/2+.012],r],small?.006:.008,'d9c08a',leather)}
    // The strap of a satchel.
    m.tube(steps(13,t=>{const k=(small?2.6:3)+4.4*t;return [...hoop(cfg,Math.min(k,cfg.torso.length-1.2),.04)(-1.05+1.9*t),small?.02:.028]}),belt,leather,7,.35)
   })
   a.attach(0,m=>{
    strap(m,cfg,2.5,small?.034:.044,belt,{grow:.026})
    const f=hoop(cfg,2.5,.05)(0)
    m.at(T(...f),()=>{band(m,[[-.04,-.035,0],[.04,-.035,0],[.04,.035,0],[-.04,.035,0],[-.04,-.035,0]],.01,boss?gold:steel,metal);band(m,[[-.045,0,.004],[.02,0,.012]],.007,boss?gold:steel,metal)})
    for(const s of sides){
     // Pouches that belonged to somebody else.
     const [x,y,z]=hoop(cfg,2.3,.045)(s*1.15),w=small?.05:.062
     m.at(chain(T(x,y-.03,z),Y(s*1.15)),()=>{
      m.loft([[-w*1.3,w*.7,w*.42,0,0],[-w,w*.98,w*.62,0,0],[0,w,w*.64,0,0],[w*.7,w*.86,w*.5,0,0],[w*.86,w*.5,w*.3,0,0]],14,s<0?'7a4a2c':hue(cloth,belt,.5),leather,{power:.7})
      surface(m,8,5,(u,v)=>[(u-.5)*w*1.9,w*.82-v*w*1.05,w*(.28+.42*sin(v*PI*.6))],hue(belt,'8a5a3a',.4),leather)
      stud(m,0,-w*.12,w*.74,w*.17,gold)
     })
    }
   })
   const waist=small?[.155,.605,.215]:[.15,.84,.18]
   a.attach(15,m=>hanging(m,u=>[(u-.5)*waist[0]*2,waist[1]-.015*cos((u-.5)*5),waist[2]-.3*(u-.5)**2],small?.24:.36,cloth,{seed:1.7,torn:.07,trim:queen?gold:hue(cloth,mark,.4),out:.02}))
   if(!small)a.attach(16,m=>hanging(m,u=>[(u-.5)*.4,.86,-.235+.35*(u-.5)**2],.3,cloth,{seed:2.9,torn:.09,out:.02}))
   if(small)brush(a,[[0,.6,-.2,.04],[.02,.45,-.34,.034],[.06,.27,-.47,.027],[.09,.12,-.64,.022],[.05,.06,-.83,.017],[-.03,.07,-1.0,.011],[-.08,.13,-1.12,.003]],i=>hue('d49c8a','9a6860',.2*i),leather)
   else brush(a,[[0,.9,-.21,.045],[0,.84,-.32,.056],[.01,.7,-.41,.066],[.02,.54,-.47,.06],[.02,.4,-.5,.004]],i=>i>1?mark:mantle)
   for(const [i,s] of sides.entries()){
    a.attach(3+3*i,m=>m.at(armFrame(cfg,s),()=>{
     if(small&&s>0)return
     const r=small?.105:.15
     m.at(chain(T(s*.02,small?.01:.02,0),Z(-s*.6)),()=>{
      if(small)return
      dome(m,[r,r*.8,r*.98],queen?'8a5a2c':steel,{trim:queen?gold:hue(steel,'5a3524',.45),ridges:queen?5:3,rivets:7})
      const bones=queen?4:2
      for(let j=0;j<bones;j++)m.tube([[s*(.02+j*.03),r*.7-j*.02,(j-(bones-1)/2)*.07,.03],[s*(.06+j*.05),r*1.15,(j-(bones-1)/2)*.1,.02],[s*(.13+j*.06),r*1.5,(j-(bones-1)/2)*.12,.001]],cream,leather,7)
     })
    }))
    a.attach(4+3*i,m=>m.at(armFrame(cfg,s),()=>{
     const {upper:U,lower:L,bulk}=cfg.arm
     if(s<0)wraps(m,-(U+L*.36),-(U+L*.96),bulk[3]*1.04,bulk[4]*1.16,hue('d9c3a0',cloth,.25),5)
     else m.loft([[-(U+L*.94),bulk[4]*1.2,bulk[4]*1.25],[-(U+L*.9),bulk[4]*1.4,bulk[4]*1.45],[-(U+L*.42),bulk[3]*1.2,bulk[3]*1.25],[-(U+L*.36),bulk[3]*1.06,bulk[3]*1.1]],16,belt,leather,{cap:false})
    }))
   }
   a.attach(5,m=>m.at(gripFrame(cfg,-1),()=>(small?pick:cleaver)(m,p)))
   if(small){
    a.attach(1,m=>{
     // A miner's cap with a stub of candle in a tin holder.
     const cap=(u,v)=>{const t=u*TAU,k=v*1.42;return [.168*sin(t)*sin(k),1.335+.105*cos(k)-.02*sin(k)*cos(t),.2+.17*cos(t)*sin(k)]}
     surface(m,22,8,cap,(u,v)=>shade(hue(belt,'8a5a3a',.35),.84+.25*(1-v)),leather,{closed:true})
     band(m,steps(25,t=>cap(t,1)),.016,boss?gold:'8f7a5a',boss?metal:leather)
     m.loft([[1.365,.05,.05,0,.35],[1.375,.055,.055,0,.35],[1.385,.03,.03,0,.35]],14,boss?gold:'a9a49a',metal)
     m.tube([[0,1.375,.35,.026],[0,1.42,.35,.024],[0,boss?1.49:1.455,.35,.02]],'f6ecd2',leather,8)
     m.tube([[0,boss?1.485:1.45,.35,.008],[0,boss?1.51:1.475,.35,.016],[.002,boss?1.54:1.505,.35,.011],[0,boss?1.58:1.54,.35,.001]],'ffd977',-2,7)
    })
    a.attach(2,m=>{
     // Everything worth carrying goes in the pack.
     const f=hoop(cfg,5.4,.02)(PI)
     m.at(chain(T(0,.9,f[2]-.1),X(.16)),()=>{
      m.loft([[-.17,.11,.08,0,0],[-.14,.15,.115,0,0],[.02,.165,.125,0,0],[.12,.14,.1,0,0],[.15,.08,.05,0,0]],18,hue(cloth,'8a6a44',.55),fabric,{power:.75,warp:([x,y,z],t)=>[x+.008*sin(y*31+t*3),y,z+.01*cos(y*23+t*2)]})
      m.tube([[-.2,.17,.0,.05],[-.08,.185,-.01,.056],[.08,.185,-.01,.056],[.2,.17,0,.05]],'b0644a',fabric,10)
      for(const x of [-.1,.1])m.tube([[x,.23,.0,.013],[x,.17,-.075,.013],[x,.0,-.135,.013],[x,-.14,-.1,.013]],belt,leather,6)
      m.tube([[.17,-.05,0,.02],[.19,-.12,0,.035],[.19,-.17,0,.03]],'d9964a',metal,8)
     })
    })
    if(boss)a.attach(8,m=>m.at(gripFrame(cfg,1),()=>{
     // The foreman's lamp: his authority and his lunch are both kept in it.
     m.loop(0,0,0,.05,.009,steel,metal,14);
     m.at(T(0,-.17,0),()=>{m.loft([[-.11,.06,.06],[-.09,.075,.075],[-.075,.05,.05]],12,gold,metal);m.loft([[-.075,.046,.046],[.05,.046,.046]],10,'ffcf6a',-2);m.loft([[.05,.055,.055],[.07,.07,.07],[.115,.018,.018]],12,gold,metal)
      for(let j=0;j<4;j++)m.tube([[.055*cos(j*PI/2),-.08,.055*sin(j*PI/2),.007],[.055*cos(j*PI/2),.06,.055*sin(j*PI/2),.007]],gold,metal,5)})
    }))
   }else{
    a.attach(1,m=>{
     m.loop(-.215,1.93,.165,.03,.007,gold,metal,12)
     if(queen){
      // Forks, spoons and a great many stolen rings.
      for(let j=0;j<7;j++){const t=(j-3)*.36;m.at(chain(T(.17*sin(t),1.835+.02*cos(t),.23+.13*cos(t)),Y(t),X(-.2)),()=>{
       band(m,[[-.045,-.03,0],[.045,-.03,0]],.018,gold,metal)
       if(j%2)for(const x of [-.02,0,.02])m.tube([[x*.6,-.02,0,.008],[x,.05,.006,.008],[x,.13,-.004,.003]],'dfe3e4',metal,5)
       else{m.tube([[0,-.02,0,.01],[0,.06,.01,.009]],gold,metal,6);jewel(m,0,.12,.006,.036,j===2?'e8443f':j===4?'4bd6c2':'b05be0')}
      })}
     }
    })
    a.attach(17,m=>{
     const at=t=>[.225*sin(t),1.5-.06*cos(t)-.02,.09+.23*cos(t)]
     band(m,steps(29,t=>at(t*TAU)),.02,belt,leather)
     for(let j=-3;j<=3;j++){const q=at(j*.34);m.tube([[q[0],q[1],q[2]+.015,.018],[q[0]*1.03,q[1]-.05,q[2]+.03,.015],[q[0]*1.03,q[1]-.1-(queen?.03:0),q[2]+.022,.001]],j%2?cream:queen?gold:'c9a06a',leather,6)}
    })
   }
  }
 }
 return brute(kind,cfg)
}
