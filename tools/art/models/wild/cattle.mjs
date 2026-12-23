// Heavy grazers. A bison is built like a barn door on its hinges, a muskox
// wears its own tent and a milk cow is all hips and patience.
import {fourfoot,mandible,pelt,tuft,muzzle,mix,sat,fall,sides,coatline,hue,shade,band,lock,ink,cream,leather,hair,surface,T,X,Y,Z,S,chain,TAU,PI} from './fourfoot.mjs'
import {jewel} from '../people/insignia.mjs'
import {metal,gold,stud,fabric} from '../people/sculpt.mjs'
const {cos,sin,abs,max}=Math
const looks={
 // Coat, mane, muzzle, iris, hoof, horn
 bison:['a8683a','4f2c20','6a4436','ffbe4a','2c1d20','d9c49a'],
 muskox:['6a5648','33282b','8d7663','9fd8ee','241c22','e6d9bb'],
 thunder:['5a6276','262a3c','8f97a6','6fe0ff','1a1c28','bfe8f5'],
 cow:['f0e4cc','7a4630','e8a58e','6b4a34','4a3530','e9d8b0'],
 fawncow:['c98f52','8a5530','f3d8b4','5b3a28','3f2c28','e9d8b0'],
 ox:['8a4f34','5a2f24','d9ab86','5b3a28','2e2222','e4cfa2']
}
const herd={
 root:1.02,head:[1.24,.9],neck:[1.12,.62],scruff:11,
 ear:{at:[.17,1.42,.88],axis:1.32,shape:[[.03,0,-.01,.055,.034],[.09,-.012,-.02,.072,.032],[.16,-.03,-.03,.06,.024],[.22,-.045,-.035,.03,.014],[.245,-.05,-.035,.006,.004]]},
 foot:{kind:'hoof',pad:.09,length:.105,wide:.082},
 tail:[['tip',.02,.36,-1.14,.32,-1.14,16],['tip',.085,.5,-1.1,.44,-1.2,16],['tip',.075,.64,-1.07,.58,-1.16,16],['tail',.04,.76,-1.05,.72,-1.11,mix(15,16,.5)],
  ['tail',.038,1.0,-1.03,.96,-1.09,15],['tail',.044,1.22,-1.0,1.16,-1.06,mix(14,15,.5)],['tail',.055,1.35,-.98,1.24,-1.0,14],['tail',.075,1.4,-.95,1.12,-.95,mix(14,0,.5)]],
 blend:[.22,.05,1.36]
}
const cowPlan={...herd,
 eye:[.135,1.35,1.02,.036,1.05,.2],jaw:[1.12,1.0],
 legs:[[.2,.86,.44,.44,.43,.44],[.215,.9,-.66,.5,-.78,-.68]],limb:{thigh:[.125,.15],shin:.062,top:[.72,.74],tilt:[.16,.11,.05,.014]},
 torso:[
  [.14,1.36,-.92,.9,-.88],[.26,1.41,-.83,.74,-.82],[.335,1.42,-.7,.66,-.7],[.36,1.405,-.55,.63,-.55],[.375,1.385,-.39,.6,-.38],[.392,1.37,-.21,.565,-.2],[.395,1.37,-.03,.555,-.02],
  [.38,1.385,.14,.56,.14],[.35,1.41,.28,.575,.28],[.315,1.42,.4,.6,.42],[.275,1.41,.5,.66,.55],[.232,1.405,.585,.76,.655],[.196,1.42,.66,.875,.73],[.172,1.45,.72,.97,.79]
 ],
 face:[
  ['scruff',.165,1.49,.78,1.05,.85,mix(17,1,.35)],['cheek',.172,1.525,.84,1.1,.91,mix(17,1,.7)],['cheek',.178,1.54,.91,1.12,.98,1],['cheek',.172,1.515,.99,1.12,1.05,1],
  ['cheek',.152,1.445,1.08,1.115,1.13,1],['muzzle',.126,1.36,1.17,1.105,1.2,1],['muzzle',.12,1.28,1.25,1.095,1.27,1],['nose',.128,1.235,1.315,1.095,1.32,1],['nose',.1,1.195,1.35,1.12,1.345,1]
 ]
}
const bisonPlan={...herd,
 root:1.02,head:[1.12,.92],neck:[1.18,.6],eye:[.148,1.17,1.06,.034,1.05,.12],jaw:[.93,1.02],
 ear:{...herd.ear,at:[.2,1.24,.86]},
 legs:[[.215,.84,.4,.42,.38,.4],[.2,.88,-.62,.48,-.74,-.64]],limb:{thigh:[.145,.17],shin:.07,top:[.66,.72],tilt:[.16,.11,.05,.014]},foot:{kind:'hoof',pad:.095,length:.115,wide:.09},
 torso:[
  [.13,1.3,-.88,.88,-.84],[.235,1.35,-.79,.74,-.78],[.3,1.37,-.66,.66,-.66],[.325,1.385,-.52,.63,-.52],[.34,1.42,-.36,.59,-.35],[.365,1.49,-.19,.55,-.18],[.395,1.58,-.02,.5,-.01],
  [.42,1.68,.13,.47,.14],[.425,1.74,.26,.45,.28],[.41,1.745,.38,.46,.43],[.38,1.69,.48,.52,.56],[.345,1.6,.565,.59,.67],[.315,1.51,.64,.66,.76],[.292,1.445,.7,.71,.83]
 ],
 face:[
  ['scruff',.275,1.4,.76,.75,.9,mix(17,1,.35)],['cheek',.262,1.37,.83,.785,.96,mix(17,1,.7)],['cheek',.245,1.34,.91,.82,1.02,1],['cheek',.215,1.28,.99,.845,1.08,1],
  ['cheek',.178,1.19,1.07,.86,1.14,1],['muzzle',.142,1.09,1.14,.865,1.2,1],['muzzle',.125,1.02,1.21,.87,1.25,1],['nose',.128,.985,1.27,.875,1.29,1],['nose',.1,.955,1.305,.895,1.312,1]
 ],blend:[.24,.05,1.18]
}
function horn(m,s,path,c,tip,rings=5){
 const line=path.map(([x,y,z,r])=>[s*x,y,z,r])
 m.tube(line,c,leather,10);const e=line.at(-1),f=line.at(-2)
 m.tube([[f[0]*.6+line.at(-3)[0]*.4,f[1]*.6+line.at(-3)[1]*.4,f[2]*.6+line.at(-3)[2]*.4,f[3]*1.16],[f[0],f[1],f[2],f[3]*1.05],e],tip,leather,9)
 for(let i=0;i<rings;i++){const k=.08+i*.09,j=Math.min(line.length-2,Math.floor(k*(line.length-1))),q=k*(line.length-1)-j,p=line[j].map((v,n)=>v+(line[j+1][n]-v)*q),a=line[j],b=line[j+1];const d=[0,1,2].map(n=>(b[n]-a[n])*.05);m.tube([[p[0]-d[0],p[1]-d[1],p[2]-d[2],p[3]],[p[0],p[1],p[2],p[3]*1.13],[p[0]+d[0],p[1]+d[1],p[2]+d[2],p[3]]],hue(c,'4a3326',.35),leather,10)}
}
export function cattle(kind,far=false){
 const [coat,mane,pale,iris,hoof,bone]=looks[kind],tame=['cow','fawncow','ox'].includes(kind),musk=kind==='muskox',storm=kind==='thunder'
 const base=tame?cowPlan:bisonPlan
 const cfg={...base,iris,soft:tame,toe:hoof,levels:tame&&!far?2:1,
  brow:m=>tuft(m,[[-.05,.026,-.02,.004],[0,.046,.006,.016],[.066,.046,-.03,.002]],hue(coat,mane,.5)),
  paint(g,{x,y,z,nx,ny,nz}){
   let c=coatline(coat,hue(coat,mane,.55),ny)
   if(tame){
    // Patches with soft borders, never the same on two flanks.
    const p=kind==='cow'?sat((sin(z*5.3+x*3+.7)*cos(y*5.1-z*2.4+x*6)+.12*sin(z*17+y*13)-.12)*7):0
    c=hue(kind==='ox'?coatline(coat,mane,ny):hue(coat,pale,sat(-ny*1.4-.2)*.7),mane,p)
    if(g==='leg')return hue(c,pale,sat(.9-2*y)*.5)
    if(g==='cheek'){const blaze=sat(1.35-abs(x)*13)*sat((z-.9)*8);return hue(hue(c,kind==='cow'?mane:coat,.6*sat((abs(x)-.09)*14)),kind==='cow'?coat:pale,blaze)}
   }else{
    const front=sat((z+.12+.1*sin(y*11+x*7))*3.4)
    if(g==='flank'||g==='scruff')return hue(c,mane,front*.92)
    if(g==='leg')return hue(hue(coat,mane,sat(1.3-1.6*y)*.6),mane,z>0?.85:0)
    if(g==='cheek')return hue(mane,coat,.2*sat(ny))
   }
   switch(g){
    case 'paw':return [hoof,leather]
    case 'cuff':return hue(tame?pale:mane,coat,.25)
    case 'muzzle':case 'nose':return hue(pale,tame?coat:mane,sat(ny*.9-.4))
    case 'ear':return hue(pale,'c98a78',.4)
    case 'rim':case 'tuft':return hue(coat,mane,.55)
    case 'tip':return mane
   }
   return c
  },
  dress(a){
   const [my,mz]=tame?[1.165,1.34]:[.935,1.3]
   a.attach(1,m=>{
    muzzle(m,my,mz,.098,.066,tame?hue(pale,'c9705e',.35):'2c1f24',true)
    if(tame){
     for(const s of sides)horn(m,s,[[.075,1.52,.89,.036],[.15,1.56,.9,.034],[.215,1.6,.94,.026],[.235,1.67,.985,.016],[.225,1.71,1.0,.003]],bone,'5a4238',3)
     for(let i=0;i<9;i++){const x=(i%3-1)*.05;tuft(m,[[x,1.53,.9+.02*(i%3),.034],[x*1.2,1.545,.97+.01*i,.044],[x*1.3,1.5,1.02+.006*i,.036],[x*1.2,1.42-.012*(i%4),1.05,.002]],hue(coat,mane,.2+.1*(i%3)),[0,.5,.8])}
    }else if(musk){
     // The boss covers the brow like a parted wig and curls up at the ends.
     for(const s of sides)horn(m,s,[[.01,1.36,1.0,.075],[.11,1.375,.99,.084],[.22,1.27,1.0,.07],[.275,1.1,1.03,.05],[.32,.985,1.09,.036],[.385,.98,1.16,.02],[.42,1.04,1.2,.003]],bone,'4a3a34',5)
    }else for(const s of sides)horn(m,s,[[.14,1.36,.9,.066],[.25,1.37,.905,.062],[.35,1.42,.93,.05],[.395,1.52,.96,.034],[.375,1.63,.98,.02],[.345,1.7,.985,.003]],bone,storm?'6fe0ff':'3a2a28',5)
   })
   mandible(a,tame?{rows:[[.98,.125,1.115,1.02],[1.08,.108,1.112,1.015],[1.18,.094,1.102,1.012],[1.26,.09,1.094,1.018],[1.31,.075,1.094,1.03],[1.335,.04,1.094,1.05]],skin:hue(pale,coat,.4),teeth:[],upper:[]}
    :{rows:[[1.0,.16,.862,.765],[1.08,.134,.862,.76],[1.16,.11,.864,.765],[1.23,.098,.868,.785],[1.27,.078,.872,.8],[1.292,.04,.876,.825]],skin:mane,teeth:[],upper:[]})
   if(!tame){
    // The robe: long locks from the hump to the knees, and a beard.
    const on=z=>z>.56?17:0,tone=(j,i,t,w)=>hue(mane,coat,.1+.12*abs(t)+.3*Math.max(0,w))
    pelt(a,{from:.68,to:-.1,rows:9,turn:2.35,across:15,core:1.05,length:musk?.4:.3,width:.062,lift:[-.03,.022,.03,.05],droop:.16,joint:on,color:tone})
    if(musk)pelt(a,{from:-.2,to:-.72,rows:6,turn:2.1,across:12,core:1.0,length:.36,width:.066,lift:[-.03,.02,.028,.045],droop:.16,color:tone})
    a.attach(0,m=>{
     if(musk)for(let j=0;j<15;j++)for(const s of sides){const z=.5-j*.085;tuft(m,[[s*.4,.95,z+.03,.07],[s*.445,.72,z,.095],[s*.43,.48,z-.03,.075],[s*.4,.27+.05*(j%2),z-.05,.003]],hue(mane,coat,.15+.12*(j%3)),[s,0,0])}
    })
    a.attach(1,m=>{
     for(let i=0;i<17;i++){const k=i%6,x=(k-2.5)*.062,r=Math.floor(i/6);tuft(m,[[x*.8,1.36-.02*r,.84+.05*r,.055],[x,1.4-.05*r,.94+.05*r,.07],[x*1.15,1.33-.07*r,1.05+.03*r,.055],[x*1.1,1.21-.07*r,1.1+.02*r,.003]],hue(mane,coat,.1+.12*(i%3)),[0,.6,.8])}
     for(let i=0;i<11;i++){const s=i%2?1:-1,k=(i>>1)*.024;tuft(m,[[s*(.02+k),.83,1.08-k*2,.045],[s*(.03+k*1.2),.7,1.09-k*2,.06],[s*(.02+k),.56+.02*(i%3),1.05-k*2,.045],[s*k,.43+.045*(i%4),1.0-k*2,.003]],hue(mane,coat,.1*(i%4)),[0,0,1])}
    })
    a.attach(17,m=>{for(let i=0;i<14;i++){const s=i%2?1:-1,k=i>>1;tuft(m,[[s*(.08+k*.04),.8+k*.05,.78-k*.03,.07],[s*(.11+k*.045),.62+k*.05,.8-k*.035,.09],[s*(.1+k*.045),.46+k*.05,.76-k*.035,.06],[s*(.08+k*.04),.34+k*.05,.71-k*.03,.003]],hue(mane,coat,.08*(i%5)),[s*.5,-.2,.8])}})
   }
   if(storm)a.attach(0,m=>{
    // Bolts of the last storm are still caught in the robe.
    for(let i=0;i<8;i++){const s=i%2?1:-1,z=.42-i*.11,x=s*(.1+.05*(i%3)),y=1.72-.3*sat(-z);m.tube([[x,y,z,.018],[x+s*.07,y+.1,z-.03,.014],[x+s*.02,y+.17,z-.06,.011],[x+s*.1,y+.31,z-.1,.001]],i%3?'9df0ff':'ffffff',-2,5)}
   })
   if(kind==='bison')return
   if(tame){
    a.attach(17,m=>{
     const at=t=>[.225*sin(t),1.16-.24*cos(t),.68+.13*cos(t)]
     band(m,Array.from({length:33},(_,i)=>at(i/32*TAU)),.026,kind==='ox'?'4a2c22':'8c3a2e',leather);for(let i=0;i<9;i++){const [x,y,z]=at(i/9*TAU);stud(m,x*1.08,y,z+.012,.016,gold)}
     m.at(T(0,.86,.84),()=>{m.loft([[-.11,.065,.055],[-.1,.075,.064],[-.03,.055,.048],[.03,.045,.04],[.05,.018,.018]],14,'d9a441',metal);m.loop(0,.06,0,.024,.007,gold,metal,10);m.tube([[0,-.1,0,.016],[0,-.135,0,.022],[0,-.15,0,.004]],'7a5230',metal,7)})
    })
    if(kind!=='ox')a.attach(0,m=>{
     surface(m,18,9,(u,v)=>{const t=u*TAU,k=v*PI*.56;return [.155*sin(t)*sin(k),.62-.12*cos(k)*1.0+.05,-.5+.19*cos(t)*sin(k)]},hue(pale,'e59a8a',.45),leather,{closed:true,flip:-1})
     for(const s of sides)for(const z of [-.43,-.57])m.tube([[s*.065,.57,z,.026],[s*.072,.52,z,.022],[s*.072,.485,z,.017],[s*.072,.47,z,.004]],hue(pale,'d97f72',.55),leather,7)
    })
   }
  }
 }
 return fourfoot(kind,cfg)
}
