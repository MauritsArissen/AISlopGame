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
 aureole:[gold,'ffdc8a'],ouroband:['86a51b','c8c739'],
 seventhlink:['8f979c','ffb24a'],humstone:['7d6a4a','8fd8ff'],undertowring:['3f8fb0','8ff0ff']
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
   }else if(id==='seventhlink'){
    // One link of a bell chain, still joined to half of the next.
    for(const [z,y,r] of [[.012,.012,.02],[.03,-.012,.017]])band(m,Array.from({length:13},(_,i)=>{const a=i*TAU/12;return z<.02?[r*.72*Math.sin(a),y+r*Math.cos(a),z]:[.004,y+r*Math.cos(a),z+r*.6*Math.sin(a)]}),.0065,z<.02?trim:gold)
   }else if(id==='humstone'){
    m.loft([[.004,.022],[.014,.025],[.026,.017],[.031,.004]],7,'6f7f96',stone,{smooth:false})
    band(m,Array.from({length:11},(_,i)=>{const k=i/10,a=k*TAU*1.4;return [Math.sin(a)*(.018-.012*k),Math.cos(a)*(.018-.012*k),.024+.008*k]}),.0035,cut,-2)
   }else if(id==='undertowring'){
    // It bites its own tail, as it did in the well.
    band(m,Array.from({length:12},(_,i)=>{const a=.5+i*.47;return [.022*Math.sin(a),.022*Math.cos(a),.013+.004*Math.sin(a*2)]}),.009,trim)
    patch(m,[[.004,.02,.02],[-.012,.032,.018],[-.02,.018,.02],[-.01,.01,.022]],'a8e6ee',metal,.007)
    patch(m,[[.012,.012,.02],[.032,.026,.016],[.028,.004,.018]],cut,metal,.006);stud(m,-.008,.02,.026,.004,jet)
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
  // From the company below ------------------------------------------------
  case 'founderanvil':{
   patch(m,[[-.075,.045,0],[-.035,.052,0],[.055,.052,0],[.062,.02,0],[.026,.012,0],[.018,-.022,0],[.042,-.05,0],[-.036,-.05,0],[-.014,-.022,0],[-.02,.014,0],[-.045,.022,0]],'6d7480',metal,.026)
   band(m,[[-.07,.047,.027],[-.03,.05,.027],[.055,.05,.027]],.005,'cbd3da');band(m,[[-.012,.02,.028],[.0,-.01,.028],[-.006,-.04,.028]],.0045,'ff8a35',-2);stud(m,.036,.034,.028,.008,gold)
   return
  }
  case 'obituary':{
   patch(m,[[-.066,-.046,0],[.066,-.046,0],[.066,.046,0],[-.066,.046,0]],'ead9b4',stone,.012)
   band(m,[[-.064,.044,.014],[0,-.006,.018],[.064,.044,.014]],.004,'b08a58',stone);band(m,[[-.066,-.046,.012],[.066,-.046,.012],[.066,.046,.012],[-.066,.046,.012],[-.066,-.046,.012]],.0035,jet)
   stud(m,0,-.004,.022,.021,'b8322a');stud(m,0,-.004,.036,.009,'e0584a')
   return
  }
  case 'foundersbull':{
   patch(m,[[0,-.076,0],[-.026,-.06,0],[-.034,-.018,0],[-.05,.012,0],[-.03,.044,0],[.03,.044,0],[.05,.012,0],[.034,-.018,0],[.026,-.06,0]],'c98a3c',metal,.03)
   for(const s of [-1,1]){m.tube([[s*.03,.036,.015,.015],[s*.066,.046,.016,.012],[s*.084,.078,.014,.008],[s*.074,.096,.012,.002]],cream,stone,7);stud(m,s*.022,.008,.034,.006,'ff8a35');stud(m,s*.01,-.056,.034,.005,jet)}
   band(m,Array.from({length:9},(_,i)=>{const a=.3+i*.68;return [.017*Math.sin(a),-.072+.017*Math.cos(a),.036]}),.0045,gold)
   return
  }
  case 'toothpick':{
   m.at(Z(.62),()=>{m.tube([[0,-.09,.006,.007],[0,.02,.01,.0075],[0,.074,.008,.009]],'8a5a34',stone,8);m.tube([[-.074,.036,.006,.001],[-.05,.056,.008,.009],[0,.068,.01,.015],[.05,.056,.008,.009],[.074,.036,.006,.001]],silver,metal,8);m.loop(0,.058,.01,.013,.004,gold,metal,10)})
   return
  }
  case 'bellanchor':{
   m.tube([[0,.06,.008,.008],[0,-.03,.01,.0105],[0,-.07,.008,.012]],'7e8896',metal,8);m.loop(0,.074,.008,.016,.005,gold,metal,14);m.tube([[-.036,.036,.008,.006],[.036,.036,.008,.006]],'7e8896',metal,7)
   m.tube([[-.07,-.02,.006,.002],[-.056,-.046,.008,.009],[0,-.076,.01,.012],[.056,-.046,.008,.009],[.07,-.02,.006,.002]],'7e8896',metal,8);for(const s of [-1,1])patch(m,[[s*.074,-.008,.012],[s*.044,-.03,.014],[s*.066,-.044,.012]],'a8b4c0',metal,.008);stud(m,0,-.02,.022,.009,'8fd8ff')
   return
  }
  case 'drownedstar':{
   patch(m,arc(12,k=>{const a=k*TAU*11/12,r=Math.round(k*11)%2?.034:.084;return [r*Math.sin(a),r*Math.cos(a),.004]}),'d9e6ee',metal,.02)
   for(let i=0;i<6;i++)m.at(Z(i*TAU/6),()=>band(m,[[0,.012,.027],[0,.072,.024]],.003,'6fc8ff',-2));jewel(m,0,0,.03,.017,'9fdcff',1.5,gold)
   return
  }
  case 'choircrown':{
   m.loft([[-.044,.052],[-.034,.058],[-.012,.055],[-.008,.05]],16,gold,metal,{cap:false})
   for(let i=0;i<7;i++)m.at(Y(i*TAU/7),()=>{m.tube([[0,-.012,.053,.009],[0,.026,.058,.007],[0,.056,.063,.002]],gold,metal,7);stud(m,0,-.026,.057,.008,i%2?'8fd8ff':'b8322a')});m.loft([[-.02,.045],[.014,.03],[.02,.004]],12,'5a2c55',stone)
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
