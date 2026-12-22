// The post uses a sealed envelope on the cap, left breast and mailbag.
// A folded stack of letters and rolled charts sit above the open flap.
import {T,X,Y,Z,S,chain,PI} from '../../render/math.mjs'
import {band,ring,patch,lock,stud,fabric,metal,leather,cream,gold,boot,belt} from './sculpt.mjs'
import {clasp,pocket} from './insignia.mjs'

const ink='4a2e2c',wax='af1f1b',tan='ae5d33',copper='df9a4a'
function letter(m,w,paper=cream){
 const a=w/2,h=w*.32
 patch(m,[[-a,-h,0],[a,-h,0],[a,h,0],[-a,h,0]],paper,fabric,w*.067)
 band(m,[[-a,h,.002],[0,-h*.198,.004],[a,h,.002]],.004,ink,leather,5)
 stud(m,0,-h*.19,w*.036,w*.101,wax)
}

export function cap(m,a){
 const [cloth,deep,trim,,,accent]=a.palette
 const warp=([x,y,z],t,i)=>[x+i*.006,y+.068*x+.009*Math.sin(6*t)*i*.25,z]
 m.loft([[.342,.227,.259],[.386,.246,.278],[.448,.251,.277],[.505,.227,.235],[.544,.145,.16],[.554,.05,.058],[.551,.004,.004]],26,cloth,fabric,{warp})
 ring(m,[[.328,.227,.258],[.354,.24,.271],[.388,.252,.281]],deep,fabric,{warp})
 for(const y of [.338,.381])ring(m,[[y,.247,.282],[y+.008,.251,.286]],trim,metal,{warp})
 patch(m,[[-.215,.326,.117],[-.166,.315,.269],[-.085,.316,.333],[.029,.321,.342],[.144,.338,.306],[.208,.354,.178],[.219,.359,.099],[0,.354,.133]],boot,leather,.019)
 band(m,[[-.206,.321,.143],[-.159,.318,.261],[-.084,.32,.334],[.031,.325,.345],[.143,.342,.308],[.202,.356,.173]],.006,copper,leather,6)
 m.at(chain(T(.007,.423,.283),X(-.206),Z(.066)),()=>letter(m,.143))
 // Quills tied to the side of the cap in each route's scarf color.
 for(const s of [-1,1]){
  const spine=[[-.232,.373,.083,.01],[-.247,.482,.049,.048],[-.279,.548+.046*s,-.06,.053],[-.342,.612+.055*s,-.153,.038],[-.389,.66+.065*s,-.265,.002]]
  lock(m,spine,s<0?cream:accent,[-.95,0,.53],fabric)
  band(m,spine.map(([x,y,z])=>[x-.014,y,z]),.0047,trim,metal,5)
 }
 stud(m,-.241,.396,.083,.031,gold)
}

export function mailbag(m,a){
 m.at(chain(T(-.107,.354,.203),Y(-.245),Z(.163)),()=>letter(m,.104))
 m.at(chain(T(0,.239,-.277),Y(PI),X(-.095)),()=>{
  // Gusseted oilskin, brass corner studs and a narrow red flag.
  m.loft([[-.218,.169,.089],[-.183,.213,.116],[.081,.203,.119],[.143,.197,.104]],16,'743922',leather,{power:.444})
  for(const s of [-1,1]){
   band(m,[[s*.183,.144,.082],[s*.202,.082,.093],[s*.212,-.142,.095],[s*.172,-.205,.093]],.013,copper,leather)
   band(m,[[s*.169,.061,-.027],[s*.139,.205,-.074],[s*.156,.25,-.147],[s*.161,.264,-.261]],.022,'64321c',leather)
   for(const y of [.067,-.168])stud(m,s*.174,y,.114,.014,gold)
   m.at(chain(T(.13*s,.061,-.043),Z(.31*s)),()=>{
    m.loft([[0,.035],[.273,.041],[.296,.037]],10,cream,fabric)
    ring(m,[[.19,.042],[.21,.043]],a.palette[5],fabric)
   })
  }
  for(const [x,y,t,paper] of [[-.061,.167,-.271,'d8b27f'],[.057,.145,.17,'f5da99'],[-.022,.119,-.133,'ddbf8b']]){
   m.at(chain(T(x,y,.045-y*.47),Z(t)),()=>letter(m,.188,paper))
  }
  const flap=[[-.197,.141,.113],[-.2,.047,.137],[-.114,-.013,.141],[.133,-.011,.141],[.199,.045,.137],[.194,.14,.12]]
  patch(m,flap,tan,leather,.022)
  band(m,flap,.006,copper,leather,5)
  m.at(T(0,.066,.148),()=>letter(m,.153))
  m.at(T(.009,-.092,.131),()=>pocket(m,.194,.119,'894728',gold))
  for(const s of [-1,1]){
   band(m,[[s*.127,.139,.131],[s*.127,.008,.148],[s*.127,-.159,.128]],.018,boot,leather)
   clasp(m,s*.127,-.039,.146,.069,.056,gold,belt)
  }
  band(m,[[.182,-.113,.022],[.241,.195,.027],[.218,.538,.053]],.013,boot,leather,8)
  stud(m,.217,.532,.053,.019,gold)
  const flag=[[.224,.518,.046],[.318,.482,.05],[.433,.50,.051],[.368,.435,.048],[.426,.374,.076],[.319,.36,.078],[.232,.391,.059]]
  patch(m,flag,a.palette[5],fabric,.009)
  band(m,flag,.005,copper,fabric,4)
  m.at(chain(T(.3,.43,.071),Z(-.143)),()=>letter(m,.074))
 })
}
