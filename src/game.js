import {simulation,basePieces,materials,saved,clearSave} from './survival.js'
import {world} from './island.js'
import {map,render,effect,aimAngle,gunMuzzle,canvas} from './view.js'
import {screen,message,hud,dialog,hideDialog,atlasClientToWorld,drawMap,getMapView,resetMapView,panMapByPixels,zoomMapAtClient,panMapWorld} from './interface.js'
import {sfx,unlockAudio,toggleSound,updateAudio,backgroundAudio,setAudioSetting,resetAudioSettings} from './audio.js'
import {applyLayout,setLayoutPos,clearLayout,placeControl} from './layout.js'
import {setKey,resetHotkeys,matchesKey,isMoveCode,keyLabel} from './hotkeys.js'
import {createCoop} from './coop.js'
import {slotSummaries,slotSummary,getActiveSlot,setActiveSlot,clearSlot,firstEmptySlot,anyCoopSlot,SLOT_COUNT} from './saves.js'

let mode='title',preview=0,started=false,debugFrom='pause',settingsFrom='title',coopFrom='title',helpFrom='title',layoutDrag=null
const DEBUG_PASSCODE='0069'
let debugUnlocked=false
// Which save slot is loaded in the running world (Continue / autosave / Save & exit write here).
let loadedSlot=getActiveSlot()

const game=simulation(map,(type,data)=>{
	if(type==='garage'){sfx('ui');change('garage')}
	else if(type==='wrecked')change('wrecked')
	else if(type==='gameover')change('gameover')
	else if(type==='victory'){sfx('rescue');change('victory')}
	else if(type==='message')message(data.title)
	else if(type==='picked'){
		sfx(data.type==='crystal'?'crystal':data.type==='gas'?'refuel':'scrap',data.type)
		if(data.type==='gas'){
			const bits=[]
			if(data.added>0)bits.push(`+${data.added} Fuel`)
			if(data.stored>0)bits.push(`+${data.stored} Gas`)
			message(bits.length?bits.join(' · '):'Fuel tank full')
		}else{
			const label=data.type==='crystal'
				?(data.value===1?' crystal':' crystals')
				:' '+(materials[data.type]?.name||data.type)
			message('+'+data.value+label)
		}
	}else if(type==='sfx')sfx(data.kind,data.arg,data.extra,data,p)
	else if(type==='dialog')dialog(data)
	else if(type==='briefing'){if(mode==='play')change('build')}
	else effect(type,data)
})
game.gunMuzzle=gunMuzzle
game.selectedArm=1
game.settingsTab='layout'
game.rebinding=''
game.debugPin=''
game.debugPinErr=''
game.buildPiece=''
game.buildRot=0
game.buildPreviewPos=()=>{
	const def=basePieces.find(b=>b.key===game.buildPiece)
	if(!def)return null
	const ang=p.yaw||0
	const bx=p.x+Math.sin(ang)*5.2,bz=p.z+Math.cos(ang)*5.2
	const ok=!game.buildBlocker(def,bx,bz)
	return {x:bx,z:bz,rot:game.buildRot,r:def.r,ok}
}
const coop=createCoop(game,{
	onUpdate:()=>{if(mode==='coop')screen(mode,game,preview,coop)},
	onNotify:title=>message(title),
	onJoined:()=>{started=true;change('play')}
})
const {p}=game
const keys=new Set(),mouse={x:innerWidth/2,y:innerHeight/2,down:false,active:false}
let moveStick=null,aimStick=null
let drag=null
const workshop=['garage','weapons','legs','chassis','infuse']
const ui=document.getElementById('ui')

// ---------------------------------------------------------------------------
// Input device tracking (keyboard+mouse / touch / gamepad) + gamepad polling.
// body[data-input] switches PromptFont glyphs, control hints and menu focus.
// ---------------------------------------------------------------------------
let inputMode=globalThis.matchMedia?.('(pointer: coarse)')?.matches?'touch':'kbm'
function syncInputMode(){
	if(document.body?.dataset)document.body.dataset.input=inputMode
}
function setInputMode(m){
	if(inputMode===m)return
	inputMode=m;syncInputMode()
}
syncInputMode()

const pad={connected:false,id:'',lx:0,ly:0,lmag:0,mx:0,my:0,rx:0,ry:0,rmag:0,lt:0,rt:0,buttons:[],just:[],navX:0,navY:0,edgeX:0,edgeY:0,active:false}
let padFocusEl=null

