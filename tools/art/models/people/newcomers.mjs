// The working people of the yards, kilns and vineyards, in the order of
// shared/world/newcomers.mjs, followed by those who stroll through a village.
// Cloth, dark cloth, trim, accent, metal, scarf. Dyes follow the province.
const barley=['a8762f','4a3626','f0d08a','ffdf8f','8b7b62','6f8a4a'],rust=['8f3f24','3a2828','d99a55','ffb871','77706c','3f6a78']
const bog=['4f6243','2b332c','c79a52','d5c06a','6d7a74','a4502f'],rime=['4d7396','22344b','dfe9ee','b7e2f5','8c9db0','8e3b48']
const soot=['5b4a46','2a2428','d08a45','ff9d4f','6d7077','a8432b'],glass=['2f7f86','28324a','f0bb62','9ff0df','8397a0','c8582f']
const lamp=['2c4f7d','1c2742','f2c25a','ffe08a','93a3b4','b23b38'],pearl=['5f93a0','2a4256','e8dcc4','ffe6c8','a5b2b6','d57b52']
const night=['4f4590','232045','c9b3e6','a5f0df','8a8fb5','4a8f79'],brine=['7f8f92','333c48','e6ddc2','d8f2f4','9aa6ad','2f6f8a']
const goose=['3e6f8c','253048','f1ede0','ffd98a','a4a9ad','d08a2c'],plume=['6a4a86','2c2740','dba34e','f3c26d','86808f','3f8a80']
const spore=['7b5566','372a36','d9b58c','8ff0c8','857a78','5f8a57'],thorn=['9b2f43','3a1d2e','f0c46a','ffb0a0','a08f94','3f6b4a']
const leaf=['3f7a48','1f3a2e','c99a4a','b6ef7a','7c6a50','b5792f'],dune=['c67a35','4c2f38','f7d08a','ffe3a0','a08a68','2f7f8f']
const fern=['5f7f3a','2c3a2a','d8a94f','d4ec85','7a6d55','8f3f35'],mirage=['2f6f9a','2a2748','f3b95c','ffd27a','9c8f7a','d5622f']
const hush=['8a7f9c','3a3550','e9e0cf','d9d0ff','9c9aa8','6f4a5e'],oil=['8a5f2c','2f2c30','e2a24a','ffc55a','8a8580','2f7a6c']
const must=['6e2546','2e1a2c','d9b06a','ffb3c0','8b7a78','6f8a3f'],pine=['2f5f4c','233038','c98f4c','c5e8a0','6e6a5e','a8482c']
const wake=['2f3854','171b2c','a9b8d8','bfe0ff','8a90a6','54688f'],spade=['544a40','2b2725','a08c68','d8b87a','77747a','4f5a73']

