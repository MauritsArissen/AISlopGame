import {Mesh,stride} from '../render/mesh.mjs'
import {rgb} from '../render/math.mjs'
import {haircuts,beards,markings} from '../../../shared/appearance.mjs'
import {visage,paintMarks} from './people/face.mjs'
import {haircut,beard} from './people/hair.mjs'
import {outfit} from './people/identity.mjs'
import {headwear} from './people/headwear.mjs'
import {skin,hair,eye} from './people/sculpt.mjs'

function locks(m,a,squeezed){
 const start=m.v.length
 haircut(m,a)
 // Tuck the crown and swept locks into the helmet. Preserve sideburns,
 // the nape and long hair below the lower rim.
 if(squeezed)for(let k=start;k<m.v.length;k+=stride){
  const u=Math.max(0,Math.min(1,(m.v[k+1]-.365)/.09))
  m.v[k]*=1-.093*u;m.v[k+2]*=1-.12*u
  m.v[k+1]=.36+(m.v[k+1]-.36)*(1-.165*u)
 }
}

export function head(m,a){
 visage(m,a)
 if(a.civil||a.foe){
  locks(m,a,a.hood||a.turban||a.set||a.crown)
  beard(m,a)
 }
 if(a.civil||a.gear.head)headwear(m,a)
}

// Work in the painted base colour's coordinate system for customizable
// surfaces. Preserve value variation, undertones and highlights. No dyes
// apply to jewellery, clothes, equipment, lashes or the white of an eye.
export function pigment(m,a){
 const base={[skin]:rgb(a.skin),[hair]:rgb(a.hair),[eye]:rgb(a.iris)}
 for(let i=0;i<m.v.length;i+=stride){
  const color=base[m.v[i+11]]
  if(!color)continue
  for(let k=0;k<3;k++)m.v[i+8+k]/=color[k]
 }
 return m
}
function overlay(a,fn){
 const m=new Mesh()
 m.part(2,()=>fn(m))
 return pigment(m,a)
}
export function wardrobe(emit){
 // Two common skull profiles share hairstyles. Beards and paint follow the
 // actual jaw, cheekbones and dimples of each of the eight distinct faces.
 for(let fine=0;fine<2;fine++){
  Object.keys(haircuts).forEach((cut,i)=>{
   if(cut==='bare')return
   for(let tucked=0;tucked<2;tucked++){
    const a={...outfit({c:fine,gear:tucked?{head:'visor'}:{}}),cut,hair:'808080'}
    emit('cut/'+fine+'/'+tucked+'/'+i,()=>overlay(a,m=>locks(m,a,false)))
   }
  })
 }
 for(let i=0;i<8;i++){
  const a=outfit({c:i%4,style:i>>2})
  Object.keys(beards).forEach((style,index)=>{
   if(index)emit('beard/'+i+'/'+index,()=>overlay(a,m=>beard(m,{...a,whiskers:style})))
  })
  Object.keys(markings).forEach((style,index)=>{
   if(index)emit('marks/'+i+'/'+index,()=>overlay(a,m=>paintMarks(m,a,style)))
  })
 }
}