// Standard-mapping gamepad:
//   Left stick / D-pad = move (stick outer ring/LT sprints) · Right stick = aim the top half ONLY (never fires) · RT = weapons / punch / pistol
//   A use/scavenge · B boost · X exit/enter mech · Y repair · LB pour Gas / previous tab · RB recall / next tab · Select toggle map · Start pause · L3 inventory
// Menus: D-pad / left stick / LB / RB select the nearest button in that direction; LB/RB switch workshop tabs; A activates; B goes back.
function pollPad(){
	try{
		const list=navigator.getGamepads?.()||[]
		let g=null
		for(const c of list)if(c&&c.connected!==false&&(c.axes?.length||c.buttons?.length)){g=c;break}
		if(!g){
			pad.connected=false;pad.buttons=[];pad.just=[];pad.lmag=pad.rmag=0;pad.mx=pad.my=0;pad.active=false;pad.edgeX=pad.edgeY=0
			return pad
		}
		const axes=g.axes||[]
		const raw=i=>Number.isFinite(axes[i])?axes[i]:0
		const dead=.18
		const norm=(x,y)=>{
			const m=Math.hypot(x,y)
			if(m<dead)return {x:0,y:0,m:0}
			const k=Math.min(1,(m-dead)/(1-dead))
			return {x:x/m*k,y:y/m*k,m:k}
		}
		const prev=pad.connected?pad.buttons:[]
		const btns=[]
		let lt=0,rt=0
		for(let i=0;i<Math.max(16,g.buttons?.length||0);i++){
			const b=g.buttons?.[i]
			const v=b?(b.value??(b.pressed?1:0)):0
			btns[i]=v>.5
			if(i===6)lt=v
			if(i===7)rt=v
		}
		const L=norm(raw(0),raw(1)),R=norm(raw(2),raw(3))
		const jst=btns.map((b,i)=>!!b&&!prev[i])
		// Menu nav edges: fresh D-pad presses + fresh left-stick deflections (never repeats while held).
		const eX=(jst[15]?1:0)-(jst[14]?1:0),eY=(jst[13]?1:0)-(jst[12]?1:0)
		const sX=raw(0)>.55?1:raw(0)<-.55?-1:0,sY=raw(1)>.55?1:raw(1)<-.55?-1:0
		pad.edgeX=eX||(sX&&sX!==pad.navX?sX:0)
		pad.edgeY=eY||(sY&&sY!==pad.navY?sY:0)
		pad.navX=sX;pad.navY=sY
		pad.connected=true;pad.id=g.id||''
		pad.lx=L.x;pad.ly=L.y;pad.lmag=L.m
		pad.mx=L.x;pad.my=L.y
		pad.rx=R.x;pad.ry=R.y;pad.rmag=R.m
		pad.lt=lt;pad.rt=rt
		pad.just=jst
		pad.buttons=btns
		// D-pad = digital movement in play mode while held (right = +x, down = +y, matching the left stick & WASD).
		const hX=(btns[15]?1:0)-(btns[14]?1:0),hY=(btns[13]?1:0)-(btns[12]?1:0)
		if(hX||hY){const m=Math.hypot(hX,hY);pad.mx=hX/m;pad.my=hY/m}
		pad.active=L.m>0||R.m>0||btns.some(Boolean)||lt>.3||rt>.3
		return pad
	}catch{
		pad.connected=false;pad.active=false;return pad
	}
}
const rectOf=el=>{const r=el?.getBoundingClientRect?.();return r&&(r.width||r.height)?{cx:r.left+r.width/2,cy:r.top+r.height/2}:null}
// Nearest visible button in the pressed direction (spatial neighbour, not DOM order).
function padNeighbour(items,from,dx,dy){
	const a=rectOf(from);if(!a)return null
	let best=null,bestScore=Infinity
	for(const el of items){
		if(el===from)continue
		const b=rectOf(el);if(!b)continue
		const vx=b.cx-a.cx,vy=b.cy-a.cy
		const along=vx*dx+vy*dy
		if(along<=2)continue
		const perp=Math.abs(vx*dy-vy*dx)
		if(perp>along*2.2+56)continue // stay roughly in the pressed direction
		const score=along+perp*2.4
		if(score<bestScore){bestScore=score;best=el}
	}
	return best
}
function padMenu(){
	if(!document.querySelectorAll)return
	const items=[...document.querySelectorAll('#ui [data-go], #mechSpeed')].filter(el=>!el.disabled&&el.getClientRects&&el.getClientRects().length>0)
	if(!items.length){padFocusEl=null;return}
	if(padFocusEl&&!items.includes(padFocusEl))padFocusEl=null
	const focus=el=>{try{el.focus?.({preventScroll:true})}catch{}}
	const primary=()=>items.find(el=>el.matches?.('.startBtns .big,.resumeBtn,.wreckPanel .big,.invPanel .big,.helpPanel .big,.benchFoot .big'))||items[0]
	// Select (View/Back) toggles the island map closed from the map screen too.
	if(mode==='map'&&pad.just[8]){go('map');return}
	// LB/RB switch workshop tabs when the screen has a tab strip.
	if(pad.just[4]||pad.just[5]){
		const tabs=[...(document.querySelectorAll('#ui .tabs > *')||[])].filter(el=>el.getClientRects&&el.getClientRects().length>0)
		if(tabs.length>1){
			// The current tab is rendered as a plain <b>; the other tabs are <button data-go="...">.
			let idx=tabs.findIndex(t=>t.tagName!=='BUTTON'||!t.dataset?.go)
			if(idx<0)idx=0
			const next=tabs[(idx+(pad.just[5]?1:-1)+tabs.length)%tabs.length]
			if(next.dataset?.go){padFocusEl=null;focus(next);next.click?.()}
			return
		}
		// No tabs: bumpers act like left/right navigation.
		const from=padFocusEl||primary()
		const target=padNeighbour(items,from,pad.just[5]?1:-1,0)
		if(target){padFocusEl=target;focus(target)}
		return
	}
	const dx=pad.edgeX,dy=pad.edgeY
	if(dx&&padFocusEl?.id==='mechSpeed'){
		if(dx>0)padFocusEl.stepUp()
		else padFocusEl.stepDown()
		updateSpeed(padFocusEl,true)
		return
	}
	if(!padFocusEl){
		const start=primary()
		if(pad.just[0]){focus(start);start.click?.();return}
		if(pad.just[1]||pad.just[9]){go('back');return}
		if(dx||dy){
			const next=padNeighbour(items,start,dx,dy)
			padFocusEl=next||start
		}else padFocusEl=start
		focus(padFocusEl)
		return
	}
	if(dx||dy){
		const next=padNeighbour(items,padFocusEl,dx,dy)
		if(next){padFocusEl=next;focus(padFocusEl)}
		return
	}
	if(pad.just[0]){padFocusEl.click?.();return}
	if(pad.just[1]){go('back');return}
	if(pad.just[9]&&mode!=='title')go('back')
}
function pollPadActions(dt=0){
	if(!pad.connected)return
	// Workshop turntable: the left stick rotates the mech preview.
	if(workshop.includes(mode)&&pad.lx)game.previewYaw=(game.previewYaw||0)-pad.lx*dt*3.6
	if(!pad.active)return
	setInputMode('pad')
	if(mode==='play'){
		if(game.p.cinematic>0){if(pad.just[0])go('advancecinema');return}
		if(pad.just[0])go('use')                 // A — scavenge / rescue / workshop / repair context
		if(pad.just[1])go('boost')               // B — boost
		if(pad.just[2]){if(p.onFoot)game.enterMech();else game.exitMech()} // X — exit / enter mech
		if(pad.just[3])go('repair')              // Y — repair on foot
		if(pad.just[4])go('refuel')              // LB — pour stored Gas
		if(pad.just[5])go('recall')              // RB — return beacon
		if(pad.just[8])go('map')                 // Select/View — toggle island map
		if(pad.just[9])go('pause')               // Start/Menu — pause
		if(pad.just[10])go('inventory')          // L3 — parts inventory
		if(pad.just[11])go('missiles')           // R3 — missile salvo module
	}else if(mode!=='wrecked'){
		padMenu()
	}
}

function resetSticks(){
	moveStick=null;aimStick=null
	for(const k of ['moveStick','aimStick']){
		const el=document.getElementById(k)
		if(!el)continue
		el.classList?.remove('floating')
		el.classList?.remove('stage1');el.classList?.remove('stage2')
		el.style.left='';el.style.top=''
		const knob=el.lastElementChild||el.firstElementChild
		if(knob)knob.style.transform='translate(0,0)'
	}
	applyLayout(document)
}

