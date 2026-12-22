// Bellhaven houses have signs visible both from the approach and along
// the street. The cast-metal motifs also appear inside the schools.
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {rose,sides,oak,walnut,heart,honey,gilt,iron,steel,chalk,linen} from '../joinery.mjs'
import {lamp,flag} from '../structures.mjs'
import {gem} from '../../models/regalia.mjs'
const {cos,sin,abs}=Math
const paint={
 cup:['gable','ffdf92','743e2c','963429','ffb533','ffd49e'],
 sound:['harbour','a2d4d9','355067','0b7780','c7fffc','57c6cd'],
 hours:['dome','cec0e4','57416f','362973','98dfff','6ebde6'],
 watch:['fort','e4c891','60362b','8e2536','ffc971','923249'],
 fletchers:['straw','d5d4a3','503a2e','224e49','ffad57','f6b95d'],
 lodge:['gable','ebbb7b','6d463c','9c3d25','ffbc3d','ba3b42'],
 needle:['gable','ffdcde','633848','942a56','ffb76d','a586c6'],
 facet:['fort','e5c4aa','43365c','006465','7dffd3','55bc9c'],
 key:['gable','af94a4','3f2a40','4a2258','eb8741','7764b2'],
 elm:['gable','eccb92','8a4c29','2d6375','ffba3a','79bfc2'],
 boat:['harbour','bdd3cc','536069','773447','ffc862','80a9e3'],
 kiln:['fort','9a5855','432e32','9b271a','ff7230','953022'],
 copper:['fort','ca9772','653c33','174b5c','ff9941','71a4c0'],
 print:['gable','f5ddb1','3c3946','1e497a','f7e592','9b4753'],
 hide:['gable','dc9d6d','67392c','773127','ffa23b','e9c78e'],
 briar:['bower','e9d8a6','4f6744','267951','a3ff9c','88dab7'],
 wort:['bower','d5d99e','5b402c','386639','ffd869','cf7061'],
 apiary:['straw','ffedb9','764a32','ac5c2c','ffcf72','ffa94e'],
 flour:['gable','efd2a7','82502b','396590','ffd04c','f8c188'],
 saddle:['gable','dd9c63','6b3223','365947','f3bf55','f7c37a']
}
export function livery(room,base){
 if(!room.plot)return base
 const [style,plaster,post,cloth,light,tile]=paint[room.plot]
 return {style,plaster,post,cloth,light,tile,pitch:room.pitch}
}

