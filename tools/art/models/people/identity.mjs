// Personal features are shared by character creation, portraits and world models.
// Grouping by visual identity keeps the townsfolk independent of combat classes.
import {locals,patrons,provincialPost,publicans} from './locals.mjs'
import {orders} from './orders.mjs'
import {newcomers,strollers} from './newcomers.mjs'
import {homespun} from './travel.mjs'
const gold=['264975','162b47','dfa650','ffcf54','8eacc0','b74335']
const violet=['6f3a98','302153','dab670','be84fa','807eb1','342452']
const jade=['287b60','173e38','d6a245','95df6a','8a6443','9aac48']
const sky=['277898','192e4a','9ac8d0','68dcf2','526879','ae5931']
const profiles=[
 // skin, hair, irises, haircut, build, height, palette, features
 ['d99262','9a4921','408795','crest',1.11,1.02,gold,{beard:'trim',brow:-.17,scar:true}],
 ['f2bd9e','d3dfed','896be0','silk',.87,1.02,violet,{elf:true,fine:true,hood:true,paint:'violet'}],
 ['955035','42242c','61ae73','coils',.95,.99,jade,{elf:true,fine:true,antlers:true,smile:.42,paint:'sun'}],
 ['c17e52','35242d','68b5ad','windswept',1,1.01,sky,{beard:'scruff',brow:-.177,smile:.57,scar:true}],
 ['e7a176','973726','519596','braid',.96,1,gold,{fine:true,freckles:true,brow:-.13}],
 ['a090be','d7cee6','a769de','swept',.95,1.06,violet,{elf:true,beard:'goatee',hood:true,paint:'violet'}],
 ['9b5b39','31222a','8ac258','coils',1.06,1.03,jade,{elf:true,antlers:true,beard:'full',paint:'sun'}],
 ['d79363','382732','548e9a','pony',.93,.98,sky,{fine:true,freckles:true,smile:.68,brow:-.13}],
 ['bf805b','d9c6a9','477b8d','elder',1,.94,['8f3c32','48242a','c7984f','ffbd58','788795','dbc695'],{beard:'sage',age:1,job:'keeper'}],
 ['ebae7e','83371f','509060','bun',.95,.94,['b45834','36616d','dca259','ffdb79','77a9a7','efd8ac'],{fine:true,freckles:true,smile:1,job:'vendor'}],
 ['b97046','9a371a','73614d','short',1.22,.91,['753b29','313a48','c5783d','ff9d47','697782','d89053'],{beard:'forge',brow:-.19,age:.5,job:'smith'}],
 ['824934','b2bdbe','8aba6d','coils',.9,.97,['684785','3c2955','dbac53','81cb8f','658c87','6d9979'],{fine:true,age:1,job:'herbalist',smile:1}],
]
profiles[16]=['d49566','863b23','458e8d','braid',.95,1.01,['206579','163147','b7cfd2','64c2cf','668096','b75134'],{fine:true,brow:-.2,scar:true,job:'captain'}]
profiles[17]=['965e42','4f3d37','7c9d87','windswept',1.01,1.02,['36796e','273d4c','cea56d','7fdbd7','528e85','be593a'],{beard:'full',age:.5,job:'ferry'}]
profiles[18]=['d28a5e','b66532','648d80','curly',1.13,.91,['63899a','2f4d61','dbad62','ffe878','b5b193','f0dab0'],{smile:1,beard:'moustache',job:'miller'}]
profiles[19]=['c99c78','cbc4af','755434','elder',.93,1,['33467d','221c39','c59f62','7dbadd','5a6c85','96545a'],{age:1,elf:true,beard:'goatee',job:'scholar',glasses:true}]
profiles[20]=['edb685','343042','49abaa','pony',.92,1.04,['246078','30284d','c59f62','7dbadd','5a6c85','bc5c36'],{fine:true,job:'scholar',glasses:true,freckles:true,smile:.51}]
profiles[21]=['9a543b','242634','aa7f51','curly',1.04,1.012,['7d572f','3c3830','ddb762','ffca75','637477','8e3932'],{job:'ferry',beard:'trim',smile:1}]
profiles[22]=['dd935e','ac4222','5f945f','bun',.9,.95,['c38c29','644327','fbe38a','f6b956','734b2a','efe5aa'],{job:'herbalist',freckles:true,fine:true,smile:.98}]
profiles[23]=['ce805f','47342e','7f9b9b','swept',1.06,1.028,['87442f','3f2a28','d7944c','de6f55','5a666c','37344c'],{job:'captain',beard:'scruff',scar:true,brow:-.2}]
profiles[24]=['b9a2c6','d8eeff','3187b2','silk',.89,1.08,['3676a0','1a3349','bdd8f2','a5deff','6184aa','4c3a72'],{age:.51,fine:true,job:'scholar',elf:true,paint:'violet'}]
profiles[25]=['904d37','33232a','dfa153','crest',1.11,1.04,['963b1f','322537','ffc673','ff8f3c','656778','cc7129'],{job:'smith',beard:'goatee',glasses:true,brow:-.2}]
profiles[26]=['b66d50','201c2b','509aaf','windswept',.95,1.05,['266193','1c2948','e9b55b','d7f0ff','8297af','ab313a'],{job:'captain',elf:true,fine:true,scar:true,smile:.5}]
profiles[27]=['f3b088','bd6c30','4a7b99','braid',1.04,.91,['548790','223f59','dda269','ffcb77','856545','ffe7bb'],{job:'miller',fine:true,freckles:true,smile:1}]
profiles[28]=['934f37','33233e','9dd954','coils',.95,1.03,['503e83','2f284e','e6c6a9','bcf375','acc5b3','507553'],{job:'herbalist',antlers:true,paint:'sun',fine:true,elf:true,smile:.73}]
profiles[29]=['d6946b','aaa398','768c99','short',1.17,1.08,['316379','242935','ddd7ae','c0edff','9aa3b0','405478'],{age:.8,beard:'full',job:'captain',scar:true,brow:-.24}]
profiles.push(
 ['81502e','271d21','c7a375','swept',1.11,1.06,gold,{beard:'trim',job:'captain',scar:true}],
 ['b37e94','efd7ac','c586f3','silk',.93,1.02,violet,{elf:true,fine:true,job:'scholar',paint:'violet'}],
 ['c17b44','53321c','93bd57','curly',.94,1.04,jade,{elf:true,antlers:true,job:'herbalist',freckles:true}],
 ['f0b993','972e21','3e9cb8','braid',.97,.98,sky,{fine:true,job:'captain',freckles:true}],
 ['d78548','623b25','769869','short',1.18,.88,gold,{beard:'moustache',job:'miller',glasses:true,smile:.78}],
 ['dd9974','e7bf83','42889c','crest',.91,.96,sky,{job:'scholar',glasses:true,freckles:true}],
 ['90483a','31242b','8e974c','coils',.95,1.02,['b2483b','4a2741','edb658','ffe286','6a8197','288192'],{fine:true,job:'vendor',smile:1}],
 ['f3bc8d','ddd3ca','74a2ac','elder',1.21,.93,['316279','142543','b49d68','d9e8dd','74969f','bd6442'],{job:'miller',beard:'forge',age:1}],
 ['9581bf','41335b','ddb16a','pony',.92,1.09,violet,{job:'herbalist',fine:true,elf:true,paint:'sun'}]
)
// The round brass stamp, blue coat and scarf identify the roaming post.
const post=['265185','172746','e4ad55','ffd47a','819da9','c63525']
for(const [skin,hair,iris,cut,width,stature,details,scarf] of [
 ['eda77a','9a4921','3d856d','braid',.91,.924,{fine:true,freckles:true,smile:1},'eaa42e'],
 ['966138','302428','65b9b9','short',1.03,1.04,{beard:'trim',smile:.58},'ae372a'],
 ['b0784f','574035','8cb55f','short',1.007,.99,{fine:true,brow:-.17,smile:.34},'62ab5a'],
 ['eebc89','ad5528','69898d','elder',1.16,.9,{age:.5,beard:'moustache',freckles:true},'8dbccc'],
 ['9576a9','eeece4','7d54b0','braid',.93,1.06,{fine:true,elf:true,paint:'violet'},'bd66b0'],
 ['a66048','352a2a','f5a450','short',1.01,1.025,{beard:'goatee',scar:true},'e35534'],
 ['df9661','ccc5bb','5f948f','elder',1.11,1.06,{beard:'full',age:1,smile:.84},'5caca5']
])profiles.push([skin,hair,iris,cut,width,stature,[...post.slice(0,5),scarf],{job:'courier',...details}])
// The cloth on the outer settlements follows the local crest. The tailor
// and tanner wear the same guild ochre even on opposite sides of the vale.
profiles.push(
 ['c07c56','8b3223','81aca0','braid',.99,1.08,['922438','342337','efb757','fbd3a3','718ea9','703340'],{job:'captain',fine:true,brow:-.2,scar:true,age:.31}],
 ['81513d','27252c','5a8d89','coils',1.12,1.03,['3c6b56','253c42','d49c55','62e5af','587878','9c4a31'],{job:'herbalist',beard:'trim',smile:1,elf:true}],
 ['a95a34','19213b','69c7ca','silk',.95,1.09,['236575','232449','f7b348','ffe293','449cba','e68d32'],{job:'scholar',fine:true,paint:'sun',smile:.5}],
 ['d88653','cf4920','75a43b','windswept',.95,.96,['67412b','27213c','e69964','e8d78a','576870','864b42'],{job:'ferry',fine:true,elf:true,freckles:true,smile:1}],
 ['ac6842','4a383b','70b895','crest',1.03,.92,['2c7d7a','352e42','fcaa48','f8cd51','5b7777','eb693a'],{job:'smith',beard:'moustache',glasses:true,smile:.83}],
 ['dda06f','ede3c5','4a867e','curly',1.18,.94,['48728e','392a3a','e9b859','d6e8aa','436068','f0d4a3'],{job:'miller',age:.7,beard:'goatee',smile:.8,freckles:true}],
 ['b56b4a','342137','a0c665','bun',.9,.97,['8c466f','391b3b','dda264','f6b579','967888','d58d54'],{job:'scholar',fine:true,glasses:true,smile:.67}],
 ['c48453','6d3423','486671','swept',1.1,1.06,['735733','3e322b','f7b157','a0e9ce','87664b','d59a5b'],{job:'miller',beard:'full',brow:-.06}],
 ['905234','242031','ba8347','short',1.01,1,['284f70','231d32','dca641','67ddca','8394a3','d58d54'],{job:'smith',beard:'moustache',glasses:true,elf:true}],
 ['d99164','692c22','7b9d91','pony',.98,1.014,['a86531','422534','f7b459','ceba7a','806d62','8a4456'],{job:'ferry',fine:true,freckles:true,scar:true,smile:.7}]
)
profiles.push(...locals,...patrons,...provincialPost,...publicans)
profiles.push(
 ['bd795b','242038','dfb556','cropped',.91,.944,['88426f','352341','ec9e5a','ffca85','756777','672455'],{job:'ferry',scar:true,smile:.72}],
 ['82543f','254559','80e5d6','cascade',.94,1.038,['167582','18456b','d6b65c','7ecbce','6ea1c1','e59483'],{job:'scholar',fine:true,paint:'violet',elf:true}],
 ['a4593c','ad4025','ffad3e','ridge',1.18,.93,['97492c','392438','d99b42','ffe095','676575','e34528'],{job:'smith',beard:'forge',smile:.46}])
