import {Mesh,dye} from '../render/mesh.mjs'
import {T,TAU,PI} from '../render/math.mjs'
import {rng} from '../../../shared/world.mjs'
const {sin,cos}=Math
export function mountains(){
 let m=new Mesh(),random=rng(484)
 for(let row=0;row<2;row++)for(let i=0;i<64;i++){
  const a=TAU*(i+random()*.83)/64,r=212+row*43+random()*21
  const x=sin(a)*r,z=cos(a)*r,h=(17+random()*59+row*13)*(z>80?.39:1),w=28+random()*23
  let radii=Array.from({length:15},()=>.65+.65*random())
  m.at(T(x,-4,z),()=>m.loft([[0,w],[h*.46,w*.73,w*.64,-w*.06,3],[h*.73,w*.43,w*.46,-w*.04,2],[h*.91,w*.172,w*.21,w*.061,-2],[h,w*.045,w*.054,w*.088]],15,'627894',10,{
   smooth:false,warp:([x,y,z],a,j,i)=>[x*radii[i],y*(.95+.13*sin(i*7)),z*radii[i]],
   shade:(c,j,i)=>dye(j===3||j===2&&radii[i]<.85?'d9ecf7':c,.91+.2*sin(i*3))
  }))
 }
 return m
}
export function rockModel(a){
 const m=new Mesh(),random=rng(146+a)
 let radial=Array.from({length:11},()=>.79+random()*.31)
 m.loft([[-.48,.77,.71],[.08,.94,.71],[.46,.86,.75,-.08],[.837,.54,.56,.052,-.08],[1.04,.268,.258,.21,-.076]],11,'b8c2cd',10,{smooth:false,
 warp:([x,y,z],t,j,i)=>[x*radial[i],y+.095*sin(i*4.8+j),z*radial[i]],shade:(c,j,i)=>dye(c,.78+.094*j+.078*cos(i))
 })
 return m
}
export function oak(variant,low){
 const m=new Mesh(),r=rng(135+variant)
 // The orchard tree beside the starting road keeps its full-sized trunk.
 const pruned=variant===4,reach=pruned?.505:1
 const bark='957d6c',trunk=[[0,-.55,0,.68],[-.086,.12,.038,.546],[.024,.68,.055,.393],[.084,1.52,-.168,.351],[-.105,2.72,-.167,.269],[.14,3.8,.031,.202],[.28,5.75,-.231,.043]]
 m.tube(trunk,bark,7,low?5:12)
 if(!low)for(let i=0;i<7;i++){
  const a=i*TAU/7
  m.tube([[.12*sin(a),.75,.12*cos(a),.274],[.565*sin(a),.148,.565*cos(a),.18],[1.29*sin(a+.18),-.16,1.29*cos(a+.18),.018]],bark,7,5)
 }
 for(let i=0;i<8;i++){
  let a=TAU*i/7+.36*r(),l=i===7?.12:1.55+r()*.65
  let x=l*sin(a)*reach,z=l*cos(a)*reach,y=i===7?6.49:3.98+.26*i+r()*.54
  if(!low){
   m.tube([[.03,y*.54,-.061,.19],[x*.36,y*.63,z*.36,.151],[x*.84,y*.75,z*.84,.098],[x,y,z,.009]],bark,7,7)
   m.tube([[x*.58,y*.664,z*.58,.079],[x*.85-.4*cos(a),y*.84,z*.85+.52*sin(a),.054],[x-.87*cos(a),y-.2,z+.8*sin(a),.004]],bark,7,5)
  }
  for(let j=0;j<(low?2:5);j++){
   let size=(i===7?4.65:3.45)+r()*.69,dir=a+j*2.39
   m.card(x+sin(dir)*.33*reach,y+(j===0?.34:-.14),z+cos(dir)*.35*reach,size*reach,size*(pruned?.49:.84),dir,j===0?1.27:r()*.94-.46,r()*.51-.25,16,dye('f8fbda',.76+r()*.21+.021*i),low?.46:.81)
  }
 }
 return m
}
export function spruce(variant,low){
 const m=new Mesh(),r=rng(846+variant)
 m.tube([[0,-.47,0,.43],[0,.3,0,.313],[.015,2,.08,.23],[0,6.1,0,.09],[0,8.9,0,.02]],'b69484',7,low?5:9)
 for(let j=0;j<7;j++){
  const y=2.27+j*.906,w=3.19-j*.345
  let count=low?5:7
  for(let i=0;i<count;i++){
   let a=i*TAU/count+j*1.7+r()*.31
   let d=w*.47
   if(!low)m.tube([[0,y+.056,0,.072],[sin(a)*d,y-.12,cos(a)*d,.048],[sin(a)*d*1.78,y+.18,cos(a)*d*1.78,.008]],'806960',7,4)
   m.card(d*sin(a),y-.11+r()*.32,d*cos(a),w*1.53,w*1.19,a,1.37+r()*.59,r()*.21,17,dye('b7edee',.65+j*.066),.57)
   if(i%2===0)m.card(d*.63*sin(a),y-.19,d*.63*cos(a),w*1.67,w*1.16,a,.29+i*.067,.086,17,'92cab7',.47)
  }
 }
 m.card(0,8.03,0,1.1,2.1,0,0,0,17,'adcaa7',.48)
 m.card(0,8.03,0,1.1,2.1,PI*.5,0,0,17,'aacfa8',.48)
 return m
}
export function grass(flower){
 const m=new Mesh()
 for(let j=0;j<3;j++)m.card(0,flower?.386:.268,0,1.31,flower?1.1:.88,PI*j/3,j*.16-.17,0,flower?19:18,flower?'ffffff':'c6e7ab',1.18)
 return m
}