// Symbols are raised on a shaped backing, with cut-through handles,
// a bowstring and individual feathers. No lettering is baked into the mesh.
export function mark(m,id,glaze='ffe3a2',shade='994733'){
 const line=(path,tint=glaze,s=.062)=>m.tube(path.map(([x,y,r=s])=>[x,y,.047,r]),tint,12,6)
 const plate=(points,c=glaze,z=.039)=>m.relief(points.map(([x,y])=>[x,y,z]),.048,c,12)
 const loop=(x,y,r,w=.041,k=1)=>m.loop(x,y,.067,r,w,glaze,12,20,k)
 if(id==='cup'){
  line([[.29,.19],[.548,.229],[.64,.107],[.579,-.073],[.289,-.254]],glaze,.079)
  plate([[-.386,-.441],[.383,-.441],[.337,.319],[-.34,.319]])
  for(const x of [-.26,0,.26])gem(m,x,.34,.044,.16,'fff5ca')
  for(const y of [-.31,.127])m.timber(0,y,.083,.696,.08,.063,shade,12)
 }else if(id==='hours'){
  loop(0,0,.42,.033)
  m.at(Z(.668),()=>loop(0,0,.609,.043,.362))
  gem(m,0,0,.155,.188,'91dafa')
  gem(m,-.341,.49,.11,.096,glaze)
 }else if(id==='watch'){
  for(let i=0;i<10;i++)m.at(Z(TAU*i/10),()=>plate([[-.073,.33],[0,.614],[.073,.33]]))
  loop(0,0,.28)
  plate([[0,-.284],[.197,-.074],[.231,.151],[0,.213],[-.231,.151],[-.197,-.074]])
 }else if(id==='key'){
  m.at(Z(-.733),()=>{
   loop(0,.271,.239,.069)
   line([[0,.067],[0,-.62]],glaze,.076)
   for(const y of [-.357,-.51])line([[0,y],[.202,y]],glaze,.06)
  })
 }else if(id==='sound'||id==='boat'){
  for(let i=0;i<3;i++)m.at(T((i-1)*.321,-.219,0),()=>line([[-.179,-.07],[0,.059],[.173,-.062]],glaze,.051))
  plate([[-.528,.04],[.524,.04],[.36,-.112],[-.311,-.112]])
  plate([[-.297,.113],[.017,.583],[.021,.096]])
  plate([[.084,.133],[.094,.496],[.321,.114]])
 }else if(id==='fletchers'){
  line([[-.539,-.269],[-.386,.022],[-.32,.219],[0,.295],[.316,.221],[.39,.062],[.543,-.263]])
  line([[-.563,-.269],[0,-.411],[.547,-.259]],glaze,.022)
  line([[0,-.51],[0,.437]],glaze,.043)
  plate([[-.148,.347],[0,.598],[.151,.334]])
 }else if(id==='briar'||id==='wort'){
  for(let j=0;j<3;j++)m.at(Z((j-1)*1.13),()=>plate([[0,-.092],[-.163,.184],[-.131,.418],[0,.565],[.161,.284],[.119,.041]]))
  line([[0,0],[.043,-.283],[-.146,-.52]])
  gem(m,0,.017,.106,.108,shade)
 }else if(id==='kiln'||id==='copper'){
  plate([[-.236,-.386],[.279,-.386],[.087,-.187],[.192,-.043],[.551,.123],[-.579,.123],[-.364,-.026],[-.093,-.061],[-.041,-.183]])
  line([[-.336,.561],[.019,.303]],glaze,.048)
  line([[-.087,.217],[.137,.472]],glaze,.124)
 }else if(id==='needle'||id==='hide'){
  for(const s of sides){
   loop(s*.221,-.231,.164,.052)
   plate([[s*.151,-.16],[-s*.089,-.018],[-s*.43,.544],[-s*.017,.211]])
  }
  gem(m,0,.026,.133,.085,shade)
 }else if(id==='saddle'){
  line([[-.308,.45],[-.403,.022],[-.36,-.233],[-.164,-.397],[.065,-.411],[.323,-.268],[.407,.031],[.321,.438]],glaze,.093)
  for(const s of sides)line([[s*.232,.436],[s*.448,.418]],glaze,.084)
 }else if(id==='print'){
  for(const s of sides)plate([[.031*s,.266],[.27*s,.377],[.517*s,.317],[.495*s,-.34],[.263*s,-.301],[.027*s,-.364]])
 }else if(id==='flour'){
  line([[0,-.551],[0,.431]],glaze,.038)
  for(const s of sides)for(let i=0;i<3;i++)m.at(chain(T(s*.112,.224*i-.13,0),Z(s*.527)),()=>gem(m,0,0,.078,.099,glaze,1.63))
 }else if(id==='elm'){
  loop(0,0,.403,.078)
  for(let j=0;j<6;j++)m.at(Z(PI*j/3),()=>line([[0,0],[0,.4]],glaze,.047))
 }else if(id==='facet'){
  plate([[0,-.531],[.522,.154],[.273,.379],[-.273,.379],[-.522,.154]])
  for(const s of sides)line([[s*.421,.134],[s*.168,.12],[0,-.426]],shade,.039)
 }else rose(m,0,0,.056,.491,glaze,shade,6)
}