function change(next){
	mouse.down=false;mouse.tap=false;keys.clear()
	resetSticks()
	drag=null
	if(!workshop.includes(mode)&&mode!=='build')game.previewYaw=0
	if(next==='legs'||next==='chassis')preview=p[next]
	if(next==='weapons'){
		if(game.selectedArm==null)game.selectedArm=p.arms[1]<0?1:p.arms[0]<0?0:1
		const cur=p.arms[game.selectedArm]
		preview=cur>=0?cur:0
	}
	if((next==='infuse'||next==='garage')&&next!==mode)preview=0
	if(next==='build'&&mode!=='build')preview=0
	if(next==='coop'){
		game.hostCurrent=started&&!game.guestWorld&&mode!=='title'&&mode!=='saves'
		if(game.hostCurrent)game.hostSlot=loadedSlot
	}
	mode=next
	layoutDrag=null
	if(next!=='play')document.body.classList.remove('cinematic','building')
	document.getElementById('vignette').style.boxShadow=''
	document.body.dataset.screen=mode
	screen(mode,game,preview,coop)
	applyLayout(document)
}

function deploy(data,slot=loadedSlot){
	// Loads (or reloads) the world from `data` into the given save slot. Launching from the build screen (data=null, already started)
	// keeps the running world instead of restarting it.
	if(!started||game.guestWorld||slot!==loadedSlot){
		started=true
		loadedSlot=slot
		setActiveSlot(slot)
		game.start(data)
	}
	sfx('ui')
	change(p.dead?'wrecked':'play')
}

// Co-op is locked until a base mech has been built (in the current session or in any save slot).
function coopUnlocked(){
	if(started&&p.hasMech)return true
	return anyCoopSlot()
}

function startNewGame(){
	if(coop.isActive())coop.disconnect(true)
	clearSave()
	started=true
	loadedSlot=getActiveSlot()
	game.hostSlot=loadedSlot
	preview=0
	game.selectedArm=1
	game.start(null)
	change('play')
}

// Start a New Game in a specific slot: clear that slot, remember it across the reload and reload for a pristine world.
function startNewInSlot(n){
	const slot=Math.max(1,Math.min(SLOT_COUNT,Number(n)||1))
	setActiveSlot(slot)
	clearSlot(slot)
	game.hostSlot=slot
	started=false
	try{
		if(!started&&p.cheats.mechSpeed>1&&!saved())sessionStorage.setItem('junkmech.startSpeed',String(p.cheats.mechSpeed))
		sessionStorage.setItem('junkmech.startNew','1')
		sessionStorage.setItem('junkmech.startNewSlot',String(slot))
	}catch{}
	location.reload()
}

