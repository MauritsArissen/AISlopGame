// Townsfolk can share a guild's colours. Face, stature and expression
// still describe a particular resident in a portrait or a doorway.
const honey=['a95629','4c2b22','f5bc63','ffdf96','8d6951','749691']
const brass=['835031','372532','e7a640','ffd984','7d8491','933d37']
const court=['941d37','37172f','ebaf48','ffca69','b89892','c6313a']
const petal=['913656','481c3e','efcb90','fa9286','9d9391','407050']
const moss=['46693a','223a2d','cd8b40','b7c865','79654c','acc05d']
const dream=['6455a5','232143','b7aa93','99efd1','6e8aa3','207c82']
const spice=['c0571a','451827','f6b95d','ffdb6f','998260','397080']
const sun=['216779','1e2645','fbbc49','f2ce90','819693','ea8525']
const river=['35658c','233254','c38c46','c7ece2','a89574','71a6ac']
const wine=['79263d','301a36','ddae68','ffdf97','916151','883c60']
export const locals=[
 // The Tin Cup and the Bellhaven notice board
 ['d29055','613520','69834f','bun',1.18,.941,honey,{job:'vendor',fine:true,age:.6,smile:1,freckles:true}],
 ['7a4832','453737','a7bdcd','coils',.92,1.055,river,{job:'scholar',smile:.58,beard:'trim',glasses:true}],
 // Duchess Aurelia, Bram Buttercup, Tilly Kiln, Clovis and Magnolia
 ['b36a4c','e2c188','6da586','silk',.995,1.095,court,{job:'keeper',crown:true,age:.55,fine:true,smile:.32,brow:-.07}],
 ['de946d','b44316','728945','crest',1.16,.959,honey,{job:'miller',beard:'full',freckles:true,smile:1}],
 ['8e492f','1e222b','e9b151','pony',1.07,1.034,brass,{job:'smith',fine:true,scar:true,smile:.31,brow:-.191}],
 ['ecc293','f0ede0','588184','elder',1.055,.964,court,{job:'scholar',beard:'moustache',age:1,glasses:true}],
 ['cb774c','3c2832','ba774c','braid',.944,1.04,petal,{job:'vendor',elf:true,fine:true,smile:.4}],
 // Cora, Pip, Fern and Holly
 ['a18abd','cdd6f0','b3ae5a','pony',1.023,.988,dream,{job:'vendor',elf:true,paint:'violet',fine:true,smile:.76}],
 ['edb687','b44936','527f52','windswept',.933,.902,moss,{job:'ferry',freckles:true,elf:true,smile:1,glasses:true}],
 ['92638b','3f2a58','62d2cf','swept',1.04,1.085,dream,{job:'herbalist',elf:true,paint:'sun',smile:.61,beard:'goatee'}],
 ['874a33','332730','cb9941','coils',1.062,.951,moss,{job:'herbalist',elf:true,freckles:true,fine:true,smile:.84}],
 // Sunsilk
 ['98502f','d6c6ab','74c2aa','elder',1.03,1.047,sun,{job:'keeper',paint:'sun',turban:true,beard:'full',age:.76}],
 ['b36e48','282328','e19559','bun',1.08,.917,spice,{job:'miller',freckles:true,fine:true,smile:.98}],
 ['7e402b','251c28','76aa95','crest',1.04,1.022,spice,{job:'smith',beard:'goatee',smile:.2,scar:true}],
 ['ba8357','583c32','a8ac75','swept',.937,.912,sun,{job:'scholar',glasses:true,fine:true,smile:.484,elf:true}],
 // Foxrun, Lionglass, Reedwake
 ['f5b689','d0cfc7','7186b0','coils',1.148,.935,wine,{job:'scholar',age:.91,brow:-.21,beard:'moustache',glasses:true}],
 ['874934','d68931','a9adae','short',1.065,1.072,honey,{job:'ferry',elf:true,beard:'scruff',smile:.495,scar:true}],
 ['b6644d','33232f','a56b96','silk',.951,1.025,spice,{job:'keeper',fine:true,elf:true,paint:'violet',smile:.61}],
 ['864425','171d2d','edc479','short',1.11,1.033,wine,{job:'captain',turban:true,beard:'trim',brow:-.076,smile:.77}],
 ['cd8454','ccc3a3','7d9bac','elder',1.14,1.037,river,{job:'ferry',age:.8,beard:'full',scar:true,smile:.67}],
 ['e69976','a44324','689559','braid',1.045,.944,river,{job:'miller',fine:true,age:.45,smile:.4,freckles:true}],
 ['a5613c','463535','ce9d73','coils',1.026,1.011,brass,{job:'ferry',beard:'trim',glasses:true,smile:.54}]
]


