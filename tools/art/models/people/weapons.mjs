import {armament} from './armory.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,crest,plume} from './insignia.mjs'
const {abs,cos,sin,max}=Math

function haft(m,a,quality){
 const [cloth,deep,trim,light,steel]=a.palette
 const living=a.c===2
 const core=living?'724123':deep
 if(living){
  lock(m,[[.02,-.839,0,.039],[-.008,-.65,0,.042],[.037,-.336,-.01,.047],[0,0,0,.034],[.013,.29,0,.036],[-.024,.466,0,.055],[0,.681,0,.064]],core,[0,0,1],leather)
  for(let i=0;i<2;i++)band(m,Array.from({length:15},(_,j)=>{
   let t=j/14
   return [.035*sin(t*16+i*PI)+.018*sin(t*8),-.786+t*1.436,.032*cos(t*16+i*PI),.9+.43*cos(t*9)]
  }),.011,i?'829640':'b37a3c',leather)
 }else{
  m.loft([[-.894,.026],[-.743,.039],[-.566,.03],[-.151,.029],[.286,.029],[.478,.038],[.634,.049]],10,core,leather)
  for(let i=0;i<3;i++)band(m,[[sin(2.094*i)*.031,-.686,cos(2.094*i)*.031],[sin(2.094*i)*.032,.57,cos(2.094*i)*.032]],.0036,trim,metal,4)
 }
 for(let [y,r] of [[-.835,.048],[-.161,.04],[.147,.04],[.506,.052],[.565,.063],[.61,.059]]){
  m.loft([[y-.027,r*.74],[y-.014,r],[y+.021,r*.97],[y+.033,r*.71]],9,trim,metal)
 }
 m.loft([[-.156,.034],[.153,.036]],11,belt,leather)
 for(let i=0;i<6;i++)ring(m,[[-.148+i*.046,.036],[-.13+i*.046,.039]],i===0?trim:'86452a',i===0?metal:leather,{sides:8,warp:([x,y,z])=>[x,y+.42*x,z]})
 stoneCut(m,0,-.887,0,.043,light,1.58)
}

function spear(m,a,tier){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 if(tier===1){
  const blade=[[0,1.269,.011],[.073,.957,.027],[.045,.839,.047],[-.046,.839,.047],[-.079,.962,.027]]
  patch(m,blade,'e9ecf1',metal,.059)
  patch(m,[[0,1.269,.013],[.073,.957,.031],[.045,.839,.052],[0,.881,.063]],'889bb4',metal,.061)
  for(const s of [-1,1]){
   const h=s>0?.31:.204,back=s<0
   const axe=[[.016*s,.722,.041],[.151*s,.764,.046],[h*s,back?.684:.554,.011],[s*(h+.045),.796,.002],[h*s,back?.961:1.074,.005],[.159*s,.907,.028],[s*.011,.882,.042]]
   patch(m,axe,'e5e8ec',metal,.051)
   const inner=axe.map(([x,y,z])=>[x*.85,.814+(y-.814)*.757,z+.016])
   patch(m,inner,back?'3e5a84':'a5202b',metal,.071)
   band(m,[axe[1],axe[0],axe[6],axe[5]],.018,steel,metal)
  }
  m.loft([[.573,.044],[.649,.073],[.821,.052],[.893,.071],[.942,.054]],10,steel,metal)
  for(const h of [.607,.668,.88])ring(m,[[h-.01,.076],[h+.008,.075]],trim,metal)
  jewel(m,0,.802,.071,.061,'ae2426',1.293,trim)
  return
 }
 const c='fbf7d8'
 const h=1.371
 const blade=[[0,h,.009],[.074,.96,.024],[.137,.789,.019],[.06,.676,.038],[-.06,.676,.038],[-.137,.789,.019],[-.074,.96,.024]]
 patch(m,blade,cream,metal,.052)
 for(let s of [-1,1]){
  patch(m,[[0,h-.028,.024],[s*.052,.948,.039],[s*.103,.802,.041],[0,.707,.077]],s===1?steel:c,metal,.045)
  patch(m,[[0,.771,.079],[s*.036,.846,.067],[0,1.152,.061]],deep,fabric,.026)
  lock(m,[[s*.01,.607,.011,.058],[s*.112,.679,.02,.048],[s*.182,.784,.013,.046],[s*.2,.913,.009,.002]],trim,[0,0,1],metal)
  if(tier)for(let i=0;i<tier+1;i++)m.at(chain(T(s*(.139+.032*i),.735+i*.059,-.012),Z(-s*.614),S(.147)),()=>plume(m,i?light:cream,trim))
 }
 band(m,[[0,.774,.083],[0,1.114,.07,.07]],.01,light,stone)
 crest(m,a,0,.707,.081,.142)
 // Split cloth pennants fixed to the base of the spearhead.
 for(let j=0;j<2;j++)lock(m,[[0,.568,-.012,.035],[-.06,.573,-.068,.046],[-.143,.506-j*.083,-.115,.037],[-.23,.399+j*.041,-.133,.001]],j?accent:cloth,[0,0,1],fabric)
}

