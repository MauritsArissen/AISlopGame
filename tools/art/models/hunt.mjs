// The old wood and shore packs. Each pelt has a shadow, a mantle, a
// bib and an iris. The anatomy and ornaments are cut to the individual
// species, so silhouettes remain distinct in moonlight and in portraits.
import {Mesh,dye} from '../render/mesh.mjs'
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {emblem,gem,gilt,edge,leather} from './regalia.mjs'
const {cos,sin,abs}=Math
const black='211626',ivory='fff1cc'
const fur=-14,bone=-11,metal=-12
const pelts={
 wolf:['a05238','482b2c','edbd86','ffb12b'],
 dire:['484b72','24192f','aeb2cb','ff5627'],
 honey:['d78920','63382d','ffe698','92df87'],
 fenwolf:['a33a32','33212c','f28b62','f9c742'],
 rime:['93b6d2','334161','edfaff','13dfee'],
 dune:['d39c5a','754332','fff2be','42cdda'],
 dusk:['54336c','271c40','c78dda','8ffcdf'],
 thorn:['513676','271b42','cb8cf3','ffcd55'],
 spirit:['2e918e','173b4c','b6f9d8','85fff0'],
 boar:['81402a','3a1c27','e5a165','ffad28'],
 alpha:['61364a','27182e','d58048','ff621b'],
 tusker:['ac5729','663126','efb05d','a7bd49'],
 orchard:['833a24','46232c','ffb32e','b9d65b'],
 slag:['413348','221728','ce5536','ff8625'],
 tide:['387479','153547','8ac4bc','ebe54d'],
 surf:['286577','172941','47cccf','fff07b'],
}
export const huntKinds=Object.keys(pelts)
const sides=[-1,1]
const band=(m,rows,c,n=16,tex=fur,opts)=>m.at(X(PI/2),()=>m.loft(rows,n,c,tex,opts))
function fang(m,p,c=ivory){m.tube(p,c,bone,9)}
function eye(m,s,boar,light,trim){
 const r=.059
 m.at(chain(T(s*(boar?.229:.156),boar?.071:.052,boar?.224:.194),Y(s*.724),Z(s*.319),S(r)),()=>{
  // Dark almond-shaped sockets, a strip of painted iris and a single catchlight.
  band(m,[[-.56,.94,.54],[.02,1.21,.821],[.58,.85,.58],[.72,.59,.395]],black,13)
  band(m,[[.54,.785,.541],[.716,.699,.489],[.809,.436,.342]],light,12,-2)
  band(m,[[.776,.286,.462],[.851,.213,.347]],black,9,-13)
  gem(m,-s*.233,.259,.897,.168,'ffffec')
  m.tube([[-s*1.038,-.012,.442,.161],[s*.06,.578,.581,.336],[s*.899,.639,.533,.26],[s*1.611,.654,.322,.046]],trim,fur,7)
  m.tube([[-s*.862,-.159,.344,.054],[s*.127,-.559,.442,.107],[s*.89,-.389,.311,.117],[s*1.451,-.211,.141,.02]],black,fur,7)
 })
}
function head(m,key,p,b){
 const [coat,mane,pale,light]=p
 const dark=dye(mane,.83)
 const boss=['alpha','orchard','surf','thorn'].includes(key)
 const jackal=key==='dune'
 const frost=key==='rime'
 m.part(1,()=>{
  // A wedge through the temples, a brow break, then the bridge of the nose.
  band(m,b?[
   [-.23,.131,.15],[-.145,.243,.226],[-.04,.291,.294],[.084,.283,.271],[.172,.237,.221,0,.026],
   [.229,.197,.167,0,.048],[.343,.157,.126,0,.06],[.499,.192,.139,0,.051],[.535,.192,.114,0,.054]
  ]:[
   [-.212,.084,.093],[-.13,.221,.208],[-.03,.256,.242],[.101,.216,.213],[.169,.184,.174,0,.011],
   [.233,.119,.118,0,.024],[.301,.116,.087,0,.056],[.361,.115,.083,0,.07],[.488,.091,.069,0,.072]
  ],coat,18,fur,{shade:(c,j,i)=>dye(c,.89-.18*cos(i*TAU/18))})
  const nose=b?.527:.476
  if(b){
   band(m,[[.473,.185,.127,0,.057],[.513,.218,.153,0,.042],[.563,.207,.138,0,.041],[.579,.194,.117,0,.043]],key==='alpha'?'c06d36':'c97361',16,key==='alpha'?metal:fur,{power:.74})
   for(const s of sides){
    band(m,[[.576,.057,.068,s*.095,.027],[.595,.047,.056,s*.096,.027]],dark,9)
    m.tube([[s*.148,-.004,.475,.041],[s*.193,-.014,.343,.037],[s*.21,.014,.261,.005]],pale,fur)
    m.tube([[s*.153,.193,.018,.082],[s*.088,.117,.17,.052],[s*.103,.061,.274,.007]],pale,fur)
    m.tube([[s*.155,-.106,.266,.093],[s*.253,-.083,.113,.111],[s*.371,-.121,.017,.007]],mane,fur)
    for(let i=0;i<3;i++)m.tube([[s*.239,-.008-i*.06,.123,.068],[s*.269,-.061-i*.055,.052,.065],[s*(.401-i*.026),-.04-i*.091,-.147,.003]],i%2?pale:coat,fur)
    if(boss||key==='slag')fang(m,[[s*.127,-.181,.472,.05],[s*.197,-.14,.523,.056],[s*.237,-.043,.549,.034],[s*.234,.072,.564,.004]],key==='slag'?light:ivory)
    const length=boss?.389:key==='tusker'?.315:.252
    const path=[[s*.119,-.177,.29,.085],[s*.252,-.175,.349,.089],[s*.331,-.087,.421,.074],[s*.35,.063,.453,.055],[s*.31,length*.67,.427,.036],[s*.232,length,.378,.004]]
    if(boss){
     m.tube(path.slice(0,4),key==='surf'?'8de7cd':key==='alpha'?'de7b36':'b27a44',metal,9)
     m.tube([path[2],path[3]].map(([x,y,z,r])=>[x,y,z,r*1.16]),gilt,metal,9)
     fang(m,path.slice(3))
    }else fang(m,path,key==='slag'?light:ivory)
    if(key==='alpha'){
     m.tube([[s*.021,.212,.176,.022],[s*.143,.126,.194,.032],[s*.223,.126,.154,.034],[s*.277,.226,.025,.007]],gilt,metal)
     m.tube([[s*.132,-.162,.24,.082],[s*.147,-.131,.349,.059],[s*.156,-.113,.51,.041]],'ce682b',metal)
     gem(m,s*.183,-.155,.287,.038,'ffca32')
    }
   }
   if(key==='alpha'||key==='tusker')m.loop(0,-.17,nose+.083,.089,.018,gilt,metal,13)
  }else{
   // Cream muzzle pads meet below the dark triangular nose. The lip line
   // remains visible even when the lower jaw closes at rest.
   for(const s of sides){
    band(m,[[.206,.057,.073,s*.092,.087],[.297,.071,.061,s*.068,.089],[.408,.063,.049,s*.063,.095],[.477,.044,.032,s*.04,.09]],pale,12)
    m.tube([[s*.164,-.086,.199,.013],[s*.123,-.119,.299,.019],[s*.091,-.126,.434,.012],[s*.013,-.118,.488,.013]],black,fur,6)
    for(let j=0;j<3;j++){
     let z=.316+.041*j
     m.tube([[s*(.127-.006*j),-.086-(j%2)*.012,z,.009],[s*(.139-.006*j),-.086-(j%2)*.012,z,.007]],mane,fur,5)
    }
    const l=key==='dire'||key==='fenwolf'||key==='thorn'?.127:.068
    fang(m,[[s*.101,-.112,.361,.024],[s*.102,-.151,.365,.019],[s*.098,-.152-l*.7,.356,.011],[s*.094,-.156-l,.337,.001]])
    fang(m,[[s*.116,-.121,.272,.017],[s*.114,-.168,.288,.002]])
    for(let j=0;j<4;j++){
     const y=.039-j*.041
     m.tube([[s*.119,y,.153,.079],[s*.211,y-.037,.081,.082],[s*.284,y-.045,.012,.06],[s*(.335-j*.025),y-.029-.041*j,-.139-j*.023,.004]],j===0||j===3?mane:pale,fur,8)
    }
    m.tube([[s*.143,.131,.091,.061],[s*.156,.121,.173,.044],[s*.079,.057,.221,.009]],pale,fur,7)
    m.tube([[s*.157,.065,.187,.041],[s*.185,.018,.168,.042],[s*.241,-.056,.118,.004]],mane,fur,7)
   }
   band(m,[[.418,.093,.058,0,.044],[.467,.101,.063,0,.039],[.496,.094,.051,0,.043],[.521,.062,.032,0,.055]],black,12,fur,{power:.79})
   for(const s of sides)band(m,[[.504,.022,.014,s*.05,.039],[.521,.016,.009,s*.049,.043]],'0d101f',9)
   m.tube([[0,.193,.092,.049],[0,.167,.139,.034],[0,.104,.213,.028],[0,.019,.296,.009]],pale,fur)
  }
  for(const s of sides)eye(m,s,b,light,mane)
  if(frost||key==='dusk'||key==='spirit'||key==='thorn'){
   emblem(m,0,.136,.203,.093,edge,light,1)
  }
  if(key==='honey'){
   for(let i=-1;i<=1;i++)m.tube([[i*.069,.189,.003,.055],[i*.075,.257,.081,.05],[i*.095,.163,.214,.006]],i?mane:edge,fur)
  }
  if(key==='fenwolf'||key==='dire')for(let j=0;j<2;j++)m.tube([[-.097-j*.061,.143,.174,.017],[-.14-j*.046,.081,.21,.012],[-.195-j*.031,-.04,.175,.003]],'dd5947',fur)
 })
 // Hinged jaw and pinnae let the pack breathe, snarl and flatten its ears.
 m.part(11,()=>{
  const length=b?.504:.437
  band(m,[[.087,.083,.061,0,.123],[.166,b?.183:.147,.08,0,.161],[.298,b?.161:.11,.063,0,.175],[length-.031,b?.139:.079,.049,0,.158],[length,b?.093:.042,.026,0,.147]],b?coat:pale,13)
  band(m,[[.181,.121,.035,0,.118],[.286,.103,.043,0,.136],[length-.019,b?.127:.07,.029,0,.132]],'4f1728',12)
  if(!b)for(const s of sides)fang(m,[[s*.084,-.174,.332,.018],[s*.089,-.115,.35,.002]])
  if(key==='alpha')band(m,[[.194,.164,.049,0,.196],[.332,.169,.058,0,.187],[.506,.139,.049,0,.172]],'c27038',12,metal)
 })
 for(const [i,s] of sides.entries())m.part(12+i,()=>{
  const y=jackal?.426:b?.212:.286
  const spread=jackal?.174:b?.261:.142
  m.tube([[0,-.03,0,.104],[s*.045,.098,-.025,.108],[s*spread*.83,y*.79,-.063,.06],[s*spread,y,-.066,.007]],mane,fur,9,.571)
  m.tube([[s*.011,.029,.035,.044],[s*.06,.112,.028,.058],[s*spread*.81,y*.803,-.026,.006]],b?'e28b6e':key==='spirit'?light:'d98478',fur,6,.421)
  m.tube([[-s*.063,.076,.031,.023],[s*.019,.131,.025,.035],[s*.119,.128,.004,.002]],pale,fur)
  if(key==='fenwolf'||key==='tide'||key==='dune')m.loop(s*.146,.116,0,.039,.009,gilt,metal,9,1.19)
 })
}


