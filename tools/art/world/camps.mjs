// Small stories for the roadside. Meshes share materials with the houses
// and props in Bellhaven and occupy the same space as the server footprints.
import {habitats} from './habitats.mjs'
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,dark,leather,iron} from '../models/regalia.mjs'
import {bell,flag,lamp,wood,oak,stone,steel} from './structures.mjs'
const {cos,sin,abs}=Math
const sides=[-1,1]
const palette=['22418a','4c7142','b74528','587331','62429c','347292','cd8421','a5373d','3b76a7','ba482a','237570','216895','7138a6','4a7b94','a51f36','0e8075','da692a']

function crate(m,x,y,z,k=1){
 m.at(chain(T(x,y,z),S(k)),()=>{
  m.timber(0,.35,0,1,.75,.86,'996341')
  for(const s of sides){
   for(const j of [0,.67])m.timber(0,j,s*.433,1.08,.119,.074,oak)
   for(const j of sides)m.timber(s*.471,.343,j*.43,.093,.704,.083,wood)
   m.beam([-.437,.061,s*.452],[.427,.61,s*.452],.09,.076,'c58a53')
  }
 })
}
function letter(m,x,y,z,a=0){
 m.at(chain(T(x,y,z),Z(a)),()=>{
  m.timber(0,0,0,.446,.317,.052,'ffdda0',14)
  m.relief([[-.218,.156,.036],[.218,.156,.036],[0,-.06,.051]],.014,'fff4cc',14)
  m.loop(0,0,.057,.055,.012,'7c242e',12,9)
  gem(m,0,0,.054,.062,'dc3136')
 })
}
function satchel(m){
 crate(m,-.34,.04,0,1.16)
 m.at(chain(T(-.28,1.06,0),Y(.19)),()=>{
  m.timber(0,.176,0,.87,.777,.368,leather,14,.32)
  m.timber(0,.361,.164,.846,.416,.129,'b97538',14,.29)
  m.timber(0,.135,.234,.147,.178,.034,gilt,12)
  m.loop(0,.532,0,.182,.033,leather,14,15,1.22)
  for(const s of sides)m.timber(s*.298,.227,.232,.054,.636,.046,'753f24',14)
  letter(m,-.302,.551,.054,.39)
  letter(m,.22,.676,-.061,-.19)
 })
 for(let i=0;i<5;i++)m.at(chain(T(.247+.124*i,.085+.028*i,.426+.068*i),X(-1.32)),()=>letter(m,0,0,0,.74*i))
 m.timber(.634,.56,-.11,.108,2.77,.119,wood)
 for(const s of sides)m.at(chain(T(.651,1.66,-.116),Z(s*.382)),()=>m.timber(0,0,0,1.01,.167,.123,s>0?'ad252c':oak,14))
}
function mailbox(m,cloth){
 m.timber(0,.47,0,.22,1.87,.237,wood)
 m.loft([[-.44,.299],[.08,.344],[.228,.191]],8,stone,4)
 m.timber(0,1.53,0,1.068,.973,.829,cloth,15)
 for(const s of sides){
  m.at(chain(T(.305*s,2.112,0),Z(-s*.416)),()=>m.timber(0,0,0,.75,.111,1.1,'923632',9))
  m.timber(.51*s,1.48,.415,.088,.876,.082,oak)
 }
 m.timber(0,1.681,.414,.799,.162,.083,dark,14)
 m.timber(0,1.566,.527,.871,.058,.232,oak)
 letter(m,-.084,1.395,.479,-.17)
 lamp(m,.691,1.704,0,.61)
}
function ballot(m,cloth){
 crate(m,0,.13,0,1.25)
 for(let j=0;j<3;j++)m.timber(0,.078+j*.051,0,1.69-j*.11,.056,1.57-j*.117,oak)
 m.at(chain(T(0,1.106,0),X(.27)),()=>{
  m.timber(0,0,0,1.51,.158,.82,wood)
  m.timber(-.17,.085,.011,.801,.022,.549,'ffeabd',14)
  for(let i=0;i<6;i++)m.timber(-.21,.097,-.162+.066*i,.517+.08*sin(i*3),.007,.014,dark,14)
 })
 flag(m,0,.99,.612,.623,.796,cloth)
 for(const s of sides) {
  m.timber(s*.815,.978,-.413,.098,2.51,.124,wood)
  lamp(m,s*.815,2.36,-.413,.758)
 }
 m.timber(0,1.862,-.429,1.91,.567,.115,wood)
 letter(m,-.409,1.883,-.338,.171)
 for(let i=0;i<5;i++)m.at(chain(T(.109+i*.087,1.872,-.355),Z(i===4?-1.03:.11)),()=>m.timber(0,0,0,.026,.29,.032,edge,14))
}
function kettle(m,x,y,z,s,colour){
 m.at(chain(T(x,y,z),S(s)),()=>{
  m.loft([[-.037,.31],[.091,.506],[.397,.575],[.55,.438],[.617,.379],[.643,.477],[.698,.467]],14,colour,12)
  m.loft([[.685,.416],[.707,.427]],16,'d7712c',-2)
  m.loop(0,.687,0,.503,.046,steel,13,16,.91)
  for(let i=0;i<7;i++)m.loft([[.708,.057,.068,sin(i*3.1)*.307,cos(i*13.4)*.261],[.759,.036,.048,sin(i*3.1)*.31,cos(i*13.4)*.264]],7,i%3?'fcd569':'4e9134',14)
 })
}
function brazier(m,colour){
 m.light(0,.51,0,4.2,1.72,'ff7626',.128)
 for(let i=0;i<10;i++)m.at(Y(i*TAU/10),()=>{
  m.loft([[-.23,.264,.17,0,.656],[.121,.224,.165,0,.659],[.238+.061*sin(i),.162,.129,0,.641]],6,stone,4,{smooth:false})
  if(i%2===0)m.tube([[0,.067,.042,.16],[0,.24,.21,.122],[.03,.473,.256,.01]],i%4?'ffbb23':'ff6c14',-25,7)
 })
 for(const s of sides)m.beam([s*.763,-.24,0],[s*.567,2.046,0],.081,.077,wood)
 m.timber(0,1.944,0,1.61,.086,.102,steel,13)
 m.tube([[0,1.95,0,.032],[0,1.33,0,.024]],steel,13)
 kettle(m,0,.466,0,.778,colour)
}
function spring(m){
 m.light(0,.568,0,4.26,.864,'33e7dd',.09)
 for(let i=0;i<14;i++)m.at(Y(i*TAU/14),()=>{
  const h=.173+sin(i*1.67)*.104
  m.loft([[-.7,.354,.306,0,1.21],[h,.292,.286,0,1.24],[h+.145,.201,.199,0,1.176]],7,'8b8691',4,{smooth:false})
  if(i%3===0)m.tube([[0,.095,1.202,.141],[.15,.499,1.273,.181],[.212,.872+cos(i)*.304,1.361,.01]],'59bfdf',13,6)
  gem(m,.13,.219+.14*cos(i*8.6),.683,.066,'fff4af')
 })
 m.loft([[-.18,1.32],[.169,1.28]],22,'46bcd3',-2)
 for(let i=0;i<4;i++){
  const p=[]
  for(let j=0;j<=32;j++)p.push([(.276*i+.127)*sin(j*PI/16),.183,(.276*i+.127)*cos(j*PI/16),.016])
  m.tube(p,'a3fff6',-2,4)
 }
 kettle(m,.458,.27,.917,.64,'af5d22')
}
function washing(m,cloth){
 for(const s of sides){
  m.timber(s*1.772,1.03,0,.139,2.99,.148,wood)
  m.timber(s*1.772,2.12,0,.431,.11,.14,oak)
  gem(m,s*1.772,2.588,0,.12,gilt,1.67)
 }
 let y=x=>2.072+.102*x*x
 m.tube(Array.from({length:16},(_,i)=>[-1.8+i*.24,y(-1.8+i*.24),0,.017]),edge,14,5)
 for(let i=0;i<4;i++){
  let x=-1.263+i*.839
  m.at(chain(T(x,y(x),0),Z(.11*x)),()=>{
   let shirt=i%2===0||i===3
   const c=[cloth,'d3e6ee','e3b63c','92489a'][i]
   if(shirt){
    m.relief([[-.208,0],[-.387,-.19],[-.305,-.39],[-.197,-.32],[-.221,-.892],[.179,-.924],[.184,-.326],[.36,-.31],[.398,-.17],[.219,0],[.09,0],[0,-.055],[-.096,0]],.04,c,15)
    for(let k=1;k<=3;k++)gem(m,0,-.181*k,.014,.028,gilt)
   }else m.relief([[-.221,0],[-.28,-1.092],[-.047,-1.09],[0,-.387],[.071,-1.09],[.267,-1.08],[.211,0]],.04,c,15)
   for(const s of sides)m.timber(s*.183,-.011,0,.047,.162,.078,oak)
  })
 }
}


