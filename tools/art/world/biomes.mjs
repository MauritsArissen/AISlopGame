// Each tree fits the same 4.68 m motion envelope as a crown of valley oak.
// Wind is stored on the flexible parts alone, so the trunk stays rooted.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {rng} from '../../../shared/world.mjs'
import {rose} from './joinery.mjs'
const {cos,sin,abs}=Math

function palm(m,k,far,r){
 const bark=k?'c3985e':'947259',lean=k?.718:-.314,h=k?6.24:4.584
 const rows=Array.from({length:far?6:15},(_,j)=>{
  const t=j/(far?5:14)
  return [t*h-.371,.148+.298*(1-t)**3+.06*t*t,.186+.243*(1-t)**2,lean*t*t,.286*sin(t*4.304),t*.866]
 })
 m.loft(rows,far?6:9,bark,7,{u:1.04,v:3.85,smooth:false})
 if(!far){
  for(const [y,w,d,x,z,a] of rows.slice(2,-1)){
   m.loft([[y-.138,w*.951,d,x,z,a],[y+.044,w+.046,d+.053,x,z,a],[y+.086,w,d+.018,x,z,a]],8,'ad8352',7,{smooth:false})
  }
 }
 m.at(T(lean,h-.351,-.226),()=>{
  for(let i=0;i<13;i++){
   const angle=i*TAU*.3819,length=i<8?2.46+r()*.767:1.751+r()*.438
   const high=i<8?.5+r()*.991:1.442+r()*.516
   const tint=dye(i%3?'569145':'b5aa4a',.91+.179*r())
   m.at(Y(angle),()=>{
    const point=(t,u)=>{
     const width=sin(t*PI)**.687
     return [t*.547+width*.623*u,.16+sin(t*PI*.924)*1.136+t*high-t*t*(i<8?1.948:.461)-abs(u)*width*.28,t*length+abs(u)*.16]
    }
    const n=far?4:11
    for(let j=0;j<n;j++){
     const a=j/n,b=(j+1)/n
     m.wind=.067+.529*a
     for(const s of [-1,1]){
      const tooth=far?b:(j+.74+.189*r())/n
      const color=dye(tint,(s<0?.91:1.03)+.23*a)
      m.face(point(a,0),point(a,s),point(tooth,s),point(b,0),color,15,.47,.497,[s*.3,.86,.29])
     }
    }
    m.wind=0
    if(!far)m.tube(Array.from({length:8},(_,j)=>[...point(j/7,0),.044-j*.006]),'9c9639',6,5)
   })
  }
  if(!far)for(let i=0;i<5;i++)m.at(Y(i*TAU/5),()=>{
   const y=-.672+r()*.156
   m.loft([[y,.061,.071,0,.316],[y+.185,.137,.138,0,.288],[y+.312,.126,.118,0,.244],[y+.431,.05,.058,0,.201]],7,'914728',6)
  })
 })
}
function cactus(m,k,far,r){
 const color=k===2?'429477':'64954d'
 for(let i=0;i<(k===2?3:6);i++){
  const h=i?1.395+r()*1.91:4.147
  m.at(Y(i*2.39),()=>{
   const reach=i?.463+r()*.691:0
   const profile=i?[[-.243,.117,.0],[.644,.144,.161],[.773,.216,.54],[.916,.191,.95],[1.121,.171,1]]:
    [[-.25,.291,0],[.022,.388,0],[.749,.324,0]]
   profile.push([h-.29,i?.216:.313,1],[h-.127,i?.171:.267,1],[h-.013,i?.108:.153,1],[h,.021,1])
   const ring=profile.map(([y,w,t])=>[y,w,w*.936,.081*sin(y*1.7),t*reach])
   m.loft(ring,far?7:14,dye(color,.874+.245*r()),15,{warp:([x,y,z],a,j,b)=>[x*(b%2?.882:1.037),y,z+cos(a)*(b%2?-.022:.031)],smooth:false})
   if(!far){
    for(let j=0;j<7;j++){
     const a=j*TAU/7
     m.tube(ring.map(([y,w,d,x,z])=>[x+sin(a)*w,y,z+cos(a)*d,.011]),'9bbe5c',15,4)
    }
    if(i%2===0)m.at(chain(T(0,h,reach),X(-.496)),()=>rose(m,0,0,0,.274,i?'e86c2e':'e6af39','d52c47'))
   }
  })
 }
}
function cap(m,h,w,r,c,far){
 const q=r()-.5
 const a=q*h*.335,b=h*.083
 m.tube([[0,-.196,0,.41],[0,.05,0,.4],[.08*q,h*.14,.09,.318],[.217*q,h*.29,.197,.288],[a*.86,h*.5,b*1.5,.214],[a,h*.68,b,.2],[a,h*.86,b,.31]],'ede2bb',5,far?7:14)
 m.at(chain(T(a,h*.8,b),Z(q*.357)),()=>{
  // The brim rolls under, the crown stays a soft bell.
  const bell=t=>{
   const s=sin(t*PI*.5),y=.9*w*(1-s**2.1)+.05*w
   return [y,w*s**.82,w*.887*s**.82,.187*y,.31*q*y]
  }
  const rows=[[-.085*w,w*.93,w*.82],[-.035*w,w*1.005,w*.89],...Array.from({length:far?5:9},(_,j)=>bell(1-j/(far?5:9))),[w*.955,w*.03,w*.03,.187*w*.95,.31*q*w*.95]]
  const wave=([x,y,z],t)=>[x,y+.035*w*sin(t*5)*Math.min(1,Math.hypot(x,z)/w)**3,z]
  m.loft(rows,far?12:26,c,14,{warp:wave,u:Math.round(w*3),v:w,cap:false,
   shade:(c,j)=>j<2?dye('75eecc',.72+.1*j):dye(c,.7+.44*(j/rows.length))})
  // Pale gills run from the brim to the ring around the stem.
  m.loft([[-.085*w,w*.93,w*.82],[.02*w,w*.7,w*.62],[.09*w,w*.42,w*.37],[.05*w,.24,.24]],far?12:52,'9fe0cf',14,{warp:wave,cap:false,u:8,
   shade:(c,j,i)=>dye(c,(i%2?.5:.94)*(1-.17*j))})
  if(!far){
   for(let i=0;i<9;i++){
    const t=.3+.52*((i*.618)%1),turn=i*2.39996+.4,[y,d,e,x,z]=bell(t),size=w*(.052+.04*((i*.37)%1))
    const [y1,d1]=bell(t+.03),tilt=Math.atan2(y-y1,d1-d)
    m.at(chain(T(x+sin(turn)*d,y,z+cos(turn)*e),Y(turn),X(tilt)),()=>
     m.loft([[-.03,size*1.05],[.018,size],[.042,size*.66],[.05,.004]],10,'bdf3e6',14,{cap:false}))
   }
   for(let i=0;i<13;i++)m.at(Y(i*TAU/13),()=>{
    if(i%3===0)m.at(chain(T(0,-.05*w,w*.82),X(-.2)),()=>{
     const l=w*(.339+.55*r())
     m.tube([[0,.05,0,.06],[.12,-l*.37,.086,.036],[.16,-l,0,.014]],'458374',14,6)
     m.loft([[-l-.2,.006,.006,.16],[-l-.16,.05,.05,.16],[-l-.1,.074,.074,.16],[-l-.03,.052,.052,.16],[-l,.018,.018,.16]],9,'8ef1b8',-2)
    })
   })
  }
 })
}
function mushrooms(m,k,far,r){
 const c=['3384a8','5964a5','634694','276e80'][k]
 cap(m,k%2?4.669:5.689,k===3?2.073:2.556,r,c,far)
 for(let i=0;i<3;i++)m.at(chain(Y(i*2.399),T(0,0,.889+.42*r()),S(.463+.18*r())),()=>cap(m,2.067+i*.939,1.719,r,dye(c,1+.12*i),far))
}

