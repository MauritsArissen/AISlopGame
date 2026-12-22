// The four seal awards keep the anatomy and saddle pivots of Chestnut.
// Face pieces use head space. A weighted caparison follows the hips
// along the upper hem and swings with the striding haunch lower down.
import {I,T,X,Y,Z,S,chain,TAU,PI} from '../render/math.mjs'
import {skinRange,paintWeights as mix} from '../render/cage.mjs'
import {lock,band,patch,stud,shade,hue,cream,gold,metal,leather,fabric,surface,hair,stone} from './people/sculpt.mjs'
import {jewel,crest} from './people/insignia.mjs'
const {abs,sin,cos,min,max}=Math
const schemes={
 chestnut:['ad542f','ce753f','50202a','ffe2b7','43202a','9e533d','254f98','162752','dc9335','7ce5ff',0],
 palfrey:['d7b586','fff1c8','846041','fff6e3','70442e','eda85a','377955','164543','e2af55','95e3ff',2],
 coursier:['d3802e','ffc971','955328','fff2cd','ffcf72','fff2c8','b7301e','581b20','ffba37','ffdb61',0],
 rosesteed:['91a6b0','e0ebee','384257','e2e8ff','342738','8992b4','a8253d','3b1a31','e8ae58','ff463d',3],
 nightbloom:['393568','7668c7','1d2149','c6e8ff','c8c0ff','f1ffff','553c96','231a4d','dac2f9','7bf3ff',1]
}
export function livery(id='chestnut'){
 const [coat,light,point,pale,mane,tip,royal,deep,clasp,gem,c]=schemes[id]
 return {id,coat,light,point,pale,mane,tip,royal,deep,clasp,gem,c,palette:[royal,deep,clasp,gem,'879abd','d77b32']}
}
const leftRight=[-1,1]
const edge=(m,fn,n,w,c,mat=metal)=>band(m,Array.from({length:n+1},(_,i)=>fn(i/n)),w,c,mat)
function tuft(m,c,d,s=1){
 for(let i=0;i<6;i++){
  const t=i*TAU/6,l=.081+.025*cos(t*3)
  lock(m,[[0,0,0,.009],[.012*cos(t),-.038,.013*sin(t),.012],
   [.028*cos(t),-.086,.034*sin(t),.017],[.037*cos(t),-l-.039,.041*sin(t),.009]],
   i%2?d:c,[cos(t),0,sin(t)],fabric,true)
 }
 m.loft([[-.046,.022],[-.04,.027],[-.026,.028],[-.012,.018],[.006,.017]],9,gold,metal)
}