function go(action){
	if(!action)return
	unlockAudio()
	if(action==='sound'){
		toggleSound()
		screen(mode,game,preview,coop)
		applyLayout(document)
		return
	}
	if(action==='back'){
		sfx('ui')
		game.rebinding=''
		if(mode==='play')change('pause')
		else if(mode==='debug'||mode==='debug-lock')change(debugFrom)
		else if(mode==='settings')change(settingsFrom)
		else if(mode==='coop')change(coopFrom==='coop'?'title':coopFrom)
		else if(mode==='saves')change('title')
		else if(mode==='help')change(helpFrom==='pause'&&started?'pause':'title')
		else if(mode==='build')change('title')
		else if(mode!=='wrecked')change('play')
	}else if(action==='saves'){
		sfx('ui')
		change('saves')
	}else if(action==='coop'){
		// Co-op unlocks only once the host has built their base mech (a save / session with hasMech).
		if(!coopUnlocked()){
			sfx('full')
			message('Build your base mech in New Game first to unlock Co-op')
			return
		}
		sfx('ui')
		if(started&&!coop.isActive())game.save() // keep the active slot fresh before hosting from it
		// Default host slot: the current/active slot when it has a mech, otherwise the first slot that does.
		const cur=slotSummary(game.hostSlot)
		if(!cur||!cur.hasMech){
			const act=slotSummary(getActiveSlot())
			game.hostSlot=act?.hasMech?getActiveSlot():(slotSummaries().find(s=>s&&s.hasMech)?.slot||1)
		}
		if(mode!=='coop')coopFrom=mode
		change('coop')
	}else if(action.startsWith('coop-slot-')&&mode==='coop'&&!game.hostCurrent){
		const n=Number(action.slice(10))
		if(slotSummary(n)?.hasMech){sfx('ui');game.hostSlot=n;screen(mode,game,preview,coop)}
	}else if(action==='coop-host'&&mode==='coop'){
		// Host the selected save slot: switch to it (loading its world) and register the 4-PIN room.
		if(game.hostCurrent&&!p.hasMech)return
		let slot=game.hostCurrent?loadedSlot:Number(game.hostSlot)||getActiveSlot()
		if(!game.hostCurrent&&!slotSummary(slot)?.hasMech)slot=slotSummaries().find(s=>s&&s.hasMech)?.slot||0
		if(!slot){
			sfx('full')
			message('Build your base mech in a save slot first to host Co-op')
			return
		}
		game.hostSlot=slot
		sfx('ui')
		if(started&&!coop.isActive())game.save() // persist the current slot before switching
		setActiveSlot(slot)
		if(!started||game.guestWorld||slot!==loadedSlot){
			loadedSlot=slot
			started=true
			game.start(saved(slot)||null)
		}
		coop.host()
	}else if(action==='coop-join'&&mode==='coop'){
		sfx('ui')
		coop.join()
	}else if(action==='coop-leave'&&mode==='coop'){
		sfx('ui')
		const wasGuest=coop.state.role==='guest'
		coop.disconnect()
		if(wasGuest){
			game.hostCurrent=false
			started=false
			coopFrom='title'
		}
		screen(mode,game,preview,coop)
	}else if(action==='coop-play'&&mode==='coop'){
		sfx('ui')
		started=true
		change('play')
	}else if(action==='coop-copy'&&mode==='coop'){
		sfx('ui')
		if(coop.state.pin){
			try{navigator.clipboard?.writeText?.(coop.state.pin)}catch{}
			message('Copied 4-PIN: '+coop.state.pin)
		}
	}else if(action.startsWith('pin-')&&mode==='coop'){
		sfx('ui')
		const sub=action.slice(4)
		if(sub==='back')coop.backspaceDigit()
		else if(sub==='clear')coop.clearDigits()
		else coop.inputDigit(sub)
	}else if(action==='settings'){sfx('ui');game.rebinding='';settingsFrom=mode==='settings'?'pause':mode;change('settings')}
	else if(action.startsWith('settab-')&&mode==='settings'){
		sfx('ui');game.rebinding='';game.settingsTab=action.slice(7);screen(mode,game,preview,coop);if(game.settingsTab==='layout')applyLayout(document)
	}else if(action.startsWith('bind-')&&mode==='settings'){
		sfx('ui');const id=action.slice(5);game.rebinding=game.rebinding===id?'':id;screen(mode,game,preview,coop)
	}else if(action==='hotkeys-reset'&&mode==='settings'){
		sfx('ui');game.rebinding='';resetHotkeys();screen(mode,game,preview,coop);message('Hotkeys reset to defaults')
	}else if(action==='audio-test'&&mode==='settings'){
		sfx('punch',0,true)
	}else if(action==='audio-reset'&&mode==='settings'){
		resetAudioSettings();sfx('ui');screen(mode,game,preview,coop);message('Audio reset to defaults')
	}else if(action==='wp-clear'&&mode==='map'){
		sfx('ui');game.clearWaypoint();screen(mode,game,preview,coop)
	}else if(action==='map-zoom-in'&&mode==='map'){
		const atlas=document.getElementById('atlas');zoomMapAtClient(atlas,1.35);screen(mode,game,preview,coop)
	}else if(action==='map-zoom-out'&&mode==='map'){
		const atlas=document.getElementById('atlas');zoomMapAtClient(atlas,1/1.35);screen(mode,game,preview,coop)
	}else if(action==='map-zoom-reset'&&mode==='map'){
		resetMapView();screen(mode,game,preview,coop)
	}else if(action==='layout-reset'){sfx('ui');clearLayout();screen(mode,game,preview,coop);applyLayout(document)}else if(action==='launch')deploy(null)
	else if(action==='continue')deploy(saved(),getActiveSlot())
	else if(action==='newgame'){
		// New Game uses the first empty save slot (or overwrites the active slot when every slot is full).
		startNewInSlot(firstEmptySlot()||getActiveSlot())
		return
	}
	else if(action.startsWith('slot-load-')){
		const n=Number(action.slice(10)),data=saved(n)
		if(!data){sfx('full');message('That save slot is empty');return}
		if(started&&!coop.isActive())game.save()
		setActiveSlot(n);game.hostSlot=n
		started=false
		deploy(data,n)
	}
	else if(action.startsWith('slot-new-')){
		startNewInSlot(Number(action.slice(9)))
		return
	}
	else if(action.startsWith('slot-del-')){
		const n=Number(action.slice(9))
		clearSlot(n)
		if(game.hostSlot===n)game.hostSlot=getActiveSlot()
		sfx('ui');screen(mode,game,preview,coop)
	}
	else if(action.startsWith('slot-host-')){
		const n=Number(action.slice(10))
		if(!slotSummary(n)?.hasMech){sfx('full');message('Build your base mech in that save first');return}
		sfx('ui')
		game.hostSlot=n
		coopFrom='saves'
		change('coop')
	}
	else if(action==='debug'){
		sfx('ui')
		debugFrom=mode==='title'?'title':(mode==='debug'||mode==='debug-lock')?'pause':mode
		if(debugUnlocked){
			change('debug')
		}else{
			game.debugPin='';game.debugPinErr=''
			change('debug-lock')
		}
	}
	else if(action.startsWith('dbgpin-')&&mode==='debug-lock'){
		const sub=action.slice(7)
		if(sub==='clear'){sfx('ui');game.debugPin='';game.debugPinErr='';screen(mode,game,preview,coop)}
		else if(sub==='back'){sfx('ui');game.debugPin=game.debugPin.slice(0,-1);game.debugPinErr='';screen(mode,game,preview,coop)}
		else if(/^\d$/.test(sub)){
			if(game.debugPin.length>=4)game.debugPin=''
			game.debugPin+=sub;game.debugPinErr=''
			if(game.debugPin.length===4){
				if(game.debugPin===DEBUG_PASSCODE){
					debugUnlocked=true;game.debugPin='';game.debugPinErr=''
					sfx('rescue');change('debug')
				}else{
					sfx('full');game.debugPinErr='Incorrect passcode';screen(mode,game,preview,coop)
				}
			}else{sfx('ui');screen(mode,game,preview,coop)}
		}
	}
	else if(action.startsWith('debug-')&&mode==='debug'){
		const a=action.slice(6)
		if(a.startsWith('role-')){
			const m=a.match(/^role-(\w+)-(on|off)$/)
			if(m)game.debug.setRole(m[1],m[2]==='on')
		}else if(a==='unlock-all')game.debug.unlockAll()
		else if(a==='lock-all')game.debug.lockAll()
		else if(a==='supplies')game.debug.addSupplies()
		else if(a==='crystals')game.debug.addCrystals()
		else if(a==='refill')game.debug.refill()
		else if(a==='all-mods')game.debug.unlockAllModules()
		else if(a==='kill-guards')game.debug.killGuards()
		else if(a==='tp-marker'){
			const wp=game.waypoints?.get('self')
			if(!wp){sfx('full');message('Drop a marker on the map first');return}
			p.x=wp.x;p.z=wp.z;p.mechX=wp.x;p.mechZ=wp.z;p.dead=false
			sfx('rescue');change('play');message('Teleported to Marker')
			return
		}
		else if(a==='invincible')game.debug.toggleInvincible()
		else if(a==='infinite-fuel')game.debug.toggleInfiniteFuel()
		else if(a==='free-build')game.debug.toggleFreeBuild()
		else if(a==='weather')game.debug.cycleWeather()
		sfx('ui');screen(mode,game,preview,coop)
	}
	else if(action==='basebuild-toggle'&&mode==='play'){
		sfx('ui');game.buildPiece=game.buildPiece?'':'barrier';game.buildRot=p.yaw||0
		const bar=document.getElementById('baseBuildBar');if(bar)bar.dataset.key=''
	}
	else if(action.startsWith('basebuild-pick-')&&mode==='play'){
		sfx('ui');game.buildPiece=action.slice(15)
		const bar=document.getElementById('baseBuildBar');if(bar)bar.dataset.key=''
	}
	else if(action==='basebuild-rot'&&mode==='play'){
		sfx('ui');game.buildRot=(game.buildRot||0)+Math.PI/4
	}
	else if(action==='basebuild-place'&&mode==='play'){
		const bp=game.buildPreviewPos()
		if(bp)game.placeDefense(game.buildPiece,bp.x,bp.z,game.buildRot)
	}
	else if(action==='basebuild-remove'&&mode==='play'){
		game.removeDefense()
	}
	else if(action==='respawn'){sfx('repair');game.respawn();change('play')}
	else if(action==='use'&&mode==='play'){
		if(!game.buildPiece)game.interact()
	}
	else if(action==='repair'&&mode==='play')game.repair()
	else if(action==='mech-exit'&&mode==='play'){game.exitMech()}
	else if(action==='mech-enter'&&mode==='play'){game.enterMech()}
	else if(action==='recall'&&mode==='play'){game.recall()}
	else if(action==='missiles'&&mode==='play'){game.missileSalvo()}
	else if(action==='inventory'&&['play','inventory'].includes(mode)){
		sfx('ui')
		change(mode==='inventory'?'play':'inventory')
	}
	else if(action.startsWith('drop-')&&mode==='inventory'){
		if(game.dropCargo(action.slice(5)))screen(mode,game,preview,coop)
	}
	else if(action==='refuel'&&(mode==='play'||mode==='garage'||mode==='inventory')){
		game.refuel()
		if(mode==='garage'||mode==='inventory')screen(mode,game,preview,coop)
	}
	else if(action==='mod-toggle'&&mode==='garage'){
		if(game.toggleModule(preview))screen(mode,game,preview,coop)
	}
	else if((action==='arm0'||action==='arm1')&&mode==='weapons'){
		sfx('ui')
		game.selectedArm=action==='arm0'?0:1
		const cur=p.arms[game.selectedArm]
		if(cur>=0)preview=cur
		screen(mode,game,preview,coop)
	}
	else if(action==='equip-arm'&&mode==='weapons'){
		if(game.equipArm(game.selectedArm??1,preview))screen(mode,game,preview,coop)
	}
	else if(action==='equip-other-arm'&&mode==='weapons'){
		if(game.equipArm(1-(game.selectedArm??1),preview))screen(mode,game,preview,coop)
	}
	else if(action==='unequip-arm'&&mode==='weapons'){
		if(game.equipArm(game.selectedArm??1,-1))screen(mode,game,preview,coop)
	}
	else if(action.startsWith('assemble-')&&workshop.includes(mode)){
		const cat=action.slice(9)
		if(game.assemble(cat,preview))screen(mode,game,preview,coop)
	}
	else if(workshop.includes(mode)&&['upgrades','weapons','legs','chassis','infuse'].includes(action)){
		sfx('ui')
		change(action==='upgrades'?'garage':action)
	}
	else if(workshop.includes(mode)&&/^select\d+$/.test(action)){
		sfx('ui')
		preview=Number(action.slice(6))
		screen(mode,game,preview,coop)
	}
	else if(action==='fit'&&(mode==='legs'||mode==='chassis')){
		if(game.fit(mode,preview))screen(mode,game,preview,coop)
	}
	else if(action==='fuse'&&mode==='infuse'){if(game.infuse(preview))screen(mode,game,preview,coop)}
	else if(action==='power'&&mode==='weapons'){if(game.toggleEnergy())screen(mode,game,preview,coop)}
	else if(action==='menu'){sfx('ui');if(coop.isActive())coop.disconnect(true);game.save();change('title')}
	else if(action==='dialog')hideDialog()
	else if(action==='advancecinema')game.advanceCinematic()
	else if(action==='skipcinema'){sfx('ui');game.skipCinematic?.()}
	else if(action==='map'&&['play','map'].includes(mode)){sfx('ui');change(mode==='map'?'play':'map')}
	else if(action==='boost'&&mode==='play')game.boost()
	else if(action==='full'){
		sfx('ui')
		if(document.fullscreenElement)document.exitFullscreen()
		else document.documentElement.requestFullscreen?.().catch(()=>{})
	}else if(action==='help'){sfx('ui');helpFrom=mode==='pause'?'pause':'title';change('help')}
	else if(action==='build'||action==='pause'){sfx('ui');change(action)}
}

