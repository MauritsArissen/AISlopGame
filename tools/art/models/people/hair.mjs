import {PI,TAU,T,X,Y,Z,S,chain} from '../../render/math.mjs'
import {mix,smooth} from '../../../../shared/world.mjs'
import {surface,hair,hue,shade,lock,band,stud,metal,cream,gold,ring,stoneCut} from './sculpt.mjs'

const {cos,sin,abs,pow,max,min}=Math

function knot(m,x,y,z,w,c){
 m.at(chain(T(x,y,z),S(w)),()=>{
  m.loft([[-.9,.45],[-.65,.82],[-.16,1.04],[.46,.92],[.83,.56],[1,.09]],11,c,hair,
   {warp:([x,y,z],a,j)=>[x+.12*y,y+.044*sin(4*a),z+.04*cos(5*a)],shade:(c,j,i)=>shade(c,.77+.28*j/5+.095*sin(i*7))})
  for(let i=0;i<6;i++)m.at(Y(i*TAU/6),()=>lock(m,[[-.072,-.79,.69,.1],[.21,-.19,.97,.36],[.16,.41,.9,.42],[0,.86,.54,.24],[-.12,.96,.01,.04]],shade(c,1+i%3*.081),[0,0,1],hair,true))
 })
}

function braid(m,a,s,from,color,n=5,scale=1){
 const [x,y,z]=from
 m.at(chain(T(x,y,z),Z(-s*.06),S(scale)),()=>{
  for(let i=0;i<n;i++){
   const h=-.071*i,q=1-i/(n*1.73),k=i%2?1:-1
   const reach=.043*sin(i*2.7/n)
   lock(m,[[-k*.027*q,h+.061,reach-.012,.032*q],[k*.014*q,h+.022,reach,.065*q],[k*.029*q,h-.016,reach,.056*q],[-k*.02*q,h-.076,reach+.022,.014*q]],shade(color,.92+.087*i%1),[0,0,1],hair,a.low)
   if(i===1||i===n-1){
    const w=q*.064
    ring(m,[[h-.062,w*.83,w*.92,0,reach],[h-.034,w,w,0,reach],[h-.023,w*1.04,w*1.04,0,reach]],gold)
   }
  }
  const b=-n*.071+.04
  lock(m,[[0,b,.023,.024],[.009,b-.071,.024,.044],[.039*s,b-.16,.051,.003]],shade(color,1.05))
 })
}

