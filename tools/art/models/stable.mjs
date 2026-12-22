// Bellhaven courier charger. The athlete, harness and rider are three
// legible silhouettes. Hooves, bit and saddle occupy the animation pivots.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {lock,band,ring,patch,stud,shade,cream,gold,metal,leather,fabric,surface,hair,ink} from './people/sculpt.mjs'
import {plume,crest,pocket,jewel} from './people/insignia.mjs'
const sides=[-1,1]
const bay='a4512e',neck='ae5731',mane='43202a',socket='2a1624',pale='ffe2b7'
const deep='162752',royal='254f98',saddle='773d26',strap='442728',clasp='dc9335'
const {cos,sin,abs}=Math
const style={c:0,palette:[royal,deep,clasp,'7ce5ff','879abd','d77b32']}

function trunk(m){
 m.at(X(PI/2),()=>{
  m.loft([[-.894,.048,.095,0,-.044],[-.839,.179,.214,0,-.046],[-.747,.267,.296,0,-.033],
   [-.602,.324,.336,0,-.006],[-.448,.314,.332,0,-.005],[-.271,.288,.31],[-.098,.298,.331],
   [.106,.313,.361],[.317,.329,.389,0,-.017],[.438,.342,.396,0,-.053],[.593,.314,.349,0,-.091],
   [.71,.225,.271,0,-.123],[.809,.103,.155,0,-.152]],20,bay,hair,{shade:(col,j,i)=>shade(col,.94-.16*cos(i*TAU/20))})
 })
 // The neck curves up and away from the breast instead of sitting on top.
 m.loft([[-.184,.237,.217,0,.496],[.073,.303,.302,0,.521],[.282,.276,.281,0,.561],
  [.473,.221,.245,0,.612],[.654,.194,.211,0,.683],[.784,.174,.179,0,.727],[.873,.13,.134,0,.785],[.918,.07,.092,0,.801]],17,neck,hair,{shade:(col,j,i)=>shade(col,1.+.112*sin(i*TAU/17))})
 for(const s of sides){
  lock(m,[[s*.116,.691,.702,.046],[s*.165,.565,.671,.081],[s*.231,.369,.665,.079],[s*.264,.136,.531,.011]],'c56738',[s,0,.36],hair)
  // A staggered double row of locks makes a thick, swept mane with a
  // dark mass in shadow and narrow chestnut-painted tips along the crest.
  for(let i=0;i<11;i++){
   const k=i/10,y=.348+k*.546,z=.317+.255*k*k
   const c=dye(mane,.83+.27*(i%3))
   const p=[[.009*s,y-.08,z+.073,.057],[.068*s,y+.047,z-.011,.072],[.167*s,y-.035,z+.034,.066],[s*(.237-.041*k),y-.143,z+.098,.041],[s*(.296-.066*k),y-.277+.081*k,z+.054,.003]]
   lock(m,p,c,[.75*s,.61,-.3],hair)
   if(i%2===0)lock(m,p.map(([x,v,w,d])=>[x+.019*s,v+.039,w-.02,d*.273]),'8c4431',[s,0,-.23],hair)
  }
  for(let j=0;j<4;j++)lock(m,[[s*.06,.186,-.523,.076],[s*.141,.219,-.716,.067],[s*(.27-j*.031),.119-j*.071,-.709,.033],[s*.271,.043-j*.113,-.645,.004]],j%2?neck:'b05b38',[s,0,-.411],hair)
 }
}
function face(m){
 m.at(X(PI/2),()=>{
  m.loft([[-.206,.059,.093],[-.101,.175,.182],[-.023,.211,.24],[.084,.224,.236,0,.006],
   [.146,.206,.221,0,.017],[.23,.173,.182,0,.035],[.343,.132,.151,0,.042],[.466,.121,.133,0,.051],
   [.523,.137,.126,0,.055],[.569,.108,.103,0,.062]],18,neck,hair)
  m.loft([[.474,.126,.118,0,.062],[.523,.151,.124,0,.067],[.591,.125,.109,0,.061],[.618,.073,.078,0,.067]],15,'593039',hair)
  m.loft([[.561,.117,.037,0,.142],[.608,.078,.031,0,.128]],12,socket,hair)
 })
 lock(m,[[0,.184,-.093,.085],[0,.237,.031,.067],[0,.194,.147,.079],[0,.116,.306,.042],[0,.087,.454,.027],[0,.047,.545,.056]],pale,[0,1,.4],hair)
 for(const [i,s] of sides.entries()){
  lock(m,[[s*.169,.113,.07,.054],[s*.093,.253,-.067,.073],[s*.125,.363,-.081,.049],[s*.146,.414,-.097,.002]],bay,[0,0,1],hair)
  lock(m,[[s*.109,.201,-.017,.043],[s*.119,.289,-.015,.043],[s*.142,.371,-.076,.007]],'d17957',[0,0,1],hair)
  m.at(chain(T(s*.169,.052,.197),Y(s*.852),Z(.136*s)),()=>{
   m.loft([[-.051,.032,.022],[.001,.069,.046],[.049,.057,.032],[.066,.022,.018]],11,socket,hair)
   m.loft([[-.034,.017,.007,0,.027],[.001,.041,.016,0,.037],[.035,.033,.014,0,.029],[.044,.009,.009,0,.027]],10,'b15a23',ink)
   m.loft([[-.029,.01,.004,0,.046],[.006,.022,.012,0,.048],[.036,.016,.009,0,.039]],10,socket,ink)
   stud(m,-.016*s,.016,.058,.013,'fffdfa')
   lock(m,[[-.081*s,.014,.026,.008],[.006,.061,.034,.021],[.068*s,.059,.026,.017],[.112*s,.044,.007,.002]],mane)
  })
  m.at(chain(T(.091*s,-.033,.588),Y(s*.57),Z(-s*.41)),()=>{
   m.loft([[-.053,.019,.016],[.001,.036,.021],[.057,.011,.008]],10,socket,ink)
  })
  lock(m,[[s*.077,-.199,.181,.024],[s*.067,-.212,.327,.051],[s*.043,-.195,.484,.038],[s*.031,-.154,.58,.007]],dye(bay,.769),[s,0,0],hair)
  // Straps wrap around the cheek and underneath the jaw. Reins are posed
  // separately so their ends remain at the bit while the head nods.
  band(m,[[s*.12,.201,-.047],[s*.214,.11,-.016],[s*.229,-.014,.077],[s*.176,-.081,.219],[s*.155,-.121,.412]],.021,strap,leather)
  band(m,[[s*.228,-.013,.071],[s*.211,-.127,.059],[s*.073,-.246,.063],[0,-.248,.092]],.017,saddle,leather)
  band(m,[[0,.092,.441],[s*.116,.036,.421],[s*.151,-.061,.42],[s*.154,-.118,.422],[s*.103,-.164,.413],[0,-.197,.427]],.023,saddle,leather)
  band(m,[[s*.135,.198,.064],[s*.181,.142,.115],[s*.223,.05,.083]],.026,royal,fabric)
  m.at(chain(T(s*.232,.034,.079),Y(s*PI*.467)),()=>crest(m,style,0,0,.011,.063,0))
  m.at(chain(T(s*.157,-.127,.426),Y(s*PI*.5)),()=>m.loop(0,0,0,.047,.009,gold,metal,12))
  for(let j=0;j<3;j++)stud(m,s*(.192-j*.012),-.031-j*.026,.167+j*.067,.014,clasp)
 }
 for(let i=-1;i<=1;i++)lock(m,[[.048*i,.17,-.063,.041],[.064*i,.267,.038,.071],[.056*i,.236,.127,.053],[.102*i,.167,.229,.003]],mane,[0,1,1],hair)
 band(m,[[-.203,.131,.079],[-.113,.186,.166],[0,.176,.208],[.116,.188,.166],[.205,.133,.079]],.023,clasp)
 jewel(m,0,.183,.222,.051,'6be7ff',1.31,gold)
}