// Preview sliders while dragging and persist changes.
function updateSlider(input,commit){
	if(mode==='debug'&&input.id==='mechSpeed'){
		document.getElementById('mechSpeedValue').textContent=input.value+'×'
		if(commit)game.debug.setMechSpeed(input.value)
		return
	}
	if(mode==='settings'&&input.id?.startsWith('aud-')){
		const k=input.id.slice(4)
		const out=document.getElementById(input.id+'-val')
		if(out)out.textContent=input.value+'%'
		setAudioSetting(k,Number(input.value)/100)
		if(commit)sfx('ui')
	}
}
ui.addEventListener('input',e=>updateSlider(e.target,false))
ui.addEventListener('change',e=>updateSlider(e.target,true))

// Scope the wheel to placing a piece. Keep map zoom and normal UI scrolling independent.
addEventListener('wheel',e=>{
	if(mode!=='play'||!game.buildPiece||game.buildPiece==='remove'||!e.deltaY||e.ctrlKey||e.metaKey)return
	e.preventDefault()
	setInputMode('kbm')
	// Standard mouse ticks rotate 15 degrees. Smaller trackpad deltas allow fine alignment.
	const ticks=e.deltaMode?Math.sign(e.deltaY):Math.max(-1,Math.min(1,e.deltaY/100))
	game.buildRot-=ticks*Math.PI/12
},{passive:false})

