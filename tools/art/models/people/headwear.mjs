import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {localHead} from './finery.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {surface,fabric,metal,ink,hue,shade,lock,band,stud,cream,gold,ring,stoneCut,patch,leather,signed} from './sculpt.mjs'

const {cos,sin,abs,pow,max,min}=Math

function hood(m,a){
 const [cloth,deep,trim,light]=a.palette
 const shell=a.gear.head==='hood'?'6a4330':cloth
 const n=a.low?20:38
 const vertex=(u,t)=>{
  const angle=u*TAU,x=sin(angle),y=cos(angle),top=max(0,y)
  const k=Math.max(.006,cos(t*PI*.5)**.59)
  const width=.256+.026*sin(t*PI)+.032*t-.024*y
  const ridge=.042*max(0,cos(angle*3))**7*top**2
  const h=.25+.032*top-.018*top**8+.045*sin(PI*t)
  return [signed(x,.82)*width*k,.237+y*h*k+ridge*k+.044*t,
          .146+.08*y+.048*top**6-.55*t+.025*sin(3*angle+1.3)*sin(2*PI*t)]
 }
 surface(m,n,10,vertex,(u,t)=>shade(shell,.84+.099*cos(9*u*TAU)+.13*sin(PI*t)),fabric,{closed:true})
 const loop=t=>Array.from({length:n+1},(_,i)=>vertex(i/n,t))
 band(m,loop(0),.023,deep,fabric)
 band(m,loop(.006),.014,trim,metal)
 if(!a.low)band(m,loop(.065),.006,trim,metal)
 patch(m,[[0,.54,.265],[.048,.48,.245],[0,.417,.289],[-.048,.48,.245]],trim)
 stoneCut(m,0,.485,.286,.025,light,1.53)
 for(let s of [-1,1]){
  const spine=[[s*.223,.221,.109,.016],[s*.251,.128,.145,.041],[s*.248,.022,.17,.037],[s*.222,-.104,.198,.007]]
  lock(m,spine,deep,[s*.34,0,1],fabric)
  band(m,spine.map(([x,y,z])=>[x,y,z+.014]),.007,trim,metal)
 }
}

function garland(m,a){
 const [cloth,deep,trim,light]=a.palette
 for(let s of [-1,1]){
  const color='bb8856'
  band(m,[[s*.122,.359,.088,1.29],[s*.195,.426,.094,1.09],[s*.252,.479,.03,.87],[s*.316,.543,.019,.54],[s*.337,.662,-.056,.03]],.036,color,leather,9)
  band(m,[[s*.255,.481,.028,.91],[s*.256,.564,.033,.68],[s*.234,.626,.079,.04]],.026,'d4ab78',leather)
  band(m,[[s*.301,.536,.02,1],[s*.378,.545,-.015,.71],[s*.426,.613,-.007,.03]],.021,'d5ac71',leather)
  for(let i=0;i<4;i++){
   let x=s*(.103+.022*i),y=.359+.004*i,z=.205-.024*i
   lock(m,[[x,y,z,.014],[x+s*.031,y+.008,z+.008,.034],[x+s*.082,y+.028+i*.009,z+.004,.004]],i%2?'689044':'a7bf5c',[s*.26,.1,1],fabric)
  }
  band(m,[[s*.157,.398,.147],[s*.078,.36,.225],[0,.35,.245]],.009,trim)
 }
 patch(m,[[0,.404,.239],[.042,.351,.241],[0,.293,.236],[-.042,.351,.241]],gold)
 stoneCut(m,0,.351,.248,.021,light,1.69)
}

