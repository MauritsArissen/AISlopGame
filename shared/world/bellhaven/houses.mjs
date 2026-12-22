// Roof massing, first-floor clear height and ridge pitch. Both the art
// compiler and the two walkable surface samplers start from this survey.
const elevations={
 cup:['gabled',4.24,.704],sound:['hull',4.14,.91],hours:['observatory',5.31],
 watch:['parapet',5.03],fletchers:['gabled',4.14,.764],lodge:['hip',3.71,.86],
 needle:['mansard',4.32,.834],facet:['gabled',3.97,1.15],key:['mansard',3.82,1.18],
 elm:['gabled',3.82,.645],boat:['hull',3.64,.706],kiln:['foundry',4.9],
 copper:['gabled',4.04,.612],print:['hip',5.53,1.21],hide:['gabled',3.84,.635],
 briar:['glasshouse',4.23,1.012],wort:['hip',3.85,.73],apiary:['gabled',3.85,1.05],
 flour:['gabled',4.42,.85],saddle:['hip',3.86,.75]
}
export function elevation(plot){
 if(!plot)return {}
 const [shape,ceiling,pitch]=elevations[plot]
 return {shape,ceiling,pitch}
}

// Curved roofs use a short sequence of shrinking eave rectangles.
// The inverse half-span gives the same height on all four roof faces,
// including the mitred corners and the gently sloping hip at the ends.
export function courses(shape){
 switch(shape){
  case 'hip':return [[0,1,1],[.097,.896,.917],[.5,.457,.691],[1,.013,.412]]
  case 'mansard':return [[0,1,1],[.092,.911,.924],[.574,.748,.736],[.71,.716,.701],[.754,.65,.653],[1,.088,.294]]
  case 'glasshouse':return [[0,1,1],[.196,.971,.993],[.41,.907,.943],[.577,.788,.883],[.736,.639,.808],[.866,.457,.741],[.957,.239,.687],[1,.012,.663]]
  case 'hull':return [[0,1,1],[.281,.923,.99],[.501,.809,.951],[.719,.64,.911],[.88,.428,.871],[1,.016,.831]]
 }
}
export function sweptRoof(shape){
 const rings=courses(shape)
 if(!rings)return
 return (u,v)=>{
  for(let i=1;i<rings.length;i++){
   const [y,a,b]=rings[i-1],[h,c,d]=rings[i]
   if(u>=c||v>=d)return y+(h-y)*Math.max(0,Math.min((a-u)/(a-c),(b-v)/(b-d)))
  }
  return 1
 }
}
export const stacks=[
 [-.31,-.172,1.078,6.11],[.11,-.172,.934,4.35],[.341,-.172,.683,3.071]
]
