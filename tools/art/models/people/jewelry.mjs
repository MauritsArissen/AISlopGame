// Tiny wearable versions of the painted bag icons. Facets are deliberately
// broad enough to remain legible on a character in the equipment preview.
import {Mesh} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {band,patch,stud,stoneCut,metal,cream,gold,stone} from './sculpt.mjs'
import {jewel} from './insignia.mjs'

const brass='d5892c',silver='cbdae4',jet='1c283e'
const rings={
 jade:['44835c','74ef90'],signet:[gold,'d32928'],quillband:[brass,'a43624'],
 braid:['74bd6b','247a59'],glacier:[silver,'77e8ff'],
 hornband:['b46b33','f3cd95'],guardband:[silver,'bd3237'],sprout:['aa5c28','7fc835'],
 twins:[silver,cream],seer:[gold,'ad50c5'],eves:[jet,'d4c4e7'],knuckle:['f0cf9f',jet],
 aureole:[gold,'ffdc8a'],ouroband:['86a51b','c8c739']
}
export function signet(id){
 const m=new Mesh()
 const [trim,cut]=rings[id]
 m.part(8,()=>m.at(chain(T(.047,-.091,-.021),Z(-.207)),()=>{
  m.loft([[-.016,.028],[-.012,.033],[.011,.033],[.016,.028]],12,trim,metal)
  m.at(chain(T(.027,0,0),Y(PI*.5)),()=>{
   if(id==='quillband'){
    stud(m,0,0,.007,.024,gold)
    patch(m,[[-.013,-.012,.023],[.009,.013,.023],[.013,.002,.023],[-.003,-.012,.023]],cut,stone,.005)
   }else if(id==='twins'){
    for(const s of [-1,1])stud(m,s*.014,s*.005,.017,.013,cream)
   }else if(id==='knuckle'){
    stud(m,0,0,.011,.024,trim)
    for(const s of [-1,1]){
     stud(m,s*.011,.004,.032,.007,jet)
     band(m,[[s*.006,-.013,.018],[s*.006,-.029,.026]],.005,cream)
    }
   }else if(id==='guardband'){
    patch(m,[[0,.03,.021],[-.021,.02,.018],[-.016,-.009,.019],[0,-.028,.018],[.016,-.009,.019],[.021,.02,.018]],cut,metal,.008)
    band(m,[[0,.016,.025],[0,-.013,.025]],.003,gold)
    band(m,[[-.009,.006,.025],[.009,.006,.025]],.003,gold)
   }else if(id==='sprout'||id==='aureole'){
    for(let i=0;i<3;i++)m.at(Z(id==='sprout'?(i-1)*1.17:.331+i*.336),()=>patch(m,[[0,0,.013],[-.008,.016,.018],[0,.041-i*.005,.017],[.009,.018,.021]],i%2?cut:id==='sprout'?'9eda4a':cream,metal,.007))
   }else if(id==='hornband'){
    for(const s of [-1,1])band(m,[[s*.002,.002,.013],[s*.011,.018,.017],[s*.026,.013,.012],[s*.025,-.003,.013],[s*.017,.002,.019]],.007,cut,stone)
   }else if(id==='ouroband'){
    stud(m,0,.006,.013,.016,cut)
    for(const s of [-1,1])stud(m,s*.012,.011,.023,.003,jet)
   }else if(id==='eves'){
    stud(m,0,0,.01,.021,cut)
    stud(m,.007,.005,.021,.017,jet)
   }else{
    jewel(m,0,0,.011,.021,cut,1.08,trim)
    if(id==='seer')jewel(m,0,0,.033,.005,jet,2.4,cut)
   }
  })
 }))
 return m
}