function coat(m,key,p,b){
 const [body,mane,bib,light]=p
 const slim=key==='dune'||key==='spirit'
 const thick=key==='rime'||key==='fenwolf'
 const crown=key==='slag'||key==='thorn'||key==='spirit'
 const white=key==='rime'||key==='dune'
 // Separate pelvic and pectoral masses linked by a tucked waist.
 band(m,b?[
  [-.861,.041,.087,0,-.015],[-.738,.246,.256],[-.556,.344,.362],[-.339,.332,.367],
  [-.077,.347,.413],[.177,.366,.448],[.348,.408,.491,0,-.041],[.495,.393,.461,0,-.068],
  [.648,.284,.357,0,-.109],[.829,.179,.239,0,-.146],[.894,.128,.116,0,-.146]
 ]:[
  [-.839,.081,.099,0,-.053],[-.727,.211,.218,0,-.036],[-.589,.272,.316],
  [-.375,.211,.244,0,-.043],[-.147,.192,.216,0,-.053],[.035,.212,.274],
  [.224,.256,.336],[.428,.297,.391],[.566,.268,.368,0,-.047],[.717,.198,.257,0,-.123],
  [.834,.119,.122,0,-.16]
 ].map(([z,w,h,...a])=>[z,w*(slim?.89:thick?1.13:1),h*(slim?.921:1),...a]),20,fur,{shade:(c,j,i)=>{
  const flank=cos(i*TAU/20)
  return flank>.73?dye(bib,.836-.1*flank):flank<-.578?dye(mane,1.08):dye(body,1-.184*flank)
 }})
 for(const s of sides){
  // Layer overlapping teardrop locks from the shoulders down to the chest.
  for(let i=0;i<6;i++){
   const k=i*.077,z=.559-.027*i
   const x=(b?.271:slim?.147:.193)*s,w=(b?.127:slim?.077:.102)
   m.tube([[x,.324-k,z,w*.76],[x+s*.083,.241-k,z+.041,w],[x+s*.132,.221-k*1.16,z-.04,w*.71],[x+s*(.166-.009*i),.206-k*1.25,z-.228-k*.23,.004]],
    dye(i<2?mane:i===2?body:bib,.98-i*.02),fur,8)
  }
  for(let i=0;i<4;i++){
   const x=i*.051*s,y=.199-i*.056
   m.tube([[x,y,.678,.092],[x*.944,y-.121,.749,.117],[x*.868,y-.26,.708,.081],[x*.692,y-.394,.66,.004]],i%2?dye(bib,.88):bib,fur,7)
  }
  for(let i=0;i<4;i++){
   const a=i/4,z=.247-a*.47
   let x=b?.353:.231-a*.051
   m.tube([[s*(x-.027),b?.281:.182,z,.067],[s*x,.073,z+.026,.041],[s*(x+.021),-.059+.05*a,z+.14,.006]],i===2?bib:mane,fur,6)
  }
  if(key==='dusk'||key==='tide'||key==='spirit'||key==='thorn')for(let j=0;j<4;j++){
   const z=.457-j*.115
   gem(m,s*((b?.393:.264)+(j?0:.062)),.069-j*.021,z,.036-j*.004,light,1.54)
  }
 }
 for(let i=0;i<12;i++){
  const t=i/11,z=-.677+1.276*t,h=(b?.207:.169)+t*(b?.193:.171)+.054*cos(t*5)
  let k=(.65+sin(t*2.35)*.48)*(b?1.14:slim?.661:1.)
  const arc=(b?.211:.17)*k
  m.tube([[0,h-.141,z,.117*k],[0,h-.039,z-.063,.144*k],[.026*sin(i*2),h+.071*k,z-.128,.083*k],[.024*sin(i*3),h+arc,z-.279,.005]],dye(mane,.83+.126*(i%3)),fur,8,1.29)
  if(i>=3&&(crown||key==='alpha')&&i%2){
   const clr=key==='alpha'?'b26c36':i===5?light:bib
   m.tube([[0,h,z-.04,.085],[0,h+.164,z-.125,.075],[0,h+.226+.111*t,z-.244,.008]],clr,metal,6)
  }
 }
}
function legs(m,key,p,b){
 const [body,mane,bib]=p
 for(let i=0;i<4;i++){
  const rear=i>=2,s=i%2===0?-1:1,leg=2+i*2
  const joint=rear?.098:-.065
  // Expose the shoulder blade, front knee and the reverse angle of the hock.
  m.part(leg,()=>{
   m.loft([[-.422,.064,.061,0,joint],[-.341,.091,.098,0,joint],[-.224,.117,.148,0,rear?.053:-.016],
    [-.093,b?.18:.144,.207,0,.026],[.071,b?.194:.136,.208],[.232,.101,.122,-s*.014,rear?-.067:-.02],[.284,.021,.037,-s*.029,-.094]],12,body,fur,{shade:(c,j)=>j<2?mane:c})
   m.tube([[s*.061,.109,rear?-.061:.044,.081],[s*.121,.028,-.057,.096],[s*.133,-.092,-.088,.05],[s*.113,-.229,-.173,.005]],dye(body,1.103),fur,7)
  })
  m.part(leg+1,()=>{
   const bent=rear?-.145:.053
   m.loft([[-.354,.071,.061,0,bent],[-.271,.062,.059,0,bent*1.119],[-.203,.082,.084,0,bent*1.13],[-.137,.061,.084,0,bent*.54],[-.066,.071,.085],[.059,.071,.077]],10,mane,fur)
   m.tube([[0,-.112,bent*.71-.036,.056],[.012,-.194,bent*1.123-.076,.042],[s*.021,-.231,bent*1.29-.124,.002]],b?body:bib,fur)
   if(['alpha','surf','fenwolf','spirit'].includes(key)&&!rear){
    m.loft([[-.222,.083,.086,0,bent],[-.212,.09,.093,0,bent],[-.15,.082,.092,0,.024]],10,key==='spirit'?p[3]:gilt,metal)
    gem(m,0,-.175,.126,.032,p[3],1.29)
   }
  })
  m.part(16+i,()=>{
   if(b){
    m.loft([[-.083,.097,.119,0,.024],[-.013,.111,.131,0,.023],[.073,.066,.072]],10,black,fur,{power:.73})
    for(const n of sides)m.loft([[-.088,.058,.081,n*.057,.091],[-.015,.056,.106,n*.053,.065],[.034,.046,.069,n*.047,.044]],9,dye(mane,1.17),fur)
   }else{
    m.loft([[-.079,.089,.129,0,.04],[-.024,.112,.14,0,.051],[.047,.091,.097,0,.011],[.094,.067,.081]],11,bib,fur)
    for(let j=-1;j<2;j++){
     let x=j*.064,z=.099-.023*abs(j)
     m.loft([[-.082,.04,.05,x,z+.038],[-.049,.057,.086,x,z+.031],[.007,.036,.068,x*.97,z+.014]],8,j===0?bib:dye(bib,.87),fur)
     m.tube([[x,-.037,z+.093,.019],[x*1.079,-.054,z+.125,.014],[x*1.099,-.078,z+.156,.001]],black,fur,6)
    }
   }
  })
 }
}
function tail(m,key,p,b){
 const [body,mane,bib,light]=p
 m.part(10,()=>{
  if(b){
   const path=[]
   for(let j=0;j<21;j++){
    const a=TAU*j/16,r=.129-j*.0044
    path.push([.05*sin(a*.6),.061-r*cos(a),-.146-r*sin(a),.024-j*.00058])
   }
   m.tube([[0,0,0,.032],...path],body,fur,7)
   m.tube([path.at(-2),[.031,.057,-.286,.046],[.049,.076,-.361,.003]],mane,fur)
   return
  }
  m.tube([[0,.01,0,.072],[0,-.047,-.129,.098],[0,-.086,-.281,.127],[0,-.092,-.354,.12]],mane,fur,10)
 })
 if(b)return
 m.part(14,()=>{
  m.tube([[0,0,.051,.101],[0,-.007,-.115,.158],[0,-.019,-.281,.14],[0,-.034,-.367,.096]],mane,fur,11)
  for(const s of sides)for(let i=0;i<3;i++)m.tube([[s*.071,.04-.044*i,.024,.046],[s*.101,.076-.072*i,-.133,.06],[s*.154,.05-i*.095,-.306,.002]],i===2?bib:body,fur)
 })
 m.part(15,()=>{
  m.tube([[0,0,.05,.101],[0,-.003,-.062,.116],[0,.015,-.169,.087],[0,.082,-.281,.053],[0,.151,-.371,.002]],key==='spirit'?light:bib,fur,10)
  m.tube([[0,.031,.011,.08],[0,.07,-.127,.065],[0,.125,-.24,.006]],mane,fur)
 })
}