function astrolabe(m,a,tier){
 const [cloth,deep,trim,light,steel]=a.palette
 if(tier===1){
  // The dawn setting twists up around a shard of raw nightglass.
  for(let i=0;i<3;i++){
   const path=Array.from({length:26},(_,j)=>{
    const u=j/25,k=u*8+i*TAU/3,r=.033+.153*u*u
    return [r*sin(k),.405+.693*u,r*cos(k),.82+.31*sin(u*PI)-.801*u**9]
   })
   band(m,path,.044,i===0?'88829d':'dcd6e2',metal,7)
   band(m,path.map(([x,y,z,k])=>[1.16*x,y-.016,1.16*z,k]),.011,'f4debd',metal,6)
  }
  stoneCut(m,0,.992,0,.118,'aa6ad6',1.621)
  return
 }
 const color='f4b0d7'
 for(let s of [-1,1]){
  const curve=[[0,.601,0,.067],[s*.144,.703,0,.052],[s*.228,.869,0,.041],[s*.198,1.021,0,.032],[s*.143,1.154,0,.001]]
  lock(m,curve,trim,[0,0,1],metal)
  band(m,curve.map(([x,y,z])=>[x,y,z+.03]),.009,cream,metal)
  jewel(m,s*.217,.84,.026,.043,color,1.47,trim)
 }
 m.loop(0,.901,.007,.172,.013,cream,metal,26,1.12)
 m.at(chain(T(0,.913,0),Z(.62),X(.92)),()=>m.loop(0,0,0,.204,.009,steel,metal,20))
 m.at(chain(T(0,.907,0),Z(-.35),X(-1.07)),()=>m.loop(0,0,0,.194,.008,trim,metal,20))
 m.at(chain(T(0,.92,0),Z(-.215)),()=>{
  const edge=Array.from({length:10},(_,i)=>{
   const r=i%2?.074:.166
   return [sin(TAU*i/10)*r,cos(TAU*i/10)*r,i%2?.051:.008]
  })
  patch(m,edge,'9c3e99',stone,.061)
  for(let i=0;i<10;i++)m.face(edge[i],edge[(i+1)%10],[0,0,.126],null,i%2?color:'dc68ae',stone,1,1,[0,0,1])
 })
 for(let i=0;i<5+tier*2;i++){
  const t=i*TAU/(5+tier*2)
  stoneCut(m,.27*sin(t),.924+.296*cos(t),-.04,.019+.003*tier,light,1.43)
 }
}