// Interactive Island Map pan & zoom (mouse drag/wheel + touch two-finger pinch/pan + tap-to-pin waypoint).
const mapPointers=new Map()
let mapGesture={moved:false,pinchDist:0,pinchMid:null,startX:0,startY:0}
function refreshAtlas(){
	const atlas=document.getElementById('atlas')
	if(atlas&&mode==='map'){
		drawMap(atlas,game,true)
		const zb=ui.querySelector('[data-go="map-zoom-reset"]')
		if(zb)zb.textContent=getMapView().zoom.toFixed(1).replace(/\.0$/,'')+'×'
	}
}
ui.addEventListener('wheel',e=>{
	if(mode!=='map'||e.target?.id!=='atlas')return
	e.preventDefault()
	zoomMapAtClient(e.target,e.deltaY<0?1.18:1/1.18,e.clientX,e.clientY)
	refreshAtlas()
},{passive:false})
ui.addEventListener('pointerdown',e=>{
	if(mode==='map'&&e.target?.id==='atlas'){
		e.preventDefault()
		try{e.target.setPointerCapture?.(e.pointerId)}catch{}
		mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
		if(mapPointers.size===1){
			mapGesture={moved:false,pinchDist:0,pinchMid:null,startX:e.clientX,startY:e.clientY}
		}else if(mapPointers.size===2){
			const [a,b]=[...mapPointers.values()]
			mapGesture.moved=true
			mapGesture.pinchDist=Math.hypot(b.x-a.x,b.y-a.y)||1
			mapGesture.pinchMid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
		}
	}
})
ui.addEventListener('pointermove',e=>{
	if(mode!=='map'||!mapPointers.has(e.pointerId))return
	const atlas=document.getElementById('atlas')
	const prev=mapPointers.get(e.pointerId)
	const dx=e.clientX-prev.x,dy=e.clientY-prev.y
	mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
	if(mapPointers.size===1){
		if(Math.hypot(e.clientX-mapGesture.startX,e.clientY-mapGesture.startY)>7)mapGesture.moved=true
		if(mapGesture.moved&&getMapView().zoom>1){
			panMapByPixels(atlas,dx,dy)
			refreshAtlas()
		}
	}else if(mapPointers.size>=2){
		const [a,b]=[...mapPointers.values()]
		const dist=Math.hypot(b.x-a.x,b.y-a.y)||1
		const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
		if(mapGesture.pinchMid){
			panMapByPixels(atlas,mid.x-mapGesture.pinchMid.x,mid.y-mapGesture.pinchMid.y)
		}
		if(mapGesture.pinchDist>0){
			zoomMapAtClient(atlas,dist/mapGesture.pinchDist,mid.x,mid.y)
		}
		mapGesture.pinchDist=dist
		mapGesture.pinchMid=mid
		mapGesture.moved=true
		refreshAtlas()
	}
})
const endMapPointer=e=>{
	if(!mapPointers.has(e.pointerId))return
	const wasSingle=mapPointers.size===1
	const moved=mapGesture.moved
	mapPointers.delete(e.pointerId)
	if(mapPointers.size<2){mapGesture.pinchDist=0;mapGesture.pinchMid=null}
	if(mode==='map'&&wasSingle&&!moved&&e.button!==2){
		const atlas=document.getElementById('atlas')
		const pt=atlasClientToWorld(atlas,e.clientX,e.clientY)
		if(pt){
			const cur=game.waypoints?.get('self')
			if(cur&&Math.hypot(cur.x-pt.x,cur.z-pt.z)<28/getMapView().zoom)game.clearWaypoint()
			else{game.setWaypoint(pt.x,pt.z);message('Waypoint pinned')}
			sfx('ui')
			screen('map',game,preview,coop)
		}
	}
}
ui.addEventListener('pointerup',endMapPointer)
ui.addEventListener('pointercancel',endMapPointer)

ui.addEventListener('click',e=>{
	if(mode==='map'&&e.target?.id==='atlas')return
	const btn=e.target.closest?.('[data-go]')
	if(!btn)return
	if(btn.dataset.touchFired==='1'){
		delete btn.dataset.touchFired
		if(e.pointerType!=='mouse'&&e.detail!==0)return
	}
	go(btn.dataset.go)
})
ui.addEventListener('contextmenu',e=>{
	if(mode==='map'&&e.target?.id==='atlas'){
		e.preventDefault()
		if(game.clearWaypoint()){sfx('ui');screen('map',game,preview,coop)}
	}
})

ui.addEventListener('pointerdown',e=>{
	unlockAudio()
	if(e.pointerType==='touch'){document.body.classList?.add('touch');setInputMode('touch')}
	else setInputMode('kbm')
	const editEl=e.target.closest?.('[data-edit]')
	if(mode==='settings'&&editEl){
		e.preventDefault()
		const rect=editEl.getBoundingClientRect()
		layoutDrag={id:editEl.dataset.layout,el:editEl,pointerId:e.pointerId,
			offX:e.clientX-(rect.left+rect.width/2),offY:e.clientY-(rect.top+rect.height/2),
			x:null,y:null}
		editEl.classList.add('dragging')
		try{editEl.setPointerCapture?.(e.pointerId)}catch{}
		return
	}
	// A second touch while steering may never produce a click.
	const ability=e.target.closest?.('[data-go]')
	if(e.pointerType==='touch'&&mode==='play'&&ability&&!ability.disabled&&['boost','missiles','recall'].includes(ability.dataset.go)){
		e.preventDefault()
		ability.dataset.touchFired='1'
		go(ability.dataset.go)
		return
	}
	if(mode!=='play')return
	const stick=e.target.closest?.('.twinStick')
	if(!stick)return
	e.preventDefault()
	try{stick.setPointerCapture?.(e.pointerId)}catch{}
	const rect=stick.getBoundingClientRect?.()
	const cx=rect?rect.left+rect.width*.5:e.clientX
	const cy=rect?rect.top+rect.height*.5:e.clientY
	if(stick.id==='moveStick'&&!moveStick){
		moveStick={id:e.pointerId,x:cx,y:cy,dx:0,dy:0,nx:0,ny:0,mag:0,docked:true}
		updateStick(moveStick,e.clientX,e.clientY,'moveStick')
	}else if(stick.id==='aimStick'&&!aimStick){
		aimStick={id:e.pointerId,x:cx,y:cy,dx:0,dy:0,nx:0,ny:0,mag:0,docked:true}
		updateStick(aimStick,e.clientX,e.clientY,'aimStick')
	}
})

// Two-stage twin sticks: inner ring = walk / aim, push PAST the outer ring = sprint / shoot.
const STICK_MAX_RATIO=.54, STICK_DEAD=.25, STICK_STAGE2=.90
function updateStick(st,clientX,clientY,domId){
	const el=document.getElementById(domId)
	const rect=el?.getBoundingClientRect?.()
	const maxR=(rect&&rect.width?rect.width:160)*STICK_MAX_RATIO
	const x=clientX-st.x,y=clientY-st.y,dist=Math.hypot(x,y)
	const clamped=Math.min(dist,maxR)
	st.mag=dist/maxR
	st.nx=dist>1?x/dist:0
	st.ny=dist>1?y/dist:0
	st.dx=st.nx*(clamped/maxR)
	st.dy=st.ny*(clamped/maxR)
	const knob=el?.lastElementChild||el?.firstElementChild
	if(knob)knob.style.transform=`translate(${st.dx*maxR}px,${st.dy*maxR}px)`
	el?.classList?.toggle('stage1',st.mag>=STICK_DEAD&&st.mag<STICK_STAGE2)
	el?.classList?.toggle('stage2',st.mag>=STICK_STAGE2)
}