function tack(m){
 // Padded saddle, skirt and saddlecloth have separate contours. The two
 // stirrup bottoms sit directly under the boots at the riding pose pivot.
 m.loft([[.159,.318,.483,0,-.079],[.271,.291,.442,0,-.091],[.319,.268,.404,0,-.084]],20,deep,fabric)
 m.loft([[.221,.314,.423,0,-.077],[.32,.269,.405,0,-.078],[.382,.21,.328,0,-.082]],18,saddle,leather)
 for(let i=0;i<2;i++){
  const z=-.327+i*.491,h=i?.422:.443
  m.tube([[-.249,.199,z,.036],[-.195,.352,z,.041],[0,h,z,.064],[.195,.352,z,.041],[.249,.199,z,.036]],saddle,leather,10)
  m.tube([[-.194,.371,z,.01],[0,h+.042,z,.017],[.194,.371,z,.01]],clasp,metal)
 }
 for(const s of sides){
  const cut=(u,v)=>{
   const z=.284-.872*u
   const x=.244+.104*sin(v*1.892)+.021*cos(u*3.141)
   return [s*x,.29-v*(.368+.117*sin(u*PI)+.121*u)+.026*cos(6.283*u),z]
  }
  surface(m,14,9,cut,(u,v)=>shade(royal,1.016-.28*u+.087*cos(u*4*PI)),fabric,{flip:-s})
  for(const v of [.881,.998])band(m,Array.from({length:15},(_,j)=>cut(j/14,v)),v>.91?.022:.009,v>.91?clasp:cream)
  for(const u of [0,1])band(m,Array.from({length:10},(_,i)=>cut(u,i/9)),.013,gold)
  m.at(chain(T(s*.361,.005,-.421),Y(s*PI/2)),()=>{
   pocket(m,.33,.31,'733a24',gold)
   band(m,[[-.073,.089,.073],[-.078,-.069,.083],[-.082,-.137,.061]],.024,strap,leather)
   stud(m,-.078,-.055,.111,.023,clasp)
   jewel(m,.068,.011,.094,.035,'75d8fd',1.23)
  })
  m.tube([[s*.21,.289,-.114,.024],[s*.322,.08,-.064,.026],[s*.356,-.066,.018,.019]],strap,leather,9)
  m.loop(s*.357,-.132,.045,.112,.014,clasp,metal,12,1.22)
  m.timber(s*.357,-.248,.053,.213,.025,.113,gold,metal)
  m.tube([[s*.204,.27,.25,.034],[s*.305,.104,.158,.036],[s*.291,-.19,.124,.036],[s*.06,-.317,.154,.038]],strap,leather)
  m.tube([[s*.201,.234,-.336,.042],[s*.171,.34,-.16,.031],[s*.164,.31,.158,.036],[s*.186,.292,.27,.059]],saddle,leather)
  // Leather breast collar with blue inlay.
  const path=[[s*.223,.257,.191],[s*.334,.117,.448],[s*.302,.078,.617],[s*.212,.042,.75],[0,-.031,.821]]
  band(m,path,.064,strap,leather,10)
  band(m,path.map(([x,y,z])=>[x+.012*s,y+.025,z+.018]),.048,royal,fabric)
  for(const [x,y,z] of path.slice(1,4))stud(m,x+.048*s,y+.032,z+.049,.025,gold)
  // Rein portions are scaled and rotated by the client with the rider.
  for(let i=0;i<2;i++)m.part(20+(s>0?2:0)+i,()=>{
   m.tube([[0,0,0,.014],[s*.018,-.499,.023,.013],[0,-1.,0,.014]],strap,leather,7)
   if(i===1)m.tube([[0,-.872,0,.02],[0,-.926,0,.019]],gold,metal,7)
  })
 }
 m.at(chain(T(0,.011,.866),X(-.213)),()=>{
  m.loop(0,0,0,.15,.021,gold,metal,16)
  m.relief([[0,.157],[-.137,.091],[-.129,-.078],[0,-.177],[.139,-.086],[.15,.077]],.066,deep,fabric)
  crest(m,style,0,0,.039,.127)
  jewel(m,0,-.182,.016,.028,'74c5fc',1.673)
 })
 // A rolled bed blanket lashed under the cantle.
 m.at(chain(T(0,.286,-.579),Z(PI/2)),()=>{
  m.loft([[-.279,.071],[-.236,.107],[.236,.111],[.271,.093]],12,royal,fabric)
  for(let s of sides)ring(m,[[s*.116,.113],[s*.157,.111]],saddle,leather)
  for(let s of sides)ring(m,[[s*.181,.115],[s*.204,.113]],clasp)
 })
}
function legs(m){
 for(let i=0;i<4;i++){
  const leg=2+i*2,rear=i>=2,s=i%2?1:-1
  const joint=rear?.098:-.065
  m.part(leg,()=>{
   m.loft([[-.432,.063,.071,0,joint],[-.334,.091,.112,0,joint],[-.158,.148,.18,0,joint*.36],[-.013,.167,.226],[.076,.164,.214],[.198,.123,.143],[.284,.049,.063]],13,bay,hair,{shade:(c,j)=>shade(c,.74+j*.067)})
   lock(m,[[s*.062,.16,-.062,.081],[s*.125,.004,.079,.063],[s*.118,-.119,.043,.039],[s*.071,-.296,joint-.034,.004]],neck,[.78*s,.13,.01],hair)
  })
  m.part(leg+1,()=>{
   const bent=rear?-.145:.053
   m.loft([[-.366,.063,.067,0,bent],[-.191,.062,.07,0,bent*1.223],[-.122,.068,.078,0,bent*1.07],[-.066,.079,.093],[.071,.066,.076]],10,'632d29',hair)
   const start=-.137-.035*i
   const rows=[[-.366,.067,.078,0,bent],[-.301,.075,.073,0,bent],[-.253,.068,.076,0,bent*1.111],[start,.077,.081,0,bent*1.193]]
   m.loft(rows,10,pale,hair,{warp:([x,y,z],a,j)=>[x,y+(j===3?.036*cos(3*a):0),z]})
   for(let j=0;j<3;j++)lock(m,[[0,-.26,bent,.036],[.036*(j-1),-.292,bent-.062,.048],[.069*(j-1),-.342,bent-.111,.003]],pale)
  })
  m.part(16+i,()=>{
   m.loft([[-.087,.091,.128,0,.036],[-.015,.104,.143,0,.031],[.044,.076,.087],[.087,.058,.065]],10,'33222a',hair)
   m.loft([[-.09,.092,.129,0,.036],[-.072,.095,.134,0,.036]],11,'7f7171',metal)
  })
 }
 m.part(10,()=>{
  m.tube([[0,0,0,.092],[0,-.041,-.197,.084],[0,-.38,-.268,.079],[0,-.789,-.346,.038]],mane,hair,11)
  for(let k=0;k<11;k++)lock(m,[[0,.032,-.022,.071],[.088*sin(k*2),-.149,-.221+.065*cos(k),.073],[.094*cos(k*8),-.533,-.297+.074*cos(k),.067],[.119*cos(k*13),-.891+.148*sin(k*3.1),-.417+.15*cos(k*4),.004]],shade(mane,.83+.14*(k%4)),[0,0,-1],hair)
 })
}

export function charger(){
 const m=new Mesh()
 m.part(0,()=>{trunk(m);tack(m)})
 m.part(1,()=>face(m))
 legs(m)
 return m
}
