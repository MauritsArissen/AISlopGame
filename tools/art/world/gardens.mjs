// Street gardens. Hand-shaped blades for the close silhouette, broader
// strokes further into a plant and a little wind only at the tips.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {fabricPatch,slab,rose,sides,oak,walnut,heart,honey,gilt,steel,chalk,linen} from './joinery.mjs'
import {flag,lamp} from './structures.mjs'
import {gem} from '../models/regalia.mjs'
const {cos,sin}=Math
const teal='168388',wine='8c1f37',juniper='548641'
const cloth={rose:'b01837',arbor:'4b9693',silk:'228688',lion:'62358e',reed:'3566a6',fox:'9f401a'}
const flower={rose:'e34462',arbor:'88e8bd',silk:'fa5477',lion:'c9a6fd',reed:'e7dbb2',fox:'ecd269'}
export function gardenArt({kind,town}){
 const tint=cloth[town]||'416c98'
 const blossom=flower[town]||'e8c66b'
 const m=new Mesh()
 switch(kind){
  case 'parterre':garden(m);break
  case 'jasmine':branches(m,tint,blossom);break
  case 'palm':palm(m,tint);break
  case 'mosslamp':mycelium(m);break
  case 'bench':seat(m,tint,town);break
  case 'courtlight':standard(m,tint,false);break
  case 'pennon':standard(m,tint,true);break
  case 'hanging':garland(m,tint,town);break
  case 'planter':planter(m,tint,blossom);break
  default:throw Error('Missing garden design '+kind)
 }
 return m
}
function frond(m,r,y,col,w=.133){
 const n=6
 function point(j,s){
  const u=j/n
  const spread=w*sin(PI*u)**.73*(.88+.12*sin(12*u))*(1+.07*s)
  return [s*spread-.02*sin(5*u),y*u+.336*r*sin(PI*u)-Math.abs(s)*spread*.64,r*u]
 }
 for(let i=0;i<n;i++)for(const s of sides){
  m.face(point(i,s),point(i+1,s),point(i+1,0),point(i,0),dye(col,.863-.09*s+i*.043),15,.118,.145,null,.33*i/n)
 }
}
function garden(m){
 // A sandstone trough of espalier roses, with the old wall still
 // visible under the lower leaves.
 slab(m,0,-.116,0,4.677,.461,1.067,'b89e8c',4)
 slab(m,0,.273,0,4.819,.131,1.204,chalk,4)
 for(let i=-4;i<=4;i++)m.at(T(i*.488,0,.053*sin(i*7)),()=>{
  m.tube([[-.041,.371,.086,.057],[.059,.658,-.036,.049],[-.177,.954,.244,.017]],'5b6430',7,5)
  for(let j=0;j<4;j++)m.card(.188*cos(j*2.7),.731+.083*sin(i+j),.217*sin(j*2.1),1.179,.851,j*1.52+i,.19+.167*j,.067*cos(j*5),16,dye('629a31',.81+.16*sin(j*2+i)),.371)
  const red=i%3?'e92a56':'f88c88'
  for(const s of sides)m.at(chain(T(.091*cos(6*i),.902+.119*sin(i*7+s),.388*s),Y(s>0?0:PI),X(-.423)),()=>{
   rose(m,0,0,0,.182,red,honey)
   rose(m,.205,.157,.027,.117,i%2?chalk:wine,gilt)
  })
 })
}
function vessel(m,k,tint){
 m.at(S(k),()=>{
  m.loft([[-.087,.377],[.054,.459],[.174,.408],[.231,.483],[.494,.546],[.708,.491],[.813,.393],[.866,.442],[.944,.45],[.952,.391],[.854,.329]],14,tint,15,
   {u:1.946,shade:(c,j)=>j===1||j===6||j===8?gilt:dye(c,.817+j*.046)})
  for(let i=0;i<10;i++)m.at(Y(i*PI*.2),()=>{
   m.relief([[0,.263,.479],[.151,.489,.548],[0,.729,.492],[-.159,.477,.548]],.043,linen,15)
   m.relief([[0,.311,.511],[.089,.498,.562],[0,.636,.544],[-.076,.485,.558]],.029,wine,15)
  })
  m.loft([[.802,.296],[.901,.356]],12,'51342f',7)
 })
}
function planter(m,tint,flower){
 vessel(m,.764,tint)
 for(let i=0;i<11;i++)m.at(chain(Y(i*2.399),T(0,.676,0)),()=>{
  frond(m,.389+.18*cos(i),.292+.231*sin(i*2),i%2?'62994c':'7aa940')
  if(i<7){
   const h=.376+.111*sin(i*4)
   m.tube([[.066,0,0,.022],[-.062,h*.61,.211,.014],[.03,h,.379,.012]],juniper,15,4)
   m.at(chain(T(.03,h,.379),X(-.467)),()=>rose(m,0,0,0,.127,i%2?flower:chalk,honey))
  }
 })
}
function branches(m,tint,flower){
 vessel(m,.92,tint)
 for(let i=0;i<9;i++)m.at(Y(i*2.399),()=>{
  const h=1.177+.856*(i/9),r=.463-.288*i/9
  m.tube([[.119,.751,0,.057],[-.099,1.011,.086,.038],[.102,h-.041,.792*r,.023],[-.03,h,r,.018]],walnut,7,5)
  m.card(-.05,h-.151,r-.091,.781,.729,0,.391,.332*i,16,i%2?juniper:'7db047',.269)
  for(const s of sides)m.at(chain(T(s*.132,h-.096+.106*s,r+.143),X(-.347)),()=>rose(m,0,0,0,.102,i%3?flower:chalk,gilt))
 })
}
function palm(m,tint){
 const sand='bf804b',n=24
 m.loft([[-.08,.693],[.263,.756],[.35,.728],[.431,.793],[.574,.786],[.593,.673],[.551,.654]],10,sand,4,
  {smooth:false,shade:(c,j)=>j===1?tint:j===3?gilt:c})
 const p=(u,s)=>[.141*sin(u*5.9)+s,.017+4.562*u,.126*sin(4.643*u)]
 const rows=[]
 for(let i=0;i<=n;i++){
  const u=i/n,r=.21+.084*cos(5.747*u)+.123*Math.exp(-u*12)
  const [x,y,z]=p(u,0)
  rows.push([y,r,r*.89,x,z],[y+.149,r*.86,r*.811,x,z])
 }
 m.loft(rows,9,'a3603e',7,{u:1.32,v:4.71,smooth:false,shade:(c,j,i)=>dye(j%2?honey:c,.824+.18*sin(6.83*i))})
 m.at(T(...p(1,0)),()=>{
  for(let i=0;i<16;i++)m.at(chain(Y(i*2.399),Z(sin(i)*.138)),()=>{
   const r=i>10?1.441:2.141+.261*cos(7*i),h=i>10?1.21:.1-.924*sin(2*i)
   const color=dye(i%3?'548e36':'81b63b',.919+.121*sin(i*6.37))
   const pst=u=>[.105*sin(u*3.1),h*u+.878*sin(PI*u),r*u]
   m.tube(Array.from({length:9},(_,j)=>[...pst(j/8),.049-.047*j/8]),juniper,7,4)
   for(let j=1;j<10;j++)for(const s of sides){
    const u=j/10,k=sin(u*PI)*.21
    const a=pst(u),b=pst(u+.074)
    const p=[a[0]+s*(k+.093),a[1]-.343*.91,a[2]+.47]
    const q=[p[0]+.046*s,p[1]-.04,p[2]+.147]
    m.face(a,b,q,p,dye(color,.88+.119*s+.047*cos(j)),15,.22,.46,null,.82)
   }
  })
  for(let j=0;j<7;j++)m.at(Y(j*2.52),()=>{
   const y=-.209+.167*sin(j*2.11)
   m.loft([[y-.178,.036,.034,0,.263],[y,.134,.119,0,.324],[y+.163,.103,.118,0,.231],[y+.223,.042,.042,0,.139]],7,'b46817',14)
  })
 })
}
function mycelium(m){
 const leaf='5c9e8a'
 m.tube([[-.041,-.131,0,.391],[.214,.276,.119,.296],[.104,.666,-.052,.215],[-.164,1.466,.02,.128],[.127,2.447,.066,.148],
  [-.077,2.913,-.106,.227],[0,3.126,.04,.339]],'8f7547',7,8)
 for(let j=0;j<6;j++)m.at(Y(j*2.399),()=>{
  m.tube([[0,.796,.114,.092],[.038,.386,.261,.113],[.104,.087,.465,.092],[.159,-.08,.563,.024]],'9c804e',7,6)
  frond(m,.541,.519,leaf)
 })
 for(const [x,y,z,k] of [[0,2.984,0,1.11],[-.31,1.713,.123,.481],[.325,1.116,-.155,.337]])m.at(chain(T(x,y,z),Z(x*.444),S(k)),()=>{
  m.loft([[.017,.137],[.098,.524],[.18,.74],[.21,.837],[.256,.834],[.427,.732],[.65,.366],[.683,.079]],13,'256c92',15,
   {u:2.28,shade:(c,j)=>j===3?'9bedb5':j<3?teal:dye(c,.626+j*.091)})
  for(let j=0;j<10;j++)m.at(Y(j*PI*.2),()=>{
   m.tube([[0,.016,.144,.024],[.072,.081,.423,.031],[0,.18,.706,.016]],'6dd5b7',-2,5)
   const a=j%2?.14:.24
   m.loft([[.44,.061,.061,.07,.63],[.469,.089,.092,.07,.617],[.538,.038,.036,.07,.548]],7,'89b8de',15)
   if(!(j%2))m.tube([[0,.187,.624,.012],[0,-a,.609,.013],[0,-a-.104,.623,.072],[0,-a-.173,.631,.011]],'7de7a3',-2,6)
  })
  m.tube([[-.241,.214,.394,.013],[-.241,.117,.394,.013]],gilt,12,5)
  lamp(m,-.241,-.251,.394,.813)
 })
}