function regalia(m,key,p,b){
 const [coat,mane,pale,core]=p
 const salt=key==='tide'||key==='surf'
 const royal=key==='surf'||key==='thorn'||key==='orchard'
 const iron=key==='alpha'||key==='slag'
 if(royal||iron||salt||key==='fenwolf'||key==='spirit'){
  const c=iron?'8e4626':salt?'cee4e5':key==='thorn'?'63519d':'a7602f'
  const k=b?.431:.328
  m.at(chain(T(0,.096,.439),X(1.02)),()=>{
   m.loft([[-.069,k,k*1.196],[.047,k*1.041,k*1.21],[.086,k*.98,k*1.2]],16,c,metal)
   for(let j=0;j<12;j++)m.at(Y(j*TAU/12),()=>{
    let z=k*1.223/Math.hypot(sin(j*TAU/12)*1.201,cos(j*TAU/12))
    gem(m,0,.001,z,.041,j%2?edge:core)
   })
  })
 }
 if(salt||iron||royal)for(const s of sides){
  // The old ferry chain, a shell of sea scales, or a rind of bark.
  const plates=b?4:2
  for(let i=0;i<plates;i++){
   const k=i/(plates-1)
   const z=.331-.231*i,c=salt?i%2?'397880':'5fabad':iron?i%2?'664151':'4b3142':i%2?'99551a':'8c422b'
   m.at(chain(T(s*(b?.336:.283),.143-.109*k,z),Y(s*1.528),Z(-s*.013),X(-.291)),()=>{
    const shape=[[-.169,.106],[0,.3],[.177,.154],[.141,-.103],[.071,-.178],[0,-.238],[-.11,-.149]]
    for(const [k,d,h] of [[1,.074,iron?'b8652e':salt?ivory:gilt],[.82,.094,c]])m.relief(shape.map(([x,y])=>[x*k,y*k,d]),.037,h,metal)
    if(i===0&&royal)emblem(m,0,.033,.116,.147,gilt,core,3)
    else gem(m,.008,-.018,.116,.041,core,1.43)
   })
  }
 }
 if(key==='alpha'){
  m.part(1,()=>{
   m.relief([[-.126,.208,.163],[0,.311,.071],[.126,.208,.163],[.046,.043,.345],[0,.007,.449],[-.046,.043,.345]],.083,'b7622f',metal)
   gem(m,0,.156,.238,.084,core,1.21)
  })
 }
 if(key==='thorn'||key==='rime'||key==='orchard'||key==='spirit'){
  m.part(1,()=>{
   const low=key==='spirit'||key==='rime',gold=key==='orchard'
   const antler=gold?'784329':low?'98d2f3':'bd895b',tip=low?'e1fcff':edge
   for(const s of sides)m.at(S(low?.732:1),()=>{
    m.tube([[.103*s,.162,-.042,.087],[s*.213,.291,-.14,.074],[s*.32,.401,-.242,.062],[s*.479,.447,-.287,.039],[s*.619,.595,-.289,.025],[s*.674,.738,-.267,.002]],antler,metal,8)
    for(let i=0;i<3;i++){
     const x=.207+i*.138,y=.281+.071*i,z=-.14-.061*i
     m.tube([[s*x,y,z,.048],[s*(x+.024),y+.134,z-.034,.041],[s*(x-.033),y+.235,z-.016,.028],[s*(x-.041),y+.296,z+.027,.004]],i%2?tip:antler,metal,7)
     if(!low)gem(m,s*x,y+.246,z-.012,.047,core,1.458)
    }
   })
   if(gold)for(let i=-1;i<=1;i++)m.tube([[i*.069,.242,.067,.054],[i*.117,.368,.119,.068],[i*.166,.409,.132,.002]],i?'b6cb4a':'e84f18',fur,6)
  })
 }
 if(salt||key==='dusk'||key==='thorn'){
  for(let i=0;i<7;i++){
   let z=.441-i*.127,y=(b?.359:.211)-i*.011,h=.17+.17*sin(i*1.36)
   m.at(chain(T(0,y,z),Y(-PI/2)),()=>{
    m.relief([[-.118,.014],[.059,h+.256],[.116,h+.089],[.136,.055],[.081,-.018]],.019,i%2?pale:coat,fur)
    if(i%2===0)m.tube([[-.116,.016,.009,.025],[.057,h+.253,.009,.006]],core,-2,6)
   })
  }
  if(key==='surf')m.part(1,()=>{
   for(let s of sides)for(let i=0;i<4;i++)m.tube([[s*.089,.188,.052,.059],[s*(.214+i*.061),.233+i*.058,-.04,.061],[s*(.298+i*.058),.28+i*.092,-.088,.002]],i%2?edge:'fd785e',metal)
  })
 }
 if(key==='honey'||key==='tusker'){
  for(const s of sides)for(let i=0;i<4;i++)m.tube([[s*(b?.364:.236),.234,.252-.166*i,.056],[s*(b?.357:.212),.078,.279-.166*i,.047],[s*(b?.361:.217),-.059,.277-.166*i,.009]],'edb43d',metal,6)
 }
}
export function hunted(key){
 const m=new Mesh(),p=pelts[key]
 const boar=['boar','tusker','alpha','orchard','tide','surf','slag'].includes(key)
 coat(m,key,p,boar)
 head(m,key,p,boar)
 legs(m,key,p,boar)
 tail(m,key,p,boar)
 regalia(m,key,p,boar)
 return m
}