function hiveyard(m){
 for(const s of sides){
  const k=s===1?1.14:.96
  m.at(chain(T(s*.655,0,-s*.174),Y(-s*.244),S(k)),()=>{
   for(const i of sides)for(const j of sides)m.timber(i*.368,.104,j*.339,.11,.953,.126,wood)
   m.timber(0,.587,0,1.076,.164,1.121,oak)
   for(let j=0;j<7;j++){
    const y=.637+.141*j,r=.468-Math.pow(j/8,2)*.377
    m.loft([[y,r-.045],[y+.068,r],[y+.148,r-.05]],12,j%3?'e89d2f':'f8ca53',14,{u:4})
   }
   m.at(chain(T(0,.795,.45),X(PI/2)),()=>m.loft([[0,.111],[.057,.115]],9,dark,14))
   m.timber(0,.697,.483,.381,.036,.276,oak)
   m.loop(0,1.655,0,.099,.034,oak,14,9)
   for(let j=0;j<4;j++){
    let x=.4*sin(8*j),y=1.05+j*.19,z=.48+cos(j)*.131
    m.loft([[y-.05,.015,.029,x,z],[y,.061,.101,x,z],[y+.049,.034,.064,x,z]],6,'ffbe17',12)
    m.loft([[y-.04,.019,.019,x,z+.062],[y,.049,.043,x,z+.062],[y+.037,.026,.029,x,z+.062]],6,dark,14)
    for(const i of sides)m.tube([[x,y+.025,z,.03],[x+i*.084,y+.084,z,.058],[x+i*.126,y+.098,z,.017]],'fff1d2',14,5,.36)
   }
  })
 }
}
function net(m,cloth){
 for(const s of sides){
  m.timber(s*1.3,1.016,0,.129,2.983,.19,wood)
  m.timber(s*1.3,2.181,0,.17,.22,.21,'dfa14c',14)
  for(const i of sides)m.beam([s*1.327,-.254,i*.723],[s*1.304,1.17,0],.115,.096,oak)
 }
 const knot=(i,j,r)=>[i*.21,2.196-.219*j-.136*(1-i*i/36),sin(i*.28)*sin(j*.37)*.269,r]
 for(let j=0;j<9;j++)m.tube(Array.from({length:13},(_,i)=>knot(i-6,j,j===0||j===8?.032:.013)),j%8?'e2ba6c':leather,14,4)
 for(let i=-6;i<=6;i++){
  m.tube(Array.from({length:9},(_,j)=>knot(i,j,abs(i)===6?.025:.014)),edge,14,4)
  if(i%2!==0){
   const [x,y,z]=knot(i,0)
   m.loft([[y-.119,.063,.071,x,z],[y,.101,.088,x,z],[y+.111,.072,.062,x,z]],7,i%3===0?cloth:'f36c29',15)
   m.at(chain(T(...knot(i,2).slice(0,3)),Z(.34*sin(i))),()=>{
    m.loft([[-.677,.026,.013,0,.162],[-.562,.124,.083,0,.144],[-.361,.115,.065,0,.119],[-.127,.039,.037,0,.1],[-.048,.136,.043,0,.092]],8,i%3===0?'ff912d':'74b6d5',13)
    gem(m,.056,-.556,.239,.025,'f2e65b')
    m.tube([[-.108,-.527,.195,.017],[0,-.483,.219,.029],[.098,-.451,.196,.016]],edge,13,5)
   })
  }
 }
 crate(m,-.746,.019,.53,.78)
 m.loop(-.641,.789,.614,.371,.086,'c49058',14,14)
}
function tent(m,cloth){
 // Rolled canvas front and laced ridge. Keep the entrance legible from a distance.
 for(const s of sides){
  for(const j of sides){
   m.beam([s*1.919,-.392,j*1.61],[s*.856,2.355,j*1.613],.123,.133,wood)
   m.beam([s*.87,2.32,j*1.613],[-s*.119,3.682,j*1.621],.11,.104,oak)
   m.tube([[s*1.79,-.193,j*1.862,.069],[s*1.914,.451,j*1.883,.082]],wood,6,6)
   m.tube([[s*1.803,.257,j*1.869,.021],[s*1.132,1.633,j*1.584,.019],[s*.07,3.374,j*1.57,.026]],edge,14,5)
  }
  for(let i=0;i<8;i++){
   let at=(u,h)=>[s*(1.864*(1-h)-.22*sin(PI*h)),3.531*h-.14-.191*cos(u*.967)*h,u]
   const z=-1.672+i*.418
   for(let j=0;j<4;j++)m.face(at(z,j/4),at(z+.418,j/4),at(z+.418,(j+1)/4),at(z,(j+1)/4),j===3||j===0||i===0||i===7?cloth:'efd5a2',15,.58,1)
  }
  const flap=[[s*1.876,-.274,1.6],[s*.731,-.181,1.694],[s*.437,1.39,1.668],[0,2.447,1.611],[0,3.48,1.615]]
  m.face(flap[0],flap[1],flap[2],flap[3],cloth,15)
  m.face(flap[0],flap[3],flap[4],null,dye(cloth,1.25),15)
  m.tube([flap[1],flap[2],flap[3]].map(p=>[...p,.037]),gilt,12,6)
  m.timber(s*.607,.78,1.713,.435,.075,.09,oak)
 }
 m.face([-1.89,-.42,-1.621],[1.89,-.42,-1.621],[0,3.488,-1.621],null,cloth,15)
 m.timber(0,3.354,0,.127,.121,3.882,oak)
 m.timber(0,.036,0,2.983,.156,3.325,'703842',15)
 m.timber(0,.087,1.01,1.08,.182,1.99,cloth,15)
 emblem(m,0,2.869,1.688,.347,edge,'ffd449',2)
 crate(m,.727,.13,-.615)
 lamp(m,0,2.055,1.695,.876)
}
function pavise(m,cloth){
 for(const s of sides){
  m.timber(s*.851,.976,-.14,.122,2.837,.154,wood)
  m.beam([s*.853,-.44,-.831],[s*.851,1.7,-.14],.111,.108,wood)
  m.timber(0,1.045+s*.475,-.073,2.273,.139,.148,oak)
 }
 for(let i=-1;i<=1;i++)m.at(chain(T(.679*i,1.161+.169*cos(i*3),.092),Y(-.158*i),Z(-.046*i)),()=>{
  for(const [k,c,z] of [[1,'c88b40',.028],[.871,cloth,.06],[.777,i?cloth:'844444',.091]]){
   m.relief([[-.337,.422],[-.12,.507],[0,.614],[.12,.507],[.337,.422],[.29,-.311],[.168,-.547],[0,-.722],[-.168,-.547],[-.29,-.311]].map(([x,y])=>[x*k,y*k,z]),.048,c,k===1?12:15)
  }
  emblem(m,0,.03,.146,.269,edge,'ffc04d',1)
  m.tube([[0,-.541,.141,.02],[0,-.119,.136,.029]],gilt,12)
 })
 for(const s of sides)m.at(chain(T(s*.69,-.22,.47),Z(-s*.113)),()=>{
  m.timber(0,1.068,0,.069,2.444,.067,wood)
  m.loft([[2.248,.064],[2.358,.127],[2.868,.006]],6,iron,13,{smooth:false})
  m.timber(0,2.182,0,.106,.227,.098,gilt,12)
 })
}
function memorial(m,cloth){
 for(let i=0;i<3;i++)m.loft([[-.571+.52*i,.901-i*.11],[.019+.35*i,.954-i*.12],[.182+.33*i,.837-i*.131]],8,'88839a',4,{smooth:false})
 m.loft([[.77,.554,.408],[2.068,.417,.311],[3.269,.286,.263],[3.68,.377,.342],[3.824,.333,.33]],8,'c9c6c7',4,{power:.55,smooth:false,v:2})
 m.loft([[2.718,.413],[2.791,.493],[2.92,.427]],8,gilt,12)
 for(const s of sides){
  m.tube([[s*.12,3.682,0,.256],[s*.447,3.773,0,.184],[s*.724,4.145,0,.119],[s*.639,4.644,0,.008]],stone,4,7)
  for(let j=0;j<3;j++)m.tube([[s*.223,3.717,0,.139],[s*(.576+j*.09),3.676+j*.165,0,.103],[s*(.921+j*.082),3.87+j*.331,0,.006]],j%2?edge:'bea57c',12,6,.49)
 }
 gem(m,0,4.146,0,.392,'7ec5ff',1.604)
 flag(m,0,2.667,.424,.689,1.348,cloth)
 for(const s of sides)lamp(m,s*.611,1.023,.232,.757)
}


