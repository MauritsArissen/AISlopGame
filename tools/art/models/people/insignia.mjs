import {T,X,Y,Z,S,chain,TAU,PI} from '../../render/math.mjs'
import {gold,shade,cream,ink,metal,stone,leather,band,patch,lock,stud,stoneCut,fabric} from './sculpt.mjs'

const {cos,sin,abs}=Math
export function jewel(m,x,y,z,w,c,r=1.27,frame=gold){
 const h=w*r
 patch(m,[[x,y-h,z],[x+w,y,z+.004],[x,y+h,z],[x-w,y,z+.004]],frame,metal,.014)
 stoneCut(m,x,y,z+.006,w*.71,c,r)
}

export function plume(m,color,spine='ffe1a0',low=false){
 const outline=[[0,-.08,.04],[.18,.13,.06],[.24,.42,.04],[.19,.71,0],[.07,1.08,-.08],[-.17,.73,-.03],[-.22,.47,.02],[-.17,.27,.03]]
 patch(m,outline,color,fabric,.075)
 patch(m,[[0,.03,.067],[.06,1.05,-.068],[-.17,.73,-.022],[-.22,.47,.036],[-.17,.27,.05]],shade(color,.74),fabric,.013)
 if(!low)band(m,[[0,-.09,.088],[0,.43,.062],[.07,1.08,-.054,.08]],.023,spine,metal,5)
}

// The same marks identify a class on a weapon, clasp, mantle and cape.
export function crest(m,a,x,y,z,r,kind=a.c){
 const [,deep,trim,light]=a.palette
 m.at(chain(T(x,y,z),S(r)),()=>{
  if(kind===0){
   for(let j=0;j<8;j++)m.at(Z(TAU*j/8),()=>{
    let h=j%2?.78:1.04
    patch(m,[[-.151,.392,.03],[0,h,.02],[.151,.392,.03],[0,.237,.067]],j%2?trim:cream,metal,.064)
   })
   m.loop(0,0,.071,.39,.066,trim,metal,12)
   stoneCut(m,0,0,.104,.323,light,1.1)
  }else if(kind===1){
   m.loop(0,0,.026,.64,.053,trim,metal,14,1.03)
   for(let i=0;i<4;i++)m.at(Z(i*PI*.5),()=>{
    patch(m,[[0,.26,.061],[-.127,.59,.041],[0,i%2?.857:1.16,.031],[.127,.59,.041]],cream,metal,.087)
   })
   jewel(m,0,0,.072,.336,light,1.47,trim)
  }else if(kind===2){
   for(let i=0;i<5;i++)m.at(Z(TAU*i/5),()=>{
    patch(m,[[0,0,.023],[.257,.61,.039],[0,1.049,.011],[-.257,.61,.039]],i===0?cream:trim,metal,.079)
    patch(m,[[0,.206,.066],[-.13,.669,.066],[0,.92,.043],[.13,.669,.057]],'528349',fabric,.014)
   })
   stoneCut(m,0,0,.063,.272,light,1)
  }else if(kind===3){
   for(let s of [-1,1])for(let i=0;i<3;i++){
    const t=i*.346
    patch(m,[[0,.018-t,.082],[s*(1-i*.15),.723-t,.022],[s*(.78-i*.14),.209-t,.037],[0,-.217-t,.084]],i===1?trim:cream,metal,.044)
   }
   jewel(m,0,.117,.123,.241,light,2.1,trim)
  }else{
   for(let s of [-1,1]){
    patch(m,[[.09*s,.11,.08],[s*.73,.82,0],[s*.53,-.15,.016],[.19*s,-.68,.04]],trim,metal,.1)
    patch(m,[[s*.21,.156,.12],[s*.586,.485,.061],[s*.326,-.057,.069]],light,stone,.03)
   }
   jewel(m,0,-.23,.093,.194,light,3.54,trim)
  }
 })
}
export function clasp(m,x,y,z,width,height,trim,inside){
 const points=[[-.41,-.5],[-.5,-.35],[-.5,.35],[-.41,.5],[.41,.5],[.5,.35],[.5,-.35],[.41,-.5]]
 patch(m,points.map(([u,v])=>[x+width*u,y+height*v,z]),trim,metal,.027)
 patch(m,points.map(([u,v])=>[x+width*.73*u,y+height*.66*v,z+.004]),inside,leather,.007)
 band(m,[[x+.5*width,y,z+.005],[x-.03*width,y,z+.013]],height*.083,trim)
}
export function pocket(m,w,h,c='8b4926',trim=gold){
 m.at(S(w,h,w),()=>{
  m.loft([[-.52,.35,.21],[-.46,.465,.235],[-.26,.51,.256],[.367,.49,.21],[.457,.373,.17]],10,c,leather,{power:.58})
  patch(m,[[-.49,.435,.249],[.49,.435,.249],[.462,.09,.278],[0,-.114,.316],[-.464,.066,.271]],shade(c,1.34),leather,.074)
  patch(m,[[-.094,.151,.323],[.094,.151,.323],[.097,-.203,.317],[0,-.271,.314],[-.097,-.204,.318]],shade(c,.69),leather,.053)
  stud(m,0,-.066,.342,.071,trim)
 })
}

