// Held on the traveller's palm bone. The handle centre is the origin and
// the knuckles occupy the first 7 cm either side. Positive Z faces ahead.
import {dye} from '../../render/mesh.mjs'
import {T,X,Y,Z,chain,TAU,PI} from '../../render/math.mjs'
import {gem} from '../regalia.mjs'
const {cos,sin}=Math
const osier='b87d43',hide='71402d',rope='e4b85c',blue='386686'
const sides=[-1,1]
function basket(m,cargo){
 m.tube([[0,.073,.028,.021],[0,.041,0,.022],[0,-.077,0,.021]],hide,6)
 for(const s of sides){
  m.tube([[0,-.054,0,.013],[0,-.086,s*.151,.017],[0,-.152,s*.231,.014],[0,-.25,s*.249,.022]],osier,6,6)
 }
 for(let i=0;i<5;i++){
  const y=-.437+i*.039,r=.129+.012*i
  m.loft([[y,r,.071+r],[y+.033,r+.014,r+.076],[y+.049,r+.008,r+.073]],12,i===4?hide:dye(osier,.944+.103*cos(8*i)),6,{power:.851})
 }
 for(let i=0;i<8;i++){
  const s=i*PI*.25
  m.tube([[sin(s)*.14,-.418,cos(s)*.219,.012],[sin(s)*.18,-.226,cos(s)*.261,.011]],rope,15,5)
 }
 if(cargo==='bread')for(let j=0;j<3;j++){
  const z=j*.124-.137,x=.052*cos(j*2.9)
  m.at(chain(T(x,-.247,z),Y(sin(j*2.44)*.3),Z(cos(j*1.41)*.32)),()=>{
   m.loft([[-.05,.094,.049],[0,.137,.063],[.051,.14,.071],[.108,.099,.054],[.117,.076,.044]],9,'f0a33d',6)
   for(let k=0;k<3;k++){
    const u=(k-1)*.056
    m.tube([[u,.109,-.041,.008],[u+.015,.119,0,.012],[u+.028,.098,.048,.009]],'fff0bd',15,4)
   }
  })
 }else if(cargo==='mint')for(let j=0;j<11;j++)m.at(Y(j*2.398),()=>{
  const h=-.035+.082*sin(j*6.67)
  m.tube([[.04,-.278,0,.013],[.126,-.142,.022,.009],[.199,h,0,.007]],'557a38',6,5)
  for(const s of sides)m.relief([[.132,-.183],[.233,-.155],[.294,h-.061],[.203,h-.089]].map(([x,y])=>[x,y,s*.012]),.007,s===1?'add154':'578747',15)
  gem(m,.206,h,-.003,.036,j%2?'f5adca':'b2a1ed',1.72)
 })
 else for(let j=0;j<5;j++)m.at(chain(T(.082*sin(j*2.3),-.323,.141*cos(j*2.3)),Z(.372*cos(j*2.3))),()=>{
  const c=['904570','f5ba85','f67b46',blue,'72af96'][j]
  m.loft([[0,.056],[.16,.057],[.216+.04*cos(j),.052]],10,c,15)
  m.loft([[.165,.056],[.184,.059]],10,rope,15)
 })
}
function lamp(m){
 m.tube([[0,.072,0,.023],[0,-.119,0,.018]],hide,6)
 m.loop(0,-.145,0,.063,.012,rope,12,10)
 m.loft([[-.324,.169],[-.293,.171],[-.251,.126],[-.224,.073],[-.177,.041]],8,blue,13)
 m.loft([[-.571,.109],[-.473,.151],[-.319,.113]],8,'ffd176',-2,{smooth:false})
 for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>{
  m.tube([[0,-.582,.108,.022],[0,-.471,.154,.014],[0,-.301,.116,.018]],'775036',13,5)
  gem(m,0,-.48,.154,.025,rope,1.26)
 })
 m.loft([[-.657,.029],[-.617,.079],[-.586,.145],[-.55,.137]],9,'9b5832',12)
}
function net(m){
 m.tube([[0,-.288,0,.028],[0,.259,0,.021],[0,.416,.031,.018]],osier,6,7)
 m.at(chain(T(.01,.562,0),Y(.869)),()=>{
  m.loop(0,0,0,.213,.019,osier,6,17,1.086)
  for(let i=-3;i<=3;i++){
   const h=i*.054,k=.21*Math.sqrt(1-(h/.227)**2),s=1
   m.tube([[s*k,h,0,.005],[s*k*.44,h*.86,-.097,.005],[-s*k*.26,h*.621,-.153,.005],[-s*k,h,0,.005]],i%2?'ad946d':'ddc991',15,4)
   m.tube([[h,s*k,0,.004],[h*.577,0,-.142,.004],[h,-s*k,0,.004]],rope,15,4)
  }
 })
}
function proof(m){
 for(let i=-1;i<=1;i++)m.at(chain(T(i*.054,0,.054*cos(i*2)),Z(i*.052)),()=>{
  const h=.231+.031*i
  m.loft([[-h,.034],[h-.016,.037],[h,.037],[h,.023],[h-.019,.023]],8,i?'ebd5a5':'fce6ae',15)
 })
 for(const k of sides)m.loft([[k*.131-.021,.096,.061],[k*.131+.021,.094,.059]],10,'96312c',15)
 gem(m,-.087,.131,.044,.036,rope)
}
export function parcel(m,cargo){
 if(cargo==='lamp')lamp(m)
 else if(cargo==='net')net(m)
 else if(cargo==='proof')proof(m)
 else if(['bread','silk','mint'].includes(cargo))basket(m,cargo)
 else throw Error('Unknown delivery '+cargo)
}