function seat(m,tint,town){
 const living=town==='arbor'||town==='fox'
 const velvet=town==='lion'||town==='silk'
 const stone=town==='rose'
 const wood=stone?'c9ae94':living?'914e37':walnut,tex=stone?4:6
 // A splayed foot meets the seat in a shallow saddle. The back is
 // raked and the outside arms terminate in carved garden tendrils.
 for(const s of sides){
  m.loft([[-.041,.133,.305,.933*s],[.064,.122,.293,.943*s],[.127,.081,.224,.929*s],
   [.271,.063,.151,.964*s],[.404,.143,.301,.973*s],[.451,.139,.321,.973*s]],8,wood,tex,{phase:PI/8,power:.34,smooth:false})
  m.tube([[s*1.173,.484,.133,.057],[s*1.147,.668,.211,.054],[s*1.189,.722,.137,.063],
   [s*1.221,.666,-.139,.043],[s*1.164,.711,-.243,.056],[s*1.142,1.023,-.316,.064]],wood,tex,7)
  m.tube([[s*.954,.39,-.159,.062],[s*.824,.711,-.226,.054],[s*.976,.947,-.307,.072]],wood,tex,6)
 }
 m.beam([-.958,.167,-.093],[.961,.167,-.093],.119,.078,wood,tex)
 slab(m,0,.409,0,2.597,.139,.692,wood,tex,.128)
 if(velvet)for(const s of sides){
  m.loft([[.528,.471,.208,s*.497],[.556,.481,.296,s*.497],[.632,.487,.293,s*.497],[.673,.389,.24,s*.477]],12,tint,15,
    {power:.51,shade:(c,j)=>j===1?dye(tint,1.22):c})
 }
 m.at(chain(T(0,.923,-.249),X(-.184)),()=>{
  m.relief([[-1.171,-.154],[-.273,-.083],[0,-.139],[.273,-.083],[1.16,-.149],[1.193,.067],[.75,.024],[.269,.107],[0,.191],[-.22,.11],[-.73,.024],[-1.177,.066]],.081,wood,tex)
  m.tube([[-1.18,.069,0,.031],[-.74,.023,0,.021],[0,.166,0,.039],[.741,.021,0,.022],[1.187,.071,0,.034]],stone||velvet?gilt:honey,12,6)
  rose(m,0,.031,.023,.163,tint,gilt,living?6:5)
 })
}
function standard(m,tint,pennon){
 const y=pennon?4.597:3.376
 m.loft([[-.097,.286],[.093,.273],[.143,.219],[.377,.212],[.723,.129],[.816,.163],[.841,.117],[y-.691,.066],[y-.571,.127],[y,.081],[y+.21,.133],[y+.442,.013]],10,pennon?walnut:'514251',pennon?6:13,
  {smooth:false,shade:(c,i)=>[1,5,8,10].includes(i)?gilt:c})
 for(const s of sides){
  m.tube([[0,.328,.169*s,.042],[0,.818,.171*s,.026],[0,1.029,.073*s,.016]],gilt,12,5)
  if(!pennon){
   m.tube([[.032*s,y-.81,0,.047],[.196*s,y-.44,0,.039],[.363*s,y-.288,0,.039],[.581*s,y-.206,0,.033],[.566*s,y-.331,0,.022]],gilt,12,6)
   lamp(m,s*.547,y-.773,0,.94)
   gem(m,s*.359,y-.293,.013,.067,tint)
  }
 }
 if(pennon){
  flag(m,0,y,.098,1.239,2.879,tint)
  m.at(Y(PI),()=>flag(m,0,y,.098,1.239,2.879,tint))
 }else{
  m.loop(0,y-.237,0,.236,.024,gilt,12,12,1.16)
  gem(m,0,y-.216,0,.139,tint,1.409)
 }
}

