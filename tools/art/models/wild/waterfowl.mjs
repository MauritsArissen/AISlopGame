import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {hue,hair,shade,surface,lock,cream,leather,ink,stud,band,metal,gold,fabric} from '../people/sculpt.mjs'
import {projector,drape,pin} from '../../render/drape.mjs'
import {jewel} from '../people/insignia.mjs'
import {arc,steps,mix,sat,socket,Creature,trunk,tuft} from './sculpt.mjs'
const {cos,sin,abs,max}=Math

// A plump chest, long swan neck and a shovel bill. Follow the back and
// breast separately through the S bend from the stern to the bill nail.
const bill=t=>mix(1,14,sat((cos(t)-.049)*2.634))
const lines=[
 ['tail',.032,.878,-.82,.826,-.789,3],
 ['tail',.151,.856,-.642,.712,-.689,3],
 ['tail',.204,.848,-.537,.557,-.566,mix(3,0,.65)],
 ['rump',.271,.882,-.418,.393,-.436,0],
 ['rump',.319,.931,-.26,.312,-.258,0],
 ['belly',.371,.962,-.143,.269,-.149,0],
 ['belly',.39,.967,-.035,.25,-.011,0],
 ['belly',.374,.976,.075,.26,.123,0],
 ['belly',.342,.977,.174,.315,.269,0],
 ['breast',.292,.981,.225,.395,.402,mix(0,2,.076)],
 ['breast',.246,.994,.273,.523,.506,mix(0,2,.212)],
 ['breast',.204,1.022,.298,.714,.603,mix(0,2,.369)],
 ['breast',.172,1.051,.275,.887,.629,mix(0,2,.784)],
 ['neck',.144,1.106,.198,1.024,.542,2],
 ['neck',.129,1.183,.156,1.136,.447,mix(2,12,.442)],
 ['neck',.126,1.279,.127,1.211,.396,12],
 ['neck',.148,1.394,.137,1.266,.401,mix(12,1,.431)],
 ['hood',.184,1.542,.161,1.298,.469,mix(12,1,.869)],
 ['hood',.209,1.628,.271,1.301,.535,1],
 ['hood',.226,1.659,.395,1.312,.594,1],
 ['cheek',.194,1.581,.523,1.326,.619,1],
 ['cheek',.128,1.52,.592,1.334,.648,1],
 ['bill',.12,1.461,.636,1.338,.664,bill],
 ['bill',.108,1.432,.695,1.332,.712,bill],
 ['bill',.125,1.418,.792,1.314,.778,bill],
 ['bill',.155,1.407,.841,1.31,.831,bill],
 ['bill',.149,1.386,.89,1.311,.867,bill],
 ['nail',.081,1.366,.933,1.317,.925,bill]
]
function leg(a,rows,s){
 const c=a.c,j=s>0?6:4,ankle=s>0?24:23,x=s*.162
 a.joint(j,x,.485,-.014)
 a.joint(j+1,x,.228,-.127)
 a.joint(ankle,x,.063,-.004)
 let rim=socket(c,rows,4,7,s>0?1:12,3,rows[7][s>0?2:14],-1)
 const path=[
  [.289,.103,-.063,.127,-.38,.114],[.233,.083,-.075,.111,-.765,.039],
  [.224,.06,-.107,.077,.152,.013],[.216,.043,-.119,.057,.486,0],
  [.181,.043,-.094,.04,.867,0],[.103,.026,-.036,.031,1.12,0],
  [.066,.048,-.008,.052,1.61,0],[.044,.089,.057,.11,1.926,0],
  [.026,.145,.111,.169,2,0],[.012,.156,.118,.165,2,0],[.002,.137,.109,.137,2,0]
 ]
 for(const [k,[y,width,z,d,q,tilt]] of path.entries()){
  const ring=arc(k<7?12:24,(t,i)=>{
   const weight=q<0?mix(0,j,-q):q<1?mix(j,j+1,q):mix(j+1,ankle,q-1)
   const toe=k>=7?max(0,cos(t))*(.048*cos(6*t)-.018):0
   const spread=k>=7?.26*cos(t)-.154:0
   return c.vertex([x+sin(t)*width*(1+spread),y+s*sin(t)*tilt,z+cos(t)*d+toe],weight,.868+.07*cos(t)+toe*3)
  })
  c.join(rim,ring,k<3?'belly':'web')
  rim=ring
 }
 c.face(rim,'web')
 a.attach(ankle,m=>{
  for(let i=-1;i<=1;i++)lock(m,[[x,.046,.017,.013],[x+.059*i,.041,.093,.017],
   [x+.118*i,.024,.199-.026*abs(i),.014],[x+i*.135,.013,.284-.062*abs(i),.004]],'fcac3c',[0,1,0],leather)
 })
}

