// Fit removable cloth to the same rest frames as the continuous body.
// The skin matrices for these bones are shared by all outfit slots.
import {point} from '../../render/math.mjs'
import {inverseBind,skinRange,paintWeights} from '../../render/cage.mjs'
import {ease} from '../../render/weights.mjs'
import {bodyBind} from './body.mjs'

const cache=new Map()
function frame(a,bone){
 const key=a.type||a.id
 if(!cache.has(key))cache.set(key,bodyBind(a).map(inverseBind))
 return cache.get(key)[bone]
}
export function fit(m,a,bone,draw){
 const start=m.v.length
 m.part(bone,draw)
 if(start===m.v.length)return
 const rest=frame(a,bone)
 // The point along the original limb decides how much the adjoining bone
 // pulls on it. Metallic faces retain one rigid centre between seams.
 const local=inverseBind(rest)
 const mix=(other,k)=>paintWeights(bone,other,k)
 skinRange(m,start,rest,p=>{
  const [x,y]=point(local,p)
  switch(bone){
   case 0: return mix(1,.065+.462*ease((y+.096)/.152))
   case 1:{
    if(y<.216)return mix(0,.62*ease((.216-y)/.218))
    if(y>.53)return mix(2,.27*ease((y-.53)/.095))
    return mix(x<0?3:6,.195*ease((Math.abs(x)/a.width-.15)/.126)*ease((y-.245)/.14))
   }
   case 3:case 6:{
    const inward=(bone===3?x:-x)
    return mix(1,.51*ease((inward+.028)/.174)*ease((y+.166)/.184))
   }
   case 4:case 7:
    return y>-.14?mix(bone-1,.37*ease((y+.106)/.127)):mix(bone+1,.34*ease((-y-.219)/.103))
   case 9:case 12:
    return y>-.21?mix(0,.43*ease((y+.17)/.189)):mix(bone+1,.39*ease((-y-.33)/.124))
   case 10:case 13:
    return y>-.21?mix(bone-1,.45*ease((y+.068)/.097)):mix(bone+1,.29*ease((-y-.339)/.108))
   default: return {[bone]:1}
  }
 })
}
