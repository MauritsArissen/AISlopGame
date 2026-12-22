// The hosts decorate their chimney breasts with emblems from the local
// story. The faces of the carvings clear the sloped hood of the fireplace.
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {gem} from '../models/regalia.mjs'
import {rose,slab,sides,oak,walnut,heart,honey,gilt,iron,chalk,linen} from './joinery.mjs'
const {cos,sin}=Math
function helm(m){
 for(let i=0;i<8;i++)m.at(Z(TAU*i/8),()=>{
  m.tube([[0,.067,0,.033],[0,.406,0,.023],[0,.496,0,.045],[0,.574,0,.023]],oak,6,9)
 })
 m.loop(0,0,0,.378,.062,walnut,6,24)
 m.loop(0,0,.053,.379,.014,gilt,12,24)
 gem(m,0,0,.04,.113,gilt)
}
function tines(m){
 m.relief([[-.295,.183],[-.186,.322],[.227,.322],[.326,.056],[.207,-.21],[0,-.409],[-.244,-.233]],.124,walnut,6)
 for(const s of sides)m.at(S(s,1,1),()=>{
  m.tube([[.04,0,.071,.089],[.241,.093,.162,.061],[.348,.269,.139,.04],[.483,.327,.134,.056],[.672,.617,.116,.016],[.644,.728,.106,.002]],linen,14,9)
  m.tube([[.232,.119,.162,.058],[.181,.318,.091,.032],[.247,.456,.063,.004]],chalk,14)
  m.tube([[.472,.328,.134,.037],[.376,.522,.129,.027],[.407,.658,.121,.005]],chalk,14)
  m.tube([[.509,.401,.126,.041],[.731,.467,.11,.027],[.793,.595,.063,.005]],linen,14)
 })
 gem(m,0,-.116,.074,.106,gilt)
}
function goose(m){
 m.loft([[-.229,.089,.048],[-.171,.244,.079],[0,.294,.086,.051],[.119,.229,.074,.092],[.133,.096,.043,.121]],11,linen,15)
 m.tube([[-.119,-.017,0,.116],[-.246,.092,0,.094],[-.241,.249,0,.047],[-.207,.318,0,.081],[-.309,.379,0,.084],[-.359,.358,0,.029]],'fff2ca',15,9)
 m.tube([[-.333,.356,.025,.048],[-.417,.329,.024,.036],[-.489,.327,.026,.008]],honey,14)
 gem(m,-.287,.391,.081,.021,heart)
 for(let j=0;j<4;j++)m.tube([[-.114,.011-j*.031,.067,.041],[.124,.043-j*.046,.099,.063],[.401-j*.053,.193-j*.051,.089,.004]],j%2?chalk:'fff1df',14,8)
 for(const s of sides)m.tube([[s*.094,-.119,0,.026],[s*.12,-.274,0,.023],[s*.114-.053,-.32,0,.035],[s*.122-.147,-.328,.026,.012]],honey,14)
}
function honeycomb(m){
 for(const [x,y] of [[0,0],[.239,.138],[-.239,.138],[0,-.276],[0,.276],[.239,-.138],[-.239,-.138]]){
  m.loop(x,y,0,.166,.019,walnut,6,6)
  m.relief(Array.from({length:6},(_,i)=>[x+.155*cos(i*TAU/6),y+.155*sin(i*TAU/6),.001]),.093,x===0?gilt:honey,12)
 }
 for(let i=0;i<3;i++)m.tube([[.213*i-.218,-.193,.009,.046],[.211*i-.202,-.292,.018,.026],[.212*i-.215,-.387+i*.051,.021,.036],[.212*i-.215,-.43+i*.051,.025,.003]],gilt,12)
}
function lyre(m,c){
 for(const s of sides)m.at(S(s,1,1),()=>{
  m.tube([[0,-.37,.011,.086],[.257,-.307,0,.096],[.387,-.063,0,.061],[.292,.247,0,.071],[.392,.437,0,.049],[.493,.312,0,.018]],c,12,8)
  gem(m,.368,.414,.051,.056,honey)
 })
 m.tube([[-.421,.216,.018,.034],[0,.248,.041,.039],[.421,.216,.018,.034]],honey,6,7)
 for(let j=-2;j<=2;j++)m.tube([[j*.083,.251,.023,.011],[j*.069,-.349,.032,.011]],linen,14,5)
}
function cover(m,c){
 const path=[[-.439,.439],[-.19,.408],[0,.53],[.19,.408],[.439,.439],[.361,-.106],[.197,-.343],[0,-.536],[-.197,-.343],[-.361,-.106]]
 m.relief(path,.109,gilt,12)
 m.relief(path.map(([x,y])=>[.912*x,.92*y,.019]),.031,c,15)
 rose(m,0,.009,.058,.283,linen,honey,5)
}
function kettle(m){
 for(const j of [-1,0,1])m.at(T(.398*j,.273,0),()=>{
  const h=j?.227:.41,r=j?.164:.212
  m.loop(0,0,-.012,.067,.013,iron,13,12)
  m.tube([[0,-.041,0,.022],[0,-h,0,.018]],iron,13,5)
  m.at(chain(T(0,-h,.016),X(PI/2)),()=>m.loft([[-.073,r],[.047,r*1.1],[.113,r*.968],[.148,r*.743]],11,j?gilt:'ce7539',12))
 })
}
function bough(m,c){
 for(const s of sides)m.at(S(s,1,1),()=>{
  m.tube([[0,-.389,.087,.047],[.345,-.211,.041,.044],[.488,.014,.028,.021],[.413,.32,0,.011]],walnut,6,6)
  for(let i=0;i<7;i++)m.at(chain(T(sin(i*.394+.512)*.435,-.289+.109*i,.059),Z(i%2?1.193:-.59)),()=>{
   m.loft([[-.011,.01,.029],[.067,.07,.038],[.176,.059,.022],[.241,.008,.007,.048]],6,c,15,{smooth:false})
  })
 })
 rose(m,0,-.14,.137,.134,'fc7734',gilt)
 rose(m,0,.13,.116,.181,'ce4b78',gilt)
}
export function fireside(m,p,town){
 // The apron curves back with the brick hood.
 for(const s of sides){
  m.tube([[s*.957,1.81,.517,.072],[s*.902,2.067,.412,.068],[s*.661,2.484,.281,.076],[s*.496,2.96,.231,.044],[s*.393,3.456,.171,.033]],p.post,6,8)
 }
 slab(m,0,1.681,.55,2.205,.114,.133,p.post,6,.17)
 for(let j=-5;j<=5;j++)gem(m,j*.178,1.731,.621,.022,gilt)
 m.at(chain(T(0,2.464,.378),X(-.283)),()=>{
  if(town==='cross')honeycomb(m)
  else if(town==='penny')goose(m)
  else if(town==='kettle'||town==='kiln')kettle(m)
  else if(town==='frost'||town==='marsh'||town==='fox')tines(m)
  else if(p.style==='harbour'||town==='tide')helm(m)
  else if(town==='lion'||town==='arbor')lyre(m,gilt)
  else if(p.style==='bower')bough(m,p.cloth)
  else if(p.style==='dome'){
   for(let j=0;j<8;j++)m.at(Z(PI*j/4),()=>m.relief([[0,.678],[.136,.281],[0,.053],[-.136,.281]],.087,gilt,12))
   m.loop(0,0,.08,.322,.053,p.cloth,13,19)
   gem(m,0,0,.086,.217,'ffd871')
  }else cover(m,p.cloth)
 })
}
