// The cloth layers are independent of class armor. Each piece ends in the
// bind space of its neighbouring joint so sleeves and wrists can be swapped.
import {shade,band,ring,patch,lock,fabric,leather} from './sculpt.mjs'

const {sin,cos}=Math
const flax='dbcca4', cord='915531', twill='574136'
const dye=['446491','83538a','3a795d','317785']
export const homespun=c=>dye[c]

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
 const shirt=a.gear.shirt,w=.249
 if(!shirt)return
 const slant=([x,y,z])=>[x,y-.097*x,z]
 ring(m,[[-.073,w+.023,.19],[-.041,w+.024,.188],[.01,w+.021,.18],[.038,w+.009,.174]],'60382a',leather,{warp:slant})
 ring(m,[[-.058,w+.028,.194],[.008,w+.023,.184]],cord,leather,{warp:slant})
 band(m,[[-.049,.012,.191],[-.042,-.059,.197],[.051,-.068,.197],[.045,.003,.191],[-.049,.012,.191]],.01,'bd9959')
 band(m,[[-.045,-.022,.199],[.008,-.029,.203]],.006,'d7b267')
 for(const s of [-1,1])band(m,[[s*.165,.023,.14],[s*.172,-.075,.159]],.016,'75402a',leather)
}

export function trousers(m,a,s){
 const c=a.gear.pants?twill:'92846e'
 if(!a.gear.pants)return
 band(m,[[s*.081,-.401,.037],[s*.103,-.312,.044],[s*.118,-.164,.036],[s*.111,-.101,.031]],.006,'8e6d50',fabric)
 for(let i=0;i<3;i++)band(m,[[s*.082,-.394+i*.028,.043],[s*.091,-.384+i*.028,.027]],.005,shade(c,1.83),fabric)
}

export function slippers(m,a,s){
 if(!a.gear.feet)return
 for(let s of [-1,1])band(m,[[s*.052,.02,.094],[-s*.061,-.026,.167]],.008,'bf915d',fabric)
}