function leaf(m,stem,tip,c){
 const [x,y,z]=stem,[u,v,w]=tip
 lock(m,[[x,y,z,.005],[x*.69+u*.31,y*.63+v*.37,z*.65+w*.35,.033],
   [x*.31+u*.69,y*.23+v*.77,z*.35+w*.65,.024],[u,v,w,.002]],c,[0,1,.84],fabric)
 band(m,[stem,[(x+u)*.5,(y+v)*.5+.014,(z+w)*.5+.012],tip],.0025,'c6d47f')
}
function laurels(m,a){
 for(const s of leftRight){
  const at=t=>[s*(.203*t+.025*sin(PI*t)),.212-.083*t*t,.198-.13*t*t]
  edge(m,at,14,.017,a.deep,leather)
  for(let i=0;i<6;i++){
   const t=i/6,[x,y,z]=at(t)
   leaf(m,[x,y,z],[x+.059*s,y+.096-.015*(i%3),z-.014],i%2?'629737':'8dbb45')
   if(i%2===1){
    const scale=.026+i*.001
    for(let j=0;j<5;j++){
     const angle=j*TAU/5
     stud(m,x+scale*cos(angle),y+.017+scale*sin(angle),z+.019,.015,cream)
    }
    stud(m,x,y+.017,z+.033,.019,'ffb829')
   }
  }
  for(const off of [-1,1]){
   const x=s*.214
   lock(m,[[x,.099,.039,.022],[x+s*.021,.003,.026+.029*off,.03],[x+s*.014,-.068,-.014+.057*off,.021],
    [x+s*.008,-.15+off*.041,-.052+.034*off,.023]],off>0?'36b2b5':'75cbe4',[s,0,0],fabric)
  }
 }
}
function chanfron(m,a){
 // Rolled edges, cutouts for the orbit, a raised spine and two swept
 // cheek plates. Cross-sections follow the nose bridge to the bit.
 const rows=[[.011,.169,.261],[.083,.179,.256],[.138,.149,.227],[.184,.101,.202],[.244,.079,.173],[.328,.109,.133],[.386,.122,.11],[.446,.088,.096],[.477,.026,.092]]
 const station=(u,j)=>{
  const t=2*u-1,[z,w,y]=rows[j],flute=1-abs(t)
  return [t*w,y-.066*t*t+.02*flute**7,z-.014*t*t]
 }
 surface(m,16,rows.length-1,(u,v,i,j)=>station(u,j),u=>hue('586984','e9f4f4',.43+.428*cos((u-.41)*PI*3)),metal,{flip:-1})
 for(const s of leftRight){
  band(m,rows.map((_,j)=>station((s+1)/2,j)),.013,gold,metal)
  const plate=[[s*.199,.138,-.02],[s*.233,.056,-.035],[s*.239,-.031,.051],[s*.194,-.068,.183],[s*.175,.011,.141],[s*.214,.067,.098]]
  patch(m,plate,'7c8fa1',metal,.023)
  band(m,[...plate,plate[0]],.01,gold)
  m.at(chain(T(s*.236,.036,.034),Y(s*PI/2)),()=>jewel(m,0,0,.014,.033,a.gem))
 }
 band(m,rows.map((_,j)=>station(.5,j)),.011,cream)
 m.at(chain(T(0,.222,.212),X(-1.029)),()=>jewel(m,0,0,.023,.064,a.gem,1.27))
 m.at(chain(T(0,.228,.048),X(-.77)),()=>{
  m.loft([[0,.055],[.045,.066],[.077,.059],[.104,.081]],10,gold,metal)
  for(let i=-5;i<=5;i++){
   const q=i*.2,h=.383-.112*abs(q)+.02*sin(i*8)
   const p=[[0,.08,0,.032],[q*.054,.18,-.034,.061],[q*.109,h*.94,-.149,.073],
    [q*.156,h,-.259,.077],[q*.118,h-.096,-.434+.072*abs(q),.052],[q*.073,h-.174,-.502,.002]]
   lock(m,p,shade(a.royal,1.386-.35*abs(q)),[q,.9,.42],fabric)
   if(i%2===0)lock(m,p.map(([x,y,z,w])=>[x,y+.024,z,w*.17]),'f46846',[q,1,.53],fabric,true)
  }
 })
}
function moonhorn(m,a){
 m.at(chain(T(0,.193,.162),X(-.127)),()=>{
  const arc=(t,r)=>[0,.575*t,-.067*t*t,r]
  for(let k=0;k<3;k++){
   const t=k*TAU/3
   const path=Array.from({length:25},(_,j)=>{
    const u=j/24,q=t+TAU*1.29*u
    const [x,y,z,r]=arc(u,.055*(1-u)**.9)
    return [x+r*.608*sin(q),y,z+r*.608*cos(q),.0014+r*.724]
   })
   m.tube(path,['95e1ff','935ddc','fae6ff'][k],stone,8)
  }
  m.loft([[-.033,.089],[.027,.081],[.033,.105],[.051,.095],[.072,.075],[.111,.064]],12,a.clasp,metal)
  jewel(m,0,.054,.096,.037,a.gem,1.17)
 })
 for(const s of leftRight){
  for(let i=0;i<4;i++){
   const v=i/3
   lock(m,[[s*.116,.196,.107,.017],[s*.177,.226-.042*v,.079,.041],
    [s*(.224+.036*v),.306-.096*v,-.043,.056],[s*(.243+.05*v),.372-.136*v,-.156,.027],
    [s*(.256+.053*v),.432-.189*v,-.228-.061*v,.002]],
    hue('f2faff','7386ef',v),[s,.21,.9],hair)
  }
  band(m,[[0,.222,.2],[s*.136,.215,.163],[s*.208,.129,.057],[s*.237,.025,.041]],.016,a.clasp)
  m.at(chain(T(s*.24,.021,.062),Y(s*1.51)),()=>crest(m,a,0,0,.012,.086,1))
 }
}
export function parade(m,a){
 if(a.id==='palfrey')laurels(m,a)
 if(a.id==='rosesteed')chanfron(m,a)
 if(a.id==='nightbloom')moonhorn(m,a)
 if(a.id==='coursier')for(const s of leftRight){
  for(let k=0;k<3;k++){
   const z=.11+.104*k,x=(.247-.043*k)*s
   m.at(chain(T(x,.06-.064*k,z-.059),X(-.599),S(1.11)),()=>tuft(m,a.royal,a.clasp))
  }
  const ridge=t=>[s*.211*t,.222-.098*t*t,.204-.124*t*t]
  for(let i=0;i<5;i++){
   const [x,y,z]=ridge((i+.5)/5)
   m.at(chain(T(x,y,z),Y(s*.24*i),X(-.7)),()=>{
    patch(m,[[0,-.041,.007],[.031,.028,.001],[0,.077,.003],[-.031,.028,.003]],a.royal,fabric,.016)
    stud(m,0,.027,.026,.018,a.clasp)
   })
  }
 }
}