function bough(m,a,tier){
 const [cloth,deep,trim,light,steel]=a.palette
 if(tier===1){
  const crook=Array.from({length:24},(_,j)=>{
   const u=j/23,t=u*TAU*1.164,r=.268-.192*u
   return [-.054+r*cos(t),.864+r*sin(t),0,.054-.029*u]
  })
  m.tube([[0,.592,0,.049],[.116,.681,0,.054],...crook],'a66630',leather,8)
  for(let i=0;i<5;i++){
   const s=i%2?1:-1
   m.at(chain(T(s*.117,.664+i*.044,.022),Z(-s*(1.46-i*.206)),S(.227)),()=>plume(m,'6da743',cream))
  }
  for(let j=0;j<5;j++)m.at(chain(T(.091,.809,.074),Z(TAU*j/5)),()=>{
   lock(m,[[0,0,0,.014],[.014,.09,.024,.056],[.012,.151,.013,.046],[0,.178,.018,.006]],cream,[0,0,1],fabric)
  })
  stud(m,.091,.807,.132,.055,gold)
  return
 }
 for(let s of [-1,1]){
  lock(m,[[0,.561,0,.042],[s*.095,.676,0,.069],[s*.194,.814,0,.041],[s*.177,.967,0,.042],[s*.056,1.107,-.02,.005]],s>0?'955928':'aa743b',[0,0,1],leather)
  for(let j=0;j<4;j++)m.at(chain(T(s*(.116+.018*j),.694+.083*j,0),Z(-s*(1.312-.231*j)),S(.177+.02*tier)),()=>plume(m,j%2?'489653':'9aba4a',cream))
 }
 for(let i=0;i<6;i++)m.at(chain(T(0,.761,.047),Y(i*TAU/6),X(.82)),()=>{
  lock(m,[[0,0,0,.024],[0,.113,.031,.061],[0,.18,.059,.004]],i%2?'d05473':'f68d9c',[0,0,1],fabric)
 })
 for(let j=0;j<5;j++)m.at(chain(T(.081,.986,.091),Z(j*TAU/5)),()=>{
  lock(m,[[0,0,0,.026],[0,.112,.033,.073],[.017,.17,.018,.043],[.031,.19,.021,.006]],j%2?'fb8197':'e85781',[0,0,1],fabric)
 })
 stud(m,.082,.986,.148,.06,gold)
 stoneCut(m,0,.896,.034,.103,light,1.45)
 stoneCut(m,-.018,.923,.097,.03,'ffffbd',1.72)
 band(m,[[-.193,.87,0],[-.258,.714,0],[-.28,.562,0]],.006,trim)
 jewel(m,-.28,.549,0,.042,light,1.62)
}

// Starter arms use bound ash, iron fittings and a single class accent.
// Their silhouettes and materials are intentionally simpler than Dawnsteel.
function apprentice(m,a){
 const wood='855331',rim='be8d51',iron='87949d',cloth=a.palette[0]
 if(a.c===3)return bow(m,{...a,palette:[rim,wood,boot,'fff1be',iron,cloth]},0)
 if(a.c===2){
  lock(m,[[.006,-.871,0,.03],[-.033,-.68,0,.043],[.025,-.38,.009,.038],[0,.008,0,.034],[.018,.316,.012,.033],[-.031,.54,.016,.047],[.019,.69,0,.053]],wood,[0,0,1],leather)
  for(const s of [-1,1]){
   lock(m,[[0,.599,0,.045],[s*.077,.725,.01,.036],[s*.113,.823,-.017,.026],[s*.069,.94,-.007,.002]],s>0?wood:'643b26',[0,0,1],leather)
   lock(m,[[s*.069,.739,.011,.006],[s*.143,.739,.027,.049],[s*.184,.804,.022,.002]],s>0?'689541':'a7c44d',[0,0,1],fabric)
  }
  stoneCut(m,.005,.807,.011,.057,'9ee573',1.31)
 }else{
  m.loft([[a.c===1?-.407:-.881,.025],[-.348,.031],[-.148,.029],[.144,.027],[.454,.031],[.572,.047]],11,wood,leather)
  for(const y of [a.c===1?-.404:-.874,.49,.543])m.loft([[y-.017,.038],[y+.009,.05],[y+.028,.047]],11,iron,metal)
  if(a.c===0){
   const blade=[[0,1.022,.001],[.075,.709,.014],[.044,.577,.031],[-.044,.577,.031],[-.075,.709,.014]]
   patch(m,blade,'e5e9e1',metal,.041)
   for(const s of [-1,1]){
    patch(m,[[0,1.013,.011],[s*.064,.714,.032],[0,.599,.064]],s>0?'788da0':'b4cbd2',metal,.017)
    lock(m,[[0,.461,0,.023],[-.055,.469,-.041,.033],[-.134,.413,-.062,.032],[-.205,.349+s*.044,-.061,.001]],s===1?cloth:shade(cloth,1.3),[0,0,1],fabric)
   }
  }else{
   for(let s of [-1,1])lock(m,[[0,.531,0,.034],[s*.064,.596,.018,.037],[s*.097,.69,.01,.019],[s*.077,.746,0,.002]],rim,[0,0,1],metal)
   stoneCut(m,0,.689,.022,.077,'b78be3',1.35)
  }
 }
 m.loft([[-.168,.039],[.16,.038]],12,boot,leather)
 for(let i=0;i<6;i++)ring(m,[[-.156+i*.05,.039],[-.123+i*.05,.041]],i%2?'94512c':'ad693b',leather,{sides:10,warp:([x,y,z])=>[x,y+.39*x,z]})
}
function shieldGrip(m){
 // A real hand bar behind the face, attached at the two riveted lugs.
 m.tube([[.004,-.126,.098,.021],[0,-.106,0,.026],[0,.106,0,.026],[.004,.126,.098,.021]],boot,leather,8)
 for(const s of [-1,1])m.loft([[s*.082,.033],[s*.105,.036]],8,'aa8553',metal)
}
function buckler(m){
 shieldGrip(m)
 m.at(chain(T(.047,.031,.138),Y(.64),Z(-.07)),()=>{
  const edge=Array.from({length:21},(_,i)=>[.31*sin(TAU*i/20),.327*cos(TAU*i/20),.024])
  patch(m,edge.slice(0,20),'704124',leather,.056)
  for(let i=-2;i<=2;i++){
   const x=i*.108,h=Math.sqrt(.291**2-x*x)
   band(m,[[x,-h,.054],[x,h,.055]],.007,'442527',leather,6)
  }
  band(m,edge,.025,'717d86',metal,8)
  for(let i=0;i<20;i+=2)stud(m,edge[i][0],edge[i][1],.049,.011,'b9c9cc')
  m.loop(0,0,.069,.077,.022,'aaaa95',metal,16)
  stud(m,0,0,.087,.081,'8996a5')
 })
}

