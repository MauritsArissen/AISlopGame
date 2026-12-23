import * as sunwarden from './sunwarden.mjs'
import * as weaver from './weaver.mjs'
import * as thornkeeper from './thornkeeper.mjs'
import * as fletcher from './fletcher.mjs'
import * as shadehand from './shadehand.mjs'

const all=[sunwarden,weaver,thornkeeper,fletcher,shadehand]
const merge=field=>Object.assign({},...all.map(kit=>kit[field]))
// What an ability does, what the moment changes about it, what it demands of
// its target, and what happens to those who chose a talent.
export const acts=merge('acts')
export const rules=merge('rules')
export const checks=merge('checks')
export const gifts=merge('gifts')
// Builders of a path whose resource lives on the enemy.
export const plants=merge('plants')
export const inline=new Set(all.flatMap(kit=>kit.inline))
// Work a path does every tick, whatever its hero is up to.
const idle=all.map(kit=>[0,1,2].map(spec=>[kit.habits?.all,kit.habits?.[spec]].filter(Boolean)))
export const habits=p=>idle[p.c][p.spec]
// Connect what a hero has chosen, and what their path can do by itself, to
// the moments they wait for.
export function hookup(p){
 p.hooks={}
 const {innate={}}=all[p.c]
 for(const [event,run] of [...innate.all||[],...innate[p.spec]||[]])(p.hooks[event]??=[]).push({run,v:{}})
 for(const [key,v] of Object.entries(p.gifts))for(const [event,run] of Object.entries(gifts[key]||{}))(p.hooks[event]??=[]).push({run,v})
}