function willow(m,k,far,r){
 const bark=k?'655953':'714636',h=k?8.87:6.941
 const stem=[[0,-.471,0,.739],[0,.461,0,.553],[-.243,h*.224,.087,.414],[.063,h*.413,-.144,.363],[.359,h*.559,-.157,.377],[.119,h*.731,.167,.206],[-.338,h*.969,.066,.059]]
 m.tube(stem,bark,7,far?6:11)
 if(!far)for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>{
  m.tube([[-.089,1.371,.136,.343],[.092,.613,.316,.311],[-.13,.207,.691,.25],[.196,-.051,1.513,.093],[.458,-.277,1.714,.01]],bark,7,6)
 })
 for(let i=0;i<8;i++){
  const a=i*TAU/8+.317*r(),d=i===7?.057:2.158+r()*.613,y=h*(i===7?.961:.68+.201*r())
  m.at(Y(a),()=>{
   m.tube([[.096,h*.376,0,.331],[-.364,y*.786,.627,.227],[-.186,y*.965,d*.692,.144],[.086,y,d,.042]],bark,7,far?4:7)
   m.clump([0,y+.16,d],i===7?1.95:1.6,far?5:12,16,dye('79cfc0',.86+.22*r()),far?.469:.72,[0,h*.62,0],r,{low:far,size:far?1.6:1.42,squash:.72})
   for(let j=-1;j<=(far?0:1);j++){
    const x=j*.741,l=1.849+r()*2.58,z=d+.19
    if(!far)m.tube([[x*.661,y,z-.19,.063],[x,y-.754,z,.041],[x+.123,y-l,z-.236,.008]],'438a6c',7,4)
    m.card(x,y-l*.429,z,1.272,l*1.245,j*.68,-.046,.078,16,'56b5a2',.783)
    if(!far)m.loft([[y-l-.186,.014,.013,x],[y-l-.118,.057,.054,x],[y-l,.039,.041,x]].map(([h,w,d,u])=>[h,w,d,u+.123,z-.236]),5,'b5ffbd',-2)
   }
  })
 }
}
function orchard(m,k,far,r){
 const bark='835549',h=5.229+.847*k
 const ripe=k%2===0
 m.tube([[0,-.37,0,.579],[0,.435,0,.418],[-.347,1.614,-.026,.317],[-.102,h*.475,.121,.324],[.338,h*.683,0,.223],[.111,h*.907,.21,.128],[-.102,h+.291,.427,.016]],bark,7,far?6:10)
 for(let i=0;i<9;i++){
  const a=i*2.395,d=i>6?.565:1.846+r()*.402,y=i>6?h+.199:h*.576+i*.291
  m.at(Y(a),()=>{
   m.tube([[.04,1.62,0,.168],[.134,y*.64,d*.461,.14],[-.316,y*.716,d*.816,.081],[-.214,y,d,.02]],bark,7,far?4:7)
   // Separate pigment ranges on the pink blossom sprays enable the
   // material shader to keep its pale greens below a cloud of petals.
   m.clump([0,y+.1,d],i>6?1.5:1.62,far?5:12,16,ripe?'ff8083':'d8f6c6',far?.5:.72,[0,h*.56,0],r,{low:far,size:far?1.6:1.42,squash:.78})
   if(!far)for(let j=0;j<4;j++){
    const x=.889*sin(j*2.39),z=d+.479*cos(j*2.39),v=y-.731+.328*sin(j)
    if(ripe)m.at(chain(T(x,v,z),Z(j*1.43)),()=>rose(m,0,0,0,.217,'ee6b7a','ffd589'))
    else m.loft([[v-.163,.029,.041,x,z],[v-.047,.134,.127,x,z],[v+.061,.126,.118,x,z],[v+.09,.048,.053,x,z]],7,'be2827',15)
   }
  })
 }
}
export function localTree(zone,variant,low){
 const m=new Mesh(),r=rng(4138+zone*49+variant)
 if(zone===14)orchard(m,variant,low,r)
 if(zone===15)(variant<2?willow:mushrooms)(m,variant,low,r)
 if(zone===16)(variant<2?palm:cactus)(m,variant,low,r)
 return m
}