function hat(m,a){
 const [cloth,deep,trim,light,steel,cloth2]=a.palette
 if(a.job==='miller'){
  m.loft([[.304,.206,.224],[.351,.24,.247],[.408,.278,.268,.033],[.476,.244,.25,.06],[.531,.142,.19,.09],[.529,.01,.01,.1]],24,'f1dfb8',fabric,
   {warp:([x,y,z],t,j)=>[x*(1+.044*cos(9*t)),y+.014*sin(3*t)*j/6,z*(1+.064*cos(9*t))]})
  ring(m,[[.307,.223,.239],[.354,.245,.254],[.372,.241,.254]],'d5b78c',fabric)
  ring(m,[[.322,.233,.247],[.333,.237,.251]],cloth,fabric)
 }else if(a.job==='ferry'){
  m.loft([[.295,.229,.246],[.332,.243,.252],[.45,.258,.248,-.021],[.498,.201,.197,-.074],[.517,.083,.101,-.129]],16,'8b4732',fabric)
  ring(m,[[.292,.216,.241],[.321,.243,.254],[.366,.241,.259],[.377,.234,.245]],'b44f35',fabric)
  ring(m,[[.31,.238,.253],[.326,.245,.256]],'e29a5b',fabric)
 }else if(a.job==='vendor'){
  band(m,[[-.183,.288,.097],[-.166,.379,.159],[.02,.446,.14],[.175,.372,.113],[.196,.294,.078]],.021,'368283',fabric)
  for(let j=0;j<5;j++)m.at(chain(T(-.157,.389,.15),Y(-.33),Z(j*TAU/5)),()=>{
   lock(m,[[0,0,0,.013],[.008,.036,.013,.024],[.004,.058,.004,.01]],'fce3a2',[0,0,1],fabric)
  })
  stud(m,-.166,.391,.174,.02,'f79433')
 }else if(a.job==='smith'){
  ring(m,[[.308,.213,.222],[.354,.22,.236],[.378,.217,.227]],'4c2723',leather)
  for(let s of [-1,1])m.at(chain(T(.091*s,.358,.226),Y(s*.318)),()=>{
   m.loop(0,0,0,.066,.017,'a56938',metal,12)
   m.loop(0,0,.008,.056,.005,'ecac4e',metal,12)
   patch(m,Array.from({length:12},(_,i)=>[cos(TAU*i/12)*.059,sin(TAU*i/12)*.059,0]),'325065',ink)
   band(m,[[-.04,.008,.012],[-.024,.033,.012],[.002,.04,.012]],.005,'97cbd2',ink)
  })
  band(m,[[-.025,.365,.251],[.025,.365,.251]],.014,'74432b',metal)
 }else if(a.job==='scholar'){
  m.loft([[.379,.19,.193],[.416,.24,.23],[.478,.209,.191,.035],[.518,.15,.122,.037],[.526,.002,.001,.031]],16,cloth,fabric)
  ring(m,[[.379,.196,.209],[.398,.222,.227],[.41,.227,.221]],trim)
 }
}

