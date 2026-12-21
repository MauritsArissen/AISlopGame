import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {shade,lock,band,stud,ring,patch,stoneCut,stone,ink,fabric,metal,leather,cream,gold,boot,belt,sole,surface} from './sculpt.mjs'
import {jewel,clasp,pocket,crest,plume} from './insignia.mjs'
import {mainHand,offHand} from './weapons.mjs'
const {abs,cos,sin}=Math

function book(m,a){
 m.at(chain(T(0,.044,.036),X(-.79),Y(.02),Z(-.13)),()=>{
  for(let s of [-1,1])m.at(chain(Z(s*.236),T(s*.127,0,0)),()=>{
   m.timber(0,0,0,.266,.035,.317,'602f24',leather)
   m.timber(0,.035,0,.231,.049,.297,'dbc791',fabric)
   for(let j=0;j<7;j++){
    const z=-.104+.033*j
    band(m,[[-.081,.061,z],[.064+.017*cos(j*2.7),.061,z]],.0042,'74553e',ink,4)
   }
  })
 })
}
function tool(m,a,side){
 const [cloth,deep,trim,light,steel]=a.palette
 if(side===1){
  if(a.job==='scholar')book(m,a)
  if(a.job==='herbalist'){
   m.loft([[-.064,.037],[-.034,.058],[.001,.059],[.042,.022],[.093,.022]],10,'42bc86',stone)
   m.loft([[.083,.032],[.114,.029]],10,'a87a4a',leather)
   ring(m,[[.064,.029],[.082,.031]],trim)
  }
  if(a.job==='keeper'){
   m.loop(0,0,0,.051,.011,gold,metal,12)
   m.loft([[-.218,.108],[-.187,.092],[-.122,.079],[-.078,.069],[-.054,.031]],14,'c49247',metal)
   ring(m,[[-.223,.116],[-.203,.107]],cream)
   stud(m,0,-.224,0,.033)
  }
  return
 }
 switch(a.job){
  case 'smith':
   m.loft([[-.226,.027],[-.019,.032],[.238,.034]],9,'71432e',leather)
   m.at(chain(T(0,.222,0),Z(PI/2)),()=>{
    m.loft([[-.217,.073,.079],[-.199,.091,.092],[-.147,.087,.089],[-.103,.069,.076],[.084,.072,.077],[.223,.034,.057]],8,'43414a',metal,{power:.57})
    ring(m,[[-.161,.094,.099],[-.128,.091,.094]],'b17a47',metal)
    ring(m,[[.027,.081,.087],[.049,.081,.087]],'8a653d',metal)
   })
   break
  case 'captain':case 'keeper':case 'ferry':
   band(m,[[0,-.861,0],[.011,-.286,0],[0,.144,0],[.022,.88,0]],.031,'704026',leather,10)
   for(let y of [-.801,.706,.771])ring(m,[[y,.042],[y+.044,.046]],trim)
   if(a.job==='captain')patch(m,[[0,1.249,.013],[.076,.923,.017],[0,.798,.031],[-.075,.923,.018]],steel,metal,.046)
   if(a.job==='keeper'){
    m.loop(.021,.916,0,.115,.021,trim,metal,15,1.14)
    jewel(m,.017,.914,.025,.048,light)
   }
   if(a.job==='ferry')patch(m,[[.017,.691],[.106,.868],[.094,1.116],[-.091,1.091],[-.08,.884]],'9c5e33',leather,.049)
   break
  case 'herbalist':
   for(let i=0;i<5;i++){
    const x=(i-2)*.054,y=.207+.065*cos(i*4.3)
    band(m,[[0,-.108,0],[0,.038,0],[x,y,0]],.009,'668841',fabric)
    m.at(chain(T(x,y,0),Z(i*.66),S(.1)),()=>plume(m,'92bf5e',cream))
    stoneCut(m,x,y,0,.032,i%2?'eca0ab':'ccd587')
   }
   break
  case 'miller':
   m.at(Z(-.28),()=>{
    band(m,[[0,-.161,0],[0,.173,0]],.022,'96623c',leather)
    m.loft([[.129,.026,.018],[.192,.076,.031],[.261,.079,.032],[.308,.017,.016]],9,'bc8950',leather)
   })
   break
  case 'scholar':
   band(m,[[0,-.189,0],[0,.268,0]],.01,cream,leather)
   m.at(chain(T(0,.104,0),Z(.11),S(.234)),()=>plume(m,'d5ae8a'))
   break
  case 'vendor':
   m.at(chain(T(0,-.14,0),Y(.14)),()=>{
    m.loft([[-.114,.095,.082],[-.097,.126,.091],[.036,.15,.111]],13,'a56e35',leather)
    m.loop(0,.025,0,.136,.011,'b77f44',leather,13,.83)
    for(let i=0;i<5;i++)stud(m,cos(i*2.54)*.085,.024+.013*i,sin(i*2.54)*.046,.043,i%2?'adcf58':'eb6046')
   })
 }
}