export const newcomers=[
 // Dell Harrow, Posy Quill, Otto Spoke, Wim Dovery
 ['c98a5c','6b4428','6f8f5a','short',1.13,.98,barley,{job:'miller',beard:'scruff',smile:.6,hat:'straw'}],
 ['f1bd93','c9763a','5f8f7a','buns',.98,.92,leaf,{job:'herbalist',fine:true,freckles:true,smile:1}],
 ['8f5a3c','2c2426','8a7a4a','cropped',1.09,1.02,rust,{job:'smith',beard:'trim',smile:.4}],
 ['e2ab82','d8d3c8','6d8aa0','elder',.94,.96,goose,{job:'scholar',age:1,beard:'sage',glasses:true,smile:.7}],
 // Marta Haywain, Tully Sheaf
 ['d99a6e','a85a2a','4f7f86','braid',1.08,.97,barley,{job:'miller',fine:true,freckles:true,smile:.8}],
 ['b67c55','3b2a26','7d8b52','curly',.9,.93,fern,{job:'scholar',glasses:true,brow:.08,smile:.2}],
 // Greta Keel, Gert Smolt, Brother Halvard, Sigrid Palewatch
 ['a96a48','7c3b24','5e8c86','ridge',1.12,1.03,bog,{job:'smith',fine:true,scar:true,smile:.35}],
 ['cb8f68','8d8474','7a8f6a','mane',1.15,.93,rust,{job:'ferry',beard:'walrus',age:.6,smile:.7}],
 ['e8c3a4','c9a45f','6fa3c4','crestfall',1.12,1.08,rime,{job:'keeper',beard:'full',smile:.3}],
 ['f0c8aa','ecd9a4','5b93b8','trails',1.05,1.08,rime,{job:'captain',fine:true,brow:-.2,scar:true}],
 // Cinna Rook, Lio Prism, Nan Tiller, Wick Larsen
 ['7d4a34','1f1b22','e08a3a','short',1.17,1.0,soot,{job:'smith',beard:'fork',smile:.4,scar:true}],
 ['b87a5a','3d5a78','8ad0c8','windswept',.92,1.0,glass,{job:'scholar',elf:true,smile:.75}],
 ['e6a985','b3aba0','5c869a','bun',1.06,.93,lamp,{job:'ferry',fine:true,age:.85,smile:.85}],
 ['c58a64','54331f','8c9a5e','swept',.93,1.07,lamp,{job:'keeper',beard:'goatee',smile:.4}],
 // Shuck Marlow, Gale Pennant
 ['9a6242','2f2a2b','6fa2a0','coils',1.16,.96,pearl,{job:'miller',beard:'trim',smile:1}],
 ['f3c09a','e0913f','4f93a8','pony',.95,1.0,pearl,{job:'ferry',fine:true,freckles:true,smile:.7}],
 // Selene Drift, Bracken Lowdoor, Corwin Brine, Dilly Rakewell
 ['a79ac6','e8e4f4','9ae0d8','cascade',.92,1.08,night,{job:'herbalist',fine:true,elf:true,paint:'violet',smile:.3}],
 ['b98058','5d4a2a','9ab45a','mane',1.06,.88,spore,{job:'herbalist',beard:'full',freckles:true,smile:.9}],
 ['d9a47c','bdb6a6','6a8fa0','elder',1.18,1.0,brine,{job:'miller',beard:'forge',age:.8,smile:.5}],
 ['c98b63','8f4a26','5f96a4','bob',.98,.94,brine,{job:'vendor',fine:true,freckles:true,smile:.65}],
 // Sir Percival Down, Agnes Ledger, Tansy Perch, Kestrel Moor
 ['f0c6a6','cfc8b8','6f8fb0','crest',1.0,1.04,goose,{job:'keeper',beard:'moustache',age:.7,smile:.15}],
 ['dca07a','4a2f2c','7f7a5a','bun',.93,.98,plume,{job:'scholar',fine:true,glasses:true,brow:-.05,smile:.2}],
 ['86523a','2a2024','b0a04a','coils',.94,.97,plume,{job:'herbalist',fine:true,smile:.8}],
 ['e3b088','6a3a22','c08a3a','rook',1.0,1.03,plume,{job:'captain',smile:.5,scar:true}],
 // Gorm Cauldwell, Morel Damp, Ivy Threadgill
 ['ce8f69','3a2a26','6f7f5a','ridge',1.22,1.01,soot,{job:'miller',beard:'walrus',smile:1}],
 ['a89a90','6f7f6a','b6e08a','trails',.95,.96,spore,{job:'herbalist',elf:true,age:.5,paint:'sun',smile:.4}],
 ['9a6a8a','cfe0d8','d0a0e0','wreath',.93,1.03,spore,{job:'vendor',fine:true,elf:true,smile:.6}],
 // Mother Celandine, Hobb Fetlock, Ser Odile Thorne
 ['b2764e','e6ddd0','8a9a6a','wreath',1.0,1.0,thorn,{job:'keeper',fine:true,age:.9,smile:.75}],
 ['d79a70','7a4a24','7a8f5a','curly',1.09,.95,rust,{job:'ferry',beard:'scruff',freckles:true,smile:.9}],
 ['7a4632','241c20','c4a04a','cropped',1.08,1.07,thorn,{job:'captain',fine:true,brow:-.2,scar:true}],
 // Elowen Barkley, Barnabas Hoot, Zahra Longroad, Idris Hallam
 ['8f6048','4f7a45','a6e07a','cascade',.94,1.05,leaf,{job:'herbalist',fine:true,elf:true,antlers:true,smile:.5}],
 ['c99a78','8a8078','e0b04a','rook',.98,.99,leaf,{job:'keeper',beard:'sage',age:.8,glasses:true,smile:.6}],
 ['8a4f30','1f1a20','6ab0a0','trails',1.02,1.05,dune,{job:'captain',fine:true,turban:true,smile:.4}],
 ['a5683f','2a2228','8fb8c0','swept',1.03,1.04,mirage,{job:'ferry',beard:'trim',turban:true,smile:.7}],
 // Juniper Swift, Digby Clay, Amal Firstlight, Heron Shallow
 ['e5aa7e','b04a22','6f9a4a','braid',.95,1.0,fern,{job:'captain',fine:true,freckles:true,smile:.7}],
 ['b5774f','4a3626','7a8a6a','short',1.2,.9,rust,{job:'smith',beard:'full',smile:.8}],
 ['955a38','d9c9a0','f0b84a','silk',.96,1.06,mirage,{job:'scholar',fine:true,elf:true,paint:'sun',smile:.5}],
 ['c08860','53606a','6fa89a','windswept',.97,1.07,bog,{job:'ferry',beard:'goatee',smile:.45}],
 // Sister Quaver, Brother Rest, Axel Rowe, Sooty Moll
 ['edbd9a','8c3a2a','7a8fb8','siren',.94,1.01,hush,{job:'keeper',fine:true,brow:-.1,smile:.25}],
 ['cfa282','a39c92','7f8a86','elder',1.02,.95,hush,{job:'keeper',beard:'sage',age:1,smile:.35}],
 ['d3936a','c47a38','5f8a6a','crest',1.2,1.06,pine,{job:'smith',beard:'forge',smile:.55}],
 ['a8704f','2c2628','8a9a90','bob',1.05,.96,soot,{job:'smith',fine:true,scar:true,smile:.6}],
 // Tessa Valve, Ingrid Harpe, Tuk Longline, Pell Downing
 ['8d5436','4a2a20','7ac0b0','buns',.97,.95,oil,{job:'smith',fine:true,glasses:true,smile:.8}],
 ['eec3a2','f0e2b8','6a9fc0','braid',1.07,1.02,rime,{job:'keeper',fine:true,age:.6,smile:.9}],
 ['b98a68','2c2a30','5a7a86','mane',1.16,.95,rime,{job:'ferry',beard:'trim',smile:.8}],
 ['dcb090','7f8a94','8fb0c8','curly',.95,.98,rime,{job:'scholar',glasses:true,brow:.1,smile:.3}],
 // Rufus Fallowes, Vittoria Must, Big Sten
 ['c78558','b8864a','6a8a5a','brush',1.14,1.02,barley,{job:'miller',beard:'moustache',smile:.8,hat:'straw'}],
 ['c08058','33202a','7a5a86','cascade',1.0,1.03,must,{job:'vendor',fine:true,smile:.7}],
 ['d9a078','a8602c','6f9a8a','ridge',1.27,1.12,pine,{job:'smith',beard:'forge',smile:.6}],
 // Sabeth Crane, Corbin Tull
 ['e3cdbf','dfe3ee','9fc4f0','cascade',.93,1.06,wake,{job:'keeper',fine:true,carry:'lamp',brow:-.08,smile:.15}],
 ['b98468','5c5650','7f8f96','mane',1.17,.98,spade,{job:'ferry',beard:'fork',hat:'knit',stand:'fold',age:.6,scar:true,smile:.35}]
]
// Everyone who goes for a walk carries something home.
const loads=['bread','proof','net','lamp','silk','mint']
export const strollers=[
 ['dba177','8f4a24','6a8f5a','pony',.96,.95,barley,{job:'miller',fine:true,freckles:true,smile:.9},0],
 ['8a563c','29232a','9a8f5a','coils',1.06,1.02,bog,{job:'ferry',beard:'scruff',smile:.4},2],
 ['eac2a4','d7b878','6a9ac0','crest',1.04,1.06,rime,{job:'scholar',beard:'trim',smile:.4},1],
 ['a66a48','3a2826','e09a4a','short',1.12,.97,soot,{job:'smith',beard:'goatee',smile:.6},3],
 ['f0b893','a83a22','5a96a0','buns',.93,.96,lamp,{job:'vendor',fine:true,freckles:true,smile:.7},3],
 ['bb7f5a','6a5444','6aa0a0','windswept',1.05,1.01,pearl,{job:'ferry',beard:'full',smile:.8},2],
 ['a89cc4','4a3f6a','a0e8c8','trails',.92,1.06,night,{job:'herbalist',elf:true,fine:true,paint:'violet',smile:.4},5],
 ['cf966c','cfc6b4','6f8fa0','elder',1.1,.95,brine,{job:'miller',beard:'walrus',age:.8,smile:.7},0],
 ['e0a680','5a3526','7a8a5a','bob',.95,.99,goose,{job:'scholar',fine:true,glasses:true,smile:.5},1],
 ['7c4833','2a1f22','b0a058','curly',.97,1.0,plume,{job:'vendor',smile:.9,beard:'moustache'},4],
 ['d8a27c','96602f','7a9a6a','swept',1.02,1.04,thorn,{job:'keeper',beard:'goatee',smile:.5},3],
 ['956048','567a48','a8dc80','cascade',.95,1.04,leaf,{job:'herbalist',fine:true,elf:true,smile:.7},5],
 ['8f5434','221c22','74b8b0','silk',.95,1.05,dune,{job:'vendor',fine:true,smile:.6,elf:true},4],
 ['e2a27a','c0561f','6f984a','wreath',.94,.96,fern,{job:'herbalist',fine:true,freckles:true,smile:1},5],
 ['a8703f','d8b060','e0a850','crestfall',1.05,1.04,mirage,{job:'scholar',beard:'fork',smile:.4},1],
 ['c48c66','4f5a5a','74a89c','mane',1.08,1.0,bog,{job:'ferry',beard:'trim',smile:.6},2]
].map(([...a])=>{const load=a.pop();a[7]={...a[7],carry:loads[load]};return a})