function pubSign(m,id,x,h,p){
 m.at(T(x,h,0),()=>{
  m.tube([[0,-.645,0,.095],[0,-.372,.336,.073],[0,-.17,.557,.067],[0,-.046,.859,.064],[0,0,1.58,.074],[0,.048,1.75,.043]],iron,13,7)
  m.tube([[0,.032,0,.094],[0,.032,1.566,.076]],p.post,6,6)
  m.at(Y(PI*.5),()=>{
   m.loop(-.492,-.138,.069,.17,.029,gilt,12,14)
   for(const u of [.734,1.217])m.tube([[-u,.021,0,.023],[-u,-.429,0,.022]],iron,13,5)
  })
  for(const s of sides)m.at(chain(T(s*.041,-.841,.982),Y(s*PI/2)),()=>{
   const border=[[-.513,-.281],[-.594,.106],[-.369,.452],[0,.541],[.392,.437],[.612,.078],[.513,-.291],[0,-.656]]
   m.relief(border,.089,gilt,12)
   m.relief(border.map(([x,y])=>[x*.913,y*.912,.029]),.041,p.cloth,15)
   m.at(chain(T(0,-.026,.061),S(.72)),()=>mark(m,id,'ffeca7',p.cloth))
  })
 })
}


// Slung canvas between two projecting braces. The cut lower edge and
// stripes follow one another even over the dipped centre of a wide bay.
export function awning(m,x,y,z,w,d,tint,k=9){
 m.at(T(x,y,z),()=>{
  const at=(u,v)=>[w*(u-.5),-.534*v-.216*sin(2.84*v)-.149*sin(PI*u)*v,d*v]
  for(let i=0;i<k;i++){
   const a=i/k,b=(i+1)/k,c=i%2?'f6d897':tint
   for(let j=0;j<5;j++){
    const u=j/5,v=(j+1)/5
    m.face(at(a,v),at(b,v),at(b,u),at(a,u),dye(c,1-.085*sin(j*.971)),15,.402,.27)
   }
   const l=at(a,1),r=at(b,1)
   m.relief([[l[0],l[1],d],[r[0],r[1],d],[r[0],r[1]-.155,d],[(l[0]+r[0])*.5,(l[1]+r[1])*.5-.274,d],[l[0],l[1]-.166,d]],.047,dye(c,.89),15)
  }
  for(const s of sides){
   const u=s*(w/2-.078)
   m.beam([u,-1.103,.039],[u,-.654,d],.084,.111,oak)
   m.beam([u,-.037,-.019],[u,-.648,d+.062],.075,.086,'e3b46d')
   gem(m,u,-.669,d+.066,.067,gilt)
  }
 })
}

export function planterBox(m,x,h,z,w,tint){
 m.at(T(x,h,z),()=>{
  m.loft([[-.279,w*.428,.118],[-.245,w*.46,.127],[-.039,w*.49,.179],[.027,w*.505,.198]],12,walnut,6,{power:.321,u:2})
  for(const u of [-.324,.324])m.timber(u*w,-.19,.047,.067,.41,.388,iron,13)
  for(let i=0;i<10;i++){
   const p=(i/9-.5)*w*.881,y=.112+.074*sin(4.76*i)
   m.card(p,.192,.019,.442,.44,i*1.573,.512,i*3.23,16,'62983e',.12)
   if(i%2===0)m.at(chain(T(p,y,.111),Z(.136*i)),()=>rose(m,0,0,.063,.149,i%4?tint:'fde4aa',gilt,5))
  }
 })
}

