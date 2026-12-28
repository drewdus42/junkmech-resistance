// Save-slot storage: multiple independent single-player worlds, plus the "host from slot" selection for co-op.
// Each slot lives under its own localStorage key; the active slot is the one Continue / autosave / pause-exit use.
export const SLOT_COUNT=4
const ACTIVE_KEY='junkmech.slot.active'
const LEGACY_KEY='junkmech.island.v4'
export const slotKey=n=>'junkmech.slot.'+n

const clampSlot=n=>Math.max(1,Math.min(SLOT_COUNT,Math.floor(Number(n))||1))

// Older builds kept a single save at junkmech.island.v4 — move it into slot 1 the first time the slot system runs.
export function migrateLegacySave(){
	try{
		const existing=[]
		for(let n=1;n<=SLOT_COUNT;n++)if(localStorage.getItem(slotKey(n)))existing.push(n)
		const legacy=localStorage.getItem(LEGACY_KEY)
		if(legacy&&!existing.length){
			localStorage.setItem(slotKey(1),legacy)
			localStorage.removeItem(LEGACY_KEY)
			if(!localStorage.getItem(ACTIVE_KEY))localStorage.setItem(ACTIVE_KEY,'1')
		}
	}catch{}
}
migrateLegacySave()

export function getActiveSlot(){
	try{
		const n=Number(localStorage.getItem(ACTIVE_KEY))
		if(Number.isInteger(n)&&n>=1&&n<=SLOT_COUNT)return n
	}catch{}
	return 1
}
export function setActiveSlot(n){
	const slot=clampSlot(n)
	try{localStorage.setItem(ACTIVE_KEY,String(slot))}catch{}
	return slot
}
export function slotSummary(n){
	try{
		const raw=localStorage.getItem(slotKey(clampSlot(n)))
		if(!raw)return null
		const d=JSON.parse(raw)
		const p=d?.p
		if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return null
		const hasMech=!!(p.hasMech??(p.onFoot===false))
		const elapsed=p.elapsed||0
		const parts=(p.cargo&&p.stash)?['metal','wood','wires','glass','battery','gas'].reduce((sum,k)=>sum+(p.stash[k]||0)+(p.cargo[k]||0),0):0
		return {
			slot:clampSlot(n),hasMech,elapsed,kills:p.kills||0,salvaged:p.salvaged||0,
			crystals:p.crystals||0,parts,day:1+Math.floor(elapsed/205),savedAt:d.savedAt||0,
			rescued:Array.isArray(p.rescued)?p.rescued.length:0,
		}
	}catch{return null}
}
export function slotSummaries(){
	const list=[]
	for(let n=1;n<=SLOT_COUNT;n++)list.push(slotSummary(n))
	return list
}
export function firstEmptySlot(){
	for(let n=1;n<=SLOT_COUNT;n++)if(!slotSummary(n))return n
	return 0
}
export function anyCoopSlot(){
	return slotSummaries().some(s=>s&&s.hasMech)
}
export function clearSlot(n){
	try{localStorage.removeItem(slotKey(clampSlot(n)))}catch{}
}
// Short human summary for the slot list / host picker.
export function slotLabel(s){
	if(!s)return 'Empty'
	return `Slot ${s.slot} · Day ${s.day} · ${s.hasMech?'Mech ready':'On foot intro'}`
}
export function slotDetail(s){
	if(!s)return 'No save in this slot'
	const bits=[`Day ${s.day}`,s.hasMech?'Mech built':'Intro (no mech yet)']
	if(s.parts)bits.push(s.parts+' parts')
	if(s.crystals)bits.push(s.crystals+' crystals')
	if(s.rescued)bits.push(s.rescued+'/3 survivors')
	if(s.savedAt)bits.push(timeAgo(s.savedAt))
	return bits.join(' · ')
}
export function timeAgo(ts){
	const sec=Math.max(0,Math.round((Date.now()-ts)/1000))
	if(sec<60)return 'just now'
	if(sec<3600)return Math.round(sec/60)+'m ago'
	if(sec<86400)return Math.round(sec/3600)+'h ago'
	return Math.round(sec/86400)+'d ago'
}
