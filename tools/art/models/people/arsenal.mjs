import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold} from './sculpt.mjs'
import {jewel,crest,plume} from './insignia.mjs'
const {cos,sin,abs}=Math
const sides=[-1,1]
function codex(m,a){
 const [cloth,deep,trim,light]=a.palette
 for(const s of sides)m.at(chain(Z(.341*s),T(.143*s,0,0)),()=>{
  m.timber(0,0,0,.298,.047,.346,cloth,fabric)
  m.timber(0,.034,0,.263,.052,.319,cream,fabric)
  for(const d of sides)m.timber(.131*d,.025,0,.023,.051,.365,trim,metal)
  for(let j=0;j<7;j++){
   let z=j*.034-.128
   if(j===0)jewel(m,-.07,.062,z,.035,light)
   band(m,[[-.092,.062,z],[.084+.009*sin(j),.062,z]],.006,deep,ink,4)
  }
 })
}
function wick(m,a,x,y,z,s){
 m.at(chain(T(x,y,z),S(s)),()=>{
  const [cloth,deep,trim,light,steel]=a.palette
  m.loft([[-.281,.042],[-.194,.126],[-.159,.163],[-.134,.107],[.131,.147],[.149,.194],[.264,.031]],8,steel,metal,{smooth:false})
  m.loft([[-.14,.122],[.134,.168]],8,light,-2,{smooth:false})
  for(let j=0;j<4;j++)m.at(Y(PI*.5*j),()=>{
   band(m,[[0,-.179,.162],[0,.144,.191]],.016,trim,metal,6)
   jewel(m,0,.034,.168,.03,light,1.53)
  })
  m.loop(0,.276,0,.067,.013,trim,metal,11)
 })
}
function buckler(m,a){
 const [cloth,deep,trim,light,steel]=a.palette
 m.at(chain(T(.093,-.012,.12),Y(.64),X(PI/2)),()=>{
  m.loft([[-.063,.335],[-.013,.366],[.026,.343],[.032,.294]],14,trim,metal)
  m.loft([[.028,.304],[.051,.275]],14,cloth,fabric)
  m.loft([[.05,.226],[.094,.177],[.139,.123]],13,steel,metal)
  for(let j=0;j<12;j++)stud(m,sin(j*TAU/12)*.323,.043,.323*cos(j*TAU/12),.018,cream)
  m.at(X(-PI/2),()=>crest(m,a,0,0,.148,.156,a.type==='ivory'?3:4))
 })
}
function secondary(m,a){
 if(a.type==='index'||a.type==='echo'){
  m.at(chain(T(.132,.169,.046),X(-.367)),()=>codex(m,a))
 }else if(a.type==='raider'||a.type==='wickless'||a.type==='castaway'){
  wick(m,a,.046,-.216,.056,.776)
 }else if(['warden','ivory','guard'].includes(a.type)){
  buckler(m,a)
 }else if(a.type==='queen'){
  m.loop(0,.163,.068,.157,.013,a.palette[2],metal,17)
  stoneCut(m,0,.166,.064,.076,a.palette[3],1.61)
 }else if(a.type==='king')wick(m,a,0,-.251,.024,.822)
}
export function armament(m,a,s){
 if(s>0){secondary(m,a);return}
 const {weapon:k,palette:[cloth,deep,trim,light,steel,accent]}=a
 const short=k==='sabre'||k==='hook'
 const top=short?.222:.732
 band(m,[[0,short?-.272:-.792,0],[0,top+.035,0]],.036,deep,leather,10)
 for(let y of [short?-.212:-.768,short?.13:.532,top-.084]){
  m.loft([[y-.027,.039],[y-.014,.052],[y+.021,.055],[y+.031,.038]],10,trim,metal)
 }
 for(let j=0;j<6;j++)ring(m,[[j*.043-.141,.039],[j*.043-.126,.039]],j%2?cloth:trim,j%2?leather:metal,{sides:10})
 if(k==='chime'){
  m.loft([[.562,.236],[.637,.211],[.684,.16],[.864,.136],[.931,.089],[.961,.046]],16,trim,metal)
  for(const y of [.589,.667,.809,.848])ring(m,[[y,.61-y*.526-.054],[y+.017,.61-y*.526-.056]],cream)
  m.loop(0,.988,0,.091,.022,trim,metal,14)
  crest(m,a,0,.756,.17,.126,0)
  for(let i=0;i<5;i++)m.at(Y(i*TAU/5),()=>{
   lock(m,[[0,.621,.177,.052],[0,.709,.202,.048],[0,.884,.289,.027],[0,.996,.317,.001]],steel,[0,0,1],metal)
  })
 }else if(k==='maul'){
  m.at(chain(T(0,.767,0),Z(PI/2)),()=>{
   m.loft([[-.321,.127],[-.273,.186],[-.209,.181],[-.139,.149],[.172,.153],[.227,.197],[.362,.194],[.396,.152]],8,steel,metal,{power:.61,smooth:false})
   for(const y of [-.272,-.211,.219,.292])ring(m,[[y-.011,.205],[y+.009,.205]],y<0?trim:light,y<0?metal:stone,{sides:8,power:.61})
  })
  crest(m,a,0,.758,.173,.147,1)
  for(let s of sides)m.loft([[.862,.069,.069,s*.193,0],[.94,.054,.054,s*.22,0],[1.121,.001,.001,s*.271,0]],7,light,stone)
 }else if(k==='trident'||k==='anchor'){
  const anchor=k==='anchor'
  for(const s of sides){
   const path=anchor?[[0,.844,0,.055],[s*.166,.812,0,.069],[s*.303,.689,0,.056],[s*.331,.506,0,.011]]:[[0,.602,0,.042],[s*.145,.686,0,.051],[s*.167,.896,0,.031],[s*.218,1.097,0,.004]]
   lock(m,path,steel,[0,0,1],metal)
   band(m,path.map(([x,y])=>[x,y,.042]),.012,anchor?trim:light,anchor?metal:stone)
   if(anchor)patch(m,[[.169*s,.616],[.326*s,.49],[.403*s,.642],[.316*s,.604]],trim,metal,.052)
   else patch(m,[[0,.719,.047],[s*.076,.917,.029],[0,1.262,0]],trim,metal,.051)
  }
  if(anchor)m.loop(0,.927,0,.09,.024,trim,metal,16)
  jewel(m,0,.716,.059,.074,light,1.445)
 }else if(k==='sabre'||k==='hook'||k==='bill'){
  const tip=k==='bill'?1.244:1.027
  const reach=tip-top
  const path=k==='hook'?[[0,0,.069],[.04,.257,.081],[.018,.632,.058],[-.134,.802,.041],[-.289,.82,.039],[-.421,.673,.003]]:[[0,0,.054],[-.046,reach*.43,.089],[-.119,reach*.811,.086],[-.273,reach,.01]]
  lock(m,path.map(([x,y,w])=>[x,y+top,0,w]),steel,[0,0,1],metal)
  band(m,path.map(([x,y,w])=>[x-w*.851,y+top,w*.278]),.017,light,stone)
  for(let s of sides)lock(m,[[0,top,0,.036],[s*.122,top+.013,0,.031],[s*.221,top+.139*s,0,.003]],trim,[0,0,1],metal)
  jewel(m,0,top,.046,.048,light)
 }else if(k==='lantern'){
  band(m,[[0,.712,0],[.025,1.067,0],[-.043,1.194,0],[-.271,1.203,0],[-.367,1.067,0]],.034,trim,metal)
  wick(m,a,-.321,.813,0,1.037)
 }else if(k==='quill'){
  m.at(chain(T(0,.61,0),Z(.186),S(.473)),()=>plume(m,cream,trim))
  for(let j=0;j<3;j++)m.at(chain(T(-.043,.644+j*.051,0),Z(.943-.222*j),S(.239+j*.037)),()=>plume(m,j===0?cloth:steel,trim))
  jewel(m,0,.678,.057,.051,light)
 }else{
  m.loop(0,.886,0,.196,.023,trim,metal,19,1.12)
  for(let s of sides)lock(m,[[0,.617,0,.05],[s*.142,.754,0,.038],[s*.264,1.13,-.062,.003]],steel,[0,0,1],metal)
  if(k==='spindle'){
   for(let j=0;j<4;j++)m.at(chain(T(0,.886,.01),Z(j*PI/2)),()=>jewel(m,0,.169,0,.049,light,2.52))
  }else{
   for(let i=-2;i<=2;i++)band(m,[[i*.059,.731,.011],[i*.059,1.044,.011]],.007,i%2?cream:light,i%2?metal:stone,5)
   band(m,[[-.188,1.018,.03],[.188,1.018,.03]],.023,trim)
  }
  jewel(m,0,.839,.062,.07,light,1.72)
 }
}
