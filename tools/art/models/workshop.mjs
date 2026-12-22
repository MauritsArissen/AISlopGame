// Held workpieces use the same local +Y reach as the wrist solver. The
// working face is -Z on flat pieces and pans. Build rolled and sharpened
// edges as surfaces, so even tools seen end-on have a distinct profile.
import {Mesh} from '../render/mesh.mjs'
import {T,X,Y,Z,chain,TAU,PI} from '../render/math.mjs'
import {gilt,edge,iron,leather,gem} from './regalia.mjs'
const {cos,sin}=Math
const black='342639',steel='62748c',bright='c6dce7',bronze='ab612f',wax='eab974',turf='1d9185',stain='994f34'
function grip(m,y,r=.027,color=stain){
 m.loft([[-.109,r*.3],[-.103,r*1.04],[-.081,r*1.12],[-.059,r],[.068,r*.9],[y,r*.812]],10,color,-14)
 for(const h of [-.082,.071])m.loft([[h-.008,r*1.064],[h-.005,r*1.136],[h+.008,r*1.128],[h+.011,r]],10,gilt,-12)
 // A single spiral wrap, leaving the grain visible between turns.
 m.tube(Array.from({length:42},(_,i)=>{
  let t=i*.71,rim=r*(1-i*.0021)
  return [sin(t)*rim,-.07+.00326*i,cos(t)*rim,.0025]
 }),leather,-14,5)
}
function ferrule(m,y,r,metal=bronze){
 m.loft([[y-.027,r*.78],[y-.021,r],[y+.021,r],[y+.028,r*.79]],10,metal,-12)
 m.loft([[y-.016,r*1.01],[y-.009,r*1.01]],10,edge,-12)
}
function axe(m){
 grip(m,.338,.041)
 m.tube([[0,.214,.002,.034],[0,.441,-.017,.041],[0,.694,-.005,.034],[0,.889,.008,.047],[0,.982,.009,.038]],'b26e41',-14,10,.913)
 for(const y of [.331,.707,.775,.961])ferrule(m,y,.048)
 m.at(chain(T(0,.873,0),Y(-PI*.5)),()=>{
  m.loft([[-.076,.042,.063],[-.054,.078,.073],[.057,.073,.073],[.09,.043,.058]],10,bronze,-12,{power:.56})
  const beard=[[.019,-.046],[.088,-.058],[.136,-.134],[.148,-.197],[.206,-.152],[.263,-.028],[.257,.118],[.165,.078],[.018,.068]]
  for(const s of [-1,1]){
   const pt=([x,y])=>[x,y,s*Math.max(.002,.059-x*.211)]
   const c=beard.map(pt)
   for(let i=1;i<c.length-1;i++)m.face(c[1],c[i+1],c[(i+2)%c.length],null,steel,-12)
   for(let i=3;i<6;i++)m.face(c[i],c[i+1],pt([beard[i+1][0]-.028,beard[i+1][1]*.865]),pt([beard[i][0]-.028,beard[i][1]*.865]),bright,-12)
   m.tube([[.023,.047,s*.057,.011],[.14,.043,s*.033,.009],[.199,.071,s*.018,.006]],gilt,-12,6)
   gem(m,0,0,s*.074,.034,turf)
   for(let i=0;i<beard.length;i++)m.face(c[i],c[(i+1)%c.length],c[(i+1)%c.length].slice(0,2).concat(0),c[i].slice(0,2).concat(0),steel,-12)
  }
  m.tube([[-.139,0,0,.043],[-.114,0,0,.044],[-.064,0,0,.036],[0,0,0,.057]],iron,-12,8)
 })
}
function hammer(m){
 grip(m,.352,.034)
 ferrule(m,.217,.037)
 m.at(chain(T(0,.31,0),X(PI*.5)),()=>{
  m.loft([[-.154,.013,.067],[-.116,.031,.065],[-.057,.065,.067],[.052,.065,.067],[.076,.054,.062],[.094,.073,.079],[.131,.072,.077],[.139,.059,.069]],12,steel,-12,{power:.486})
  m.loft([[.129,.072,.077],[.14,.063,.071]],12,bright,-12,{power:.486})
  m.loft([[-.042,.072,.071],[-.026,.079,.077],[.037,.079,.077],[.047,.07,.07]],12,bronze,-12,{power:.554})
  for(const s of [-1,1])gem(m,.075*s,.003,0,.034,gilt)
 })
}
function tongs(m){
 for(const s of [-1,1])m.tube([[s*.04,-.146,0,.011],[s*.017,-.089,0,.013],[s*.01,0,0,.015],[-s*.008,.171,0,.018],[-s*.068,.257,0,.016],[-s*.062,.347,0,.01]],black,-12,7)
 m.timber(0,.317,0,.124,.145,.05,'ed4816',-12,.33)
 m.timber(0,.353,0,.115,.084,.053,'ffbe35',-12,.26)
 gem(m,0,.159,-.012,.024,gilt)
}
function brush(m){
 grip(m,.189)
 ferrule(m,.152,.036)
 for(let i=-3;i<=3;i++){
  const h=.283-.005*Math.abs(i)
  m.tube([[i*.006,.168,0,.013],[i*.011,.202,0,.018],[i*.016,h-.038,-.006,.015],[i*.017,h,.005,.006]],i%2?'f6cc92':'b48855',-14,6)
 }
}
function spade(m){
 grip(m,.184)
 const rows=[[.112,.014,.026],[.163,.031,.022],[.208,.075,.009],[.291,.071,.011],[.367,.001,0]]
 for(const s of [-1,1])for(let i=0;i<rows.length-1;i++){
  const [a,r,h]=rows[i],[b,t,z]=rows[i+1]
  m.face([0,a,h],[r*s,a,0],[t*s,b,0],[0,b,z],s<0?iron:steel,-12)
  m.tube([[r*s,a,0,.005],[t*s,b,0,.003]],bright,-12,6)
 }
 ferrule(m,.141,.029)
}
function glass(m,s){
 const low=s?.05:-.086,high=s?.27:.16
 m.loft([[low-.028,.037],[low-.014,.066],[low+.027,.085],[low+.068,.081],[high-.08,.043],[high-.035,.027],[high-.016,.041],[high,.04]],14,s?'a175c5':'3caea7',-12,{shade:(c,j)=>j===2?(s?'d494fc':'6af4c5'):c})
 for(const y of [low-.011,high-.012])m.loft([[y-.01,y<high-.016?.07:.044],[y+.007,y<high-.016?.072:.044]],12,gilt,-12)
 m.loft([[high-.002,.029],[high+.002,.029]],12,black,-12)
 for(let i=0;i<4;i++)m.at(Y(i*PI*.5),()=>m.tube([[0,low-.014,.069,.006],[0,low+.031,.09,.007],[0,low+.065,.086,.005],[0,high-.069,.041,.002]],s?gilt:edge,-12))
 if(s)grip(m,.046,.026)
 else m.tube([[.031,.109,0,.012],[.107,.11,0,.013],[.126,.067,0,.011],[.106,.02,0,.012],[.072,.015,0,.011]],bronze,-12)
}
function pan(m){
 grip(m,.233,.026,black)
 m.at(chain(T(0,.388,0),X(-PI*.5)),()=>{
  m.loft([[-.018,.115],[-.006,.158],[.029,.176],[.065,.194],[.071,.201]],18,'513648',-12,{cap:false})
  m.loft([[.074,.196],[.061,.188],[.01,.131]],18,steel,-12)
  m.at(chain(T(0,.07,0),X(PI*.5)),()=>m.loop(0,0,0,.196,.007,gilt,-12,24))
  m.tube([[-.043,.044,.175,.011],[-.062,.04,.233,.014],[0,.039,.266,.013],[.062,.04,.233,.014],[.043,.044,.175,.011]],bronze,-12,9)
 })
}
function turner(m){
 grip(m,.195)
 m.loft([[.129,.016,.018],[.19,.024,.021],[.214,.062,.015],[.296,.072,.011],[.343,.068,.005]],14,wax,-14,{power:.602})
 for(const s of [-1,0,1])m.tube([[s*.027,.225,-.015,.004],[s*.027,.319,-.009,.006]],leather,-14,6)
}
function carving(m,file=false){
 grip(m,.119,.024)
 ferrule(m,.083,.031)
 if(file){
  m.loft([[.09,.027,.014],[.167,.032,.014],[.306,.022,.011],[.327,.016,.009]],10,steel,-12,{power:.39})
  for(let i=0;i<13;i++)m.tube([[-.023,.107+.015*i,-.013,.002],[.021,.091+.015*i,-.013,.002]],bright,-12,5)
 }else{
  m.loft([[.102,.021,.011],[.163,.044,.014,0,.009],[.223,.022,.011,-.019,.008],[.266,.001,.001,-.034,0]],8,iron,-12)
  m.tube([[.017,.11,0,.004],[.045,.165,.009,.006],[.003,.223,.008,.004],[-.034,.265,0,.002]],bright,-12)
 }
}
function stick(m){
 m.loft([[-.127,.023,.023],[-.073,.04,.031],[.007,.03,.021],[.129,.042,.034],[.298,.051,.041],[.382,.042,.043],[.434,.016,.023]],8,'71412a',-14,{power:.681})
 m.loft([[.117,.04,.034],[.186,.042,.039],[.319,.043,.044],[.435,.016,.025]],8,wax,-14,{power:.598,warp:([x,y,z],a)=>[x,y-.025*sin(a),z]})
 for(const s of [-1,1])m.tube([[s*.029,.136,-.024,.006],[s*.036,.233,-.03,.005],[s*.027,.354,-.032,.003]],bronze,-14)
}
function dop(m){
 grip(m,.135,.033)
 ferrule(m,.127,.039)
 m.loft([[.119,.022],[.147,.056],[.167,.049],[.189,.028]],9,'57f7ff',-12,{smooth:false,shade:(c,j,i)=>i%3===0?'2dbbdb':j===1?'7ffff9':c})
}
function hoop(m){
 grip(m,.108,.022)
 m.at(chain(T(0,.224,0),X(-PI*.5)),()=>{
  m.at(X(PI*.5),()=>{
   m.loop(0,0,0,.132,.013,bronze,-14,24)
   m.loop(0,0,-.009,.128,.004,gilt,-12,24)
  })
  m.loft([[-.005,.129],[.003,.129]],24,'913347',-14)
  for(let i=0;i<7;i++)m.at(Y(i*TAU/7),()=>{
   m.tube([[0,.008,0,.004],[-.021,.009,.058,.007],[0,.008,.099,.009],[.019,.01,.067,.006],[0,.01,0,.005]],i%2?edge:'f39381',-14,6)
  })
 })
}
function hide(m){
 m.loft([[-.095,.035,.021],[-.038,.052,.025],[.078,.058,.022],[.128,.128,.019],[.204,.141,.02],[.292,.124,.019],[.363,.045,.018]],12,'a3552a',-14,{power:.649,warp:([x,y,z])=>[x,y,z+1.88*x*x]})
 for(const s of [-1,1])for(let i=0;i<6;i++)m.tube([[s*.097,.139+.024*i,-.002,.004],[s*.086,.15+.024*i,-.004,.003]],edge,-14,5)
}
function awl(m){
 grip(m,.094,.033,leather)
 m.loft([[.069,.016],[.132,.007],[.195,.001]],8,bright,-12)
 ferrule(m,.089,.023)
}
function needle(m){
 m.loft([[-.067,.006],[.101,.006],[.203,.001]],7,bright,-12)
 m.at(T(0,.11,0),()=>m.loop(0,0,0,.009,.003,gilt,-12,12,1.71))
 m.loft([[-.041,.014],[.05,.014]],8,'a14a55',-14)
}
export function workshop(){
 const tools={}
 for(const [key,shape] of Object.entries({axe,hammer,tongs,brush,spade,cruet:m=>glass(m,true),alembic:m=>glass(m,false),pan,turner,knife:carving,stick,file:m=>carving(m,true),dop,hoop,hide,awl,needle})){
  const m=new Mesh()
  shape(m)
  tools[key]=m
 }
 return tools
}
