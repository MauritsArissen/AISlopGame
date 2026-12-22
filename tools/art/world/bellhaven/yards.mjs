// The last objects a traveller sees before the gates tell what work
// happens in the houses beside them. Everything here has a site and a
// footprint in the same plan as the traders and doors.
import {Mesh,dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {arcade,rose,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from '../joinery.mjs'
import {emblem,gem} from '../../models/regalia.mjs'
const {cos,sin,abs}=Math

function butt(m){
 for(const s of sides){
  m.beam([s*.612,-.084,.275],[s*.222,1.763,-.036],.148,.133,walnut)
  m.beam([s*.49,-.072,-.668],[s*.369,1.336,-.097],.119,.136,oak)
 }
 m.timber(0,.333,-.033,1.21,.12,.128,oak)
 m.at(chain(T(0,1.351,.057),X(-.091)),()=>{
  m.at(X(PI/2),()=>{
   m.loft([[-.185,.662],[-.117,.759],[.105,.782],[.169,.711]],21,'d9a158',15,{u:7})
   for(const [i,r] of [.694,.541,.422,.296,.149,.072].entries()){
    const z=.167+i*.003
    m.loft([[z,r],[z+.002,r]],24,i%2?i===5?gilt:i===1?'203958':'a82929':'fff0cd',15,{power:.966})
   }
  })
  for(let i=0;i<32;i++)m.at(Z(TAU*i/32),()=>{
   m.tube([[-.036,.712,-.191,.019],[0,.781,-.123,.018],[.032,.767,.127,.016],[.045,.687,.173,.013]],'865535',6,4)
  })
  for(const [x,y,a] of [[.263,-.114,.119],[-.183,-.391,.027],[-.074,-.049,-.27]]){
   m.at(chain(T(x,y,.185),X(-.166),Y(a)),()=>{
    m.tube([[0,0,-.013,.018],[0,0,.616,.012]],oak,6,6)
    for(let i=0;i<3;i++)m.at(Z(TAU*i/3),()=>{
     m.face([0,0,.442],[0,.043,.517],[0,.059,.599],[0,0,.577],i?'863941':chalk,15)
    })
   })
  }
 })
}
function dummy(m){
 m.loft([[-.11,.48],[.091,.506],[.216,.462],[.247,.289],[.329,.148],[1.771,.116]],9,oak,6,{power:.7})
 // Straw tufts gathered under the sleeves, old jerkin and a pot lid.
 m.at(Z(-.04),()=>{
  m.loft([[.692,.207,.142],[.786,.246,.226],[1.218,.348,.246],[1.371,.296,.2],[1.443,.181,.178]],12,'993434',15,{power:.813})
  for(const s of sides){
   m.tube([[0,1.331,0,.121],[.314*s,1.293,0,.173],[.544*s,1.297,0,.111]],'873137',15,10)
   for(let i=0;i<9;i++){
    const a=TAU*i/9
    m.tube([[.489*s,1.287+.094*sin(a),.074*cos(a),.034],[s*(.621+.051*sin(4*i)),1.294+.156*sin(a),.107*cos(a),.011]],'deb664',15,4)
   }
  }
  for(const y of [.785,1.297])m.loft([[y,y*.222+.077,.243],[y+.073,y*.219+.083,.251]],10,walnut,6)
  m.loft([[1.421,.089],[1.517,.167],[1.716,.226],[1.846,.17]],12,'eac687',15)
  m.loft([[1.746,.29],[1.803,.282],[1.844,.218],[1.963,.161],[2.011,.052]],12,iron,13)
  m.loft([[1.786,.292],[1.816,.287]],12,steel,13)
  for(const s of sides)gem(m,s*.079,1.693,.192,.032,heart)
  m.tube([[-.091,1.607,.173,.018],[.021,1.554,.18,.018],[.131,1.578,.133,.018]],heart,6)
  for(const [r,w,c] of [[.221,.056,chalk],[.092,.036,gilt]])m.loop(0,1.086,.236,r,w,c,15,20)
 })
}
function kiln(m){
 m.loft([[-.118,1.248],[.219,1.361],[1.082,1.239],[1.463,1.145],[1.905,.987],[2.37,.66],[3.86,.41],[4.01,.587],[4.129,.596]],20,'c67853',4,{courses:[.61,.64]})
 for(const y of [.29,1.56,2.388,3.737]){
  const r=y<1?1.371:y<2?1.145:y<3?.69:.448
  m.loft([[y,r],[y+.057,r+.069],[y+.172,r+.06]],20,iron,13)
  for(let i=0;i<10;i++)m.at(Y(i*TAU/10),()=>gem(m,0,y+.116,r+.067,.052,honey))
 }
 m.at(T(0,0,1.42),()=>{
  arcade(m,.483,.718,.557,0,.697,.23,'8b6257',4,9)
  m.relief([[-.48,.126],[-.48,.684],[-.352,1.084],[0,1.262],[.379,1.101],[.49,.73],[.49,.126]],.14,'501c12',13)
  for(const s of sides)m.timber(s*.611,.411,-.217,.264,.739,.577,'834333',4)
  for(let i=-3;i<=3;i++){
   const x=i*.137
   m.relief([[x-.096,.124,.038],[x-.057,.456,.039],[x+.013,.48+.206*cos(i*7),.041],[x+.098,.159,.041]],.034,i%2?'f56a27':'ffae38',-2)
   m.tube([[x,.161,.085,.023],[x,1.233-.196*abs(i*.528),.091,.031]],iron,13,6)
  }
  m.light(0,.596,.276,4.35,1.594,'ff7638',.123)
 })
}
export function hide(m){
 // A flayed hide laced to a frame. The four corners pull away from
 // the centre, exposing the bark beams through the curved scallops.
 for(const s of sides){
  m.timber(.797*s,1,0,.112,2.166,.139,walnut)
  m.beam([s*.786,.052,-.488],[s*.797,1.6,0],.083,.112,oak)
 }
 for(const y of [.309,1.903])m.timber(0,y,-.014,1.825,.122,.106,oak)
 const outline=[[.094,.51],[.39,.721],[.622,.678],[.674,.497],[.361,.201],[.332,-.157],[.587,-.41],[.616,-.62],[.416,-.658],[.216,-.438],[.09,-.612]]
 const loop=[...outline,...outline.slice().reverse().map(([x,y])=>[-x,y])]
 for(const [i,[x,y]] of loop.entries()){
  const [u,v]=loop[(i+1)%loop.length]
  m.face([x,1.1+y,.074],[u,1.1+v,.074],[0,1.108,.014],null,dye('c7864e',1+.081*sin(i*7)),15,.3,1,[0,0,1])
  if(i%2===0)m.tube([[x,1.1+y,.073,.018],[abs(x)<.354?x:Math.sign(x)*.813,1.1+(abs(x)<.354?Math.sign(y)*.799:y),.008,.014]],linen,5,4)
 }
}

function skiff(m){
 // Clinker-built hull on two cradle frames. Each plank overlaps its
 // neighbour. Cover boards curl up and join at the stem and stern.
 const rim=(s,t,k)=>{
  const belly=1-abs(t)**2.122
  return [s*(.047+(.44+.438*k)*belly),.237+.631*k+.362*t**2+.13*t**4,t*2.569]
 }
 for(const s of sides){
  m.timber(0,.136,s*1.567,1.58,.257,.276,walnut)
  for(const u of sides)m.beam([u*.727,.144,s*1.567],[u*.514,.652,s*1.567],.162,.214,oak)
  for(let j=0;j<20;j++)for(let i=0;i<5;i++){
   const t=j/10-1,u=(j+1)/10-1,k=i/5,v=(i+1)/5
   m.face(rim(s,t,k),rim(s,u,k),rim(s,u,v),rim(s,t,v),dye(i===4?'2b6671':oak,1+.11*cos(i*3)),6,.27,.11,[s,.217,.3*t])
  }
  for(const i of [0,1,2,3,4,5])m.tube(Array.from({length:25},(_,j)=>[...rim(s,j/12-1,i/5),i===5?.063:.019]),i===5?honey:walnut,6,6)
 }
 for(let i=-6;i<=6;i++){
  const t=i/7,b=rim(1,t,0)
  m.timber(0,b[1],b[2],b[0]*2,.056,.391,oak)
  for(const s of sides)m.beam(rim(s,t,0),rim(s,t,1),.064,.081,walnut)
  if(i%4===0)m.timber(0,rim(1,t,.79)[1],b[2],rim(1,t,.79)[0]*2,.087,.373,oak)
 }
 for(const s of sides)m.at(chain(T(s*.33,.879,0),X(1.47),Z(.025)),()=>{
  m.loft([[-1.966,.062,.032],[-1.876,.129,.036],[-1.346,.121,.023],[-1.116,.046],[1.294,.037],[1.37,.091],[1.428,.034]],10,linen,6,{v:2})
 })
}
function skep(m){
 for(const s of sides)for(const v of sides)m.beam([s*.33,0,v*.311],[s*.276,.349,v*.277],.096,.117,walnut)
 m.timber(0,.353,0,1.08,.136,1.06,oak)
 for(let i=0;i<9;i++){
  const y=.412+i*.11,r=.523*Math.sqrt(1-(i/8.58)**2)
  m.loft([[y,r*.91],[y+.044,r],[y+.087,r*.991],[y+.113,r*.833]],16,dye('d29737',1+.094*sin(i*7)),15,{u:3})
 }
 m.loft([[1.334,.209],[1.407,.116],[1.417,.043]],10,ochre,15)
 m.relief([[-.121,.47,.541],[-.116,.6,.531],[0,.679,.53],[.112,.603,.53],[.13,.478,.539]],.074,heart)
}
const ochre='e1ad45'
function hay(m){
 for(const s of sides)m.at(chain(T(s*.473,.608,0),X(PI/2)),()=>{
  m.loft([[-.492,.516],[-.443,.572],[.429,.589],[.487,.531]],16,ochre,15,{power:.892,u:4})
  for(const k of sides)m.loft([[k*.332-.037,.588],[k*.332+.037,.58]],16,'8f5930',6,{u:5})
  for(let i=0;i<15;i++)m.at(Y(i*TAU/15),()=>{
   const drift=.086*cos(i*3)
   m.tube([[0,-.496,.572,.018],[.022,.33,.585,.027],[drift,.51,.61,.009]],'ffca6c',15,4)
  })
 })
}
function manger(m){
 for(const s of sides)for(const v of sides)m.beam([s*1.014,.016,v*.482],[s*1.011,1.271,-v*.526],.112,.131,walnut)
 for(const s of sides){
  m.timber(0,1.144,s*.467,2.567,.106,.133,walnut)
  m.timber(0,.623,s*.211,2.396,.134,.186,oak)
  for(let i=-6;i<=6;i++)m.beam([i*.18,.58,s*.163],[i*.18,1.248,s*.491],.057,.069,oak)
 }
 // Four felt hoof slippers tucked beneath the hay, with woolly cuffs.
 for(let i=0;i<4;i++)m.at(chain(T(-.484+.323*i,.041,.271+.085*sin(i*5)),Y(.881*cos(3.43*i))),()=>{
  const col=i%2?'41777a':'3e586c'
  m.loft([[-.026,.117,.161,0,.033],[.012,.151,.184,0,.033],[.077,.148,.181,0,.037],
   [.112,.137,.166,0,.03],[.138,.118,.123,0,-.021],[.205,.122,.125,0,-.036]],14,col,15)
  m.loft([[.164,.129,.135,0,-.036],[.181,.144,.151,0,-.036],[.214,.139,.148,0,-.036],[.22,.119,.125,0,-.036]],14,'ffe7b3',15)
  m.loft([[.219,.103,.119,0,-.036],[.223,.116,.122,0,-.036]],14,heart,15)
  m.loop(.005,.092,.21,.023,.009,gilt,13,9)
 })
 for(let i=0;i<48;i++){
  const x=(i/47-.5)*1.95
  m.tube([[x,.599,0,.09],[x,.93,.017,.19],[x+.11*sin(i*7),1.163+.19*cos(i*3),.275*sin(i*1.43),.071]],dye(ochre,.803+.287*sin(i)),15,5)
 }
}
function garden(m){
 m.loft([[-.12,1.467,.486],[.129,1.526,.573],[.222,1.547,.589]],16,'7b4941',5,{power:.238})
 for(const s of sides){
  m.timber(0,.147,s*.576,3.184,.294,.136,oak)
  m.timber(s*1.514,.146,0,.184,.307,1.178,walnut)
 }
 for(let j=0;j<2;j++)for(let i=0;i<9;i++){
  const x=.305*(i-4),z=j?.219:-.219
  for(let k=0;k<4;k++)m.card(x,.459,z,.534,.417,2.333*k+i,.387*k,1.14*i,16,j?'579147':'9faf41',.131)
  if(i%2===0)m.at(chain(T(x,.543,z),X(-.672),Z(.22*i)),()=>rose(m,0,0,0,.157,j?'b886df':'f5b873',gilt))
 }
}

const assets={butt,dummy,skiff,kiln,hay,manger,hive:skep,bed:garden,loom:hide}
export function courtyard(kind){
 if(!(kind in assets))return null
 const m=new Mesh()
 assets[kind](m)
 return m
}
