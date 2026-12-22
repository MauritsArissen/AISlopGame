// Tiny wearable versions of the painted bag icons. Facets are deliberately
// broad enough to remain legible on a character in the equipment preview.
import {Mesh} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {band,patch,stud,stoneCut,metal,cream,gold,stone} from './sculpt.mjs'
import {jewel} from './insignia.mjs'

const brass='d5892c',silver='cbdae4',jet='1c283e'
const rings={
 jade:['44835c','74ef90'],signet:[gold,'d32928'],quillband:[brass,'a43624'],
 braid:['74bd6b','247a59'],glacier:[silver,'77e8ff']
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
   }else jewel(m,0,0,.011,.021,cut,1.08,trim)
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
 if(id!=='sun'&&id!=='tackle')throw Error('Missing charm model '+id)
 const ray=id==='tackle'?silver:gold
 m.loop(0,0,0,.066,.007,ray,metal,18)
 stud(m,0,0,-.013,.067,jet)
 for(let i=0;i<8;i++){
  m.at(Z(i*TAU/8),()=>patch(m,[[0,i%2?.055:.073,.01],[-.019,.02,.017],[0,0,.025],[.019,.02,.017]],i%2?brass:ray,metal,.012))
 }
 stud(m,0,0,.029,.023,id==='sun'?'ffd354':'6bcefe')
}
export function necklace(id,fit){
 const m=new Mesh(),mail=fit==='mail',robe=fit==='robe'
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
