// Armory sheet in class order. The haft always passes through the hand
// origin, the bowstring uses joint 22, and the carried pose uses the same
// meshes as the attack and equipment preview.
import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,plume} from './insignia.mjs'
import {armory} from '../../../../shared/catalog/armory.mjs'
const {abs,cos,sin,max}=Math
const pick=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i))
const colors=[
 ['bf5933','acb7cc','da5533'],['366791','bbcde1','46ebff'],['854629','edae39','4ac1c3'],
 ['2e3442','8498ae','eebb77'],['456533','f6b748','e5587e'],['9d663b','ffe9c4','774d38'],['51852a','79bb60','66f2a4'],['263c6a','abb9ee','969bfd'],['aa5a29','ffc556','fb4932'],
 ['985025','f0bb51','3a90ee'],['422838','ca7e34','ff9746'],['393b65','bdc6da','b986fd'],
 ['39678a','85ddfc','79d1fd'],['771e3b','ecb04c','f3324c'],['332942','675075','38ebe3'],['343c74','63daff','affffe'],['443063','f6b240','4273dc'],['c43829','f4b437','fff7dd'],
 ['824b22','ae7738','7cb030'],['63361b','b1793e','ffc336'],['e8d0b1','ebd7c3','508ade'],
 ['79431c','bb7942','6cba3a'],['b9896d','a5866c','a65adf'],['7b411d','f6cf96','855745'],['663627','b5633b','ffa1b4'],['281d34','8b74a3','e2f1ff'],['4e7128','a2c83f','ffc948'],
 ['9d632d','cc8a42','ffeac6'],['5c7b1e','9ab537','e1db59'],['a32e20','562a39','ff7955'],
 ['775335','dabb87','fdf5db'],['814924','dda344','ffc355'],['27375e','68b1e1','9ce0fb'],['473462','8758b3','d591fa'],['953e22','db6825','ffefd2'],['13606c','f2af3e','2fa5c9']
]
export function armPalette(id){
 const {c,tier}=armory[id],[base,trim,stone]=colors[c*9+tier]
 return [base,shade(base,.594),trim,stone,shade(trim,.829),stone]
}
function ribbon(m,x,y,c){
 for(let side of [-1,1])lock(m,[[x,y,.013,.024],[x-.119,y-.008,-.017,.053],[x-.249,y+side*.061-.031,-.066,.046],[x-.399,y+side*.041-.13,.035,.002]],c,[0,0,1],fabric)
}
function blade(m,x,y,r,h,trim,s=0){
 const path=[[x,y,.012],[x-r,y+.245*h,.008],[x+s,y+h,0],[x+r,y+.271*h,.007]]
 patch(m,path,shade(trim,1.24),metal,.042)
 for(let k of [-1,1]){
  const t=k>0?trim:shade(trim,.718)
  patch(m,[[x,y,.036],[x+r*k*.91,y+.264*h,.025],[x+s,y+h*.96,.014],[x,y+.294*h,.074]],t,metal,.027)
 }
}
function spear(m,t,trim,light){
 const point=t===5?1.341:t===2?1.097:1.291
 const r=[.132,.071,.074,.061,.092,.102,.136,.083,.117][t]
 const start=t===8?.937:t===4?.784:.627
 if(t!==7)blade(m,0,start,r,point-start,trim,t===5?.081:0)
 switch(t){
  case 0:ribbon(m,0,.597,light);break
  case 1:
   for(const s of [-1,1]){
    lock(m,[[0,1.236,0,.021],[s*.075,1.19,0,.065],[s*.201,1.041,.001,.04],[s*.226,.959,.008,.003]],trim,[0,0,1],metal)
    lock(m,[[0,.991,.018,.022],[s*.079,.914,.007,.048],[s*.123,.796,.006,.003]],trim,[0,0,1],metal)
   }
   for(let j=0;j<6;j++)ring(m,[[.169+j*.06,.036],[.194+j*.06,.036]],light,metal,{warp:([x,y,z])=>[x,y+x*.64,z]})
   break
  case 2:
   for(const s of [-1,1]){
    band(m,[[0,.654,0],[s*.175,.691,0],[s*.221,.709,0],[s*.241,.82,0],[s*.247,.947,0]],.035,trim,metal)
    blade(m,.247*s,.908,.063,.193,trim,.027*s)
   }
   break
  case 3:
   patch(m,[[.031,.817,0],[.197,.743,0],[.271,.625,0],[.322,.758,0],[.35,.982,0],[.301,1.192,0],[.203,1.08,0],[.018,1.056,0]],shade(trim,.747),metal,.057)
   band(m,[[.271,.625,.007],[.322,.758,.008],[.35,.982,.009],[.301,1.192,.001]],.017,'c6d6ef',metal,5)
   lock(m,[[-.024,.969,0,.072],[-.177,.954,.009,.039],[-.258,.772,0,.001]],trim,[0,0,1],metal)
   break
  case 4:
   for(let k=0;k<12;k++)m.at(Y(k*2.39),()=>{
    let r=.234-.011*k
    lock(m,[[0,.563,0,.02],[r*.571,.66,.002,.088],[r*.466,.769,0,.073],[r*.974,.821,.014,.028]],k%2?light:'bc3452',[1,0,0],fabric)
   })
   for(const s of [-1,1])m.at(chain(T(.04*s,.557,0),Z(s*.942),S(.218)),()=>plume(m,'7ba43a','b7d553'))
   break
  case 5:
   for(const s of [-1,1])for(let i=0;i<2;i++){
    const y=.706+i*.252
    m.tube([[.032*i,y,0,.066],[s*.104,y+.088,0,.052],[s*.208,y+.109,-.049,.021],[s*.266,y+.093,-.061,.003]],trim,leather,8)
   }
   break
  case 6:
   for(const s of [-1,1])for(let i=0;i<4;i++)m.at(chain(T(.035*s,.548+i*.061,0),Z(-s*(1.134-i*.182)),S(.268+i*.018)),()=>plume(m,i%2?light:trim,'d8ef93'))
   break
  case 7:
   for(let i=0;i<12;i++){
    const pt=(j,q)=>{
     const k=j/12,t=-1.978+3.99*k,r=.287-.164*sin(k*PI)*q
     return [cos(t)*r-.087,1.034+sin(t)*r,.031*q]
    }
    for(const k of [0,.16])m.face(pt(i,k),pt(i+1,k),pt(i+1,k?.991:.16),pt(i,k?.991:.16),k?trim:'edf7ff',metal)
   }
   m.tube([[0,.589,0,.062],[0,.685,0,.059],[-.018,.794,0,.051],[.018,.866,0,.014]],trim,metal,8)
   jewel(m,-.009,.751,.023,.064,light)
   break
  case 8:
   m.at(chain(T(0,.801,0),X(PI*.5)),()=>m.loft([[-.074,.146],[-.046,.204],[.044,.195],[.076,.158]],16,trim,metal))
   for(let s of [-1,1]){
    stud(m,0,.803,s*.088,.127,light)
    for(let i=0;i<2;i++){
     const up=i?-1:1
     lock(m,[[s*.116,.814,.003,.052],[s*.221,.812+up*.041,0,.051],[s*.271,.818+up*.189,.013,.003]],trim,[0,0,1],metal)
    }
   }
   break
 }
}

