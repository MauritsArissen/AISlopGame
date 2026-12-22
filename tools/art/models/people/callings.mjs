import {Mesh} from '../../render/mesh.mjs'
import {X,Y,Z,T,chain,PI} from '../../render/math.mjs'
import {lock,band,stoneCut,metal,leather,cream,patch,shade,ring,stud} from './sculpt.mjs'

const mounts=['90613f','b88244','c5b5e3','a98650','edb658','d7b777','ffc561']
const finishes=[
 ['bd8751','afc9df','8057ac','75a43a','8098c3','bf3942','e7d9bb'],
 ['a2b1c2','24adac','ea746b','9764ac','d99432','609538','3456a2'],
 ['aa6542','cf8a3c','553238','288571','7454a2','899eb9','e9a546']
]
function handle(m,t,hilt,heel){
 const rim=mounts[t],shaft=t===0?'865034':t===3?'42394c':'643433'
 m.loft([[heel,.026],[heel+.035,.043],[-.15,.034],[.15,.033],[hilt,.039]],10,shaft,leather)
 for(const y of [heel+.023,-.134,.124,hilt-.043])m.loft([[y-.012,.038],[y,.047],[y+.021,.04]],10,rim,metal)
 for(let i=0;i<5;i++){
  const y=-.119+i*.047
  ring(m,[[y,.036],[y+.04,.035]],i%2?'402439':'713742',leather,{warp:([x,y,z])=>[x,y+x*.34,z]})
 }
 stoneCut(m,0,heel,0,.043,finishes[0][t])
}
function knife(m,t,off){
 const c=finishes[0][t],rim=mounts[t],s=off?-1:1
 handle(m,t,.184,-.188)
 const curve=[.017,.142,-.142,.092,.183,-.073,.115][t]*s
 const len=.392+.021*t-(off?.067:0)
 const edge=[]
 for(let j=0;j<=16;j++){
  const u=j/16,cut=t===3?Math.sin(3*PI*u)*.043:t===5?Math.sin(9*PI*u)*.018:0
  const w=(.047+.017*Math.sin(PI*u)+.003*t)*(1-u**3)+.001
  edge.push([curve*u*u+cut,.156+u*len,0,w,.025*(1-u)+.002])
 }
 lock(m,edge,c,[0,0,1],metal)
 band(m,edge.map(([x,y,z,r,h])=>[x+r*.82*s,y,z+h*.38]),.006,cream)
 for(const sign of [-1,1]){
  lock(m,[[0,.165,0,.046],[sign*.074,.17,0,.022],[sign*.129,.178+sign*.043,0,.003]],rim,[0,0,1],metal)
  if(t===5||t===6)for(let i=0;i<4;i++){
   const [x,y,z,w]=edge[4+2*i]
   lock(m,[[x,y,z,.02],[x+sign*w,y-.011,z,.021],[x+sign*w*1.61,y-.069,z,.002]],c,[0,0,1],metal)
  }
  stoneCut(m,0,.17,.032*sign,.036,t===1?'cb2d43':c)
 }
}
function fork(m,t){
 const c=finishes[1][t],rim=mounts[t]
 handle(m,t,.536,-.843)
 const spread=.139+.012*t
 for(const s of [-1,0,1]){
  const end=1.023-(s?.105:0)
  const point=s*spread*(t===2?.78:1)
  const prong=[[0,.466,0,.041],[s*spread*.22,.554,0,.049],[s*spread*.87,.622,.008,.036],[s*spread,.783,.002,.025],[point,end-.071,0,.049],[point+s*.029,end,0,.001]]
  if(t===3||t===5)prong[3][0]+=(s||1)*.059
  lock(m,prong,c,[0,0,1],metal)
  band(m,prong.map(([x,y,z,r])=>[x,y,z+r*.53]),.006,cream)
  if(s&&t>0)for(let i=0;i<1+t%3;i++){
   const x=s*spread*.89,y=.633+.046*i
   lock(m,[[x,y,0,.024],[x+s*.065,y+.033,0,.026],[x+s*.074,y+.112,0,.001]],t===2?c:rim,[0,0,1],metal)
  }
 }
 for(const s of [-1,1])stoneCut(m,0,.577,.032*s,.071,t===2?'ffeaca':rim,1.52)
 if(t===6)lock(m,[[-.16,.862,0,.003],[-.099,.803,0,.035],[0,.779,0,.034],[.092,.798,0,.025],[.161,.878,0,.001]],cream,[0,0,1],metal)
}
function maul(m,t){
 const c=finishes[2][t],rim=mounts[t],h=.531+t*.013
 handle(m,t,h,-.296)
 // Swaged octagonal cheeks, tapered throat and raised striking faces.
 m.at(chain(T(0,h,0),X(PI/2)),()=>{
  for(const s of [-1,1]){
   const rows=[[0,.142,.135],[.101,.156,.162],[.157,.132,.137],[.199,.16,.154],[.25+.008*t,.163,.163],[.271+.008*t,.126,.126]]
   const warped=t===1&&s===1
   const shape=rows.map(([y,w,d],i)=>[y*s,warped?w*(1-i*.174):w,warped?d*(1-i*.18):d])
   m.loft(s===1?shape:shape.reverse(),8,c,t?metal:leather,{phase:PI/8,smooth:false})
   const k=s*.105
   m.loft([[k-.019,.158,.165],[k,.171,.172],[k+.019,.158,.164]],8,rim,metal,{phase:PI/8,smooth:false})
   if(t===2)band(m,[[.088,.191*s,.115],[.041,.083*s,.15],[.071,.031*s,.139],[0,0,.139]],.018,'ff8831')
   if(t===4)for(let i=0;i<3;i++)stoneCut(m,.1*s,.035*i,.133+.04*i,.054,i%2?'d290f2':'9760ca',1.8)
   if(t>=5)for(let i=0;i<3;i++){
    const x=i*.042
    patch(m,[[s*.012,0,.13],[s*(x+.085),s*.022,.14],[s*(x+.148),s*.122,.19],[s*.036,s*.074,.165]],rim,metal,.02)
   }
  }
  for(const s of [-1,1])stoneCut(m,0,.166*s,0,.062,c)
 })
 stoneCut(m,0,h,.17,.073,t===2?'ffae32':rim)
}
export function armament(c,tier){
 const m=new Mesh()
 m.part(20,()=>[knife,fork,maul][c-4](m,tier,false))
 if(c===4)m.part(21,()=>knife(m,tier,true))
 return m
}
