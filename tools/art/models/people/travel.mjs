// The cloth layers are independent of class armor. Each piece ends in the
// bind space of its neighbouring joint so sleeves and wrists can be swapped.
import {shade,band,ring,patch,lock,fabric,leather,stud} from './sculpt.mjs'

const {sin,cos}=Math
const flax='dbcca4', cord='915531', twill='574136'
const dye=['365ca2','873354','49702b','248090']
export const homespun=c=>dye[c]

export function neckline(m,a){
 const tint=a.palette[0]
 if(!a.gear.shirt){
  ring(m,[[.497,.205,.152],[.527,.159,.138],[.533,.139,.118]],'a89a83',fabric)
  return
 }
 const simple=a.gear.shirt==='homespun'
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
   if(!simple||a.c===0)band(m,[[s*.036,.421-i*.049,.201],[-s*.032,.381-i*.049,.212]],.007,flax,fabric)
  }
  // Shoulder seam continues across the back.
  band(m,[[s*.139,.521,.02],[s*.166,.475,-.096],[s*.109,.419,-.171],[0,.39,-.186]],.008,trim,fabric)
 }
 if(simple&&a.c===2){
  // Veins follow each folded leaf. Leave a gap for the chin in a nod.
  for(let i=-2;i<=2;i++){
   const h=Math.abs(i),x=i*.087,y=.466+.006*h,z=.182-h*h*.021
   const c=['98b639','b2cc44','84a52d'][h]
   const tip=[x*1.243,.304+.057*h,z+.032]
   const spine=[x*1.09,y-.057,z+.04]
   const left=[x-.058,y-.012,z+.018*i+.006],right=[x+.058,y-.012,z-.018*i+.006]
   patch(m,[[x*.64,.571,z-.096],left,tip,spine],shade(c,.77),fabric,.009)
   patch(m,[[x*.64,.571,z-.096],spine,tip,right],c,fabric,.009)
   band(m,[[x*.64,.558,z-.085],spine,tip],.006,'ccd146',fabric)
  }
 }else if(simple&&a.c===3){
  band(m,[[0,.315,.201],[0,.187,.178],[0,.023,.163]],.013,trim,fabric)
  for(const [y,z] of [[.328,.211],[.23,.193],[.138,.168]])stud(m,0,y,z,.021,'efbc52')
 }
}

export function foldedCuff(m){
 ring(m,[[-.215,.096,.105],[-.209,.119,.122],[-.177,.124,.117],[-.155,.112,.115]],'ead8b9',fabric,
  {warp:([x,y,z],t,i)=>[x,y+.011*sin(3*t-.6*i),z]})
 ring(m,[[-.209,.119,.122],[-.198,.123,.123]],'cba574',fabric)
}

export function sash(m,a){
 const shirt=a.gear.shirt,w=.249
 if(!shirt)return
 const slant=([x,y,z])=>[x,y-.097*x,z]
 if(shirt==='homespun'&&a.c===1){
  const red='c65364'
  ring(m,[[-.049,w+.017,.181],[-.022,w+.029,.199],[.006,w+.023,.19],[.04,w+.009,.163]],red,fabric,{warp:slant})
  band(m,[[-.153,-.014,.166],[.023,-.026,.196],[.173,-.019,.164]],.011,'f08585',fabric)
  for(let i=0;i<2;i++)lock(m,[[.171,-.011,.168,.026],[.181,-.093,.184,.042],[.209+i*.043,-.208-i*.031,.183,.034],[.186+i*.09,-.276+i*.044,.156,.016]],i?red:'ef7976',[0,0,1],fabric)
  stud(m,.174,-.01,.167,.035,'f68e8c')
  return
 }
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
