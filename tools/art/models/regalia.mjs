import {T,Z,S,chain,TAU} from '../render/math.mjs'
export const gilt='f5bb57',edge='ffe2a1',dark='352436',leather='6e3d29',iron='70879e'

export function gem(m,x,y,z,r,color,ratio=1){
 m.at(chain(T(x,y,z),S(r,r*ratio,r)),()=>{
  m.loft([[-1,.02],[0,.74],[1,.02]],6,color,-2,{smooth:false})
 })
}
export function emblem(m,x,y,z,r,trim,core,kind=0){
 m.at(T(x,y,z),()=>{
  let n=[10,4,7,6,6][kind]
  for(let i=0;i<n;i++)m.at(Z(TAU*i/n),()=>{
   let w=r*(kind===1?.26:.14),l=r*(i%2?.76:1)
   m.relief([[-w,r*.38],[0,l],[w,r*.38],[0,r*.26]],.009,trim,12)
  })
  m.loop(0,0,.005,r*.4,r*.074,edge,12,12)
  gem(m,0,0,.008,r*.33,core,1.08)
 })
}
