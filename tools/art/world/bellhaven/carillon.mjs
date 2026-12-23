// The First Bell is the old river watch, built over the north road.
// All profiles are in metres. Carved voussoirs follow the *inside* of
// the vault, so the opening the player sees has the width of the road.
import {Mesh,dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {lamp,flag} from '../structures.mjs'
import {arcade,span,casement,rose,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk} from '../joinery.mjs'
import {hewn,masonry,drum,shingles,crown,quoins} from '../masonry.mjs'
import {gem} from '../../models/regalia.mjs'
const {cos,sin,abs}=Math
const dark='534353',quarry='ac9f97',sea='328589',indigo='233659',cream='ffe1a0'

// The crack through the sound bow is an actual gap. Both lips, the
// broken edges and the underside are visible from the street below.
export function firstBell(){
 const m=new Mesh()
 m.tube([[-3.63,0,0,.24],[-3.43,0,0,.4],[3.43,0,0,.4],[3.63,0,0,.24]],walnut,6,12)
 const rows=[
  [-.22,.33,.13,.01],[-.65,.73,.11,.015],[-.83,1.08,-.09,.016],
  [-1,1.29,-.16,.024],[-1.28,1.36,-.19,.028],[-1.38,1.42,-.19,.028],
  [-1.46,1.37,-.16,.022],[-1.82,1.42,-.04,.023],[-2.06,1.47,.05,.024],
  [-2.2,1.52,-.036,.022],[-2.7,1.68,-.08,.031],[-2.79,1.75,-.08,.036],
  [-2.86,1.74,-.08,.036],[-3.04,1.86,.02,.033],[-3.27,2.07,.06,.042],
  [-3.34,2.2,.06,.043],[-3.54,2.27,.048,.045],[-3.67,2.24,.063,.055],
  [-3.67,2.01,.063,.064],[-3.37,1.9,.06,.06],[-3.01,1.64,.02,.052],
  [-2.17,1.34,-.036,.044],[-1.57,1.19,-.16,.04],[-1.15,1,-.15,.04],[-.82,.12,0,.035]
 ]
 const pt=(i,j)=>{
  const [y,r,a,gap]=rows[i],t=j*(TAU-2*gap)+gap+a*(1-2*Math.min(j,1-j))**3
  return [r*sin(t),y,r*cos(t)]
 }
 for(let i=1;i<rows.length;i++){
  const band=[5,6,11,12,15,17,18].includes(i),inside=i>18
  for(let j=0;j<52;j++){
   const a=j/52,b=(j+1)/52
   m.face(pt(i,a),pt(i,b),pt(i-1,b),pt(i-1,a),dye(inside?'814a29':band?'fed074':'d69439',.95+.069*sin(j*4)),12,.23,.4)
  }
 }
 // Stitch each fractured edge to the return of the casting. Join matching
 // heights individually so no triangles stretch across the opening.
 for(const j of [0,1]){
  let back=24
  const side=(a,b,c)=>m.face(...(j?[a,c,b]:[a,b,c]),null,'643422',13)
  for(let i=1;i<=17;i++){
   while(back>18&&rows[back-1][0]>rows[i][0]){
    side(pt(i-1,j),pt(back-1,j),pt(back,j))
    back--
   }
   side(pt(i-1,j),pt(i,j),pt(back,j))
  }
  side(pt(17,j),pt(18,j),pt(back,j))
 }
 for(let i=0;i<14;i++)m.at(Y((i+.5)*TAU/14),()=>{
  m.at(chain(T(0,-2.059,1.501),X(.243)),()=>rose(m,0,0,0,.25,i%2?sea:heart,cream,6))
 })
 m.loft([[-4.31,.154],[-4.2,.326],[-3.96,.406],[-3.76,.382],[-3.51,.176],[-.55,.14]],16,dark,13)
 m.loft([[-3.59,.195],[-3.45,.242],[-3.39,.157]],16,gilt,12)
 for(const s of sides){
  m.at(chain(T(s*.49,-.246,0),Z(s*.21)),()=>m.loop(0,0,0,.425,.116,gilt,12,18,1.2))
  for(const x of [1.73,2.09,2.81])m.at(chain(T(s*x,0,0),Z(PI/2)),()=>m.loft([[-.092,.418],[.09,.418]],12,iron,13))
 }
 return m
}

function dial(m){
 // Enamel dial with twelve brass hour lozenges and an inner sunburst.
 m.at(X(PI/2),()=>{
  m.loft([[-.21,1.882],[-.09,2.052],[.01,2.058],[.12,1.882]],40,gilt,12,{cap:false})
  m.loft([[-.04,1.96],[.12,1.887],[.141,1.836]],40,indigo,13)
 })
 for(const [r,w] of [[1.87,.09],[1.68,.038],[1.06,.049],[.95,.021]])m.loop(0,0,.164,r,w,gilt,12,48)
 for(let i=0;i<60;i++)m.at(Z(i*TAU/60),()=>{
  if(i%5)m.timber(0,1.537,.163,.032,.144,.082,cream,12)
  else{
   m.relief([[-.117,1.418,.22],[0,1.657,.22],[.117,1.418,.22],[0,1.122,.22]],.059,i%15?gilt:cream,i%15?12:-2)
   m.relief([[-.092,.466,.172],[0,.943,.172],[.097,.466,.172],[0,.207,.172]],.022,i%10?sea:honey,12)
  }
 })
}

export function hand(hour){
 const m=new Mesh(),w=hour?.161:.101,h=hour?1.13:1.55
 m.relief([[-w*.38,-.419],[w*.38,-.419],[w,.25],[0,h],[-w,.25]],.05,cream,12)
 m.relief([[0,h],[-w,h-.282],[0,h-.477],[w,h-.282]],.058,'ffebb5',-2)
 m.loop(0,-.413,.011,.147,.033,gilt,12,16)
 if(!hour)gem(m,0,0,.031,.173,gilt)
 return m
}

// Both the cap and the two corner lanterns have swept concave roofs,
// shrunk at each course in the manner of fish scales. Each rising seam
// follows that same curve right up to a forged finial.
export function onion(m,r,h,tint,material=8,lobes=12){
 const profile=[[0,.94],[.037,1.071],[.082,1.04],[.139,.871],[.284,.681],[.403,.607],[.544,.551],[.684,.408],[.764,.274],[.874,.13],[1,.041]]
 const rows=profile.map(([y,w])=>[h*y,r*w])
 m.loft(rows,2*lobes,dye(tint,.45),material,{courses:[.57,.57]})
 shingles(m,crown(profile.slice(1),r,h),tint,{tex:material,wrap:true,wide:r>3?.98:.6,high:r>3?.74:.46,lift:r>3?.12:.07,from:.05,to:.99,cut:.6,tip:.34,lost:0,seed:r})
 for(let i=0;i<lobes;i++)m.at(Y(i*TAU/lobes),()=>{
  m.tube(rows.map(([y,w])=>[0,y,w,r*.024]),i%3?sea:gilt,12,5)
 })
 m.loft([[0,r*.98],[.032*h,r*1.084],[.048*h,r*1.089]],lobes*2,walnut,6,{u:r*3})
 m.loft([[h*.84,r*.066],[h*.895,r*.186],[h*.928,r*.162],[h*.94,r*.095],[h*1.104,r*.026]],10,gilt,12)
 gem(m,0,h*.986,0,r*.112,cream)
}

function banner(m,x,h,z,w,long,tint){
 m.at(T(x,h,z),()=>{
  m.beam([-w*.71,0,0],[w*.71,0,0],.109,.079,gilt,12)
  const at=(i,t)=>[w*(i-.5),-long*t*(1-.38*abs(i-.5)),.09*cos(i*24)+.12*sin(7*t)+.21*t*t]
  for(let i=0;i<14;i++)for(let j=0;j<9;j++){
   const a=i/14,b=(i+1)/14,c=j/9,d=(j+1)/9
   const edge=i===0||i===13||j===8
   m.face(at(a,d),at(b,d),at(b,c),at(a,c),edge?gilt:tint,edge?12:15,.088,.32)
  }
  rose(m,0,-long*.322,.244,w*.343,cream,gilt,8)
  m.relief([[-.169,-long*.531,.132],[0,-long*.466,.132],[.169,-long*.531,.132],[0,-long*.781,.132]],.032,gilt,12)
 })
}

export function carillon(){
 const m=new Mesh()
 const rock=(rows,color=quarry,texture=4,scale=.365)=>m.loft(rows,20,color,texture,{power:.32,phase:PI/20,courses:[scale,scale]})
 for(const s of sides)m.at(T(s*4.75,0,0),()=>{
  // Broad plinths taper in steps into two great supporting piers.
  rock([[-.24,1.76,4.2],[.52,1.76,4.2],[.64,1.699,4.01],[1.23,1.64,3.98],[1.42,1.52,3.97],[5.87,1.47,3.93],[7.3,1.52,3.93]])
  for(const [y,w,d,b] of [[.513,1.779,4.225,.25],[1.227,1.686,4.101,.21],[3.341,1.553,4.02,.261],[7.128,1.597,4.002,.421]]){
   rock([[y,w-.024,d-.064],[y+.1*b,w,d],[y+.63*b,w,d],[y+b,w-.083,d-.1]],y<1?dark:chalk)
  }
  for(let i=0;i<4;i++)m.at(Y(i*PI/2),()=>{
   const [a,b]=i%2?[4.2,1.76]:[1.76,4.2]
   masonry(m,-a*.93,a*.93,-.2,.5,b-.02,.16,quarry,{high:.4,wide:.86,seed:s+i,back:false})
   masonry(m,-a*.8,a*.8,1.5,7,b-.26,.09,'c3b6a8',{high:.47,wide:.8,seed:s+i+4,back:false,keep:.26})
  })
  for(const v of sides){
   for(const u of sides)m.at(T(u*1.196,0,v*3.175),()=>{
    m.loft([[-.143,.514],[.54,.522],[.729,.437],[2.83,.352],[3.261,.32],[3.5,.524],[3.8,.476],[7.162,.593]],8,'cab9a1',4,{courses:[.419,.401]})
    for(const y of [.5,3.295,3.68,6.65])m.loft([[y,.49],[y+.139,.521],[y+.198,.49]],8,y>3?gilt:quarry,y>3?12:4)
   })
   m.at(Y(v<0?PI:0),()=>{
    banner(m,0,6.68,4.277,1.704,4.26,indigo)
    for(const u of sides)lamp(m,u*1.23,3.05,3.878,.92)
   })
   // Two engaged turrets step down from the central crown.
   m.at(T(.086*s,0,2.51*v),()=>{
    const r=1.48
    m.loft([[7.511,1.788],[7.933,1.751],[8.52,r],[11.52,r],[12.042,1.71]],12,'d4b68f',4,{courses:[.376,.397]})
    drum(m,()=>r*.985,8.6,11.3,'d4b68f',{high:.45,wide:.72,proud:.08,keep:.4,seed:s+v})
    for(let i=0;i<6;i++)m.at(Y(i*PI/3),()=>{
     casement(m,0,8.85,1.446,.399,1.146,'fort','ffc968')
     m.timber(.769,10,1.203,.163,2.691,.173,walnut)
    })
    for(const h of [8.44,11.44,11.846])m.loft([[h,1.52],[h+.147,1.705],[h+.238,1.68]],12,h>9?gilt:dark,h>9?12:4,{u:3})
    m.at(T(0,12.063,0),()=>onion(m,1.981,5.291,'85d5d2',8,8))
   })
  }
  for(const face of sides)m.at(Y(face*PI/2),()=>{
   for(const z of [-2.112,0,2.112]){
    casement(m,z,1.263,1.558,.493,.894,'fort','ffcd64')
    casement(m,z,4.11,1.557,.473,1.33,'fort','ffca64')
   }
  })
 })
 // A vaulted tunnel, ribbed soffit and the crossing's capstones.
 m.at(T(0,0,3.47),()=>span(m,8.26,7.429,3.36,3.643,3.048,6.94,quarry,4,.245))
 for(const z of [-3.34,-1.62,0,1.62,3.34]){
  arcade(m,3.179,3.584,3.076,z+.202,.406,.351,chalk,4,19,.25)
  for(const s of sides)m.timber(s*3.241,1.83,z,.317,3.692,.448,'c6b394',4)
 }
 for(const s of sides)m.at(Y(s===1?0:PI),()=>{
  arcade(m,3.069,3.615,3.053,3.773,.621,.471,chalk,4,19,.24)
  arcade(m,3.042,3.615,3.003,3.803,.128,.088,gilt,12,23,.25)
  rose(m,0,6.939,3.968,.494,indigo,cream,8)
  for(const u of sides){
   lamp(m,u*2.997,3.192,3.85,1.24)
   m.tube([[u*3.114,4.332,3.39,.077],[u*3.06,4.421,3.831,.082],[u*2.997,3.716,3.85,.042]],iron,13,6)
  }
 })
 for(const [y,w,d,h,c] of [[7.19,6.36,3.854,.224,dark],[7.414,6.581,4.082,.27,'cfb598'],[7.683,6.69,4.24,.146,gilt],[7.819,6.334,3.88,.15,chalk]]){
  rock([[y,w,d],[y+h,w,d]],c,c===gilt?12:4)
 }
 // Four curved oak knees carry the weigh-beam. Leave a patch of sky
 // behind the bell so its outline reads against the hill from the inn.
 for(const s of sides)for(const v of sides){
  hewn(m,[[3.2*s,7.8,1.36*v],[3.2*s,14.2,1.36*v]],.46,.46,walnut,{seed:v})
  m.tube([[s*3.301,10.691,v*1.38,.171],[s*3.132,11.21,v*1.386,.196],[s*2.954,11.817,v*1.376,.218],
   [s*2.524,12.64,v*1.39,.239],[s*2.23,12.97,v*1.39,.196],[s*1.26,13.69,v*1.39,.135]],oak,6,9)
  gem(m,s*2.856,12.02,v*1.602,.119,gilt)
 }
 for(const s of sides){
  hewn(m,[[s*3.399,7.9,0],[s*3.399,14.05,0]],.6,.84,walnut)
  hewn(m,[[-3.6,13.719,s*1.353],[3.6,13.719,s*1.353]],.48,.47,walnut)
  m.at(T(0,0,s*3.324),()=>{
   for(let i=-6;i<=6;i++)m.loft([[7.96,.122],[8.127,.074],[8.378,.097],[8.674,.071],[8.916,.132]].map(([y,r])=>[y,r,r,i*.529]),7,chalk,4)
   m.timber(0,8.993,0,7.1,.176,.283,walnut)
  })
 }
 // The clock chamber projects over the beam on a fan of corbels.
 rock([[13.87,3.4,2.811],[14.12,3.692,3.2],[14.48,3.992,3.528],[18.827,3.943,3.481],[19.11,4.183,3.901]],'ad6242',6,.44)
 for(const s of sides)m.at(Y(s<0?PI:0),()=>{
  m.at(T(0,16.635,3.591),()=>dial(m))
  for(const f of sides){
   for(const x of [2.41,3.72])hewn(m,[[f*x,14.4,3.5],[f*x,18.9,3.5]],.29,.36,walnut,{seed:x})
   hewn(m,[[f*2.5,18.6,3.56],[f*3.6,16.4,3.56]],.24,.28,oak)
   hewn(m,[[f*2.5,14.6,3.56],[f*3.6,16.2,3.56]],.24,.28,oak)
   flag(m,f*2.87,18.4,3.556,.712,3.617,sea)
  }
  for(const y of [14.3,18.73])hewn(m,[[-3.9,y,3.52],[3.9,y,3.52]],.36,.42,walnut)
 })
 for(const s of sides)m.at(Y(s*PI/2),()=>{
  for(const x of [-1.361,0,1.361])casement(m,x,15.292,3.955,.472,1.65,'fort','ffbb65')
 })
 m.at(T(0,19,0),()=>onion(m,5.56,7.618,'78d0bb'))
 // A bracketed wind vane with gold crescent.
 m.at(T(0,27.402,0),()=>{
  m.loop(0,.633,0,.626,.071,gilt,12,24)
  m.timber(0,.585,0,.088,1.823,.088,iron,13)
  m.relief([[-1.631,.574,.064],[1.124,.746,.064],[1.571,.99,.064],[1.361,.616,.064],[1.66,.25,.064],[1.006,.49,.064]],.139,gilt,12)
  gem(m,0,1.424,0,.141,'efaa3d')
 })
 return m
}
