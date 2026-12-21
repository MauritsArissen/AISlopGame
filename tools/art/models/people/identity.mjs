// Personal features are shared by character creation, portraits and world models.
// Grouping by visual identity keeps the townsfolk independent of combat classes.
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
const actors=profiles.map(([skin,hair,iris,cut,width,stature,palette,traits],id)=>({
 id,skin,hair,iris,cut,width,stature,palette,brow:-.1,smile:0,age:0,...traits
}))
const enemies={
 shade:{palette:['493665','241831','9686aa','ba81ff','3a354e','6e5bb0'],width:.9,stature:1,job:'spectre'},
 cantor:{palette:['653484','251739','c9a674','c991ff','4a4064','922f70'],width:1,stature:1.04,job:'cantor'},
 guard:{palette:['803c2e','341d28','9f673b','ff6b20','453e49','993831'],width:1.13,stature:1.04,job:'sentinel'},
 king:{palette:['922c26','34172b','ce8d39','ff8137','432e43','ae372d'],width:1.23,stature:1.06,job:'king'}
}
export const identity=o=>o.c===4?(enemies[o.type]||enemies.guard):actors[o.npc??(o.c+(o.style||0)*4)]||actors[0]
export function outfit(o){
 const a=identity(o),gear=o.gear||{}
 const palette=[...a.palette]
 const player=o.npc==null&&o.c!==4
 const casual=player&&!gear.chest
 if(casual){
  palette[0]=!gear.shirt?'cbbd9f':gear.shirt==='homespun'?homespun(o.c):gear.shirt==='tide'?'2976a4':'efd6a4'
  palette[1]=gear.shirt==='tide'?'18385a':'674637'
 }
 if(gear.chest==='robe'){palette[0]='674191';palette[1]='302054';palette[5]='b56854'}
 if(gear.chest==='mail'){palette[0]='194b42';palette[4]='678796';palette[2]='cce0d4';palette[5]='702a23'}
 return {...a,c:o.c,gear,low:!!o.low,palette,civil:o.npc!=null,foe:o.c===4,
  hood:(!player&&a.hood)||gear.head==='hood',plate:['captain','king','sentinel'].includes(a.job)||gear.chest==='mail',
  robes:['keeper','spectre','cantor','herbalist','scholar'].includes(a.job)||gear.chest==='robe'}
}