profiles.push(
 ['c79582','565067','8daabd','wreath',.9,.988,['9d3252','423450','fff0b8','fea75a','8a7192','f38067'],{job:'scholar',fine:true,freckles:true}],
 ['955539','291e2c','aee5bf','trails',.98,1.04,['446e51','372e3e','ecb551','afeac3','688565','895242'],{job:'scholar',elf:true,scar:true}],
 ['b56b43','292132','dfa855','crestfall',1.14,1.07,['bf5728','253856','e7a942','e7daa5','66718b','324264'],{job:'smith',beard:'fork',smile:.6}],
 ['cc9265','edc99f','809ea9','siren',1.03,1.02,['902d45','432638','efc884','aadcdf','756d73','d08e4e'],{job:'vendor',glasses:true,fine:true}],
 ['693a2d','341c29','bc953e','buns',.98,.959,['617a32','3f382b','d5a840','94c98d','67735a','a81d4a'],{job:'vendor',smile:.74,fine:true}],
 ['b57253','713a2a','668259','mane',1.11,1.04,['2f6272','453650','ffb264','ff7f5a','754950','9d3f25'],{job:'vendor',beard:'walrus',smile:.54}])
profiles.push(
 ['c07c5a','f1d7ae','6199d1','trails',.94,1.03,['426780','293556','e9c177','8ad5dd','937258','725773'],{job:'vendor',fine:true,freckles:true,smile:.58}],
 ['e9b288','913937','628ba1','elder',1.16,.94,['9f4337','254164','ecc887','c4e7fb','654754','852936'],{job:'vendor',beard:'walrus',smile:.79}],
 ['8c5340','242939','6bd9d1','mane',1.07,1.055,['254578','192748','b9dbe5','e4c371','597798','a6413c'],{job:'captain',beard:'fork',scar:true,brow:-.17}],
 ['ba785a','eadbbb','65b9c9','buns',.95,.987,['376c83','354160','ffa853','f2edc0','a87d75','8c3561'],{job:'keeper',fine:true,glasses:true,smile:.51}])