function moth(m){
 for(const s of [-1,1]){
  const wing=(x,y)=>[s*x,y,.013]
  const points=[wing(.004,.023),wing(.056,.013),wing(.103,-.022),wing(.078,-.044),wing(.045,-.031),wing(.04,-.071),wing(.014,-.062),wing(0,-.013)]
  patch(m,points,'066676',stone,.01)
  band(m,points,.006,gold)
  band(m,[wing(.003,.019),wing(.034,-.018),wing(.073,-.044)],.004,'76dfbb',stone,5)
  stud(m,s*.061,-.013,.017,.011,cream)
 }
 jewel(m,0,-.002,.013,.024,'a8fff6',1.64)
}
function heirloom(m,id) {
 const arc=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))
 const blue='4acddc'
 switch(id){
  case 'roseheart':{
   const edge=arc(37,k=>{const a=k*TAU,r=.07+.012*Math.cos(a*4);return [r*Math.sin(a),r*Math.cos(a),.002]})
   patch(m,edge,'802035',metal,.016)
   band(m,edge,.008,gold)
   for(let i=0;i<6;i++)m.at(Z(i*TAU/6),()=>{
    patch(m,[[0,.054,.024],[-.027,.049,.022],[-.033,.017,.024],[.009,-.007,.03],[.026,.03,.021]],i%2?'eb4848':'c51e3c',stone,.01)
   })
   band(m,arc(17,k=>[Math.sin(k*TAU*1.52)*k*.033,Math.cos(k*TAU*1.52)*k*.032,.038]),.004,'ff9378',stone)
   for(const s of [-1,1])patch(m,[[0,-.055,.023],[s*.022,-.041,.019],[s*.044,-.039,.016],[s*.026,-.058,.019]],'66a646',stone,.005)
   return
  }
  case 'owl':{
   patch(m,[[0,-.078,0],[-.053,-.031,0],[-.062,.019,0],[-.057,.069,0],[0,.044,0],[.057,.069,0],[.062,.019,0],[.053,-.031,0]],'904b25',stone,.023)
   for(const s of [-1,1]){
    stud(m,s*.028,.019,.012,.027,'f3b35d')
    stud(m,s*.028,.019,.034,.014,jet)
    stud(m,s*.026,.024,.044,.005,cream)
    patch(m,[[s*.055,.012,.019],[s*.034,-.012,.03],[s*.042,-.059,.018],[s*.066,-.04,.012]],'be7632',stone,.011)
    band(m,[[s*.023,-.026,.018],[0,-.048,.025],[0,-.061,.014]],.005,gold)
   }
   jewel(m,0,-.006,.038,.009,gold,1.51,brass)
   return
  }
  case 'hour':{
   m.loft([[-.063,.041],[-.045,.036],[0,.009],[.045,.036],[.061,.041]],10,'e5ced3',stone)
   m.loft([[-.054,.043],[-.046,.04],[-.024,.027],[.002,.01],[.018,.021]],10,'ffbd4f',stone)
   for(const s of [-1,1]){
    m.loft([[s*.05,.045],[s*.056,.054],[s*.067,.043]],10,gold,metal)
    band(m,[[s*.045,-.059,0],[s*.045,.059,0]],.006,brass)
   }
   return
  }
  case 'seafoam':{
   patch(m,[[-.073,.052,0],[-.017,.081,0],[.024,.061,0],[.036,.022,0],[.008,-.006,0],[0,-.039,0],[.037,-.046,0],[.063,-.032,0],[.057,-.069,0],[.021,-.078,0],[-.024,-.056,0],[-.032,-.012,0],[-.012,.034,0],[-.057,.028,0]],blue,stone,.022)
   for(let j=0;j<4;j++)patch(m,[[.004,.07-.021*j,.011],[.059-.004*j,.054-.021*j,.012],[.035,.035-.02*j,.019],[.01,.023-.018*j,.017]],silver,metal,.008)
   stud(m,-.019,.051,.016,.009,jet)
   band(m,[[.005,-.015,.021],[.005,-.046,.021],[.031,-.055,.021],[.048,-.042,.016]],.006,'84f6ea',stone)
   return
  }
  case 'moontear':{
   const circle=(r,dx,k,dy)=>[dx+r*Math.sin(k*TAU),dy+r*Math.cos(k*TAU),0]
   for(let i=0;i<14;i++){
    const a=i/14,b=(i+1)/14
    patch(m,[circle(.071,-.004,.43+.64*a,0),circle(.071,-.004,.43+.64*b,0),circle(.06,.018,.474+.579*b,.009),circle(.06,.018,.474+.579*a,.009)],silver,metal,.014)
   }
   band(m,[[.026,.057,.003],[.026,.006,.003]],.003,gold)
   patch(m,arc(10,k=>{const a=k*TAU*.9,r=Math.round(k*9)%2?.012:.031;return [.026+r*Math.sin(a),-.004+r*Math.cos(a),.009]}),gold,metal,.01)
   return
  }
  case 'acorn':{
   m.loft([[-.078,.003],[-.061,.023],[-.031,.045],[.023,.053]],12,'c07835',stone)
   m.loft([[.004,.059],[.019,.062],[.046,.046],[.059,.022],[.073,.009]],12,'87431e',stone)
   for(let i=0;i<7;i++)m.at(Y(i*TAU/7),()=>band(m,[[-.021,.009,.058],[.019,.039,.045],[.026,.052,.025]],.005,brass))
   return
  }
  case 'compass':{
   stud(m,0,0,-.01,.07,jet)
   m.loop(0,0,0,.069,.009,silver,metal,18)
   for(let i=0;i<8;i++)m.at(Z(i*TAU/8+.64),()=>{
    const r=i%2?.041:.066
    patch(m,[[-.013,.002,.052],[0,r,.034],[.013,.002,.052]],i===0?'ff5635':i%2?gold:cream,metal,.005)
   })
   stud(m,0,0,.061,.012,gold)
   return
  }
  case 'tear':{
   m.loft([[-.072,.009],[-.056,.045],[-.022,.059],[.014,.044],[.074,.005]],9,'df6b0e',stone,{smooth:false,shade:(c,j,i)=>i%3&&j>1?c:'ffbf38'})
   for(const s of [-1,1])band(m,[[0,-.071,.009],[s*.044,-.047,.014],[s*.06,-.017,.011],[s*.042,.026,.004],[0,.075,.013]],.005,brass)
   return
  }
  case 'shellsong':{
   for(let i=0;i<7;i++)m.at(chain(T(0,-.047,.003),Z((i-3)*.338)),()=>{
    const l=.137-Math.abs(i-3)*.012
    patch(m,[[0,0,.017],[-.022,l-.026,.023],[-.016,l-.003,.009],[.009,l,.008],[.024,l-.023,.019]],i%2?'df778b':'f5b2a1',stone,.012)
    band(m,[[0,0,.024],[0,l-.019,.024]],.004,'ffe1cd',stone)
   })
   stud(m,0,-.046,.033,.026,cream)
   return
  }
  default:throw Error('Missing charm model '+id)
 }
}
function medallion(m,id){
 if(id==='pendant')return moth(m)
 if(id==='mariner'){
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const h=.047-j*.024
    patch(m,[[s*.019,h-.04,0],[s*.084,h,.003],[s*.067,h-.031,.01],[s*.014,h-.055,.01]],j%2?gold:cream,metal,.008)
   }
  }
  jewel(m,0,0,.017,.046,'4de7ff',1.52,silver)
  return
 }
 if(id==='voice'){
  m.loft([[-.051,.059],[-.04,.056],[-.013,.035],[.021,.031],[.044,.019],[.046,.003]],12,brass,metal)
  m.loft([[-.057,.061],[-.042,.057]],12,cream,metal)
  stud(m,0,-.063,.01,.021,gold)
  return
 }
 if(id==='eclipse'){
  for(let i=0;i<5;i++){
   const k=i*TAU/5
   m.at(Z(k),()=>patch(m,[[0,.079,0],[-.021,.034,0],[0,.015,0],[.021,.034,0]],gold,metal,.009))
  }
  jewel(m,0,0,.02,.055,'b982ff',1.2,silver)
  return
 }
 if(id!=='sun'&&id!=='tackle')return heirloom(m,id)
 const ray=id==='tackle'?silver:gold
 m.loop(0,0,0,.066,.007,ray,metal,18)
 stud(m,0,0,-.013,.067,jet)
 for(let i=0;i<8;i++){
  m.at(Z(i*TAU/8),()=>patch(m,[[0,i%2?.055:.073,.01],[-.019,.02,.017],[0,0,.025],[.019,.02,.017]],i%2?brass:ray,metal,.012))
 }
 stud(m,0,0,.029,.023,id==='sun'?'ffd354':'6bcefe')
}
export function necklace(id,fit){
 const m=new Mesh(),mail=['mail','rosenchest','cinderchest'].includes(fit),robe=fit!=='base'&&!mail
 const d=mail?.281:robe?.226:.196
 m.part(1,()=>{
  for(const s of [-1,1]){
   const wire=[[s*.096,.533,-.012],[s*.118,.515,.084],[s*.122,.463,mail?.19:robe?.169:.149],[s*.066,.411,d-.012],[0,.368,d]]
   band(m,wire,.007,'a46b2d',metal,5)
   stud(m,s*.074,.412,d-.011,.011,cream)
  }
  m.loop(0,.363,d+.002,.015,.006,gold,metal,9)
  m.at(chain(T(0,.314,d+.011),X(.011),S(.901)),()=>medallion(m,id))
 })
 return m
}
