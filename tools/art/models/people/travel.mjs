// The cloth layers are independent of class armor. Each piece ends in the
// bind space of its neighbouring joint so sleeves and wrists can be swapped.
import {S} from '../../render/math.mjs'
import {shade,band,ring,patch,lock,skin,fabric,leather,sole} from './sculpt.mjs'

const {sin,cos}=Math
const flax='dbcca4', cord='915531', twill='574136'
const dye=['446491','83538a','3a795d','317785']
export const homespun=c=>dye[c]
const drape=([x,y,z],t)=>[x*(1+.013*cos(9*t)),y+.014*sin(t*3),z*(1+.024*cos(8*t))]

export function neckline(m,a){
 const tint=a.palette[0]
 if(!a.gear.shirt){
  ring(m,[[.497,.205,.152],[.527,.159,.138],[.533,.139,.118]],'a89a83',fabric)
  return
 }
 const trim=shade(tint,1.35)
 ring(m,[[.461,.214,.161],[.502,.172,.158],[.526,.163,.136],[.539,.139,.119]],shade(tint,.71),fabric,
  {warp:([x,y,z],t,i)=>[x,y-.031*(3-i)*Math.max(0,cos(t)),z]})
 patch(m,[[-.073,.484,.157],[0,.31,.193],[.073,.484,.157],[0,.451,.183]],'3f3031',fabric,.011)
 for(let s of [-1,1]){
  const hem=[[s*.119,.518,.117],[s*.07,.473,.167],[s*.033,.383,.203],[0,.309,.205]]
  band(m,hem,.012,trim,fabric)
  for(let i=0;i<2;i++){
   let x=s*(.129+.033*i)
   lock(m,[[x,.255,.142,.003],[x*.86,.162,.133,.017,.007],[x*.66,.077,.148,.005]],shade(tint,.85+i*.21),[0,0,1],fabric)
   band(m,[[s*.036,.421-i*.049,.201],[-s*.032,.381-i*.049,.212]],.006,flax,fabric)
  }
  // Shoulder seam continues across the back.
  band(m,[[s*.139,.521,.02],[s*.166,.475,-.096],[s*.109,.419,-.171],[0,.39,-.186]],.008,trim,fabric)
 }
}

export function sash(m,a){
 const shirt=a.gear.shirt,w=a.fine?.233:.251,tint=shirt?a.palette[0]:'b5a68e'
 m.loft([[-.193,w*1.1,.176],[-.164,w*1.09,.178],[-.088,w+.011,.179],[-.002,w,.17],[.078,w*.86,.155],[.134,w*.811,.144]],20,tint,fabric,{warp:drape})
 ring(m,[[-.194,w*1.1,.178],[-.173,w*1.107,.182]],shade(tint,1.24),fabric,{warp:drape,sides:20})
 if(!shirt)return
 const slant=([x,y,z])=>[x,y-.097*x,z]
 ring(m,[[-.073,w+.023,.19],[-.041,w+.024,.188],[.01,w+.021,.18],[.038,w+.009,.174]],'60382a',leather,{warp:slant})
 ring(m,[[-.058,w+.028,.194],[.008,w+.023,.184]],cord,leather,{warp:slant})
 band(m,[[-.049,.012,.191],[-.042,-.059,.197],[.051,-.068,.197],[.045,.003,.191],[-.049,.012,.191]],.01,'bd9959')
 band(m,[[-.045,-.022,.199],[.008,-.029,.203]],.006,'d7b267')
 for(const s of [-1,1])band(m,[[s*.165,.023,.14],[s*.172,-.075,.159]],.016,'75402a',leather)
}

export function sleeve(m,a){
 const size=a.fine?.91:1
 m.at(S(size,1,size),()=>{
  m.loft([[-.368,.055,.064],[-.303,.086,.093],[-.212,.096,.112,0,.011],[-.114,.119,.132],[-.016,.134,.137],[.055,.118,.123],[.081,.064,.076]],16,a.skin,skin)
  if(!a.gear.shirt)return
  const c=a.palette[0]
  m.loft([[-.242,.108,.118],[-.208,.126,.14],[-.165,.129,.143],[-.112,.141,.15],[-.009,.146,.152],[.053,.132,.136],[.097,.094,.102],[.113,.042,.044]],16,c,fabric,{warp:drape})
  ring(m,[[-.253,.106,.127],[-.238,.124,.141],[-.214,.129,.144],[-.197,.124,.138]],shade(c,1.29),fabric,{warp:drape})
  ring(m,[[-.241,.126,.143],[-.231,.13,.145]],shade(c,1.53),fabric,{warp:drape})
 })
}

export function forearm(m,a){
 m.at(S(a.fine?.897:1,1,a.fine?.897:1),()=>m.loft([[-.308,.061,.061],[-.253,.067,.07],[-.159,.084,.093,0,.006],[-.082,.096,.107,0,.014],[.002,.089,.092],[.047,.073,.081],[.072,.043,.045]],15,a.skin,skin))
}

export function trousers(m,a,s){
 const c=a.gear.pants?twill:'92846e'
 m.loft([[-.477,.084,.092],[-.424,.103,.119],[-.371,.1,.11],[-.333,.12,.136,0,.011],[-.254,.127,.144],[-.166,.139,.152],[-.052,.137,.15],[.056,.13,.142]],16,c,fabric,{warp:drape})
 if(!a.gear.pants)return
 band(m,[[s*.1,-.401,.037],[s*.119,-.312,.044],[s*.137,-.164,.036],[s*.13,-.101,.031]],.007,'8e6d50',fabric)
 for(let i=0;i<2;i++)ring(m,[[-.412+i*.052,.104,.12],[-.387+i*.052,.113,.126]],shade(c,1.17),fabric,{warp:([x,y,z])=>[x,y+s*x*.162,z]})
}

export function gaiter(m,a,s){
 const c=a.gear.feet?'684d39':'94866e'
 m.loft([[-.453,.079,.084],[-.355,.075,.079],[-.242,.091,.102,0,-.013],[-.164,.109,.123,0,-.023],[-.079,.115,.129,0,-.014],[.027,.1,.117]],15,c,fabric)
 for(let i=0;i<5;i++){
  const y=-.366+i*.061,w=.079+.01*i
  ring(m,[[y,w,w+.007,0,-.011],[y+.044,w+.01,w+.023,0,-.011],[y+.071,w+.006,w+.011,0,-.011]],shade(c,1.06+i%2*.16),fabric,{warp:([x,y,z])=>[x,y+s*x*.153,z]})
 }
 if(a.gear.feet)ring(m,[[-.448,.095,.102],[-.388,.092,.096],[-.369,.096,.098]],cord,leather)
}

export function slippers(m,a,s){
 const opts={power:.741,warp:([x,y,z])=>[x+z*.035*s,y+.122*Math.max(0,z-.17),z]}
 m.loft([[-.122,.094,.181,0,.06],[-.075,.1,.19,0,.065],[-.034,.095,.16,0,.045],[.018,.09,.121,0,.017],[.069,.082,.084]],16,a.gear.feet?'76432d':'a5957a',a.gear.feet?leather:fabric,opts)
 if(!a.gear.feet)return
 m.loft([[-.131,.096,.183,0,.063],[-.117,.106,.196,0,.063],[-.094,.109,.193,0,.067]],16,sole,leather,opts)
 ring(m,[[-.099,.113,.193,0,.067],[-.088,.111,.193,0,.067]],'a86639',leather,opts)
 for(let s of [-1,1])band(m,[[s*.052,.02,.094],[-s*.061,-.026,.167]],.008,'bf915d',fabric)
}