export function arms(m,a,side){
 if(a.civil)return tool(m,a,side)
 if(a.foe){
  if(side>0)return
  const [cloth,deep,trim,light,steel]=a.palette
  const ethereal=a.robes||a.job==='spectre'||a.job==='cantor'
  band(m,[[0,-.756,0],[0,.79,0]],.035,deep,metal)
  if(ethereal){
   m.loop(0,.886,0,.183,.029,trim,metal)
   stoneCut(m,0,.89,0,.079,light,1.72)
   for(let s of [-1,1])lock(m,[[0,.643,0,.041],[s*.142,.771,0,.038],[s*.264,1.164,-.062,.003]],steel,[0,0,1],metal)
  }else{
   for(let s of [-1,1]){
    patch(m,[[.006*s,.847],[s*.287,1.026],[s*.334,.852],[s*.312,.641],[s*.235,.451],[s*.108,.356],[s*.155,.631],[s*.006,.64]],steel,metal,.082)
    band(m,[[s*.287,1.026,.018],[s*.334,.85,.018],[s*.312,.641,.018],[s*.235,.451,.018],[s*.108,.356,.018]],.019,light,stone)
   }
   crest(m,a,0,.723,.049,.159)
  }
  return
 }
 if(side===-1)mainHand(m,a)
 else offHand(m,a)
}

export function mask(m,a){
 const [cloth,deep,trim,light,steel]=a.palette
 const mage=a.job==='spectre'||a.job==='cantor',boss=a.job==='king'||a.job==='cantor'
 m.loft([[.034,.09,.137],[.126,.165,.186],[.28,.177,.176],[.369,.137,.16],[.434,.064,.08]],15,'171122',ink)
 for(let s of [-1,1]){
  const slit=[[s*.024,.201,.193,.014],[s*.083,.216,.188,.021],[s*.146,.247,.131,.004]]
  m.tube(slit,light,-2,7)
  patch(m,[[s*.016,.213,.206],[s*.118,.282,.187],[s*.189,.332,.078],[s*.146,.402,.052],[s*.032,.383,.172]],steel)
  band(m,[[s*.012,.219,.209],[s*.106,.274,.193],[s*.188,.335,.084]],.014,trim)
  if(mage){
   lock(m,[[s*.188,.261,.071,.047],[s*.162,.14,.123,.039],[s*.092,-.041,.185,.021],[s*.186,-.228,.162,.003]],shade(cloth,1.42),[0,0,1],fabric)
   patch(m,[[s*.014,.194,.169],[s*.094,.161,.175],[s*.124,.077,.113],[s*.04,.009,.168]],'b2adab',metal)
  }else{
   lock(m,[[s*.128,.301,.02,.088],[s*.255,.318,0,.057],[s*.341,.472,-.052,.044],[s*(boss?.298:.411),boss?.71:.572,-.12,.001]],trim,[0,0,1],metal)
   for(let j=0;j<3;j++){
    const x=s*(.018+j*.041)
    band(m,[[x,.165,.202-j*.021],[x,.086,.18-j*.016],[x*.74,.024,.139-j*.023,.51]],.016,steel)
   }
  }
 }
 if(mage){
  m.loft([[.337,.18,.165],[.404,.142,.162],[.455,.08,.096],[.466,.043,.071]],16,steel,metal)
  surface(m,26,8,(u,t)=>{
   const w=u*TAU,r=(1-.916*t*t)
   return [sin(w)*(.229-.041*cos(w))*r,.213+.282*cos(w)*r+.16*t,.098+.146*cos(w)-.429*t]
  },(u,t)=>shade(cloth,.81+.19*cos(u*TAU*8)),fabric,{closed:true})
 }else m.loft([[.298,.186,.184],[.38,.164,.171],[.44,.115,.139],[.477,.051,.066]],13,steel,metal)
 if(boss){
  for(let j=-2;j<=2;j++){
   const x=j*.084
   patch(m,[[x-.048,.316,.239-.031*j*j],[x,.614-.047*abs(j),.177-.054*j*j],[x+.043,.319,.242-.031*j*j]],trim,metal,.061)
  }
 }
 jewel(m,0,.311,.237,.053,light,1.71,trim)
}