function bow(m,a,tier){
 const [cloth,deep,trim,light]=tier===2?['6268cc','1f294d','a2b8ea','6cfafe']:tier?['687893','28314a','bcc6c9','b5e3fc']:a.palette
  for(let s of [-1,1]){
   const limb=[[0,0,0,.032],[.052,s*.211,0,.049],[.026,s*.387,0,.044],[-.083,s*.564,0,.051],[-.208,s*.771,0,.028],[-.17,s*.897,0,.006]]
   lock(m,limb,deep,[0,0,1],leather)
   band(m,limb.map(([x,y,z,r])=>[x+.026,y,z,r*18]),.02,trim,metal)
   band(m,limb.map(([x,y,z,r])=>[x-.014,y,z+.029,r*16]),.013,cloth,metal)
   if(tier===2){
    // Hooked storm vanes frame a bolt carved into each limb. The two
    // faces remain visible both at full draw and strapped to the saddle.
    for(let j=0;j<3;j++){
     const x=.036-j*.04,y=s*(.217+j*.114)
     const blade=[[x,y,.027],[x+.131,y+.055*s,.017],[x+.194,y+.246*s,-.013],[x+.038,y+.109*s,.017]]
     patch(m,blade,j===1?'4356a3':trim,metal,.042)
     band(m,blade.slice(0,3),.007,'d9ddfd',metal)
    }
    for(let side of [-1,1]){
     const z=.047*side
     band(m,[[.036,s*.193,z],[.063,s*.343,z],[-.03,s*.306,z],[.084,s*.427,z],[-.133,s*.495,z],[-.066,s*.631,z],[-.204,s*.731,z]],.014,light,stone)
     jewel(m,.013,s*.354,z,.047,light,1.4,trim)
    }
    m.tube([[-.209,s*.776,0,.033],[-.266,s*.813,0,.023],[-.23,s*.909,0,.009],[-.193,s*.912,0,.001]],trim,metal,6)
   }else if(tier){
    for(let i=0;i<5;i++){
     const x=i*.045,y=s*(.443+x)
     band(m,[[-.024-x*.707,y,.039],[-.015-x*.72,y+s*.017,.046],[.033-x*.794,y+.055*s,.017]],.013,trim)
    }
    jewel(m,.024,s*.29,.039,.037,light,1.254,trim)
   }
   const string=tier?light:'eadcb0'
   const n=[0,0,1],p=m.vertex([-.211,s*.787,-.003],n,[0,0],string,ink)
   m.vertex([-.211,s*.787,.003],n,[1,0],string,ink)
   m.part(22,()=>{
    m.vertex([.003,0,.003],n,[1,1],string,ink)
    m.vertex([-.003,0,-.003],n,[0,1],string,ink)
   })
   m.tri(p,p+1,p+2);m.tri(p,p+2,p+3)
  }
  m.loft([[-.128,.043],[.128,.043]],9,belt,leather)
}