function keyDownFor(id){
	for(const c of keys)if(matchesKey(id,c))return 1
	return 0
}

function movement(){
	let x,y
	if(moveStick){
		if(moveStick.mag>=STICK_DEAD){x=moveStick.nx;y=moveStick.ny}
		else{x=0;y=0}
	}else if(pad.connected&&(pad.mx||pad.my)){
		// Gamepad left stick / D-pad (analog speed: partial tilt walks, full tilt runs).
		x=pad.mx;y=pad.my
	}else{
		x=keyDownFor('right')-keyDownFor('left')
		y=keyDownFor('down')-keyDownFor('up')
	}
	const d=Math.max(1,Math.hypot(x,y)),v=world(x/d,y/d)
	return {dx:v.x,dz:v.z}
}
addEventListener('keydown',e=>{
	if(e.altKey||e.ctrlKey||e.metaKey)return
	unlockAudio()
	setInputMode('kbm')
	const k=e.code
	if(mode==='settings'&&game.rebinding){
		e.preventDefault()
		if(e.repeat)return
		if(k==='Escape'){game.rebinding='';sfx('ui');screen(mode,game,preview,coop);return}
		const target=game.rebinding
		setKey(target,k)
		game.rebinding=''
		sfx('ui')
		screen(mode,game,preview,coop)
		message(`Bound to ${keyLabel(k)}`)
		return
	}
	if(mode==='play'&&game.p.cinematic>0&&(k==='Space'||k==='Enter')){
		e.preventDefault()
		if(!e.repeat)game.advanceCinematic()
		return
	}
	if(matchesKey('inventory',k)){
		e.preventDefault()
		if(!e.repeat&&(mode==='play'||mode==='inventory'))go('inventory')
		return
	}
	if(k==='Space'||k==='Tab'||matchesKey('sprint',k)||matchesKey('boost',k)||isMoveCode(k))e.preventDefault()
	if(e.repeat)return
	if(k==='Backquote'&&debugUnlocked){
		e.preventDefault()
		if(mode==='debug')go('back')
		else go('debug')
		return
	}
	if(k==='Enter'&&e.target?.tagName==='BUTTON')return
	if(k==='Escape'){
		if(mode==='play'&&game.buildPiece){game.buildPiece='';sfx('ui');return}
		if(mode!=='title')go('back')
		return
	}
	if(mode==='debug-lock'){
		if(/^(Digit|Numpad)\d$/.test(k)){e.preventDefault();go('dbgpin-'+k.slice(-1));return}
		if(k==='Backspace'){e.preventDefault();go('dbgpin-back');return}
		return
	}
	if(mode==='coop'){
		if(/^(Digit|Numpad)\d$/.test(k)){e.preventDefault();sfx('ui');coop.inputDigit(k.slice(-1));return}
		if(k==='Backspace'){e.preventDefault();sfx('ui');coop.backspaceDigit();return}
		if(k==='Enter'&&coop.state.role==='none'&&coop.state.joinInput.length===4){e.preventDefault();go('coop-join');return}
		return
	}
	if(mode==='title'&&isMoveCode(k))deploy(saved())
	if(mode==='title'&&k==='Enter'){go(saved()?'continue':'newgame');return}
	if(mode==='build'){
		if(k==='Enter')go('launch')
		return
	}
	if(matchesKey('map',k)){go('map');return}
	if(mode==='map'){
		if(k==='Equal'||k==='NumpadAdd'){e.preventDefault();zoomMapAtClient(document.getElementById('atlas'),1.28);refreshAtlas();return}
		if(k==='Minus'||k==='NumpadSubtract'){e.preventDefault();zoomMapAtClient(document.getElementById('atlas'),1/1.28);refreshAtlas();return}
		if(k==='Digit0'||k==='Numpad0'){e.preventDefault();resetMapView();refreshAtlas();return}
		if(matchesKey('up',k)){e.preventDefault();panMapWorld(0,-1);refreshAtlas();return}
		if(matchesKey('down',k)){e.preventDefault();panMapWorld(0,1);refreshAtlas();return}
		if(matchesKey('left',k)){e.preventDefault();panMapWorld(-1,0);refreshAtlas();return}
		if(matchesKey('right',k)){e.preventDefault();panMapWorld(1,0);refreshAtlas();return}
		return
	}
	if(matchesKey('use',k)&&workshop.includes(mode)){go('back');return}
	if(mode!=='play')return
	keys.add(k)
	if(matchesKey('buildToggle',k)&&p.hasMech){go('basebuild-toggle');return}
	if(game.buildPiece){
		if(matchesKey('buildRemove',k)){
			if(game.buildPiece==='remove')go('basebuild-pick-'+(game.lastBuildPiece||'barrier'))
			else{game.lastBuildPiece=game.buildPiece;go('basebuild-pick-remove')}
			return
		}
		const delta=matchesKey('buildPrev',k)?-1:matchesKey('buildNext',k)?1:0
		if(delta){
			e.preventDefault()
			const index=basePieces.findIndex(b=>b.key===game.buildPiece)
			// Remove is a separate action. Cycling only selects things that can be built.
			const n=basePieces.length
			const next=index<0?(delta>0?0:n-1):(index+delta+n)%n
			go('basebuild-pick-'+basePieces[next].key)
			return
		}
	}
	if(matchesKey('boost',k))go('boost')
	if(matchesKey('use',k))go('use')
	if(matchesKey('repair',k))go('repair')
	if(matchesKey('mech',k)){if(p.onFoot)game.enterMech();else game.exitMech()}
	if(matchesKey('missiles',k))go('missiles')
	if(matchesKey('recall',k))go('recall')
	if(matchesKey('energy',k)&&p.infusions.weapon)game.toggleEnergy()
	if(matchesKey('pause',k))go('pause')
})
addEventListener('keyup',e=>{
	keys.delete(e.code)
})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('pointerdown',e=>{
	unlockAudio()
	if(e.pointerType==='touch'){document.body.classList?.add('touch');setInputMode('touch')}
	else setInputMode('kbm')
	if(workshop.includes(mode)||mode==='build'){
		canvas.setPointerCapture(e.pointerId)
		drag={id:e.pointerId,x:e.clientX,yaw:game.previewYaw||0}
		return
	}
	if(mode!=='play')return
	canvas.setPointerCapture(e.pointerId)
	// Touch input on the canvas no longer spawns floating sticks: joysticks stay fixed where they are.
	if(e.pointerType==='touch')return
	if(e.button===2||e.button>0)return
	Object.assign(mouse,{down:true,tap:true,active:true,x:e.clientX,y:e.clientY})
})
function updateLayoutDrag(e){
	if(!layoutDrag)return
	const el=layoutDrag.el
	const hx=Math.min(.32,el.offsetWidth*.36/Math.max(1,innerWidth))
	const hy=Math.min(.32,el.offsetHeight*.36/Math.max(1,innerHeight))
	const x=Math.min(1-hx,Math.max(hx,(e.clientX-layoutDrag.offX)/innerWidth))
	const y=Math.min(1-hy,Math.max(hy,(e.clientY-layoutDrag.offY)/innerHeight))
	layoutDrag.x=x;layoutDrag.y=y
	placeControl(el,x,y)
}
addEventListener('pointermove',e=>{
	if(layoutDrag&&layoutDrag.pointerId===e.pointerId){
		e.preventDefault()
		updateLayoutDrag(e)
		return
	}
	if(drag&&drag.id===e.pointerId){
		game.previewYaw=drag.yaw+(e.clientX-drag.x)*.014
		return
	}
	if(moveStick?.id===e.pointerId){
		updateStick(moveStick,e.clientX,e.clientY,'moveStick')
	}else if(aimStick?.id===e.pointerId){
		updateStick(aimStick,e.clientX,e.clientY,'aimStick')
	}else if(e.pointerType!=='touch'){
		// Mouse cursor position is always tracked so the mech's upper torso can face the cursor at all times.
		Object.assign(mouse,{x:e.clientX,y:e.clientY,active:true})
		setInputMode('kbm')
	}
})
function released(e){
	if(layoutDrag&&layoutDrag.pointerId===e.pointerId){
		if(layoutDrag.x!=null&&layoutDrag.y!=null)setLayoutPos(layoutDrag.id,layoutDrag.x,layoutDrag.y)
		layoutDrag.el.classList.remove('dragging')
		layoutDrag=null
		return
	}
	if(drag?.id===e.pointerId)drag=null
	if(e.pointerId===moveStick?.id){
		moveStick=null
		const el=document.getElementById('moveStick')
		if(el){
			el.classList?.remove('floating');el.classList?.remove('stage1');el.classList?.remove('stage2')
			const knob=el.lastElementChild||el.firstElementChild
			if(knob)knob.style.transform='translate(0,0)'
		}
		applyLayout(document)
	}else if(e.pointerId===aimStick?.id){
		aimStick=null
		const el=document.getElementById('aimStick')
		if(el){
			el.classList?.remove('floating');el.classList?.remove('stage1');el.classList?.remove('stage2')
			const knob=el.lastElementChild||el.firstElementChild
			if(knob)knob.style.transform='translate(0,0)'
		}
		applyLayout(document)
	}else if(e.pointerType!=='touch'){
		mouse.down=false
	}
}
addEventListener('pointerup',released)
addEventListener('pointercancel',released)
addEventListener('blur',()=>{if(mode==='play'&&!coop.isActive()){game.save();change('pause')}})
document.addEventListener?.('visibilitychange',()=>backgroundAudio(document.hidden))
addEventListener('pageshow',()=>backgroundAudio(!!document.hidden))
addEventListener('pagehide',()=>{backgroundAudio(true);if(started)game.save();if(coop.isActive())coop.disconnect(true)})
let last=performance.now(),elapsed=0
function frame(now){
	const dt=Math.max(0,Math.min(.085,(now-last)*.001))
	last=now
	elapsed+=dt
	pollPad()
	pollPadActions(dt)
	const liveCoop=coop.isActive()&&started&&mode!=='title'
	if(mode==='play'||liveCoop){
		let input={dx:0,dz:0,aim:null,fire:false,sprint:false}
		if(mode==='play'){
			let fire=!game.buildPiece&&(mouse.down||mouse.tap)
			if(game.buildPiece&&mouse.tap){
				if(game.buildPiece==='remove')go('basebuild-remove')
				else go('basebuild-place')
			}
			let aim=null
			// Keyboard Sprint or gamepad = sprint. Left stick: inner ring walks, outer ring sprints.
			let sprint=!!keyDownFor('sprint')||(moveStick&&moveStick.mag>=STICK_STAGE2)
			const padOn=pad.connected&&inputMode==='pad'
			if(padOn&&(pad.lt>.5||pad.lmag>=.85))sprint=true
			// Aim priority: touch right stick → gamepad right stick → mouse cursor.
			// On mouse + keyboard the upper torso follows the cursor at ALL times (no need to hold a click).
			if(aimStick){
				const mag=aimStick.mag||0
				if(mag>=STICK_DEAD){
					const dir=world(aimStick.nx,aimStick.ny)
					aim=Math.atan2(dir.x,dir.z)
				}else aim=p.yaw
				if(mag>=STICK_STAGE2)fire=true
			}else if(padOn){
				// Right stick ONLY aims the top half of the mech; weapons fire from the right trigger (RT).
				if(pad.rmag>0){
					const dir=world(pad.rx,pad.ry)
					aim=Math.atan2(dir.x,dir.z)
				}
				if(pad.rt>.4)fire=true
			}else if(inputMode==='kbm'&&mouse.active){
				aim=aimAngle(p,mouse)
			}
			input={...movement(),aim,fire,sprint:!!sprint}
			mouse.tap=false
		}
		let left=dt
		while(left>0&&(mode==='play'||liveCoop)){
			const step=Math.min(left,1/75)
			game.tick(step,input);left-=step
		}
	}
	coop.step(dt)
	updateAudio(p,mode==='play',dt,game.weather)
	const flash=render(game,mode,elapsed,dt,preview)
	if(mode==='play')hud(game,flash,coop)
	requestAnimationFrame(frame)
}
let autoNew=false
try{
	autoNew=sessionStorage.getItem('junkmech.startNew')==='1'
	if(autoNew){
		sessionStorage.removeItem('junkmech.startNew')
		const n=Number(sessionStorage.getItem('junkmech.startNewSlot'))
		sessionStorage.removeItem('junkmech.startNewSlot')
		if(Number.isInteger(n)&&n>=1&&n<=SLOT_COUNT)setActiveSlot(n)
	}
}catch{}
game.hostSlot=getActiveSlot()
if(autoNew){
	startNewGame()
	try{
		const speed=sessionStorage.getItem('junkmech.startSpeed')
		sessionStorage.removeItem('junkmech.startSpeed')
		if(speed)game.debug.setMechSpeed(speed)
	}catch{}
}
else change('title')
frame(last)