export function haircut(m,a){
 const {cut,hair:c,hood,job,low}=a
 const crown=cut==='crest',coils=cut==='coils',long=cut==='silk'||cut==='swept',grey=cut==='elder',swept=cut==='windswept'||cut==='pony'
 const short=cut==='short'||grey
 const lowCut=a.turban||a.crown||a.set||hood||job==='miller'||job==='ferry'||a.gear.head==='visor'||a.gear.head==='regent'
 const dark=shade(c,.66)
 // Hairline follows the forehead, temple, ears and nape in one curved shell.
 surface(m,low?18:32,7,(u,t)=>{
  const yaw=u*TAU,front=cos(yaw),f=smooth(-.23,.84,front)
  const edge=.086+.218*f+.023*abs(sin(yaw))+.009*sin(5*yaw)
  const lat=mix(Math.asin((edge-.27)/.204),PI*.5-.013,t)
  const k=cos(lat)*(1+.025*sin(9*yaw+lat*3))
  return [.209*k*sin(yaw)+.006*t,.27+.209*sin(lat),.241*k*front-.014]
 },(u,t)=>shade(c,.61+.28*t+.072*cos(u*TAU*15-4*t)),hair,{closed:true})
 // Broad directional locks frame the face and cast a darker edge at the temples.
 for(let s of [-1,1]){
  const side=[s*.68,0,.76]
  const length=short?.172:a.fine?.06:.145
  lock(m,[[s*.113,.393,.056,.042],[s*.159,.334,.093,.058],[s*.169,.245,.076,.034],[s*.16,length,.109,.002]],shade(c,.85),side,hair,low)
  if(long&&a.fine){
   for(let j=0;j<2;j++){
    const w=j*.031
    lock(m,[[s*.104,.388,.136,.045],[s*(.164+w),.295,.118,.049],[s*(.155+w),.15,.152,.04],[s*(.189+w),.011,.133,.029],[s*(.136+w),-.115+.082*j,.201,.002]],shade(c,1.04-j*.1),[s*.29,0,1],hair,low)
   }
  }
 }
 if(!lowCut){
  const count=low?8:13
  for(let i=0;i<count;i++){
   const u=i/(count-1),yaw=1.09+u*(TAU-2.18),s=sin(yaw),z=cos(yaw)
   const depth=crown?.053:swept?.086:.021
   const b=.092-.04*pow(sin(u*PI),2)+.034*sin(i*4.6)
   const tipY=short?b+.061:b+.015
   lock(m,[[s*.079,.44,z*.09-.016,.028],[s*.177,.358,z*.196-.035,.069],[s*.188,.242,z*.21-.048,.063],[s*(.18+depth*.46),tipY+.067,z*.211-.047-depth*.5,.047],[s*(.172+depth*.74),tipY,z*.217-.063-depth,.002]],shade(c,.78+.14*sin(i*1.82)+.16*max(0,s)),[s,0,z],hair,low)
  }
 }
 if(coils){
  const count=low?8:15
  for(let i=0;i<count;i++){
   const angle=i*TAU/count,s=sin(angle),z=cos(angle)
   const w=.072+.012*sin(i*13.4)
   knot(m,s*.147,.324+.064*z,z*.148-.022,w,shade(c,.8+.09*cos(i)))
  }
  knot(m,0,.444,-.079,.126,c)
  if(a.job==='herbalist'){
   m.loft([[.316,.206,.219],[.377,.215,.23],[.409,.198,.22]],19,'687866',-11,{warp:([x,y,z])=>[x,y-.14*x,z]})
   band(m,[[-.146,.369,.166],[.02,.342,.221],[.157,.316,.149]],.011,'b89b43',metal)
  }
  for(let s of [-1,1]){
   const cc=a.fine?shade(c,1.18):c
   lock(m,[[s*.133,.351,.111,.038],[s*.197,.27,.11,.048],[s*.197,.19,.132,.045],[s*.193,.133,.16,.043]],cc)
   braid(m,a,s,[s*.18,.133,.178],cc,a.job==='herbalist'?4:6,.87)
  }
  return
 }
 if(grey){
  for(let s of [-1,1])for(let i=0;i<3;i++)lock(m,[
   [s*.066,.413,.111,.039],[s*(.154+i*.013),.389-i*.026,.126-i*.039,.049],
   [s*(.177+i*.01),.31-i*.013,.042-i*.062,.043],[s*.209,.248-i*.018,-.095-i*.054,.002]
  ],shade(c,1.01-i*.061),[s*.5,0,.7],hair,low)
  if(a.job==='keeper')lock(m,[[-.136,.376,.122,.021],[-.087,.397,.178,.044],[.008,.392,.177,.047],[.076,.371,.181,.036],[.132,.318,.158,.001]],c)
 }else if(cut==='curly'||cut==='bun'){
  for(let i=-2;i<=2;i++)knot(m,i*.074,.342+.037*cos(i*1.5),.166-.023*i*i,.066+.008*cos(i*2),shade(c,.96+.15*sin(i)))
  if(cut==='bun'){
   knot(m,.034,.436,-.134,.136,c)
   m.at(chain(T(.034,.401,-.131),X(-.6)),()=>ring(m,[[-.044,.133,.132],[.013,.15,.142],[.029,.146,.139]],'39777a',-11))
   for(let s of [-1,1])lock(m,[[s*.168,.318,.113,.034],[s*.193,.242,.115,.028],[s*.173,.194,.146,.021],[s*.195,.143,.151,.012],[s*.161,.123,.151,.002]],c)
  }
 }else{
  // Layer broad swept sections. Their tips follow an asymmetric hairline.
  const part=short?-.082:a.fine?.061:.079
  const lift=lowCut?-.024:short?-.019:crown?.036:.008
  const locks=low?3:5
  for(let i=0;i<locks;i++){
   const j=i*4/(locks-1)
   const isPony=cut==='pony'||cut==='braid'
   let tipY=(crown?.287:long?.249:isPony?.258:.274)+.026*sin(2.42*j)-.012*j
   let tipX=(crown?-.143:-.121)-.019*j
   lock(m,[[part-.021,.368,-.13-.017*j,.054],[part-.049*j,.44+lift-.013*j,-.015,.082,.046],
    [part-.056-.046*j,.415+lift-.028*j,.13-.023*j,.091-.007*j,.054],
    [-.061-.035*j,.358+lift*.32-.024*j,.194-.026*j,.062-.006*j,.034],
    [tipX,tipY,.173-.025*j,.002,.001]],shade(c,1.06+.071*cos(i*4)-.044*j),[0,.62,.65],hair,low)
  }
  for(let i=0;i<3;i++){
   const y=.381+lift-.024*i
   lock(m,[[part,.42+lift,-.057,.042],[.132,.4+lift-.017*i,.053-i*.055,.062],[.168+i*.019,y-.028,.103-i*.07,.047],[.179+.02*i,.262-.007*i,.08-.104*i,.002]],shade(c,1-i*.11),[.56,.36,.71],hair,low)
  }
  if(!a.fine&&!short||cut==='pony'){
   lock(m,[[.064,.407+lift,.092,.032],[.052,.39+lift,.167,.044],[.071,.341,.209,.029],[.045,.267,.218,.001]],shade(c,1.14))
  }
 }
 if(cut==='braid'||cut==='pony'){
  m.part(19,()=>{
   knot(m,0,.311,-.209,.09,dark)
   if(cut==='braid')braid(m,a,1,[0,.297,-.241],c,7,1.21)
   else for(let j=-2;j<=2;j++)lock(m,[[0,.326,-.214,.062],[j*.062,.28,-.35,.067],[j*.059,.098,-.372,.081],[j*.06,-.116,-.34,.073],[j*.065,-.261+.076*abs(j),-.43,.003]],shade(c,.92+.13*sin(j*4)),[0,0,-1],hair,low)
  })
 }
}