function wing(a,rows,s,regent){
 const c=a.c,j=s>0?9:8,k=j+2,i=s>0?5:9
 a.joint(j,s*.307,.768,.109);a.joint(k,s*.424,.73,-.281)
 let rim=socket(c,rows,5,8,i,2,rows[8][i+1],-s)
 const rings=[
  [.384,.814,-.013,.09,.124,-.348],[.422,.79,-.063,.139,.183,-.768],
  [.438,.722,-.178,.175,.277,0],[.466,.708,-.281,.145,.257,.368],
  [.48,.691,-.418,.092,.221,.803],[.478,.702,-.541,.03,.096,1]
 ]
 for(const [i,[x,y,z,ry,rz,q]] of rings.entries()){
  const ring=arc(12,t=>{
   const dx=i<3?.015*cos(t):.014*cos(t)
   const weight=q<0?mix(0,j,-q):mix(j,k,q)
   return c.vertex([s*(x+dx),y+sin(t)*ry-.016*cos(t),z+cos(t)*rz],weight,.904+.143*sin(t))
  })
  c.join(rim,ring,'wing')
  rim=ring
 }
 c.face(rim,'wing')
 // Coverts overlap the flight feathers where the wing folds. Broad
 // central vanes catch the sky, with the quills exposed on the primaries.
 for(let tier=0;tier<3;tier++){
  const count=tier?7:9
  a.attach(tier?j:k,m=>{
   for(let i=0;i<count;i++){
    const f=i/(count-1),root=.402+.024*tier
    const z=-.28+.223*tier-.124*f
    const y=.789+.013*tier-.194*f
    const x=root+.047*sin(f*PI)
    const length=[.631,.523,.442][tier]*(1-.361*f)
    const dy=(.114-.287*f)/(1+.271*tier)-.022*tier
    const w=(.072+.019*tier)*(.84+.19*sin(f*PI))
    const path=[[s*(x-.077),y,z,.025],[s*(x+.021),y+.052,z-length*.253,w],
     [s*(x+.046),y+.527*dy+.046,z-length*.621,w*.926],[s*(x+.041),y+dy,z-length*.914,w*.498],
     [s*(x+.029),y+dy+.019,z-length,.002]]
    const base=regent?['711e41','c94849','ecaa45'][tier]:['929ab1','e2d9be','fff1d2'][tier]
    const tip=hue(base,cream,.133*(i%3))
    lock(m,path,shade(tip,.971+.068*cos(16*f)),[s,0,.13],hair)
    if(!tier)band(m,path.slice(1).map(([x,y,z,r])=>[x+s*r*.522,y,z,r*9+.193]),.006,regent?gold:'dfdeb9',hair)
   }
  })
 }
}