function sceptre(m,t,trim,light){
 switch(t){
  case 0:
   band(m,[[0,.608,0],[-.046,.728,0],[.029,.789,.004]],.053,trim)
   jewel(m,.049,.913,.018,.175,light,1.064,trim)
   break
  case 1:
   m.loft([[.645,.119],[.748,.064],[.802,.015],[.879,.075],[.982,.121]],12,light,stone)
   for(let i=0;i<4;i++)m.at(Y(i*PI*.5+.785),()=>band(m,[[0,.661,.121],[0,.791,.099],[0,.994,.12]],.018,'653327',metal))
   for(let j of [.629,.976])m.loft([[j-.021,.125],[j-.009,.168],[j+.022,.141]],12,trim,metal)
   break
  case 2:
   band(m,pick(31,u=>{
    const a=TAU*(u*1.58-.291),r=.037+.149*u
    return [sin(a)*r,.849+cos(a)*r,0,.531+.783*u]
   }),.036,light,stone,7)
   lock(m,[[-.02,.587,0,.061],[-.198,.741,0,.037],[-.222,.964,0,.04],[-.064,1.086,.002,.001]],trim,[0,0,1],metal)
   break
  case 3:
   for(const s of [-1,0,1]){
    band(m,[[0,.624,0],[s*.159,.669,0],[s*.18,.753,0]],.023,'bfd7ed')
    stoneCut(m,s*.174,.873-.046*abs(s),.004,.074,trim,s?2.846:4.15)
   }
   break
  case 4:
   for(const s of [-1,1]){
    lock(m,[[0,.606,0,.047],[s*.227,.761,0,.043],[s*.23,.947,0,.054],[s*.102,1.009,0,.054],[.005,.939,0,.037]],trim,[0,0,1],metal)
    band(m,[[s*.113,.657,0],[s*.271,.702,.017],[s*.281,.645,.026],[s*.242,.611,.019]],.02,trim)
    patch(m,[[0,.635,.066],[s*.208,.82,.055],[s*.176,.963,.051],[s*.103,.981,.06],[0,.904,.088]],s>0?light:shade(light,.674),stone,.122)
   }
   break
  case 5:
   m.loft([[.599,.041],[.678,.12,.038],[.758,.169,.049],[.861,.157,.045],[.902,.108,.043]],9,trim,leather)
   for(let i=0;i<5;i++){
    const x=(i-2)*.066
    m.tube([[x,.824,0,.041],[x*1.18,.939,0,.032],[x*1.39,1.097-.017*(i-2)**2,.043,.028],[x*1.426,1.139-.017*(i-2)**2,.051,.003]],shade(trim,.95+.027*i),metal,8)
   }
   jewel(m,0,.761,.077,.124,light,.645,'232036')
   jewel(m,0,.772,.112,.031,'161322',2.2,light)
   break
  case 6:
   for(const s of [-1,0,1]){
    const x=s*.197,h=s?0:.129
    band(m,[[0,.606,0],[x,.721+h,0],[x+.07,.856+h,0],[x-.025,.883+h,0],[x+.08,1.043+h,0,.076]],.033,trim,stone,6)
    band(m,[[x,.722+h,.027],[x+.07,.857+h,.027],[x-.025,.886+h,.027],[x+.079,1.041+h,.01,.054]],.009,cream,stone,4)
   }
   break
  case 7:
   m.at(chain(T(0,.841,0),Z(.474)),()=>{
    const r=.21
    m.loft(pick(11,k=>[r*cos(PI*k),max(.002,r*sin(PI*k))]),15,light,stone,{shade:(c,j,i)=>shade(c,1+.196*cos(1.75*j)+.086*sin(i))})
    m.at(X(PI*.496),()=>m.loop(0,0,0,.302,.027,trim,metal,22))
    stud(m,.291,0,.044,.054,'ffd277')
   })
   break
  case 8:
   m.at(T(0,.87,0),()=>{
    for(let i=0;i<8;i++)m.at(Z(i*.785398),()=>blade(m,0,0,.077,i%2?.198:.285,i%2?trim:cream))
    jewel(m,0,0,.053,.08,light)
   })
   ribbon(m,0,.511,'ce3931')
   break
 }
}
function branch(m,t,trim,light){
 const stalk=(path,r=.052,c=trim)=>lock(m,path.map(([x,y,z=0,w=1])=>[x,y,z,w*r]),c,[0,0,1],leather)
 const leaf=(x,y,z,r,spin,c=light)=>m.at(chain(T(x,y,z),Z(spin),S(r)),()=>plume(m,c,'bfd74e'))
 switch(t){
  case 0:
   stalk([[0,.617],[-.05,.779],[.082,.844],[.066,.993],[.133,1.091,-.019,.31]])
   for(const s of [-1,1]){
    stalk([[0,.706],[s*.164,.869-.119*s],[s*.244,.914-.098*s,.012,.266]],.03)
    leaf(s*.142,.863-.117*s,.003,.198,-s*.566)
    leaf(s*.14,.816-.117*s,.019,.157,-s*1.466)
   }
   break
  case 1:
   for(let s of [-1,1])stalk([[0,.593],[s*.187,.784],[s*.231,.937],[s*.174,1.092,0,.376]])
   for(let [x,y] of [[-.085,.84],[.072,.84],[0,.972]]){
    const hex=pick(6,(u,i)=>[x+.092*sin(i*TAU/6),y+.092*cos(i*TAU/6),.036])
    patch(m,hex,light,stone,.078)
    band(m,[...hex,hex[0]],.012,'ffe093',stone)
   }
   break
  case 2:
   stalk([[0,.577],[-.042,.912],[.036,1.078],[.203,1.098],[.281,.948],[.192,.888,.03,.573]])
   for(let i=0;i<4;i++)band(m,[[-.071,.662+i*.068,.037],[-.012,.657+i*.068,.053],[.006,.657+i*.068,.041]],.009,'60402e',leather,4)
   m.loop(.185,.851,.034,.033,.011,gold,metal,9)
   m.loft([[.663,.128,.116,.18,.027],[.685,.134,.123,.18,.027],[.715,.103,.099,.18,.027],[.789,.087,.086,.18,.027],[.819,.041,.046,.18,.027]],12,light,metal)
   stud(m,.183,.649,.03,.037,gold)
   break
  case 3:
   stalk([[0,.604],[-.086,.721],[.069,.738],[.179,.782,.004,.228]],.071)
   m.loft([[.721,.087,.09],[.757,.143,.122],[.848,.133,.146],[.944,.112,.147],[.986,.076,.083]],10,light,leather)
   for(const s of [-1,1]){
    stud(m,s*.123,.796,.008,.069,shade(light,.723))
    stud(m,s*.079,.961,.072,.054,cream)
    stud(m,s*.079,.962,.103,.029,'252432')
    band(m,[[s*.101,.859,.088],[s*.071,.752,.139],[s*.113,.748,.153]],.019,light,leather)
   }
   band(m,[[-.091,.887,.111],[0,.861,.151],[.091,.887,.111]],.007,'283239',leather)
   break
  case 4:
   m.loft([[.531,.069],[.686,.093,.076,.039],[.813,.049,.061,-.021],[.898,.087,.079]],9,'f0d7b5',leather)
   m.loft([[.789,.137],[.828,.269],[.847,.277],[.973,.221],[1.079,.138],[1.12,.044]],15,light,leather,{shade:(c,j)=>j<2?'fdd7b0':c})
   for(let i=0;i<7;i++)m.at(Y(i*2.39),()=>stud(m,0,.944,.231,.047,'ecd7ff'))
   break
  case 5:
   for(let s of [-1,1])m.tube([[.017*s,.577,0,.076],[.226*s,.824,0,.068],[.237*s,.983,.009,.041],[.152*s,1.138,.061,.003]],trim,leather,8)
   break
  case 6:
   for(let i=0;i<7;i++){
    const x=.286*sin(i*5.467),z=.157*cos(i*5.467),h=.929+.127*cos(i*1.427)
    stalk([[0,.604],[x*.552,.791,z*.494],[x,h,z,.217]],.026)
    m.at(chain(T(x,h,z),Y(.45*cos(i*5.467)),Z(.39*i)),()=>{
     for(let j=0;j<5;j++)m.at(Z(j*TAU/5),()=>patch(m,[[0,0,0],[-.033,.05,.009],[0,.106,.017],[.038,.052,.022]],j%2?light:'ff7492',fabric,.023))
     stud(m,0,0,.032,.024,cream)
    })
   }
   break
  case 7:
   stalk([[0,.579],[-.176,.677],[-.183,.931],[.038,1.132],[.061,1.206,0,.116]],.062)
   stalk([[-.146,.667],[.127,.701,.012],[.183,.847,.015],[.139,1.009,.013,.156]],.052)
   m.loft([[.773,.043],[.849,.098],[.909,.077],[1.107,.002]],9,light,stone,{smooth:false})
   break
  case 8:
   m.loft([[.701,.063],[.741,.119],[.827,.157],[.941,.112],[1.016,.071],[1.041,.032]],11,light,metal,{smooth:false})
   for(let s of [-1,1]){
    stalk([[0,.578],[s*.219,.743],[s*.211,.942],[s*.105,1.032],[0,1.064,0,.306]],.042)
    for(let j=0;j<3;j++)leaf(s*(j===2?.162:.194),.689+j*.144,.042,.171,-s*(.563+.274*j))
   }
   break
 }
}
function bow(m,t,base,trim,light){
 for(let side of [-1,1]){
  const h=t===3?.737:t===5?.702:t===2?.759:.799
  const curve=t===4?.098:t===1?.036:0
  const path=[[0,0,0,.026],[.036+curve,side*.224,0,.047],[.012+curve,side*.383,.019,.054],[-.086,side*.567,.022,.042],[-.211,side*h,0,.022]]
  lock(m,path,trim,[0,0,1],leather)
  band(m,path.map(([x,y,z,r])=>[x-.021,y,z,r*14]),.023,base,leather,6)
  if(t===1)m.at(chain(T(-.158,side*.654,.003),Z(side*.474),S(.222,.222*side,.222)),()=>plume(m,'95b625',cream))
  if(t===2)band(m,pick(16,u=>{
   const a=TAU*u*1.082,r=.124-.083*u
   return [-.094+r*cos(a),side*(h+r*sin(a)),0,1-.612*u]
  }),.041,trim,leather)
  if(t===3){
   for(let j=0;j<4;j++){
    const x=.064-.013*j*j,y=side*(.222+j*.122)
    lock(m,[[x-.049,y,0,.034],[x+.035,y+.047*side,0,.031],[x+.083,y+.069*side,.009,.001]],cream,[0,0,1],leather)
   }
   stud(m,-.209,side*h,0,.061,light)
  }
  if(t===4){
   stud(m,-.217,side*h,0,.044,light)
   m.at(T(.126,side*.264,0),()=>{
    for(let i=0;i<9;i++)m.at(Z(i*TAU/9),()=>patch(m,[[-.024,.075,0],[-.032,.139,.036],[.022,.134,.032],[.019,.063,.029]],trim,metal,.062))
    m.loop(0,0,0,.079,.031,light,metal,12)
    stud(m,0,0,.016,.047,base)
   })
  }
  if(t===5)for(let j=0;j<4;j++){
   const k=j*.055
   patch(m,[[-.064+k*.78,side*(.534-k),.021],[.079,side*(.667-k),.032],[.183+k*.39,side*(.694-k),.012],[.107,side*(.613-k),.039]],j%2?light:trim,fabric,.031)
  }
  if(t===6)m.at(chain(T(-.17,side*.742,0),Z(.481*side)),()=>stoneCut(m,0,0,0,.085,light,1.763))
  if(t===7){
   lock(m,[[.036,side*.138,0,.038],[.041,side*.322,0,.124],[-.076,side*.499,0,.143],[-.146,side*.707,0,.067]],trim,[0,0,1],fabric)
   for(let k=0;k<4;k++){
    const h=k*.032
    lock(m,[[-.133+h,side*(.6-.131*(k%2)),0,.043],[-.137+h*.3,side*.679,.036,.083],[-.216,side*.83,.003,.003]],k%2?cream:light,[0,0,1],fabric)
   }
  }
  if(t===8){
   for(let j=-1;j<=1;j++)m.at(chain(T(-.087,side*.582,.034),Z(side*(.521+j*.413)),S(.337,.337*side,.337)),()=>{
    plume(m,j?'178889':light,'48e2c9')
    jewel(m,0,.496,.087,.135,'144a9b',1.494,gold)
   })
  }
  const normal=[0,0,1]
  const n=m.vertex([-.211,side*h,-.004],normal,[0,0],cream,ink)
  m.vertex([-.211,side*h,.004],normal,[1,0],cream,ink)
  m.part(22,()=>{
   m.vertex([.003,0,.003],normal,[1,1],cream,ink)
   m.vertex([-.003,0,-.003],normal,[0,1],cream,ink)
  })
  m.tri(n,n+1,n+2);m.tri(n,n+2,n+3)
 }
 m.loft([[-.17,.029],[-.14,.043],[.13,.04],[.176,.029]],9,belt,leather)
 for(let i=0;i<7;i++)ring(m,[[-.139+i*.041,.043],[-.116+i*.041,.044]],t===0?cream:i%2?base:boot,leather,{sides:8,warp:([x,y,z])=>[x,y+.264*x,z]})
 if(t===3){
  stud(m,0,.134,.046,.078,cream)
  for(const s of [-1,1]){
   stud(m,s*.036,.145,.093,.027,sole)
   band(m,[[s*.017,.113,.087],[s*.017,.043,.083]],.013,cream,leather)
  }
 }
}
export function armament(m,a){
 const {tier:t,c}=armory[a.gear.weapon]
 const [base,,trim,light]=a.palette
 if(c===0)spear(m,t,trim,light)
 if(c===1)sceptre(m,t,trim,light)
 if(c===2)branch(m,t,trim,light)
 if(c===3)bow(m,t,base,trim,light)
}