export function beard(m,a){
 if(!a.beard)return
 const c=a.hair,short=a.beard==='scruff'||a.beard==='trim',full=a.beard==='full'
 const thick=full||a.beard==='forge'||a.beard==='sage'
 const length=a.beard==='sage'?.276:a.beard==='forge'?.196:full?.14:a.beard==='goatee'?.095:.031
 if(thick||short){
  for(let s of [-1,1]){
   lock(m,[[s*.158,.217,.087,.018],[s*.157,.151,.092,.034],[s*.132,.099,.138,.047],[s*.094,.054,.157,.046],[s*.018,.027,.161,.032]],shade(c,.77),[s*.65,0,1],hair,a.low)
  }
 }
 if(a.beard!=='moustache'){
  if(thick||short){
   m.loft([[-length*.69,.046,.069,0,.135],[.007,.106,.106,0,.091],[.048,.133,.114,0,.065],
    [.07,.118,.098,0,.071],[.092,.075,.062,0,.093]],18,shade(c,.78),hair)
  }
  const n=thick?5:short?3:1
  for(let i=-n;i<=n;i++){
   const u=i/n,k=abs(u),w=thick?.136:short?.123:.047
   const z=.182-.047*k*k
   const root=.064+.067*k*k
   const r=thick?.048:short?.031:.034
   lock(m,[[u*w,root,z-.023,r*.6],[u*w*1.01,root-.024,z,r],[u*w*.94,.008-length*.28+.058*k*k,z+.006,r*1.15],
           [u*w*.72,-length*.69+.046*k,z+.022,r*.72],[u*w*.59,-length+(.066+.34*length)*k+.015*sin(i*4),z+.012,.001]],
           shade(c,.83+.118*sin(i*3.86)),[u*.53,0,1],hair,a.low)
  }
 }
 if(a.beard!=='scruff'){
  for(let s of [-1,1]){
   const lift=a.job==='miller'||a.job==='smith'?.047:0
   const w=short?.013:.027
   lock(m,[[s*.003,.142,.197,w*.42],[s*.029,.135,.199,w*.92],[s*.069,.123,.188,w],[s*(short?.09:.115),.102+.2*lift,.164,w*.73],
     [s*(short?.099:.149),.074+lift*1.51,.14,.001]],shade(c,1.12),[0,0,1],hair,a.low)
  }
 }
 if(a.beard==='forge'){
  for(let s of [-1,1])ring(m,[[-.133,.033,.036,s*.049,.207],[-.106,.037,.039,s*.051,.207]],gold)
 }
}

