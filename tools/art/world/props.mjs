import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
import {bell,flag,lamp,wood,oak,stone,steel} from './structures.mjs'
import {ground,deckHeight,landmarks,lamps,barrels,barrelShape,buildings,furniture,fences,railSpacing} from '../../../shared/world.mjs'
const {sin,cos}=Math
export function cask(m,x,y,z,s=1){
 m.at(chain(T(x,y,z),S(s)),()=>{
  m.loft([[0,.35],[.132,.376],[.41,.419],[.63,.414],[.846,.37],[.94,.343]],14,oak,6,{u:1.55})
  for(let [y,r] of [[.06,.375],[.324,.424],[.638,.429],[.862,.379]])m.loft([[y-.032,r],[y+.033,r]],14,steel,13)
  m.loft([[.918,.282],[.941,.283]],14,'cb9671',6)
 })
}
export function bottle(m,x,y,z,c){
 m.at(T(x,y,z),()=>{
  m.loft([[0,.051],[.014,.078],[.09,.098],[.151,.081],[.187,.04],[.244,.038]],8,c,13)
  m.loft([[.212,.049],[.241,.049],[.246,.027],[.279,.028]],8,gilt,12)
 })
}
export function stand(m){
 for(let s of [-1,1])for(let f of [-1,1]){
  const h=f===1?2.36:2.884
  m.timber(s*2.081,h*.5,f*1.072,.146,h,.13,wood)
  m.beam([s*2.082,1.688,f*1.07],[s*1.62,2.38,f*1.07],.126,.133,wood)
 }
 for(let i=0;i<12;i++){
  const x=-2.514+.419*i,c=i%2?'f6d794':'bb302d'
  const at=(x,f)=>[x,2.962-.526*f-.237*sin(PI*f)+.018*sin(i*3),-1.511+3.213*f]
  for(let j=0;j<4;j++)m.face(at(x,j/4),at(x+.42,j/4),at(x+.42,(j+1)/4),at(x,(j+1)/4),c,i%2?5:15,.53,1,[0,1,.28])
  m.relief([[x,2.447,1.706],[x+.42,2.447,1.706],[x+.407,2.196,1.724],[x+.21,2.131,1.728],[x+.012,2.195,1.714]],.025,c,15)
 }
 m.timber(0,.485,.891,4.369,.883,.911,oak)
 m.timber(0,.94,.891,4.67,.132,1.08,wood)
 for(let i=0;i<4;i++){
  const x=i-1.52
  m.timber(x,1.027,.864,.97,.178,.723,'be8550')
  for(let j=0;j<7;j++){
   let l=x+(j%3-1)*.233,z=1.046-.246*Math.floor(j/3)
   if(i<2)bottle(m,l,1.123,z,j%2?'31968c':'9b3836')
   else m.loft([[1.1,.084,.085,l,z],[1.193,.122,.121,l,z],[1.28,.071,.071,l,z]],7,i===2?'cf3021':'e39a2e',14)
  }
 }
 lamp(m,-1.89,1.974,1.207,.64)
 cask(m,1.61,0,-.576)
}
function well(m){
 m.loft([[-.215,1.046],[.321,1.081],[.804,.989],[.908,1.151],[1.008,1.145]],14,stone,4,{u:2.4})
 m.loft([[1.01,.824],[1.02,.824]],14,'5d9cbb',11)
 for(let s of [-1,1]){
  m.timber(s*.94,1.62,0,.164,2.184,.161,wood)
  m.face([s*1.469,2.461,-1.35],[s*1.469,2.461,1.35],[0,3.456,1.35],[0,3.456,-1.35],'f6efdb',8,1,1,[s*.7,.71,0])
  for(let f of [-1,1])m.beam([s*1.46,2.414,f*1.331],[0,3.436,f*1.331],.174,.191,oak)
 }
 m.tube([[-1.28,1.83,0,.134],[1.158,1.83,0,.134]],oak,6,9)
 m.tube([[.159,1.83,.122,.019],[.159,1.256,.112,.019]],'dab576',6,5)
 cask(m,.159,1.062,.112,.38)
}
export function crossing(){
 const m=new Mesh(),x=0
 for(let i=0;i<32;i++){
  let a=x-10+i*.625,b=a+.625,h=deckHeight(a+.31)
  m.at(chain(T(a+.31,h-.103,0),Z(Math.atan2(deckHeight(b-.011)-deckHeight(a+.011),.625))),()=>m.timber(0,0,0,.649,.214,5.24,i%2?'ad815e':'b69073'))
  if(i%4===0)for(let s of [-1,1]){
   let z=s*2.513
   m.timber(a,h-.34,z,.261,3.086,.266,wood)
   m.timber(a,h+1.159,z,.327,.15,.328,steel,13)
   let hb=deckHeight(a+2.49)
   for(let y of [.52,1.03])m.beam([a,h+y,z],[a+2.5,hb+y,z],.122,.141,oak)
   if(i===4||i===28)lamp(m,a,h+1.62,z)
  }
 }
 return m
}
export function bench(m,x,y,z,s){
 m.at(chain(T(x,y,z),S(s)),()=>{
  for(let f of [-1,1]){
   m.timber(f*.851,.216,0,.131,.49,.332,wood)
   m.timber(0,.51,f*.129,2.16,.093,.233,oak)
  }
  m.beam([-.885,.235,0],[.885,.235,0],.094,.088,wood)
 })
}
function innTable(m,x,z){
 m.at(T(x,ground(x,z),z),()=>{
  bench(m,0,0,-.876,1);bench(m,0,0,.876,1)
  for(let i=-1;i<=1;i++)m.timber(0,.877,i*.31,2.302,.115,.297,oak)
  for(let f of [-1,1])for(let j of [-1,1])m.timber(.882*f,.46,j*.34,.132,.913,.121,wood)
  for(let i=0;i<4;i++)bottle(m,.36*i-.56,.948,sin(i*3)*.286,'753b2d')
 })
}
export function details(){
 let m=new Mesh()
 const [,x,z]=buildings.find(a=>a[0]==='well')
 m.at(chain(T(x,ground(x,z),z),Y(.76)),()=>well(m))
 for(const [kind,x,z] of furniture)if(kind==='table')m.at(chain(T(x,0,z),Y(PI*.5)),()=>innTable(m,0,0))
 for(const [x,z] of barrels){
  cask(m,x,ground(x,z),z,barrelShape(x,z).scale)
 }
 for(const [x,z,s] of lamps){
  m.at(T(x,ground(x,z),z),()=>{
   m.timber(0,1.81,0,.168,4.436,.184,wood)
   m.timber(0,.335,0,.49,.886,.494,stone,4)
   m.timber(s*.57,3.716,0,1.761,.131,.166,wood)
   m.beam([0,2.934,0],[s*.782,3.703,0],.114,.137,oak)
   lamp(m,s*1.202,3.176,0,1.051)
   flag(m,0,2.994,.173,.759,1.703,z>15?'992c2e':'234f92')
  })
 }
 // Roads are bordered by split rails and wayside fences.
 for(const [x,z,n,dx,dz] of fences){
  for(let i=0;i<n;i++){
   let a=x+dx*i*railSpacing,b=z+dz*i*railSpacing,h=ground(a,b)
   m.timber(a,h+.48,b,.196,1.48,.192,wood)
   if(i<n-1){
    const u=a+dx*railSpacing,v=b+dz*railSpacing
    for(let y of [.423,.931])m.beam([a,h+y,b],[u,ground(u,v)+y,v],.128,.104,oak)
   }
  }
 }
 for(let [x,z] of [[-2.61,1.55],[3.71,18.3],[-36.4,6.12]]){
  m.at(T(x,ground(x,z),z),()=>{
   m.timber(0,.29,0,.291,.849,.285,wood)
   m.timber(0,1.038,0,.118,1.416,.13,wood)
   for(let f of [-1,1])m.at(Y(f<0?PI:0),()=>{
    m.relief([[-.738,1.741,.121],[.426,1.741,.121],[.734,1.592,.121],[.405,1.431,.121],[-.738,1.431,.121]],.21,oak,6)
    emblem(m,0,1.593,.143,.121,gilt,edge)
   })
  })
 }
 // Anvil with a tapered horn, mounting stump and blacksmith's hammer.
 m.at(chain(T(4.72,0,7.764),Y(-.856)),()=>{
  m.loft([[0,.45],[.513,.35]],12,wood,7)
  m.loft([[.496,.524,.245],[.644,.291,.132],[.791,.342,.166],[.841,.52,.188],[.944,.528,.19]],8,iron,13,{power:.29})
  m.tube([[.364,.841,0,.104],[.646,.884,0,.076],[.991,.947,0,.008]],steel,13,9)
  m.timber(.065,.974,-.021,.441,.051,.137,'f78439',-2)
 })
 for(let l of landmarks.filter(a=>!a.form)){
  m.at(T(l.x,ground(l.x,l.z),l.z),()=>{
   if(l.id==='wreck'){
    m.timber(0,.361,0,1.48,.776,.863,oak)
    for(let x of [-.582,0,.582])m.timber(x,.386,0,.103,.803,.886,gilt,12)
    return
   }
   m.loft([[-.38,.788],[.157,.88],[.341,.71],[1.317,.458],[1.416,.672],[1.542,.705]],8,stone,4)
   if(l.id==='stone')bell(m,0,2.108,0,.82)
   else gem(m,0,2.041,0,.34,l.id==='ember'?'ff7715':'8deeff',1.64)
  })
 }
 return m
}
export function resource(kind){
 let m=new Mesh()
 if(kind==='ore'){
  m.loft([[-.269,.76,.696],[.138,.719,.65],[.414,.451,.529],[.517,.097,.171]],7,'96959b',10,{smooth:false})
  for(let i=0;i<6;i++)m.at(chain(Y(i*2.396),T(0,.261,.23),X(.41+i*.079)),()=>{
   let h=.442+.443*Math.abs(cos(i*3.812))
   m.loft([[-.104,.213],[h*.76,.152],[h,.012]],5,i%2?'d65b2d':'f1984b',12,{smooth:false})
  })
 }else if(kind==='fish'){
  for(let i=0;i<3;i++)m.at(chain(T(i*.178,.085,-.227*i),X(PI/2)),()=>m.loop(0,0,0,.35+.055*i,.014,'8beaee',-2))
 }else{
  for(let j=0;j<3;j++)m.card(0,.436,0,1.318,1.317,PI*j/3,0,0,kind==='lily'?19:18,'ffffff',.64)
  for(let i=0;i<6;i++){
   let x=.296*sin(i*2.471),z=.28*cos(i*2.471)
   m.tube([[0,.084,0,.021],[x,.568,z,.014],[x,.64,z,.01]],'739331')
   gem(m,x,.757,z,.095,kind==='lily'?'d682ff':'ffe451',1.39)
  }
 }
 return m
}