// His Worship wears a bent brass coronet, seven drops of red sealing
// glass and a judicial ruff. Ordinary toll keepers get one ink-blue sash.
function robes(a,regent,{sculpture}){
 const m=a.m
 const contact=projector(sculpture,g=>['breast','neck','hood'].includes(g))
 const attach=(u,b)=>{
  const t=u*TAU
  return contact([0,1.065+.102*b-.084*cos(t),.371-.067*b],[sin(t),0,cos(t)])
 }
 for(const [low,high,tint,gilt] of [[-.147,.04,gold,true],[0,1,regent?'982332':'204276',false],[.96,1.14,gold,true]]){
  drape(m,32,gilt?4:8,(u,v)=>[attach(u,low+v*(high-low)),gilt?.015+.009*sin(v*PI):.012+.004*cos(15*u*TAU)],
   (u,v)=>shade(tint,gilt?.82+.24*sin(v*PI):.91+.151*cos(15*u*TAU)),gilt?metal:fabric,{closed:true})
 }
 pin(m,attach(0,.239),hit=>m.at(chain(T(...hit.offset(.027)),X(-.652)),()=>{
  band(m,[[0,.03,.004],[0,-.041,.005],[0,-.08,.003]],.018,gold)
  jewel(m,0,-.077,.019,.063,regent?'4dc9db':'ed4533',1.22)
  if(regent)for(let i=-3;i<=3;i++){
   const x=i*.042
   tuft(m,[[.492*x,.021,-.078,.017],[x,-.052,-.015,.046],
    [x*1.231,-.158+abs(i)*.028,-.031,.057],[x*1.25,-.192+abs(i)*.018,-.054,.003]],i%2?'f6cc92':cream)
  }
 }))
 if(regent)a.attach(1,m=>m.at(chain(T(0,1.595,.302),Z(.136)),()=>{
  const arc=(u,t)=>{
   const a=u*TAU,wave=.5+.5*cos(7*a),h=t*(.084+.139*wave*wave)
   const r=.155+h*.238-.024*sin(.71*t*PI)
   return [sin(a)*r,h,cos(a)*r]
  }
  surface(m,56,8,arc,(u,t)=>shade(gold,.824+.166*sin(14*PI*u)+.154*t),metal,{closed:true})
  band(m,steps(60,t=>arc(t,1)),.009,cream,metal,5)
  band(m,steps(36,t=>arc(t,0)),.019,gold)
  for(let i=0;i<7;i++)m.at(Y(i*TAU/7),()=>{
   jewel(m,0,.083,.148,.029,i%3?'e43247':'46def4',1.61)
   stud(m,0,.214,.19,.018,'fedd73')
  })
 }))
}
export function waterfowl(kind){
 const a=new Creature(kind),regent=kind==='reeve'
 const coat=regent?'f8e6c6':'eeeadd',shadeCoat=regent?'b48a63':'8b92a2'
 a.joint(0,0,.616,0)
 a.joint(1,0,1.436,.326)
 a.joint(2,0,.832,.401)
 a.joint(3,0,.723,-.467)
 a.joint(12,0,1.164,.286)
 a.joint(14,0,1.382,.598)
 const rows=trunk(a.c,lines,16,[[4,7,1,3],[4,7,12,3],[5,8,5,2],[5,8,9,2]])
 for(const s of [-1,1]){
  leg(a,rows,s)
  wing(a,rows,s,regent)
 }
 a.attach(3,m=>{
  for(let j=-3;j<=3;j++){
   const x=j*.052,k=abs(j)*.017
   lock(m,[[x*.729,.761,-.45,.039],[x,.786,-.587,.061],[x*1.28,.813-k,-.742,.074],
    [x*1.611,.879-k,-.863+k,.046],[x*1.667,.937-k,-.943+k,.002]],
    j%2?coat:hue(coat,shadeCoat,.32),[0,1,0],hair)
  }
 })
 a.eyes([.198,1.505,.53,.056,.944,.51],regent?'76dbda':'efa545',false,m=>{
  lock(m,[[-.073,.013,-.024,.003],[-.016,.046,.006,.019],[.058,.061,.001,.031],[.156,.098,-.062,.003]],
   regent?'814126':'434158',[0,.36,1],hair)
  for(let i=0;i<2;i++)tuft(m,[[.028,-.044,-.021,.014],[.099,-.034-i*.057,-.009,.041],[.182,-.049-i*.076,-.073,.003]],coat)
 })
 a.attach(1,m=>{
  for(const s of [-1,1]){
   band(m,[[s*.064,1.435,.664,.24],[s*.066,1.417,.705,1.11],[s*.061,1.402,.742,.23]],.011,'97392b',ink)
   band(m,[[s*.113,1.374,.621,.293],[s*.11,1.372,.687],[s*.126,1.359,.789],
    [s*.145,1.354,.858],[s*.085,1.337,.925],[0,1.337,.934,.861]],.006,'883032',ink)
   if(regent){
    for(let i=0;i<2;i++)lock(m,[[s*.136,1.494,.312,.032],[s*.188,1.469,.262,.064],
     [s*.237,1.416-i*.052,.212,.074],[s*.215,1.343-i*.054,.18,.067],[s*.181,1.361-i*.049,.226,.007]],cream,[s,.18,.26],hair)
   }
  }
  if(!regent)for(let j=-1;j<=1;j++){
   const x=j*.06
   lock(m,[[x,1.546,.409,.023],[x,1.655,.364,.072],[x*1.217,1.688-j*.017,.237,.062],
    [x*1.516,1.676-j*.024,.151,.041],[x*1.663,1.683-j*.029,.099,.003]],j?coat:shadeCoat,[0,.77,.546],hair)
  }
 })
 a.soft=(x,y,z)=>.167*sat((y-.062)*6)
 const result=a.finish((group,{pos:[x,y,z],normal:[nx,ny,nz],light})=>{
  const ripple=cos(y*53+cos(z*24-x*33)*1.54)
  if(group==='web')return [shade('d05724',light+.19),leather]
  if(group==='nail')return [shade('b54a22',light+.16),leather]
  if(group==='bill')return [shade(hue('b33827','f79524',sat(ny+.59)),light+.13),leather]
  const dark=sat(.243-.361*ny+.156*abs(nx))
  const c=group==='wing'&&regent?'7d2939':hue(coat,shadeCoat,dark)
  return [shade(c,light+.048+.053*ripple),hair]
 })
 robes(a,regent,result)
 return result
}