export function mainHand(m,a){
 if(a.carved){
  if(a.c!==3)haft(m,a,2)
  return armament(m,a)
 }
 const tier=a.gear.weapon==='star'?2:a.gear.weapon==='dawn'?1:0
 if(tier===0)return apprentice(m,a)
 if(a.c===3)return bow(m,a,tier)
 haft(m,a,tier)
 if(a.c===0)spear(m,a,tier)
 if(a.c===1)astrolabe(m,a,tier)
 if(a.c===2)bough(m,a,tier)
}

function shield(m,a){
 shieldGrip(m)
 const [cloth,deep,trim,light,steel,accent]=a.palette
 m.at(chain(T(.036,.049,.153),Y(.64),Z(-.07),S(.826)),()=>{
  const motif=[[0,.577],[.177,.512],[.392,.467],[.414,.199],[.351,-.089],[.244,-.372],[0,-.617],[-.244,-.372],[-.351,-.089],[-.414,.199],[-.392,.467],[-.177,.512]]
  function border(scale,z,c,mat=metal,depth=.032){
   patch(m,motif.map(([x,y])=>[x*scale,y*scale,z-.414*x*x-.038*y*y]),c,mat,depth)
  }
  border(1,.018,boot,leather,.063)
  border(1,.036,trim)
  border(.918,.047,deep,fabric)
  border(.852,.062,cloth,fabric)
  const ps=motif.map(([x,y])=>[x*.81,y*.81,.088-.39*x*x-.038*y*y])
  band(m,[...ps,ps[0]],.011,cream)
  for(let s of [-1,1]){
   for(let i=0;i<3;i++){
    let h=.254-i*.099
    patch(m,[[0,h-.156,.117],[s*.311,h+.112,.063],[s*.217,h-.042,.093],[s*.098,h-.153,.113]],i===0?cream:trim,metal,.011)
   }
   for(let [x,y] of [[.348,.417],[.374,.147],[.313,-.101],[.204,-.356]])stud(m,s*x,y,.081-x*x*.49,.024,cream)
  }
  m.loop(0,.06,.134,.143,.047,trim,metal,16)
  stoneCut(m,0,.056,.152,.113,light,1.37)
  patch(m,[[0,.46,.146],[.063,.319,.129],[0,.215,.146],[-.063,.319,.129]],cream)
  patch(m,[[0,-.436,.137],[-.074,-.173,.132],[0,-.108,.145],[.074,-.173,.132]],trim)
 })
}

export function offHand(m,a){
 const [cloth,deep,trim,light]=a.palette
 if(a.gear.weapon==='starter'&&a.c!==3){
  if(a.c===0)buckler(m)
  return
 }
 if(a.c===0)shield(m,a)
 if(a.c===1){
  m.tube([[-.039,-.115,.071,.016],[0,-.062,0,.021],[0,.062,0,.021],[-.039,.115,.071,.016]],belt,leather,8)
  m.at(chain(T(0,.013,.101),Y(.56),Z(-.15)),()=>{
   m.timber(0,0,0,.236,.311,.073,'f1deb3',fabric)
   for(let s of [-1,1])m.timber(0,0,s*.044,.258,.334,.021,deep,leather)
   band(m,[[-.116,-.16,.042],[-.117,.159,.041]],.022,trim)
   crest(m,a,0,.002,.062,.1)
  })
 }
 if(a.c===3){
  band(m,[[0,-.191,0],[0,.365,0]],.008,cream,leather)
  stoneCut(m,0,.393,0,.026,trim,2)
  m.at(chain(T(0,-.189,0),S(.128)),()=>plume(m,cloth))
 }
}

