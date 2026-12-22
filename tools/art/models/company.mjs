// Young animals wear the two ribbons and stamped bell of the travelling
// guilds. Their mounts are the same bones that carry eyes and feathers in
// the larger wild relatives, so a flight or a nod moves the ornaments too.
import {T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {gold,shade,cream,leather,band,patch,lock,stud,fabric,metal} from './people/sculpt.mjs'
import {jewel} from './people/insignia.mjs'
const {cos,sin}=Math

function knot(m,c,tone){
 for(const s of [-1,1]){
  const path=[]
  for(let i=0;i<14;i++){
   const t=i/13*TAU
   path.push([s*(.083-.081*cos(t)),.052*sin(t)+.037*(1-cos(t)),.034*sin(t*2),.032-.009*cos(t),.012])
  }
  lock(m,path,c,[0,0,1],fabric)
  lock(m,[[s*.012,0,0,.026],[s*.058,-.064,-.012,.037],[s*.082,-.16,.009,.038],[s*.113,-.217,.019,.023]],shade(c,.81),[0,0,1],fabric)
 }
 m.loft([[-.152,.061],[-.125,.066],[-.099,.044],[-.061,.039],[-.028,.013]],10,gold,metal)
 m.loft([[-.17,.007],[-.159,.022],[-.134,.013]],8,'6b3e31',metal)
 jewel(m,0,0,.038,.057,tone,1)
}
function award(m,joint,x,y,z,scale,c,light,rot=0){
 m.part(joint,()=>m.at(chain(T(x,y,z),Y(rot),S(scale)),()=>knot(m,c,light)))
}
function collar(m,bone,w,d,h,z,color,lapel=0){
 for(let j=0;j<2;j++){
  const path=[]
  for(let i=0;i<=24;i++){
   const t=i*TAU/24
   path.push([w*sin(t),h+.024*j-lapel*cos(t),z+d*cos(t)])
  }
  m.part(bone,()=>band(m,path,j?.011:.032,j?gold:color,j?metal:fabric))
 }
 award(m,bone,0,h-lapel,z+d+.05,.78,color,cream)
}

export function companion(m,key){
 switch(key){
  case 'moth':award(m,0,0,-.038,.251,.76,'c93b74','8de4ed');break
  case 'crab':award(m,0,.276,.138,.336,.815,'286a88','99e2dd',.469);break
  case 'gander':award(m,2,0,.328,.134,.96,'ac283c',cream);break
  case 'plume':collar(m,2,.146,.136,.207,.081,'ad3471',.089);break
  case 'lapis':award(m,1,0,.113,.211,.873,'813cab','7be0ff');break
  case 'vine':collar(m,18,.138,.136,-.079,.012,'b03a2e',.036);break
  case 'fisher':collar(m,17,.228,.221,.053,.019,'287298',.085);break
  case 'vixen':collar(m,17,.226,.221,.015,-.007,'25664e',.119);break
  case 'doe':collar(m,17,.192,.192,.081,.014,'ac2549',.086);break
  case 'ram':collar(m,17,.312,.294,-.151,-.071,'bc3e2f',.112);break
  case 'wolf':collar(m,17,.317,.302,-.111,-.037,'9f2343',.196);break
  case 'boar':award(m,1,.174,.259,.109,.771,'2a7f8e',cream,.612);break
  default:throw Error('Missing travelling outfit for '+key)
 }
 return m
}
