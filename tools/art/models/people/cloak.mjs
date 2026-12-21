import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,band,patch,fabric,metal,leather,cream,gold,boot,surface} from './sculpt.mjs'
import {crest,plume} from './insignia.mjs'
const {abs,sin,cos}=Math
export function cloak(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 const mage=a.c===1,ranger=a.c===3,leaf=a.c===2
 if(a.civil&&['vendor','smith','ferry','miller'].includes(a.job))return
 const n=24,h=a.civil?.819:mage?1.289:ranger?.764:leaf?.998:1.168
 const width=ranger?.32:mage?.416:.385
 const color=a.foe?accent:a.c===0?cloth:a.c===3?cloth:deep
 const shape=(u,t,top=false)=>{
  const x=u*2-1,w=(.235+.082*sin(t*PI)+t*(width-.235))
  const point=leaf?.052*cos(17*x):ranger?.098*x:.026*abs(x)
  let length=top?.361-.122*x*x:h-.134*x*x+point
  return [x*w,-t*length,-.086-.181*t-.027*sin(PI*t)+.047*cos(x*14)*t+.086*x*x-(top?.064:0)]
 }
 surface(m,n,14,(u,t)=>shape(u,t),(u,t)=>shade(color,.81+.142*cos(u*21)*t+.126*t),fabric)
 for(let u of [.019,.981])band(m,Array.from({length:15},(_,j)=>shape(u,j/14)),.017,trim,fabric)
 for(let t of [.918,.977])band(m,Array.from({length:n+1},(_,j)=>shape(j/n,t)),t>.95?.021:.008,t>.95?trim:cream,fabric)
 surface(m,20,5,(u,t)=>shape(u,t,true),(u,t)=>shade(a.c===0||a.c===3?accent:cloth,.87+.127*sin(u*9)),fabric)
 if(!ranger)band(m,Array.from({length:21},(_,j)=>shape(j/20,1,true)),.014,trim,metal)
 if(a.gear.bag)return
 if(!ranger){
  const pos=shape(.5,.47)
  m.at(chain(T(0,pos[1],pos[2]-.099),Y(PI),X(-.067)),()=>crest(m,a,0,0,0,.171))
  for(let s of [-1,1])band(m,[[s*.239,-.22,-.196],[s*.214,-h*.46,-.282],[s*.143,-h*.733,-.306],[0,-h*.867,-.261,.09]],.009,shade(trim,.95),fabric)
 }
}
export function quiver(m,a){
 const [cloth,deep,trim,light,steel,accent]=a.palette
 m.at(chain(T(-.033,.159,-.429),Z(-.587),X(-.162)),()=>{
  m.loft([[-.381,.049,.043],[-.273,.094,.084],[.211,.113,.099],[.347,.13,.117]],12,boot,leather)
  for(let [y,w] of [[-.328,.087],[-.116,.114],[.247,.132],[.327,.143]])m.loft([[y,w,w*.93],[y+.028,w,w*.93]],12,y>.3?trim:accent,y>.3?metal:leather)
  for(let j=0;j<6;j++){
   const h=.614+.028*sin(j*6.79)
   m.at(chain(T((j%3-1)*.056,0,(j<3?-.034:.034)),Z((1-j%3)*.07),X(j<3?.064:-.078)),()=>{
    band(m,[[0,.326,0],[0,h+.029,0]],.009,cream,leather)
    for(let s of [-1,1])patch(m,[[0,h+.014,0],[.026*s,h+.045,0],[.027*s,h-.063,0],[0,h-.111,0]],j%2?trim:cloth,fabric,.004)
   })
  }
 })
}