function jaws(m){
 // Whale ribs reused as a warning cairn.
 for(const s of sides)for(let i=0;i<3;i++)m.at(chain(T(0,-i*.366,i*.914-.84),S(1-.1*i,1,1)),()=>{
  m.tube([[s*.918,-.571,0,.311],[s*1.065,.719,0,.251],[s*.993,1.688,0,.184],[s*.761,2.259,.043,.124],[s*.124,2.674,.071,.009]],'f8e3b4',5,9)
  for(const a of [0,.151])m.loft([[.818+a,.266,.288,s*1.044,0],[.952+a,.251,.273,s*1.029,0]],8,leather,14)
 })
 m.tube([[-1.122,.782,.074,.034],[-.069,1.032,.182,.029],[1.098,.927,.093,.027]],wood,6)
 for(let i=0;i<7;i++)m.loft([[.366+.111*sin(i*3.437),.009,.008,i*.228-.701,.191],[.729,.082,.077,i*.233-.683,.178],[.927+.04*cos(i*8),.079,.066,i*.233-.69,.152]],7,i%3?edge:'e56736',i%3?5:12)
 for(let i=0;i<4;i++)m.at(chain(T(.253*cos(i*4.702),.136+i*.082,.486*sin(i*7)),Z(.074*cos(i*2))),()=>m.timber(0,0,0,1.117,.283,.403,'78544c',7))
}
function glass(m,cloth){
 for(let i=0;i<8;i++){
  const h=i===0?4.391:1.55+1.23*sin(i*7.9)*.58
  const a=i*TAU/7
  m.at(chain(Y(a),T(0,-.17,i?.967:0),X(i?.19:.091)),()=>{
   const r=i?.431:.786
   m.loft([[-.65,r],[.72*h,r*.82],[h,.014]],6,'ad5838',13,{smooth:false,shade:(c,j,k)=>dye(c,.85+.4*sin(3.04*k+j))})
   for(let j=0;j<3;j++)m.at(Y(j*TAU/3+.517),()=>{
    let v=(a,b,c)=>[a*r,b*h,c*r]
    m.face(v(0,.14,.867),v(.262,.488,.796),v(.051,.876,.316),v(-.211,.687,.732),j%2?'ffc23b':'fc6625',-2)
   })
   if(!i)for(let j of [1.32,1.671])m.loft([[j,.776],[j+.12,.771]],6,'8e6e60',12,{smooth:false})
  })
 }
}
function drums(m,cloth){
 for(let j=0;j<3;j++){
  const x=cos(j*TAU/3+.54)*.594,z=sin(j*TAU/3+.54)*.548,h=1.317-j*.216
  m.at(chain(T(x,0,z),Y(j*.818),Z(.075*cos(j*2.7))),()=>{
   m.loft([[-.309,.284],[.24,.354],[h*.728,.401],[h,.354]],12,j===1?cloth:'bf4a39',15,{smooth:false})
   m.loft([[h-.084,.419],[h+.029,.399]],12,'edcd8c',14)
   for(let y of [.137,h-.201])m.loft([[y-.05,.403],[y+.048,.412]],12,'7a534c',13)
   for(let i=0;i<8;i++){
    let knot=(u,y,r)=>[cos(u)*.414,y,sin(u)*.414,r]
    m.tube([knot(i*PI/4,.132,.014),knot((i+.5)*PI/4,h-.059,.018),knot((i+1)*PI/4,.132,.014)],edge,14,4)
   }
  })
 }
 for(const s of sides)m.tube([[.614+.19*s,1.353,.031,.023],[.549-.194*s,1.391,.644,.023],[.527-.216*s,1.416,.712,.069],[.509-.239*s,1.423,.753,.043]],oak,6,6)
}
function starcap(m,cloth){
 for(let j=0;j<5;j++)m.at(chain(Y(j*2.397),T(0,0,j?.883:0),Z(j?.125:.054),S(j?.311+.091*sin(j):1)),()=>{
  m.loft([[-1.134,.413],[.229,.321,.317,-.084],[1.176,.218,.222,.045],[1.581,.308],[1.869,.476]],11,'e5bc9c',5)
  m.loft([[1.551,.223],[1.612,.418],[1.668,1.107],[1.762,1.144]],14,'ec98ff',-2,{power:.92})
  m.loft([[1.681,1.136],[1.798,1.178],[2.043,.862,.892,-.047],[2.324,.388,.396,-.203],[2.472,.047,.061,-.127]],14,j?'bd48a0':'703b9a',15,{warp:([x,y,z],t,k)=>[x,y+sin(5*t)*.045*(1-k/4),z]})
  for(let i=0;i<11;i++)m.at(Y(i*2.399),()=>{
   const d=i%2,y=1.894+.209*d,z=1.068-.262*d
   m.at(chain(T(0,y,z),X(.692)),()=>m.loft([[-.052,.129],[0,.144],[.086,.092]],7,i%3?'ffe795':'81fff8',-2))
  })
 })
}
function banner(m,cloth){
 m.timber(0,2.398,0,.164,6.097,.164,wood)
 for(let j of [0,.372,1.813,5.117])m.loft([[j-.084,.176],[j,.226],[j+.105,.193]],8,j===0?stone:gilt,j===0?4:12)
 m.loft([[5.263,.188],[5.383,.15],[5.671,.001]],7,gilt,12)
 flag(m,0,4.987,.087,1.186,2.887,cloth)
 for(let s of sides)m.tube([[0,5.237,0,.041],[s*.722,4.93,.041,.039],[s*.984,4.941,.08,.019]],edge,12)
}
function hutch(m,cloth){
 for(const s of sides){
  for(const i of sides)m.timber(s*.763,.286,i*.561,.136,1.473,.151,wood)
  m.at(chain(T(.535*s,1.46,0),Z(-s*.41)),()=>m.timber(0,0,0,1.162,.138,1.662,cloth,9))
 }
 m.timber(0,.738,0,1.832,.917,1.321,'b68651')
 m.relief([[-.946,1.168,.662],[0,1.67,.662],[.946,1.168,.662]],1.35,oak,6)
 m.timber(-.253,.715,.653,.592,.687,.036,dark,14)
 m.timber(-.253,.485,.816,.936,.078,.547,oak)
 for(let j=0;j<4;j++)m.timber(.263+j*.146,.841,.74,.056,.522,.045,'57381f')
 m.at(chain(T(-.337,.577,.934),Y(.217)),()=>{
  m.loft([[-.016,.246],[.034,.328],[.159,.288]],9,'e4a941',15)
  for(let i=0;i<3;i++)m.at(T(.122*cos(i*2.094),.195,.122*sin(i*2.094)),()=>{
   m.loft([[-.067,.086],[.043,.102],[.138,.064],[.16,.031]],8,i===2?'ffc534':'fdf9f0',14)
  })
 })
 for(const s of sides)m.beam([.329*s-.297,-.222,1.468],[.329*s-.297,.495,.881],.124,.113,wood)
 for(let i=0;i<5;i++)m.timber(-.292,.486-.117*i,.957+.113*i,.739,.098,.129,oak)
}
function orchard(m){
 crate(m,-.781,.013,.151,.93)
 crate(m,.192,-.068,-.466,1.14)
 crate(m,.214,.79,-.445,.865)
 crate(m,.787,-.014,.51,.91)
 for(const [x,y,z] of [[-.741,.786,.161],[.206,1.463,-.476],[.793,.777,.483]]){
  m.at(T(x,y,z),()=>{
   for(const s of sides){
    m.timber(0,.014,s*.354,.896,.202,.042,oak)
    m.timber(s*.417,.021,0,.068,.187,.707,oak)
   }
   for(let i=0;i<10;i++)m.at(chain(T(sin(i*2.399)*Math.sqrt(i)*.111,.165-.014*i,cos(i*2.399)*Math.sqrt(i)*.084),Y(i*.741)),()=>{
    m.loft([[-.09,.059],[.01,.122],[.091,.108],[.106,.033]],8,i%3?'d73622':'ffc133',14)
    m.tube([[0,.087,0,.009],[.025,.171,0,.018]],wood,6,5)
    m.relief([[.014,.123],[.067,.172],[.115,.168],[.063,.132]],.012,'6f9e39',15)
   })
  })
 }
}
function cairn(m,cloth){
 for(let i=0;i<6;i++)m.at(chain(T(.137*sin(i*1.936),i*.339,.067*cos(i)),Y(i*1.933)),()=>{
  const r=1-.142*i
  m.loft([[i?-.091:-.583,r*.71,.617*r],[.137,.945*r,.773*r],[.307,r*.706,r*.662]],7,i%3?'b0a7a7':'80819a',4,{smooth:false,warp:([x,y,z],t)=>[x,y+.043*sin(3*t),z]})
 })
 for(let i=0;i<4;i++){
  const x=-.552+i*.26,z=.752+.093*sin(i*5),y=.383+sin(i*1.68)*.143
  m.loft([[-.228,.069,.069,x,z],[y,.081,.082,x,z]],7,i%3?'ffeea8':cloth,14)
  gem(m,x,y+.071,z,.072,'ff8819',1.72)
 }
}
const builders={...habitats,hiveyard,washing,cookpot:brazier,mailbox,net,tent,pavise,memorial,jaws,glass,drums,starcap,banner,hutch,orchard,cairn,ballot,satchel,spring}
export function campsite(kind,region=0){
 const m=new Mesh()
 builders[kind](m,palette[region]??palette[0])
 return m
}
