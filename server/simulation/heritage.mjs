// Bring a saved hero up to date with the present schools. This runs on the
// stored record, so the hero list and the world agree on who returns.
import {readAppearance} from '../../shared/appearance.mjs'
import {retired} from '../../shared/classes.mjs'
import {lessons,barSlots,pathsByClass} from '../../shared/spellbook.mjs'

export const school=2
// Faces of the two closed schools, for heroes older than the mirror.
const former={5:[[18,1,11,6,10,1],[22,0,11,1,8,2]],6:[[17,9,9,3,4,8],[16,0,9,5,3,8]]}
const face=({c,style})=>{
 const [cut,beard,marks,skin,hair,iris]=former[c][style===1?1:0]
 return {cut,beard,marks,skin,hair,iris,hide:false}
}
export function modernize(saved){
 const move=retired[saved.c]
 if(!move&&saved.school>=school)return saved
 const p={...saved,school}
 if(move){
  // Keep the face they have worn all along, then change the robe.
  p.appearance=readAppearance(saved.appearance)||face(saved)
  p.c=move.c;p.spec=move.spec[saved.spec===1?1:0]
 }
 // Lessons and ranks were paid for. Count them, then hand back as many of
 // the new ones, in the order they are taught.
 if(Array.isArray(saved.learned)){
  const book=pathsByClass[p.c][0].spells.slice(0,lessons)
  const old=saved.learned.filter(id=>Number.isInteger(id)&&id>=0&&id<lessons)
  p.learned=book.slice(0,Math.max(2,old.length)).map(s=>s.id)
  let paid=old.reduce((n,id)=>n+Math.max(1,Math.min(4,saved.ranks?.[id]||1)),0)-p.learned.length
  p.ranks=book.map(s=>Number(p.learned.includes(s.id)))
  for(let rank=2;rank<=4;rank++)for(const id of p.learned)if(paid>0&&book[id].ranks[rank-1].level<=saved.level){p.ranks[id]=rank;paid--}
 }
 // Items stay on their keys. Spells move into the places spells had.
 const bar=Array.from({length:barSlots},(_,i)=>Array.isArray(saved.bar)&&typeof saved.bar[i]==='string'?saved.bar[i]:'')
 const waiting=(p.learned||[0,1]).map(id=>'s:'+id)
 const former=bar.flatMap((key,i)=>key.startsWith('s:')?[i]:[]),empty=bar.flatMap((key,i)=>key===''?[i]:[])
 for(const i of former)bar[i]=waiting.shift()||''
 for(const i of empty)bar[i]=waiting.shift()||''
 p.bar=bar
 p.talents=[];p.reserveTalents=[]
 p.renewed=!!(move||saved.level>1)
 return p
}
