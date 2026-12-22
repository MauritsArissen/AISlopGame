import {TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {arc,mix,sat,Creature,trunk,gaze} from './sculpt.mjs'
import {hue,hair,shade,stone,cream,leather,ink,patch,band,metal,gold} from '../people/sculpt.mjs'
import {jewel} from '../people/insignia.mjs'
const {cos,sin,abs}=Math
const paint={
 emberasp:['392736','241a28','d65326','ff8a30','994132'],
 hourglass:['146071','1b2038','efbd58','fff69a','65cfbf'],
 vine:['548038','1f3a2a','f6e766','b5e85b','c63244'],
 krait:['af411e','2c1822','ffbd58','f0bb26','bf2756'],
 mirage:['408599','2d2850','bbfeec','51cdee','d160bd'],
 ouro:['a15c21','372044','ffda62','6df4bb','d8506a']
}
export function cobra(kind){
 const a=new Creature(kind),[p,d,w,e,q]=paint[kind],king=['ouro','hourglass'].includes(kind),spread=kind==='hourglass'?1.27:kind==='emberasp'?.812:king?1.14:kind==='krait'?.671:1
 // Fifteen linked trunk origins carry the undulation from the base of
 // the hood to a pointed tail. Adjacent loops share each frame.
 const paths=[]
 for(let i=14;i>=0;i--){
  const z=-i*.147,x=.24*sin(i*.579),r=.143*(1-(i/14)**2.4*.96)
  const k=i===0?0:1+i
  a.joint(k,x,r+.004,z)
  paths.push(['spine',r,2*r+.006,z,.002,z,k,x])
 }
 paths.push(
  ['tract',.156,.305,.123,.009,.203,mix(0,16,.22)],
  ['tract',.143,.357,.199,.102,.348,mix(0,16,.453)],
  ['tract',.133,.425,.196,.24,.453,mix(0,16,.699)],
  ['hood',.157,.454,.131,.429,.435,16],
  ['hood',.218*spread,.564,.033,.612,.341,mix(16,17,.431)],
  ['hood',.337*spread,.727,-.067,.797,.234,mix(16,17,.792)],
  ['hood',.409*spread,.921,-.124,.937,.203,17],
  ['hood',.413*spread,1.087,-.118,1.042,.212,mix(17,18,.433)],
  ['hood',.359*spread,1.243,-.064,1.138,.237,mix(17,18,.807)],
  ['hood',.231*spread,1.346,.031,1.178,.306,18],
  ['cheek',.222,1.424,.143,1.206,.36,mix(18,1,.563)],
  ['cheek',.246,1.466,.286,1.183,.4,1],
  ['cheek',.244,1.433,.413,1.149,.491,1],
  ['jaw',.204,1.372,.511,1.138,.579,(t)=>mix(1,19,sat((cos(t)-.427)*1.71))],
  ['jaw',.169,1.327,.606,1.143,.641,(t)=>mix(1,19,sat((cos(t)-.278)*1.527))],
  ['snout',.119,1.307,.666,1.164,.691,(t)=>mix(1,19,sat((cos(t)-.242)*1.579))],
  ['snout',.088,1.266,.715,1.191,.722,(t)=>mix(1,19,sat((cos(t)-.233)*1.643))]
 )
 a.joint(16,0,.331,.274);a.joint(17,0,.713,.081);a.joint(18,0,1.098,.023)
 a.joint(1,0,1.298,.318);a.joint(19,0,1.238,.409);a.joint(20,0,1.214,.671)
 trunk(a.c,paths,24,[],([x,y,z],i,t)=>{
  if(i>=19&&i<=23)z+=.043*(sin(t)**2)+.012*(sin(t)**2)*cos(3*t)
  if(i>=12&&i<=16)y-=.003
  return [x,y,z]
 })
 for(const s of [-1,1]){
  a.attach(1,m=>m.at(chain(T(.19*s,1.311,.52),Y(.824*s),S(s,1,1)),()=>{
   gaze(m,.064,e,false,s)
   band(m,[[-.093,.028,-.02,.377],[.013,.071,.003,1],[.11,.087,-.013,.56],[.162,.072,-.021,.17]],.028,d,leather)
   m.tube([[-.048,-.073,.028,.021],[-.046,-.139,.027,.014],[-.04,-.179,-.003,.002]],cream,stone,8)
  }))
  a.attach(1,m=>{
   band(m,[[.207*s,1.25,.491],[.187*s,1.217,.568],[.117*s,1.213,.68],[0,1.219,.72]],.009,'291626',ink)
   band(m,[[.084*s,1.266,.701],[.113*s,1.278,.658]],.009,d,ink)
  })
  a.attach(20,m=>m.tube([[0,1.214,.678,.013],[0,1.203,.779,.012],[s*.017,1.191,.889,.008],[s*.058,1.211,.972,.002]],q,hair,7))
  a.attach(17,m=>m.at(chain(T(.253*s*spread,.929,.137),Y(.392*s),Z(-.207*s),S(spread,1,1)),()=>{
   for(const [w0,h,col,v] of [[.101,.246,d,0],[.087,.186,w,.009],[.076,.13,d,.016],[.053,.091,king?e:p,.022],[.019,.054,d,.029]]){
    const path=arc(16,t=>[w0*sin(t),h*cos(t),v+.026+.033*sin(t)**2])
    patch(m,path,col,leather,.007)
   }
  }))
 }
 if(king)a.attach(1,m=>m.at(chain(T(0,1.436,.276),X(.134)),()=>{
  m.loft([[-.057,.191],[-.021,.199],[.023,.18],[.034,.169]],16,gold,metal)
  for(let i=0;i<9;i++)m.at(Y(i*TAU/9),()=>{
   patch(m,[[-.061,.014,.17],[0,i%3?.104:.187,.214],[.057,.014,.166]],gold,metal,.021)
   jewel(m,0,.03,.184,.023,i%3?q:e,1.62)
  })
 }))
 return a.finish((g,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const stripe=z<.032&&y<.382?z*23:y*26
  const ridge=cos(stripe+sin(11*x+2*z)*1.948)
  const under=g==='spine'||g==='tract'?ny<-.475:g==='hood'?nz>.871&&abs(x)<.154:g==='jaw'&&ny<-.203
  let c=under?hue(w,cream,.392):g==='snout'||g==='jaw'?p:g==='cheek'?hue(d,p,sat(.717+ny)):ridge<-.26?d:ridge<.287?w:p
  const scale=1+.088*sin(y*78+z*98+sin(64*x)*1.853)
  return [shade(c,scale*(.197+.897*light)),leather]
 })
}