function helm(m,a){
 const [cloth,deep,trim,light,steel]=a.palette
 m.loft([[.293,.218,.243],[.368,.23,.248],[.452,.187,.219],[.492,.142,.15],[.526,.025,.042]],20,steel,metal,
  {warp:([x,y,z],t,i)=>[x,y-i*.019*sin(t)**2,z]})
 ring(m,[[.286,.223,.246],[.306,.234,.256],[.34,.235,.255]],trim,metal)
 for(let s of [-1,1]){
  patch(m,[[s*.137,.311,.204],[s*.219,.326,.106],[s*.222,.179,.104],[s*.126,.048,.161],[s*.152,.183,.16]],steel,metal,.057)
  band(m,[[s*.137,.306,.205],[s*.153,.182,.164],[s*.126,.049,.162]],.009,trim)
  for(let j=0;j<3;j++){
   patch(m,[[s*.184,.324-.037*j,.077],[s*.297,.357-.027*j,.006],[s*(.316+.013*j),.572-.074*j,-.078],[s*.211,.402-.038*j,.051]],j%2?'f5ce75':trim,metal,.02)
  }
 }
 stoneCut(m,0,.342,.258,.037,light)
}
// Salt-stained silver, wave filigree and the drop of sea glass from
// the lost queen. The open band keeps the eyes and face unobstructed.
function diadem(m){
 const pearl='fcf0ca',silver='9ebfc4',teal='134967',glass='52fbfa'
 const edge=(t,h,r)=>[Math.sin(t)*(.221+r),h+.027*sin(t*2)**2+.02*cos(t),Math.cos(t)*(.251+r)]
 const loop=(h,r,c,w)=>band(m,Array.from({length:37},(_,i)=>edge(i*TAU/36,h,r)),w,c,metal)
 for(const [h,r,c,w] of [[.313,.003,silver,.027],[.319,.008,teal,.021],[.34,.009,pearl,.008],[.294,.014,gold,.009]])loop(h,r,c,w)
 for(let j=0;j<12;j++){
  const t=TAU*j/12,h=.415+.011*cos(2*t)+(j%3===0?.139:.039)
  const blade=[edge(t,.32,.022),edge(t-.24,.34,.013),edge(t-.112,.411,.029),edge(t,h,.071),edge(t+.112,.409,.028),edge(t+.24,.34,.013)]
  patch(m,blade,silver,metal,.018)
  band(m,blade.slice(1),.008,pearl)
  const p=edge(t,.382,.046)
  stud(m,...p,.021,j%2?teal:glass)
 }
 for(const s of [-1,1]){
  const scroll=[[0,.316,.272],[s*.06,.378,.262],[s*.139,.397,.223],[s*.201,.391,.163],[s*.252,.461,.059],[s*.233,.51,.003]]
  band(m,scroll,.016,gold)
  for(let j=0;j<2;j++){
   const k=j*.062
   patch(m,[[s*.187,.329-k,.131],[s*.263,.348-k,.093],[s*.306,.466-k,-.039],[s*.229,.393-k,.057]],pearl,metal,.015)
  }
  band(m,[[s*.218,.373,.105],[s*.197,.289,.115],[s*.201,.212,.111]],.007,silver)
  stoneCut(m,s*.204,.187,.111,.023,glass,1.77)
 }
 patch(m,[[0,.289,.282],[-.068,.392,.264],[0,.524,.291],[.068,.392,.264]],gold,metal,.023)
 stoneCut(m,0,.395,.298,.05,glass,1.86)
 stud(m,.019,.423,.327,.013,pearl)
}
export function headwear(m,a){
 if(a.set){
  if(a.hood)hood(m,a)
  return localHead(m,a)
 }
 if(a.turban)return localHead(m,{...a,set:'silken'})
 if(a.crown||a.gear.head==='regent'){diadem(m);return}
 if(a.gear.head==='visor'){helm(m,a);return}
 if(a.hood){hood(m,a);return}
 if(a.civil){hat(m,a);return}
 if(a.antlers){garland(m,a);return}
 const [cloth,deep,trim,light]=a.palette
 if(a.c===0){
  // A low swept coronet leaves the entire brow clear.
  for(let s of [-1,1]){
   const edge=[[0,.316,.242],[s*.092,.348,.225],[s*.172,.347,.167],[s*.216,.328,.078],[s*.222,.295,-.023]]
   band(m,edge,.017,trim,metal)
   for(let j=0;j<3;j++){
    const x=s*(.155+.024*j),y=.325-j*.021,z=.154-.028*j
    patch(m,[[x,y,z],[x+.075*s,y+.062,z-.014],[x+.116*s,y+.184-j*.029,z-.096],[x+.019*s,y+.071,z+.002]],j===1?'ffda82':trim,metal,.018)
   }
  }
  patch(m,[[0,.408,.242],[.049,.336,.238],[0,.278,.239],[-.049,.336,.238]],trim)
  stoneCut(m,0,.335,.257,.027,light,1.55)
 }else if(a.c===3){
  for(let i=0;i<2;i++){
   lock(m,[[.178,.243,.123,.012],[.221,.331,.089,.033],[.266+.03*i,.381+.058*i,.005,.024],[.292+i*.054,.424+.066*i,-.107,.001]],i?'61acae':cream,[0,0,1],fabric)
  }
  stud(m,.185,.262,.12,.02)
 }
}