// The rounds have fixed identities. They keep the clothes of the trade
// while carrying a parcel on their own animated grip.
profiles[120]=['bd7240','44251b','90a342','mane',1.099,.943,['b66d36','623235','d59d57','ffd886','807279','f8d8ae'],{job:'miller',carry:'bread',freckles:true,beard:'trim',smile:1}]
profiles[121]=['fdc095','c64d23','5789a8','buns',.914,.984,['236b6b','2f3647','e79551','ffb95a','73677a','99404c'],{job:'scholar',carry:'proof',fine:true,glasses:true,smile:.46}]
profiles[122]=['874435','272137','6ba18d','coils',1.11,1.022,['315575','233441','8b733a','ffdc83','86745c','caa769'],{job:'ferry',carry:'net',beard:'fork',smile:.7}]
profiles[123]=['d08b67','ddd6c9','5f9787','wreath',.966,1.015,['315181','253443','ffc660','ffcd64','9b916d','f99b3a'],{job:'keeper',carry:'lamp',age:.931,glasses:true,fine:true}]
profiles[124]=['94503f','1e2231','93c7ad','trails',.946,1.021,['802653','522739','d3a469','ecda80','585485','5cb0b0'],{job:'vendor',carry:'silk',elf:true,smile:.931}]
profiles[125]=['de8764','7c462d','56823d','braid',.97,.944,['576e38','254643','dea452','ffbe51','8397a1','d38c57'],{job:'herbalist',carry:'mint',fine:true,freckles:true,smile:.781}]
profiles.push(...newcomers,...strollers)
// What the hands do on a quiet day. Tools stay in the hand for `hip`, `belt`,
// `hang` and `read`. The others leave both hands free.
const stands={
 keeper:['hang','belt','hang'],vendor:['hip','fold','hip'],smith:['hip','fold','belt'],
 herbalist:['hang','hip'],captain:['hang','hip','easy','belt'],ferry:['belt','fold','hang'],
 miller:['hip','fold'],scholar:['read','behind','clasp'],courier:['hip','easy','belt']
}
// Skin under an open sky. Pull strong dyes towards the tones of real people
// and leave the lilac of the starborn alone.
function natural(skin){
 const [r,g,b]=[0,2,4].map(i=>parseInt(skin.slice(i,i+2),16))
 if(b>g)return skin
 const l=.3*r+.55*g+.15*b,dark=1-l/255
 const goal=[l*(1.2+.12*dark),l*(.965-.02*dark),l*(.83-.16*dark)]
 return [r,g,b].map((v,i)=>Math.round(Math.min(255,v+(goal[i]-v)*.62)).toString(16).padStart(2,'0')).join('')
}
const actors=profiles.map(([skin,hair,iris,cut,width,stature,palette,traits],id)=>{
 const list=stands[traits.job]
 return {id,folk:id>7,skin:id>7?natural(skin):skin,hair,iris,cut,width:width*.86,stature,palette,brow:-.1,smile:0,age:0,
  stand:!list?'':traits.carry?'hang':traits.crown?'clasp':list[id%list.length],...traits}
})
export const busy=a=>!!a.carry||a.job!=='courier'&&!['fold','clasp','behind','easy'].includes(a.stand)
export const identity=o=>o.c===4?orders[o.type]:actors[o.npc??(o.c+(o.style||0)*4)]||actors[0]
import {dyed} from './finery.mjs'
import {wear} from '../../../../shared/catalog/vestments.mjs'
import {armory} from '../../../../shared/catalog/armory.mjs'
import {armPalette} from './armory.mjs'
export function outfit(o){
 const a=identity(o),gear=o.gear||{}
 const carved=Object.hasOwn(armory,gear.weapon)
 const palette=carved?armPalette(gear.weapon):[...a.palette]
 const player=o.npc==null&&o.c!==4
 const casual=player&&!gear.chest
 if(casual&&!carved){
  palette[0]=!gear.shirt?'cbbd9f':gear.shirt==='homespun'?homespun(o.c):gear.shirt==='tide'?'16667f':'efd6a4'
  palette[1]=gear.shirt==='tide'?'18385a':'674637'
 }
 if(o.dye)palette[0]=o.dye
 if(gear.chest==='robe'){palette[0]='674191';palette[1]='302054';palette[5]='b56854'}
 if(gear.chest==='mail'){palette[0]='194b42';palette[4]='678796';palette[2]='cce0d4';palette[5]='702a23'}
 const piece=wear[gear.head||gear.chest||gear.hands||gear.feet||gear.pants||gear.shirt],set=piece?.set
 if(set)palette.splice(0,6,...dyed(piece))
 return {...a,c:o.c,gear,carved,set,low:!!o.low,palette,civil:o.npc!=null,foe:o.c===4,
  hood:(!player&&a.hood)||gear.head==='hood'||gear.head==='briarhead',plate:set==='rosen'||set==='cinder'||['captain','king','sentinel'].includes(a.job)||gear.chest==='mail',
  robes:set==='silken'||set==='night'||['keeper','spectre','cantor','herbalist','scholar'].includes(a.job)||gear.chest==='robe'}
}
