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
function innTable(m){
  bench(m,0,0,-.876,1);bench(m,0,0,.876,1)
  for(let i=-1;i<=1;i++)m.timber(0,.877,i*.31,2.302,.115,.297,oak)
  for(let f of [-1,1])for(let j of [-1,1])m.timber(.882*f,.46,j*.34,.132,.913,.121,wood)
  for(let i=0;i<4;i++)bottle(m,.36*i-.56,.948,sin(i*3)*.286,'753b2d')
}
function streetlamp(m,s,cloth){
 m.timber(0,1.81,0,.168,4.436,.184,wood)
 m.timber(0,.335,0,.49,.886,.494,stone,4)
 m.timber(s*.57,3.716,0,1.761,.131,.166,wood)
 m.beam([0,2.934,0],[s*.782,3.703,0],.114,.137,oak)
 lamp(m,s*1.202,3.176,0,1.051)
 flag(m,0,2.994,.173,.759,1.703,cloth)
}
function fence(m,levels){
 for(const [i,h] of levels.entries()){
  const x=i*railSpacing
  m.timber(x,h+.48,0,.196,1.48,.192,wood)
  if(i+1<levels.length)for(const y of [.423,.931]){
   m.beam([x,h+y,0],[x+railSpacing,levels[i+1]+y,0],.128,.104,oak)
  }
 }
}
function sign(m){
 m.timber(0,.29,0,.291,.849,.285,wood)
 m.timber(0,1.038,0,.118,1.416,.13,wood)
 for(const f of [-1,1])m.at(Y(f<0?PI:0),()=>{
  m.relief([[-.738,1.741,.121],[.426,1.741,.121],[.734,1.592,.121],[.405,1.431,.121],[-.738,1.431,.121]],.21,oak,6)
  emblem(m,0,1.593,.143,.121,gilt,edge)
 })
}
function anvil(m){
 m.loft([[0,.45],[.513,.35]],12,wood,7)
 m.loft([[.496,.524,.245],[.644,.291,.132],[.791,.342,.166],[.841,.52,.188],[.944,.528,.19]],8,iron,13,{power:.29})
 m.tube([[.364,.841,0,.104],[.646,.884,0,.076],[.991,.947,0,.008]],steel,13,9)
 m.timber(.065,.974,-.021,.441,.051,.137,'f78439',-2)
}
function marker(m,id){
 if(id==='wreck'){
  m.timber(0,.361,0,1.48,.776,.863,oak)
  for(const x of [-.582,0,.582])m.timber(x,.386,0,.103,.803,.886,gilt,12)
  return
 }
 m.loft([[-.38,.788],[.157,.88],[.341,.71],[1.317,.458],[1.416,.672],[1.542,.705]],8,stone,4)
 if(id==='stone')bell(m,0,2.108,0,.82)
 else gem(m,0,2.041,0,.34,id==='ember'?'ff7715':'8deeff',1.64)
}

// Store repeated objects once. A lamp or marker belongs to the terrain
// cell where it stands, even for an address many kilometres from town.
export function details(instance){
 function place(key,draw,x,z,yaw=0,extra={}){
  instance('streets/'+key,'civic',x,z,ground(x,z),yaw,()=>{
   const m=new Mesh()
   draw(m)
   return m
  },extra)
 }
 for(const [kind,x,z,q] of buildings)if(kind==='well')place('well',well,x,z,q*PI/2)
 const props={table:innTable,seat:m=>bench(m,0,0,0,1),anvil,sign}
 for(const [kind,x,z,,,,q] of furniture)if(props[kind])place(kind,props[kind],x,z,q*PI/2)
 for(const [x,z] of barrels)place('barrel',m=>cask(m,0,0,0),x,z,0,{scale:barrelShape(x,z).scale})
 for(const [x,z,s] of lamps){
  const cloth=z>15?'992c2e':'234f92'
  place('lamp/'+cloth+'/'+s,m=>streetlamp(m,s,cloth),x,z)
 }
 for(const [x,z,n,dx,dz] of fences){
  const levels=Array.from({length:n},(_,i)=>ground(x+dx*i*railSpacing,z+dz*i*railSpacing)-ground(x,z))
  place('rail/'+levels.map(h=>Math.round(h*4096)).join('_'),m=>fence(m,levels),x,z,Math.atan2(-dz,dx))
 }
 for(const {form,overlook,embedded,x,z,id} of landmarks){
  if(form||overlook||embedded)continue
  place('marker/'+id,m=>marker(m,id),x,z)
 }
}