export function paintWindow(m,x,y,r,b,room,p,front){
 const {plot}=room
 const gardens=['cup','briar','wort','flour','apiary','needle'].includes(plot)
 const shut=['key','saddle','print','elm','lodge','boat'].includes(plot)
 const stripes=['needle','sound','flour','hide','elm','facet'].includes(plot)
 if(gardens&&(front||x>0))planterBox(m,x,y-.16,.222,r*2+.379,plot==='briar'?'ac87fe':'f6707c')
 if(front&&stripes)awning(m,x,Math.min(room.ceiling-.338,y+b+1.11),0,2*r+.714,.847,p.cloth,5)
 if(shut&&r>.392){
  for(const s of sides)m.at(chain(T(x+s*(r+.299),y+b*.617,.117),Y(-s*.296)),()=>{
   for(const i of [-1,0,1])m.timber(i*.119,0,.018,.116,b*1.19,.09,dye(p.cloth,1+.065*i),6)
   for(const k of sides)m.timber(0,b*.41*k,.072,.406,.08,.08,p.post)
   m.beam([-.164,-b*.39,.087],[.165,b*.382,.087],.066,.054,p.post)
  })
 }
 if(plot==='hours'){
  const c=y+b+.11
  m.tube([[-r+x,c-.023,.11,.041],[-r*.67+x,c+.511,.11,.059],[x,c+r*1.78,.11,.022],[r*.67+x,c+.511,.11,.059],[x+r,c-.023,.11,.041]],gilt,12,8)
  gem(m,x,c+.227,.13,.099,'99e8ef',1.45)
 }
}

export function frontage(m,room,p){
 const {plot,door,w,ceiling:h}=room
 const r=door/2,useSign=!['apiary','boat','lodge'].includes(plot)
 if(useSign)pubSign(m,plot,r+.412,h-.371,p)
 if(plot==='cup'){
  awning(m,0,h-.096,.124,door+1.06,1.34,p.cloth,11)
  for(const s of sides){
   m.at(chain(T(s*(r+.146),.01,.213),Z(.051*s)),()=>{
    m.loft([[0,.263],[.236,.274],[.381,.188],[.795,.158],[1.776,.124],[1.837,.137]],9,p.post,6,{v:1.04})
    for(const y of [.244,.77,1.746])m.loft([[y,.185],[y+.1,.179]],9,gilt,12)
   })
  }
 }else if(['watch','hours','kiln','briar','print','needle','sound','saddle'].includes(plot)){
  const centre=h-.689
  m.at(T(0,centre,.229),()=>{
   const r=Math.min((h-3.405)*.464,.66)
   m.at(S(r),()=>{
    m.loop(0,0,0,.939,.094,gilt,12,22)
    m.at(X(PI/2),()=>m.loft([[-.261,.976],[.036,.898]],20,p.cloth,15))
    m.at(chain(T(0,0,.081),S(1.34)),()=>mark(m,plot))
   })
  })
 }
 for(const s of sides){
  const u=s*(r+.238),x=s*(w*.5-.497)
  if(plot==='briar'||plot==='wort'){
   m.tube([[u,0,.117,.099],[u+s*.247,.718,.242,.077],[u+s*.157,2.073,.176,.057],[u-s*.174,2.859,.135,.071],[u-s*.742,3.456,.161,.044],[u-s*1.418,3.774,.123,.021]],'416036',6,7)
   for(let j=0;j<12;j++){
    const t=j/11,a=s*(.223*sin(t*4.477)-.591*Math.pow(t,6))
    m.card(u+a,.544+2.812*t,.371,.574,.451,.447*sin(j),j*1.817,.614*cos(j),16,'63a446',.26)
    if(j%4===2)rose(m,u+a,.544+2.812*t,.412,.177,'bf8cff',honey,5)
   }
  }else if(['kiln','copper','elm','saddle'].includes(plot)){
   m.timber(x,h*.491,.134,.247,h*.993,.332,p.post,6)
   for(const y of [.361,.772,h-.621])m.timber(x,y,.111,.326,.168,.417,iron,13)
   m.beam([x,h-.964,.163],[x-1.071*s,h-.177,.203],.191,.247,oak)
  }
  if(plot==='watch')flag(m,s*(r+.842),h-.321,.426,1.132,2.634,p.cloth)
  if(!['cup','watch'].includes(plot))lamp(m,u,2.27,.271,.69)
 }
}