// Upper envelope in the same longitudinal sections as the haunch. A
// rolled return and the side panels share this profile up to their seam.
function envelope(z){
 const sections=[[.16,.306,.333],[.314,.312,.329],[.405,.335,.348],[.552,.365,.377],[.631,.362,.377],[.719,.344,.359],[.816,.287,.324],[.906,.189,.236]]
 const i=max(1,sections.findIndex(([end])=>end>=-z))
 const [x,w,h]=sections[i-1],[y,r,t]=sections[i],f=min(1,max(0,(-z-x)/(y-x)))
 return [w+(r-w)*f,h+(t-h)*f]
}
export function drape(m,a){
 const court=a.id==='rosesteed',silk=a.id==='coursier',night=a.id==='nightbloom'
 for(const s of leftRight){
  const start=m.v.length
  // Scalloped hems on the court charger. A long diamond point at each
  // flank frames the sigil on the other three mounts.
  const cloth=(u,v)=>{
   const rear=sin(PI*u)
   const extra=court?.13*(.5+.5*cos(6*PI*u)):silk?.185*rear:night?.24*rear:.141*rear
   const y=.209+.078*rear-.076*u-v*(.391+extra+.104*rear)+.027*sin(3*PI*u)
   const z=-.139-.766*u+.096*(1-v)+.048*rear*(1-v)
   const [r,top]=envelope(z)
   const x=r*Math.sqrt(1-max(0,(y-.057)/(top-.057))**2)
   const folds=(.015+.012*sin(6*PI*u)+.096*u**5)*v*v
   return [s*(x+folds+.008),y,z]
  }
  surface(m,36,13,cloth,(u,v)=>{
   const shadeFactor=.916+.119*sin(5*PI*u)+.056*cos(v*3)
   const goldBand=silk&&v>.68&&v<.846
   return shade(goldBand?a.clasp:hue(a.royal,a.deep,v*.53),shadeFactor)
  },fabric,{flip:-s})
  // A quilted return sweeps over the croup, covering the whole upper
  // cut edge as it tapers back to the tail.
  const roll=(u,v)=>{
   const [,y,z]=cloth(u,0)
   const [r,top]=envelope(z)
   const angle=Math.acos((y-.057)/(top-.057))*v
   return [s*(r*sin(angle)+.008*v),.057+(top-.057)*cos(angle),z]
  }
  surface(m,36,11,roll,(u,v)=>shade(a.royal,1+.11*cos(5*PI*u)*v),fabric,{flip:-s})
  edge(m,t=>roll(1,t),12,.014,a.clasp)
  edge(m,t=>roll(.933,t),12,.007,cream)
  for(const [v,r,c] of [[.888,.009,cream],[1,.018,a.clasp]])edge(m,t=>cloth(t,v),42,r,c)
  edge(m,t=>cloth(1,t),12,.014,a.clasp)
  if(silk)for(let i=1;i<8;i++){
   const t=i/8,[x,y,z]=cloth(t,1)
   m.at(chain(T(x,y,z),S(1.13)),()=>tuft(m,a.royal,gold))
   band(m,[cloth(t-.063,.849),cloth(t,.651),cloth(t+.063,.849)],.009,a.royal)
  }
  const [x,y,z]=cloth(.691,.642)
  m.at(chain(T(x+s*.033,y,z),Y(s*PI/2),X(-.163)),()=>{
   if(court){
    patch(m,[[0,.161,0],[-.117,.102,0],[-.103,-.063,.017],[0,-.148,.028],[.112,-.071,.019],[.134,.118,0]],'93afb8',metal,.026)
    band(m,[[0,.161,.018],[-.117,.102,.016],[-.103,-.063,.033],[0,-.148,.048],[.112,-.071,.036],[.134,.118,.016],[0,.161,.017]],.011,gold)
   }
   crest(m,a,0,0,court?.049:.007,court?.105:.128)
  })
  if(night)for(let i=0;i<15;i++){
   const u=.047+.062*i,v=.256+.6*((i*41)%15)/15
   const [x,y,z]=cloth(u,v)
   m.at(chain(T(x+s*.009,y,z),Y(s*PI/2)),()=>jewel(m,0,0,.003,.009+.004*(i%3),a.gem,1.74,a.clasp))
  }
  skinRange(m,start,I(),([,y,z])=>mix(0,s>0?8:6,.32*min(1,max(0,(.071-y)*2.7))*min(1,max(0,-z*2))))
 }
}