// Commission patrons in shared/world/merchants.mjs order.
export const patrons=[
 ['cf815c','341e29','79b56c','braid',.95,1.08,petal,{job:'herbalist',fine:true,elf:true,smile:.8,freckles:true}],
 ['a46345','312523','56959c','crest',1.125,.941,brass,{job:'smith',beard:'trim',glasses:true,smile:.22,age:.31}],
 ['edc085','c35c32','204387','windswept',.95,1.003,river,{job:'ferry',fine:true,brow:.12,smile:.33,freckles:true}],
 ['754535','cac3a1','9fc44c','elder',1.06,1.042,moss,{job:'keeper',beard:'moustache',age:.9,elf:true,smile:.49}],
 ['a3553d','191928','95d196','coils',.911,1.025,sun,{job:'scholar',brow:-.17,smile:.57,fine:true,glasses:true}],
 ['edb675','b46825','75a0a9','short',.97,.915,honey,{job:'vendor',freckles:true,beard:'scruff',smile:1}],
 ['81442e','29222a','eea454','curly',1.13,1.07,honey,{job:'miller',beard:'full',brow:.13,glasses:true}],
 ['cb8c6f','54599c','78d8cd','silk',.914,1.07,dream,{job:'scholar',paint:'violet',elf:true,fine:true,smile:.36}],
 ['d18249','3c3832','a9cdc8','swept',1.021,1.092,river,{job:'ferry',scar:true,brow:-.14,beard:'goatee'}],
 ['904532','222a34','7dc65a','pony',1.05,1.017,wine,{job:'captain',fine:true,smile:.65,scar:true,age:.47}],
 ['d58250','f0a134','508571','bun',.976,.949,spice,{job:'vendor',freckles:true,fine:true,smile:1,glasses:true}],
 ['b86b48','bfb3bf','d37c32','braid',1.1,1.01,sun,{job:'keeper',fine:true,paint:'sun',smile:.43,age:.75,elf:true}]
]


// Crownfast, Thornweald, Sunsilk, Foxrun, Lionglass and Reedwake.
export const provincialPost=[
 ['ab5939','ad3820','edbb4b','coils',.95,.978,['314c86','2d1d39','ffd67c','ffda9d','7e9799','b12340'],{job:'courier',fine:true,freckles:true,smile:1}],
 ['87689d','35234c','54cab5','braid',1.033,1.055,['254567','163b3e','e0b566','85ecae','5b7766','80ae4c'],{job:'courier',elf:true,beard:'trim',glasses:true,smile:.36}],
 ['9e5430','251e2f','64c2cd','silk',.974,1.026,['245680','1c203c','faac33','ffda85','80a4a8','eb7b21'],{job:'courier',fine:true,paint:'sun',smile:.71}],
 ['c1733d','6f3821','a0c768','swept',1.086,.92,['303f7f','3c2032','d9b560','ffda93','9e9397','e38251'],{job:'courier',elf:true,beard:'goatee',smile:.71,freckles:true}],
 ['f1ac80','7c151f','57ac96','pony',.93,1.03,['3c4475','361b48','f4bb63','ffe7a7','85849c','ca4381'],{job:'courier',fine:true,brow:.01,smile:.87,glasses:true}],
 ['985634','e6d9c6','4aa5bb','elder',1.12,1.052,['295585','212c4c','dda456','ffe777','7e9c92','5bc2c3'],{job:'courier',age:.95,beard:'full',scar:true,smile:.56}]
]


export const publicans=[
 ['d28353','e06b24','7fc372','windswept',1.148,.986,honey,{job:'miller',beard:'trim',freckles:true,smile:.87}],
 ['864833','cecfc5','dbc557','braid',1.04,1.08,wine,{job:'vendor',fine:true,age:.68,smile:.43,scar:true}],
 ['d5875d','ded8b1','67b6be','elder',1.167,.911,river,{job:'miller',beard:'full',age:.92,brow:-.27,glasses:true}],
 ['ecae83','734134','8da582','bun',1.05,1.04,sun,{job:'vendor',freckles:true,fine:true,smile:1}],
 ['743c26','211a22','bee495','coils',1.081,1.011,river,{job:'ferry',beard:'moustache',age:.31,smile:.93}],
 ['8d629e','e6e2fc','6495bd','silk',.921,1.026,dream,{job:'keeper',fine:true,elf:true,paint:'violet',smile:.27}],
 ['cb774a','623225','809460','curly',1.145,.952,moss,{job:'vendor',fine:true,age:.63,glasses:true,smile:.74}],
 ['f1ac7d','a03f1b','67a78f','pony',1.09,1.082,brass,{job:'miller',fine:true,age:.56,brow:-.12,smile:.533}],
 ['ab7d9c','392d51','adba6c','short',.962,.991,petal,{job:'vendor',elf:true,beard:'goatee',freckles:true,smile:.58}]
]
