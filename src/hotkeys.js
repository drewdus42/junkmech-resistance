// Remappable keyboard hotkeys (core controls + separate module action & base building buttons), persisted in localStorage.
const STORAGE_KEY='junkmech.hotkeys.v2'

export const HOTKEY_DEFS=[
	{id:'up',label:'Move Up',group:'core',def:'KeyW',alt:'ArrowUp'},
	{id:'down',label:'Move Down',group:'core',def:'KeyS',alt:'ArrowDown'},
	{id:'left',label:'Move Left',group:'core',def:'KeyA',alt:'ArrowLeft'},
	{id:'right',label:'Move Right',group:'core',def:'KeyD',alt:'ArrowRight'},
	{id:'sprint',label:'Sprint (Hold)',group:'core',def:'ShiftLeft',alt:'ShiftRight'},
	{id:'use',label:'Scavenge / Interact / Workshop',group:'core',def:'KeyE'},
	{id:'mech',label:'Exit / Enter Mech',group:'core',def:'KeyF'},
	{id:'repair',label:'Repair Mech (On Foot)',group:'core',def:'KeyR'},
	{id:'inventory',label:'Parts Inventory & Cargo',group:'core',def:'Tab'},
	{id:'map',label:'Island Map',group:'core',def:'KeyM'},
	{id:'pause',label:'Pause Menu',group:'core',def:'KeyP'},
	// Separate mappable module action hotkeys
	{id:'boost',label:'Boost Thrusters',group:'module',def:'Space'},
	{id:'missiles',label:'Missile Salvo',group:'module',def:'KeyV'},
	{id:'recall',label:'Return Beacon (Recall)',group:'module',def:'KeyT'},
	{id:'energy',label:'Energy / Ballistic Mode',group:'module',def:'KeyG'},
	// Base Building hotkeys
	{id:'buildToggle',label:'Base Build Menu',group:'build',def:'KeyB'},
	{id:'buildPrev',label:'Previous Buildable',group:'build',def:'KeyQ'},
	{id:'buildNext',label:'Next Buildable',group:'build',def:'KeyE'},
	{id:'buildPlace',label:'Place / Remove Piece',group:'build',def:'KeyX'},
]

const DEF_BY_ID=Object.fromEntries(HOTKEY_DEFS.map(d=>[d.id,d]))
let bindings=Object.fromEntries(HOTKEY_DEFS.map(d=>[d.id,d.def]))

function load(){
	try{
		const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')
		if(raw&&typeof raw==='object'){
			for(const d of HOTKEY_DEFS){
				if(typeof raw[d.id]==='string'&&raw[d.id].length)bindings[d.id]=raw[d.id]
			}
		}
	}catch{}
}
load()

function persist(){
	try{localStorage.setItem(STORAGE_KEY,JSON.stringify(bindings))}catch{}
}

export function getHotkeys(){return {...bindings}}
export function getKey(id){return bindings[id]??DEF_BY_ID[id]?.def??''}
export function setKey(id,code){
	if(!DEF_BY_ID[id]||!code)return
	// If another action already uses this exact key, swap them so two actions don't silently collide.
	const prev=bindings[id]
	for(const other of HOTKEY_DEFS){
		// Interact is inactive in build mode, so it can share E with selection.
		if((id==='use'&&['buildPrev','buildNext'].includes(other.id))||
			(other.id==='use'&&['buildPrev','buildNext'].includes(id)))continue
		if(other.id!==id&&bindings[other.id]===code){
			bindings[other.id]=prev
			break
		}
	}
	bindings[id]=code
	persist()
}
export function resetHotkeys(){
	bindings=Object.fromEntries(HOTKEY_DEFS.map(d=>[d.id,d.def]))
	try{localStorage.removeItem(STORAGE_KEY)}catch{}
	return getHotkeys()
}

export function matchesKey(id,code){
	if(!code)return false
	const cur=getKey(id)
	if(code===cur)return true
	const def=DEF_BY_ID[id]
	if(def?.alt&&cur===def.def&&code===def.alt)return true
	return false
}

export function isMoveCode(code){
	return matchesKey('up',code)||matchesKey('down',code)||matchesKey('left',code)||matchesKey('right',code)
}

export function keyLabel(code){
	if(!code)return '—'
	if(code.startsWith('Key'))return code.slice(3)
	if(code.startsWith('Digit'))return code.slice(5)
	if(code.startsWith('Numpad'))return 'Num '+code.slice(6)
	const map={
		Space:'Space',Tab:'Tab',Escape:'Esc',Enter:'Enter',Backspace:'Bksp',
		ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',
		AltLeft:'L-Alt',AltRight:'R-Alt',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
		Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backquote:'`',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\'
	}
	return map[code]||code
}

export function keyGlyphName(code){
	if(!code)return ''
	if(/^Key[A-Z]$/.test(code))return 'keyboard-'+code.slice(3).toLowerCase()
	if(/^Digit[0-9]$/.test(code))return 'keyboard-'+code.slice(5)
	const map={
		Space:'keyboard-space',Tab:'keyboard-tab',Escape:'keyboard-escape',Enter:'keyboard-enter',
		ShiftLeft:'keyboard-shift',ShiftRight:'keyboard-shift',
		ArrowUp:'keyboard-up',ArrowDown:'keyboard-down',ArrowLeft:'keyboard-left',ArrowRight:'keyboard-right',
	}
	return map[code]||''
}