function garland(m,tint,town){
 const grove=town==='arbor',sun=town==='silk'||town==='lion'
 const color=grove?oak:sun?'cf9853':walnut
 for(const s of sides)m.at(T(s*4.948,0,0),()=>{
  m.loft([[-.15,.202],[.334,.203],[.599,.134],[.814,.144],[4.19,.084],[4.54,.136],[5.074,.146],[5.441,.092],[5.529,.041]],8,color,6,
    {shade:(c,j)=>j===2||j===5?gilt:c})
  m.tube([[0,3.669,0,.073],[-s*.199,4.283,-.039,.044],[-s*.569,4.859,.01,.057]],honey,6,6)
  for(const u of sides){
   m.tube([[0,4.424,0,.049],[0,4.643,u*.278,.038],[0,4.538,u*.491,.039]],gilt,12,6)
   lamp(m,0,4.163,.483*u,.827)
  }
  gem(m,0,5.549,0,.148,gilt,1.437)
 })
 const n=18
 const pt=(i,d=0)=>{
  const t=i/n,k=sin(PI*t)
  return [9.896*(t-.5),5.102-.989*k+d,(.074*sin(PI*t*4)+.213)*k]
 }
 for(let i=0;i<n;i++){
  const a=pt(i),b=pt(i+1),c=pt(i+.5,-.415-.092*cos(i*4))
  m.tube([[...a,.027],[...b,.029]],linen,15,5)
  if(i===4||i===13||grove&&!(i%3)){
   const d=pt(i+.5,-.061)
   m.tube([[...a,.016],[...d,.017],[...b,.016]],gilt,12,5)
   lamp(m,...pt(i+.5,-.396),.759)
  }else{
   const col=dye([tint,sun?'b63b47':gilt,tint,linen][i%4],1.064)
   const bottom=pt(i+.5,c[1]-pt(i+.5)[1]-.128)
   fabricPatch(m,[a,b,c],[0,0,.941],col)
   fabricPatch(m,[c,b,bottom],[.941,0,.942],gilt)
   fabricPatch(m,[a,c,bottom],[0,.941,.942],gilt)
  }
 }
}
