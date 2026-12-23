// Tell a hero's talents that something happened, without knowing any of them.
export function inform(r,p,event,data={}){
 for(const {run,v} of p.hooks?.[event]||[])run({r,p,v,...data})
}
