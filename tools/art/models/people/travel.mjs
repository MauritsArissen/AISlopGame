// The cloth layers are independent of class armor. Each piece ends in the
// bind space of its neighbouring joint so sleeves and wrists can be swapped.
import {I,T,Y,Z,chain} from '../../render/math.mjs'
import {skinRange,paintWeights as mix} from '../../render/cage.mjs'
import {ease} from '../../render/weights.mjs'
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
 const shirt=a.gear.shirt
 if(!shirt)return
 // Fold both edges back into the cloth. The tuck follows the actual
 // taper from the high hip into the natural waist.
 const start=m.v.length
 const slant=([x,y,z])=>[x,y-.087*x,z-.005]
 const tuck=a.fine?.223:.237
 const fold={warp:slant,sides:24,power:.929}
 if(shirt==='homespun'&&a.c===1){
  const red='c65364'
  ring(m,[[-.059,.208,.139],[-.056,.25,.169],[-.049,.258,.174],[-.022,.259,.181],[.006,.251,.179],[.035,tuck+.006,.17],[.039,tuck,.165],[.039,.176,.111]],red,fabric,fold)
  ring(m,[[-.044,.261,.178],[-.034,.261,.181]],'9f394e',fabric,fold)
  ring(m,[[.014,.251,.179],[.026,tuck+.016,.174]],'db6873',fabric,fold)
  for(const s of [-1,1]){
   const arc=Array.from({length:11},(_,i)=>{
    const t=-1.38+i*.207
    return [.26*sin(t),-.011-.017*s*cos(t*.81)-.013*sin(t),.181*cos(t)]
   })
   band(m,arc,.006,s===1?'e98081':'9d394d',fabric,6)
  }
  for(let i=0;i<2;i++)lock(m,[[.144,-.011,.149,.023],[.153,-.066,.169,.034],[.149+.044*i,-.133,.178,.033],[.158+i*.06,-.206-i*.031,.169,.031],[.139+i*.119,-.274+i*.044,.141,.009]],i?red:'ef7976',[0,0,1],fabric)
  m.at(chain(T(.153,-.014,.143),Y(.43),Z(-.561)),()=>{
   ring(m,[[-.031,.02,.018],[-.021,.045,.034],[.013,.044,.032],[.034,.036,.027],[.038,.017,.016]],'f18b89',fabric)
   ring(m,[[-.012,.046,.035],[.007,.048,.036]],'cd5162',fabric)
  })
 }else{
  ring(m,[[-.078,.207,.142],[-.073,.251,.176],[-.066,.259,.179],[-.042,.26,.178],[.011,.25,.174],[.031,tuck+.009,.169],[.039,tuck,.166],[.041,.174,.106]],'5b3325',leather,fold)
  ring(m,[[-.062,.263,.181],[-.027,.262,.18],[.008,.253,.176],[.025,tuck+.016,.173]],cord,leather,fold)
  for(let s of [-1,1]){
   const pos=s*.675
   band(m,[[.251*sin(pos),.022-s*.013,.173*cos(pos)],[.268*sin(pos),-.022-s*.013,.181*cos(pos)],[.263*sin(pos),-.075-s*.013,.179*cos(pos)]],.013,'6c3e29',leather,7)
   stud(m,.269*sin(pos),-.04-s*.013,.186*cos(pos),.008,'cca063')
  }
  const brass='cf9e55'
  m.at(chain(T(0,-.021,.184),Z(-.076)),()=>{
   band(m,[[-.054,.031,0],[-.043,.044,0],[.041,.044,0],[.054,.03,0],[.054,-.031,0],[.043,-.043,0],[-.044,-.043,0],[-.054,-.031,0],[-.054,.031,0]],.009,brass)
   band(m,[[-.054,0,.002],[-.018,0,.011],[.011,0,.006]],.006,'edc379')
   for(const x of [.004,.028,.083])stud(m,x,0,-.006,.006,'42222a')
  })
 }
 skinRange(m,start,I(),([,y])=>mix(0,1,.065+.462*ease((y+.096)/.152)))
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
