// Test the actual input bindings, scene construction and simulation without a GPU.
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {runInThisContext} from 'node:vm'

let nextFrame,now=performance.now()
const noop=()=>{}
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),getImageData:()=>({data:[]})},{get:(o,k)=>o[k]??noop})
const element=()=>{
	let html='',scrollEls=[]
	return {
		style:{},dataset:{},remove:noop,scrollTop:0,
		get innerHTML(){return html},
		set innerHTML(v){
			html=String(v)
			// Track .panel and .rows children in document order so scrollTop preservation is testable headlessly!
			const matches=[...html.matchAll(/class="[^"]*\b(panel|rows)\b[^"]*"/g)]
			scrollEls=matches.map(m=>({kind:m[1],scrollTop:0}))
		},
		classList:{add:noop,remove:noop,toggle:noop},
		firstElementChild:{style:{}},lastElementChild:{style:{}},
		addEventListener(k,fn){this[k]=fn},setPointerCapture:noop,
		getBoundingClientRect:()=>({left:40,top:700,width:100,height:100}),
		getContext:()=>ctx,querySelector:element,
		querySelectorAll(sel){
			if(sel==='.rows,.panel'||sel==='.panel,.rows')return scrollEls
			return []
		}
	}
}
let audioNodes=0
class FakeAudioContext{
	constructor(){this.currentTime=0;this.sampleRate=22050;this.state='running';this.destination={}}
	resume(){return Promise.resolve()}
	createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},connect:noop}}
	createGain(){return {gain:{value:1,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,setTargetAtTime:noop},connect:noop}}
	createOscillator(){audioNodes++;return {type:'sine',detune:{},frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}
	createBiquadFilter(){return {type:'lowpass',Q:{},frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}
	createBuffer(c,len){return {getChannelData:()=>new Float32Array(len)}}
	createBufferSource(){audioNodes++;return {playbackRate:{},connect:noop,start:noop}}
}
const ids={},id=k=>ids[k]??(ids[k]=element())
const globalEvents={},store=new Map()
Object.assign(globalThis,{
	window:globalThis,innerWidth:1280,innerHeight:720,devicePixelRatio:1,
	AudioContext:FakeAudioContext,
	matchMedia:()=>({matches:false}),addEventListener:(k,f)=>globalEvents[k]=f,
	requestAnimationFrame:f=>nextFrame=f,
	document:{createElement:element,body:element(),documentElement:element(),
		getElementById:id,querySelector:q=>id(q.slice(1))}
})
Object.defineProperty(globalThis,'localStorage',{value:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k),clear:()=>store.clear()}})
const result=await build({
	entryPoints:['src/startup.js'],bundle:true,format:'iife',write:false,platform:'browser',
	plugins:[{name:'headless-test',setup(b){
		b.onLoad({filter:/geography[.]js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.geoDebug={groundY,waterline,elevation,inland,shore,inRoad,routes,lake,piers};'
		}))
		b.onLoad({filter:/[\\/]view\.js$/},({path})=>({
			contents:readFileSync(path,'utf8').replace('new T.WebGLRenderer(', 'fakeRenderer(')+
				'\nglobalThis.activeRig=()=>hero;globalThis.bayCamera=camera;globalThis.activeFlows=()=>flyingFlows.length;globalThis.viewDebug={scene,updateDefenses,defenseViews,headlightBeams,npcModels,flameShotPool,enemies,infusedEnemies,playerModel,mechRing,mechZone,mechRingMat,mechZoneMat,dustMesh,missilePool};globalThis.viewDebug.modelKey=()=>lastModel;function fakeRenderer(){return {shadowMap:{},setPixelRatio(){},setSize(){},render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld()}}}'
		}))
		b.onLoad({filter:/[\\/]rig\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.rigDebug={paints,tintedPaint};'
		}))
		b.onLoad({filter:/[\\/]mech\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.mechDebug={mech};'
		}))
		b.onLoad({filter:/[\\/]saves\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.savesDebug={migrateLegacySave,getActiveSlot,setActiveSlot,slotSummary,slotSummaries,firstEmptySlot,anyCoopSlot,clearSlot,slotKey,slotLabel,slotDetail,SLOT_COUNT};'
		}))
		b.onLoad({filter:/[\\/]game\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.test={game,p,saved,simulation,startNewGame,change,createCoop};'
		}))
		b.onLoad({filter:/[\\/]survival\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.survivalDefs={basePieces,materialKeys,modules,guns,energyGuns,infusions,parts,mechBuildCost};'
		}))
		b.onLoad({filter:/[\\/]interface\.js$/},({path})=>({
			contents:readFileSync(path,'utf8')+'\nglobalThis.mapDebug={drawMap,hud,screen};'
		}))
	}}]
})
const loading=[]
id('loadBar').setAttribute=(name,value)=>{if(name==='aria-valuenow')loading.push(Number(value))}
id('loadBar').style.setProperty=(key,value)=>{id('loadBar').style[key]=value}
runInThisContext(result.outputFiles[0].text)
for(let i=0;i<30&&!window.ready;i++){
	nextFrame(now+=1000/60)
	await new Promise(resolve=>setImmediate(resolve))
}
assert(window.ready,'the loading screen finishes after the first rendered frame')
assert(loading.length>5&&loading.every((v,i)=>v>(loading[i-1]??0)&&v<=100))
assert.equal(id('loadBar').style['--loaded'],'100%')
assert.equal(id('loadPercent').textContent,'100%')
console.log('PASS  Progressive island loading reaches 100%')
const {game,p,saved}=globalThis.test
const step=(frames=1)=>{for(let j=0;j<frames;j++)nextFrame(now+=1000/60)}
const key=code=>globalEvents.keydown({code,preventDefault:noop})
const up=code=>globalEvents.keyup({code})
const screen=s=>assert.equal(document.body.dataset.screen,s)
const click=go=>{
	assert(id('ui').innerHTML.includes('data-go="'+go+'"'),go+' not on screen')
	id('ui').click({target:{closest:()=>({dataset:{go}})}})
	step()
}

// 1. New Game goes straight from the title into the invasion cinematic; briefing screen appears AFTER it.
screen('title')
{
	// Co-op is locked on a fresh title until a base mech has been built in a New Game.
	assert(!id('ui').innerHTML.includes('data-go="coop"'),'co-op is locked on the title until a base mech has been built')
	assert(/build your mech first/i.test(id('ui').innerHTML),'the locked title button explains how to unlock co-op')
	click('settings');screen('settings')
	assert.match(id('ui').innerHTML,/data-layout="minimap" data-edit/)
	assert.match(id('ui').innerHTML,/data-layout="map" data-edit/)
	assert.doesNotMatch(id('ui').innerHTML,/class="minimap" data-go="map"/)
	const mini=element()
	mini.dataset.layout='minimap'
	mini.offsetWidth=122;mini.offsetHeight=142
	mini.getBoundingClientRect=()=>({left:939,top:129,width:122,height:142})
	const touch={target:{closest:q=>q==='[data-edit]'?mini:null},pointerType:'touch',pointerId:999,clientX:1000,clientY:200,preventDefault:noop}
	id('ui').pointerdown(touch)
	globalEvents.pointermove({...touch,clientX:320,clientY:360})
	globalEvents.pointerup(touch)
	assert.deepEqual(JSON.parse(store.get('junkmech.layout.v1')),{minimap:{x:.25,y:.5}})
	const chips=['recall','missiles'].map((key,i)=>{
		assert(id('ui').innerHTML.includes('data-layout="'+key+'" data-edit'))
		const chip=element()
		chip.dataset.layout=key
		chip.offsetWidth=120;chip.offsetHeight=36
		chip.getBoundingClientRect=()=>({left:940,top:182,width:120,height:36})
		const drag={...touch,target:{closest:q=>q==='[data-edit]'?chip:null}}
		id('ui').pointerdown(drag)
		globalEvents.pointermove({...drag,clientX:640,clientY:180+i*180})
		globalEvents.pointerup(drag)
		assert.deepEqual(JSON.parse(store.get('junkmech.layout.v1'))[key],{x:.5,y:.25+i*.25})
		chip.style={removeProperty:k=>delete chip.style[k]}
		return chip
	})
	click('back');screen('title')
	mini.style={removeProperty:k=>delete mini.style[k]}
	document.querySelectorAll=q=>q==='[data-layout]'?[mini,...chips]:[]
	click('settings')
	assert.match(mini.style.left,/25\.000%/)
	assert.match(mini.style.top,/50\.000%/)
	assert.equal(chips[0].style.top,'25.000%')
	assert.equal(chips[1].style.top,'50.000%')
	click('layout-reset')
	assert(chips.every(c=>c.style.top===undefined))
	assert(!store.has('junkmech.layout.v1'))
	assert.equal(mini.style.left,undefined)
	delete document.querySelectorAll
	click('back')
}
click('help');click('back')
assert(id('ui').innerHTML.includes('data-go="newgame"'),'title New Game button starts the intro directly')
globalThis.test.startNewGame();step();screen('play')
assert.equal(p.onFoot,true,'new game must start on foot with no mech')
assert(p.cinematic>0,'new game goes straight into the story cinematic')
for(const stop of [2.4,6,9.2,10.6,13.4]){
	p.cinematic=stop-.004
	step(4)
	assert(p.cineHold&&p.cinematic===stop,'camera holds at '+stop)
	const elapsed=p.elapsed
	step(2)
	assert.equal(p.elapsed,elapsed,'waiting on a shot does not spend daylight')
	click('advancecinema')
	assert(!p.cineHold&&p.cinematic>stop,'click releases camera')
}
game.skipCinematic();step()
assert.equal(p.cinematic,0,'skipping ends the cinematic')
screen('build')
assert.equal(p.onFoot,true)
click('launch');screen('play')
assert.equal(p.montage,0)
step()
const introHtml=id('introHud').innerHTML
assert(introHtml.includes('BUILD YOUR FIRST MECH')&&!introHtml.includes('undefined')&&!introHtml.includes('NaN'),'on-foot intro HUD lists only the real mech build-cost resources')
assert(!introHtml.includes('Gas'),'Gas is not part of the starter mech build cost')
// Co-op stays locked in the pause menu until the base mech is built (pre-mech intro).
key('Escape');step();screen('pause')
assert(!id('ui').innerHTML.includes('data-go="coop"'),'co-op is locked in the pause menu during the pre-mech intro')
assert(/Co-op \(locked\)/.test(id('ui').innerHTML),'pause menu shows the locked co-op tile before the mech is built')
key('Escape');step();screen('play')
// 1a. On-foot Junkyard intro: only exact-cost scrap piles can be scavenged. Gas is a sixth inventory resource again
// (scavenging fills the fuel tank first, overflow is stored), and recipes only ever cost real resources.
const {materialKeys:matKeys,modules:modDefs,guns:gunDefs,energyGuns:energyGunDefs,infusions:infusionDefs,parts:partDefs,mechBuildCost:buildDef}=globalThis.survivalDefs
assert(matKeys.includes('gas'),'Gas/Fuel is a stored inventory resource again')
const tankMod=modDefs.find(m=>m.key==='tank')
assert(tankMod&&!('gas' in tankMod.cost),'Aux fuel drum must NOT require gas to craft')
for(const item of [...modDefs,...gunDefs,...partDefs.legs,...partDefs.chassis,{name:'mechBuildCost',cost:buildDef}]){
	for(const k of Object.keys(item.cost||{}))assert(matKeys.includes(k),'recipes may only cost stored resources: '+(item.name||'mechBuildCost')+' '+k)
}
const flameIdx=gunDefs.findIndex(g=>g.name==='Flamethrower')
assert.equal(flameIdx,3,'Flamethrower is the 4th arm weapon blueprint')
assert(gunDefs[flameIdx].flame&&energyGunDefs[flameIdx]?.flame,'ballistic and energy flamethrowers exist')
assert.equal(gunDefs.length,4,'four arm weapon blueprints')
assert.equal(energyGunDefs.length,4,'energy weapon list stays index-aligned with guns')
assert('gas' in gunDefs[flameIdx].cost,'flamethrower blueprint uses Gas as a crafting material (not ammo)')
const modByKey=k=>modDefs.find(m=>m.key===k)
assert(modByKey('headlights'),'Twin headlights module exists')
const shieldModIdx=modDefs.findIndex(m=>m.key==='shield')
assert(shieldModIdx>=0,'Flux shield emitter module exists')
const modIdx=key=>modDefs.findIndex(m=>m.key===key)
const followModIdx=modIdx('follow'),recallModIdx=modIdx('recall'),scannerModIdx=modIdx('scanner'),turretModIdx=modIdx('turret'),radarModIdx=modIdx('radar')
for(const [nm,ix] of [['follow',followModIdx],['recall',recallModIdx],['scanner',scannerModIdx],['turret',turretModIdx]]){
	assert(ix>=0,'crystal module exists: '+nm)
	assert(modDefs[ix].crystals>0&&modDefs[ix].requires==='scientist','crystal module '+nm+' costs crystals and requires the Scientist')
}
assert(modDefs[recallModIdx].crystals===9&&modDefs[turretModIdx].crystals===10,'Return beacon and sentry turret are expensive crystal modules')
assert(radarModIdx>=0&&!modDefs[radarModIdx].crystals,'Long-range radar is a detection-range upgrade module without a crystal cost')
const hoverLegIdx=partDefs.legs.findIndex(l=>l.hover)
assert(hoverLegIdx>=0&&hoverLegIdx===partDefs.legs.length-1,'Hover legs are the 5th leg frame')
const hoverInfIdx=infusionDefs.findIndex(i=>i.key==='hover')
assert(hoverInfIdx>=0,'Anti-grav core infusion exists for hover legs')
const homePos={x:game.map.pad.position.x,z:game.map.pad.position.z}
const introCost={metal:10,wood:4,wires:5,glass:3,battery:2}
const introPiles=game.map.introPiles
assert.equal(introPiles.length,5,'five intro scrap piles in the Junkyard')
const yieldTotals={metal:0,wood:0,wires:0,glass:0,battery:0}
for(const pile of introPiles)for(const k of pile.yield)yieldTotals[k]++
assert.deepEqual(yieldTotals,introCost,'Junkyard intro piles must hold exactly enough parts to build the mech, no more no less')
const yardModel=game.map.objects.find(o=>o.yard).m
assert(yardModel.getObjectByName('ShippingContainer2'),'storage bin remains')
assert(!yardModel.getObjectByName('ShippingContainer1'),'extra shipping container removed')
assert(!game.map.blocks.some(o=>Math.hypot(o.x-55.6,o.z-141.2)<.1),'no invisible container collider')
const yardSalvage=game.map.destructibles.filter(o=>o.yardJunk)
const heaps=yardSalvage.filter(o=>o.scavengeLabel==='Scrap heap')
assert(heaps.length&&heaps.every(o=>o.yield?.length===1&&['metal','wood','wires'].includes(o.yield[0])))
assert(yardSalvage.length>=20&&yardSalvage.every(o=>!o.dead&&o.scavenge&&o.hp>0))
assert(yardSalvage.filter(o=>o.scavengeLabel==='Stacked cars'&&o.m.children.length===2).length>=2)
assert(!game.map.destructibles.some(o=>o.propKind==='tree'&&Math.abs(o.x-homePos.x)<11&&Math.abs(o.z-homePos.z)<11),'no trees spawn inside the Junkyard')
for(const o of yardSalvage){
	p.x=o.x+o.r+.5;p.z=o.z;step()
	assert(!game.near?.yardJunk,'extra salvage must not interfere with the five starter piles')
}
// The pre-mech intro survivor carries no gun (it is only drawn in the open-world on-foot mode).
assert(globalThis.viewDebug.playerModel.gun,'player survivor model has a pistol')
assert.equal(globalThis.viewDebug.playerModel.gun.visible,false,'no player gun during the on-foot intro')
// Walk to each pile, hold E to scavenge, and collect the exact parts
for(const pile of introPiles){
	p.x=pile.x+1.2;p.z=pile.z;p.iframes=999;p.fuel=100
	step(2)
	assert.equal(game.near,pile,'near intro pile')
	key('KeyE');step(100) // >1.4s scavenge timer
	assert(pile.dead,'intro pile should be fully scavenged')
	step(2)
	assert.equal(pile.m.visible,false,'scavenged pile disappears from the yard')
}
assert.equal(p.onFoot,true,'still on foot until the mech is built')
for(const [k,n] of Object.entries(introCost))assert.equal(p.stash[k],n,'stash has exact '+k)
assert(!introPiles.some(o=>!o.dead),'all Junkyard piles consumed')
// Step onto the yellow pad and press E: montage builds the base mech and consumes every part
p.x=homePos.x;p.z=homePos.z;step(2)
key('KeyE');step(2)
assert(p.montage>0,'pressing E on the pad starts the mech-building montage')
step(215)
assert.equal(p.onFoot,false,'mech is ready after the montage')
assert.equal(p.montage,0)
const leftovers=game.totalParts()
for(const k of Object.keys(leftovers))assert.equal(leftovers[k],0,'nothing left in cargo/stash after mech built: '+k)
assert.equal(game.cargoUsed(),0)
assert(!game.map.introPiles.some(o=>!o.dead),'starter piles remain consumed after mech built')
// Keyboard build selection is contextual, including at the workshop where E normally interacts.
{
	const pieces=globalThis.survivalDefs.basePieces
	const tap=code=>{key(code);up(code)}
	let consumed=0
	const wheel=deltaY=>globalEvents.wheel({deltaY,preventDefault(){consumed++}})
	tap('KeyB')
	assert.equal(game.buildPiece,pieces[0].key)
	const angle=game.buildRot
	tap('KeyQ')
	assert.equal(game.buildPiece,pieces.at(-1).key)
	key('KeyE')
	globalEvents.keydown({code:'KeyE',repeat:true,preventDefault:noop})
	step(3);up('KeyE');screen('play')
	assert.equal(game.buildPiece,pieces[0].key)
	assert.equal(game.buildRot,angle,'holding E cannot rotate or interact')
	for(let i=1;i<pieces.length;i++){
		tap('KeyE')
		assert.equal(game.buildPiece,pieces[i].key)
	}
	wheel(100)
	assert(Math.abs(game.buildPreviewPos().rot-angle+Math.PI/12)<1e-6)
	wheel(-100)
	assert(Math.abs(game.buildRot-angle)<1e-6)
	tap('KeyX')
	assert.equal(game.buildPiece,'remove','X switches to remove mode in build mode')
	tap('KeyX')
	assert.equal(game.buildPiece,pieces.at(-1).key,'X toggles back to the previous buildable')
	tap('Escape');wheel(100)
	assert.equal(consumed,2,'wheel rotation is limited to build mode')
	assert.equal(game.buildPiece,'')
	console.log('PASS  Q/E cycle buildables, wheel rotates and closing build mode releases controls')
}
// Building the base mech unlocks Co-op in the pause menu and on the title (saved game now has hasMech).
assert.equal(saved().p.hasMech,true,'the mech build is saved with hasMech')
key('Escape');step();screen('pause')
assert(id('ui').innerHTML.includes('data-go="coop"'),'co-op unlocks in the pause menu once the base mech is built')
key('Escape');step();screen('play')
globalThis.mapDebug.screen('title',game,0,undefined)
assert(id('ui').innerHTML.includes('data-go="coop"'),'title Co-op button unlocks once the save has a built mech')
globalThis.test.change('play');step();screen('play')
const start={x:p.x,z:p.z}
{
	const previousTime=p.elapsed
	p.elapsed=650;step(2)
	const nightColor=globalThis.viewDebug.scene.background.getHex()
	assert.equal(game.night,1)
	globalThis.test.change('garage');step()
	assert.equal(globalThis.viewDebug.scene.background.getHex(),nightColor,'night carries into workshop')
	globalThis.test.change('pause')
	click('debug');screen('debug-lock')
	// Wrong passcode stays locked; 0069 unlocks the Debug Menu.
	click('dbgpin-1');click('dbgpin-2');click('dbgpin-3');click('dbgpin-4');screen('debug-lock')
	assert(id('ui').innerHTML.includes('Incorrect passcode'))
	click('dbgpin-0');click('dbgpin-0');click('dbgpin-6');click('dbgpin-9');screen('debug')
	assert.match(id('ui').innerHTML,/id="mechSpeed" type="range" min="1" max="10" step="0.5" value="1"/)
	const slider={id:'mechSpeed',value:'4.5'}
	id('ui').input({target:slider})
	assert.equal(id('mechSpeedValue').textContent,'4.5×')
	id('ui').change({target:slider})
	assert.equal(globalThis.test.saved().p.cheats.mechSpeed,4.5)
	click('back');click('debug')
	assert.match(id('ui').innerHTML,/id="mechSpeed"[^>]*value="4.5"/)
	id('ui').change({target:{...slider,value:'1'}})
	click('back');screen('pause')
	game.hostSlot=4
	click('coop')
	assert(!id('ui').innerHTML.includes('coop-slot-')&&id('ui').innerHTML.includes('data-go="coop-host"'))
	assert.equal(game.hostSlot,globalThis.savesDebug.getActiveSlot(),'loaded slot overrides old host picker choice')
	click('back');screen('pause')
	p.elapsed=previousTime;click('back');screen('play')
}
assert.match(id('ui').innerHTML,/data-layout="minimap"/)
for(const key of ['recall','missiles'])assert(id('ui').innerHTML.includes('data-layout="'+key+'"')&&id('ui').innerHTML.includes('data-go="'+key+'"'))
assert.match(id('ui').innerHTML,/class="minimap" data-go="map"/)
click('map');screen('map');click('back');screen('play')
// 1b. Workshop hides everything that cannot yet be built because its NPC is not rescued.
{
	key('KeyE');step();screen('garage')
	let h=id('ui').innerHTML
	assert(!h.includes('Xeno scanner')&&!h.includes('Command uplink')&&!h.includes('Return beacon')&&!h.includes('Roof sentry turret'),'crystal modules are hidden before the Scientist is rescued')
	assert(!h.includes('Flux shield emitter'),'shield module hidden before its crystal infusion')
	assert(!/data-go="infuse"/.test(h),'Infuse tab is hidden while the Scientist is unrescued')
	click('weapons');h=id('ui').innerHTML
	assert(!h.includes('Rivet gun')&&!h.includes('Flamethrower')&&h.includes('Wrecking fist'),'gun blueprints are hidden until the Weapons Specialist is rescued')
	click('legs');h=id('ui').innerHTML
	assert(!h.includes('Quadruped')&&!h.includes('Hover legs')&&h.includes('Reverse-joint'),'alternate legs are hidden until the Engineer is rescued')
	click('chassis');h=id('ui').innerHTML
	assert(!h.includes('Breaker')&&!h.includes('Dynamo')&&h.includes('Scavenger'),'alternate chassis are hidden until the Engineer is rescued')
	click('back');step();screen('play')
}
// Rescue roles are unlocked by escorting rooftop survivors; grant them here for the workshop UI checks,
// then a dedicated rescue/gating test runs later below.
p.rescued=['weapons','engineer','scientist'];

// 2. Tab Inventory toggle + pouring stored Gas into the tank from the Parts Inventory UI
p.stash.gas=1;p.fuel=50
key('Tab');step();screen('inventory')
assert(id('ui').innerHTML.includes('data-go="refuel"'),'inventory offers a pour-Gas button')
assert(id('ui').innerHTML.includes('Gas'),'inventory lists Gas as a stored resource')
click('refuel');screen('inventory')
assert.equal(p.fuel,90,'inventory + button pours 1 stored Gas into the tank (+40 Fuel)')
assert.equal(p.stash.gas,0,'pouring Gas consumes 1 stored Gas from the Junkyard stash')
key('Tab');step();screen('play')

// 3. Workshop zoom into Junkyard + locked preview checks
key('KeyE');step();screen('garage')
assert(!game.assemble('guns',0));assert(!game.assemble('modules',0))
assert.equal(globalThis.activeRig().root.position.x,start.x)
assert.equal(globalThis.activeRig().root.position.z,start.z)
assert.equal(game.map.pad.visible,true)
assert(audioNodes>0)

click('legs')
click('select2')
assert(!game.fit('legs',2))
const tracks=globalThis.activeRig().root.children.find(o=>o.isInstancedMesh)
assert.equal(tracks.count,60)
assert.equal(globalThis.bayCamera.isPerspectiveCamera,true)
const platePosition=tracks.instanceMatrix.array[14]
step(4);assert.notEqual(tracks.instanceMatrix.array[14],platePosition)
click('select1')
assert.equal(globalThis.activeRig().base.legs.length,4)
click('upgrades')
assert.equal(globalThis.activeRig().base.legs.length,2)
click('back');screen('play')
console.log('PASS  No-gun fist start, 50 base HP, Tab inventory, Junkyard workshop zoom and PerspectiveCamera')

// 4. Melee punching (straight-out horizontal piston thrust!), slow leg-turn lerp, and lumbering arm swing!
const point={clientX:911,clientY:360,pointerId:1,pointerType:'mouse'}
id('game').pointerdown(point);globalEvents.pointerup(point);step()
assert(p.punchAnim[0]>0||p.punchAnim[1]>0,'clicking with bare fists should throw a hydraulic punch')
assert.equal(game.shots.length,0,'bare fists should not fire projectiles')
const punchSide=p.punchAnim[0]>0?0:1
step(4) // advance ~66ms to full straight-out hydraulic extension!
const punchingArm=punchSide===0?globalThis.activeRig().leftArm:globalThis.activeRig().rightArm
assert(punchingArm.ram&&punchingArm.ram.position.z>.8,'punching fist piston ram must telescope straight out: got '+punchingArm.ram?.position.z)
assert(Math.abs(punchingArm.pivot.rotation.x+punchingArm.elbow.rotation.x)<.001,'elbow must counter-rotate shoulder so punch shoots dead-level horizontal')
step(24) // let punch retract cleanly before measuring walking swing

const initialHeading=p.heading
const fuelBeforeMove=p.fuel
key('KeyD');step(4)
const shortTurn=Math.abs(Math.atan2(Math.sin(p.heading-initialHeading),Math.cos(p.heading-initialHeading)))
assert(shortTurn>0&&shortTurn<.35,'legs heading must lerp slowly rather than snapping in 4 frames: got '+shortTurn)
let peakArmSwing=0
for(let f=0;f<11;f++){
	step(2)
	peakArmSwing=Math.max(peakArmSwing,Math.abs(globalThis.activeRig().leftArm.pivot.rotation.x))
}
up('KeyD')
assert(Math.hypot(p.x-start.x,p.z-start.z)>1,'blocked at spawn')
assert(p.fuel<fuelBeforeMove)
assert(peakArmSwing>.22,'arms should swing lumberingly while walking: peak='+peakArmSwing)
key('Space');step();assert(!(p.cool>0)&&!(p.dash>0),'boost must stay locked until the Boost thrusters module is equipped')
p.assembled.modules.push('boost');p.equippedMods.push('boost')
key('Space');step();assert(p.cool>1,'Space boosts once Boost thrusters are equipped')
key('KeyM');screen('map');key('Escape');step();screen('play')
console.log('PASS  Hydraulic punches, slow leg-turn lerp, lumbering arm swing, halved gas burn and boost')

// 5. Indestructible rocks & buildings vs destructible trees + 4.2s car scavenge!
assert(!game.map.destructibles.some(o=>o.propKind==='rock'||o.propKind==='building'),'rocks and buildings must NOT be destructible')
const carWreck=game.map.scrap.find(o=>!o.dead&&o.propKind==='car'&&Math.hypot(o.x-start.x,o.z-start.z)>10)
const pileWreck=game.map.scrap.find(o=>!o.dead&&o.propKind==='appliance'&&Math.hypot(o.x-start.x,o.z-start.z)>10)
assert.equal(carWreck.scavengeTime,4.2,'vehicles must take 2x longer (4.2 s) to scavenge')
assert.equal(pileWreck.scavengeTime,2.4,'scrap piles must take 1.5x longer (2.4 s) to scavenge')

p.dash=0;p.x=carWreck.x+1.1;p.z=carWreck.z+1.8;p.fuel=45;p.iframes=12
step();assert.equal(game.near,carWreck)
key('KeyE')
step(120) // 2.0s in: car must STILL not be finished because it now takes 4.2s!
assert(!carWreck.dead,'4.2s vehicle scavenge must still be in progress at 2.0s')
step(145) // ~4.4s total: now completed!
assert(carWreck.dead,'4.2s vehicle scavenge should complete after standing by it')
assert(carWreck.yardJunk&&!carWreck.m.visible,'stacked cars clear together after salvage')
assert(p.fuel>75,'siphoning a car should refuel tank')
assert((p.cargo.gas||0)<=1,'at most one Gas can can overflow into cargo from a car')
assert.equal(p.stash.gas||0,0,'scavenging far from the Junkyard never puts overflow gas into stash')
assert(game.cargoUsed()>=3)
assert(globalThis.activeFlows()>0,'scavenging with cargo room should animate parts flying into the mech')

// Even when fuel tank is nearly full AND cargo hold is 100% full, dropped gas cans still top off the tank first!
const savedMetal=p.cargo.metal
const gasInCargo=p.cargo.gas||0
p.cargo.metal=game.cargoMax();p.fuel=72
game.loot.push({x:p.x+.2,z:p.z+.2,value:1,type:'gas'})
step(3)
assert.equal(p.fuel,100,'dropped gas loot must pour straight into mech fuel tank even when cargo is full')
assert.equal(p.cargo.gas||0,gasInCargo,'dropped gas loot must fill the tank before touching cargo')
// When the tank is FULL and cargo has room, dropped gas cans are stored as Gas in the inventory.
p.cargo.metal=0;p.fuel=100
game.loot.push({x:p.x+.2,z:p.z+.2,value:1,type:'gas'})
step(3)
assert.equal(p.cargo.gas,gasInCargo+1,'gas loot picked up with a full tank goes into cargo as a Gas resource')
p.cargo.gas=gasInCargo||undefined
p.cargo.metal=savedMetal

// Dedicated gas-resource sandbox: scavenging tops up the tank first, overflow goes to inventory; tankers hold LOTS of Gas;
// F / refuel() pours stored Gas from inventory into the tank; the engine auto-refuels from stored Gas when dry.
{
	const gasMap={structures:[],destructibles:[],bases:[],blocks:[],scrap:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){},respawnScrap(){}}
	const gs=globalThis.test.simulation(gasMap,()=>{})
	gs.start(null);gs.debug.completeIntro();gs.enemies.length=0
	const gp=gs.p
	Object.assign(gp,{x:64,z:0,heading:Math.PI/2,fuel:70,iframes:1e9,dead:false,legs:0,equippedMods:[]});gp.cargo={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0};gp.stash={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0}
	gs.refresh()
	const carProp={x:61,z:0,r:1,scavenge:true,scavengeTime:.2,propKind:'car',yield:['gas','gas','gas','gas','metal'],m:{visible:true,position:{set(){}},rotation:{set(){}}}}
	gasMap.blocks.push(carProp);gasMap.destructibles.push(carProp);carProp.dIdx=0
	gp.x=63.2;gp.z=0;gs.tick(.02,{})
	assert.equal(gs.near,carProp,'near the gas-yielding car wreck')
	gs.setScavengeHold(true)
	for(let i=0;i<40&&!carProp.dead;i++)gs.tick(.02,{})
	assert(carProp.dead,'car scavenged')
	assert.equal(gp.fuel,100,'first Gas can tops the fuel tank up to max')
	assert.equal(gp.cargo.gas,3,'remaining 3 Gas cans overflow into cargo as a stored resource')
	assert.equal(gp.cargo.metal,1,'other parts still load into cargo')

	// Pour stored Gas into the tank (F key / refuel): consumes 1 Gas from cargo for +40 Fuel.
	gp.fuel=50
	assert(gs.refuel(),'refuel pours 1 stored Gas can into the tank')
	assert.equal(gp.fuel,90,'pouring 1 Gas adds 40 Fuel')
	assert.equal(gp.cargo.gas,2,'pouring Gas consumes 1 stored Gas')
	// Engine auto-pull: the tank automatically draws a stored inventory Gas can whenever it runs low (<40 Fuel).
	gp.x=64;gp.z=0;gp.cargo={metal:0,wood:0,wires:0,glass:0,battery:0,gas:2};gp.fuel=35;gp.heading=Math.PI/2;gp.legs=0;gp.cheats.infiniteFuel=false
	gs.tick(.02,{})
	assert.equal(gp.cargo.gas,1,'tank below 40 Fuel auto-pulls 1 stored Gas can from inventory')
	assert(gp.fuel>70&&gp.fuel<=75,'auto-pulled can adds +40 Fuel (minus tiny tick burn): got '+gp.fuel)
	// Driving on empty still auto-pours from stored inventory Gas as a fallback:
	gp.x=64;gp.z=0;gp.cargo.gas=2;gp.fuel=0
	gs.tick(.05,{dx:1,dz:0})
	assert.equal(gp.cargo.gas,1,'driving dry auto-pours 1 stored Gas into the tank')
	assert(gp.fuel>0,'auto-refuel from inventory Gas gets the mech moving again')
	// Halved fuel draw: driving 0.2s at base burns ~half of the old 0.29/m rate.
	{
		const dry=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],stepFlashes(){},destroyProp(){},respawnScrap(){}})
		dry.start(null);dry.debug.completeIntro();dry.enemies.length=0
		const dp=dry.p
		Object.assign(dp,{x:40,z:0,heading:Math.PI/2,fuel:100,equippedMods:[],iframes:1e9,dead:false,legs:0,chassis:0,cool:0,dash:0,carryX:0,carryZ:0});dp.hp=dp.max
		dry.refresh()
		dry.tick(.2,{dx:1,dz:0})
		const dist=dp.x-40,burn=100-dp.fuel
		assert(dist>0&&burn>0)
		assert(Math.abs((burn/dist)-.145)<.012,'base fuel draw is halved to 0.145 per metre: got '+(burn/dist).toFixed(4))
		// Sprint still burns 1.25x per metre at the halved base rate.
		Object.assign(dp,{x:40,z:0,heading:Math.PI/2,fuel:100,iframes:1e9,cool:0,dash:0,carryX:0,carryZ:0})
		dry.tick(.2,{dx:1,dz:0,sprint:true})
		const sDist=dp.x-40,sBurn=100-dp.fuel
		assert(Math.abs((sBurn/sDist)/(burn/dist)-1.25)<.03,'sprint drain stays 1.25x the halved base rate')
	}

	// Fuel tanker: 12 Gas cans + 2 Metal — "lots of fuel"! 2 cans top the tank off from 40 to 100, the other 10 overflow into inventory.
	gp.x=66;gp.z=0;gp.cargo={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0};gp.fuel=40;gp.cheats.infiniteFuel=false;gp.cheats.invincible=true
	const tankerProp={x:64.5,z:0,r:2,scavenge:true,scavengeTime:.2,propKind:'tank',fuelCans:12,m:{visible:true,position:{set(){}},rotation:{set(){}}}}
	gasMap.blocks.push(tankerProp);gasMap.destructibles.push(tankerProp);tankerProp.dIdx=1
	gp.x=66.4;gp.z=0;gp.iframes=1e9;gs.tick(.02,{})
	assert.equal(gs.near,tankerProp,'near the fuel tanker')
	gs.setScavengeHold(true)
	for(let i=0;i<40&&!tankerProp.dead;i++)gs.tick(.02,{})
	assert(tankerProp.dead,'fuel tanker scavenged')
	assert.equal(gp.fuel,100,'scavenging a tanker fills the fuel tank first')
	assert.equal(gp.cargo.gas,10,'tanker overflow Gas (10 cans) goes into inventory')
	assert.equal(gp.cargo.metal,2,'fuel tanker still yields metal')
	const mapTanker=game.map.destructibles.find(o=>o.fuelCans>=12)
	const mapOil=game.map.destructibles.find(o=>o.fuelCans===6)
	assert(mapTanker,'fuel tanker trailer models exist on the map and hold lots of Gas')
	assert(mapOil,'oil tank models on the map hold several Gas cans too')
	console.log('PASS  Gas/Fuel resource: tank-first fill, overflow stored in inventory, F pours cans, tankers hold lots of Gas')
}

// Scavenged wrecks/piles NEVER respawn: dead piles stay gone and the map exposes no respawn system.
const oldCarPos={x:carWreck.x,z:carWreck.z}
assert.equal(game.map.respawnScrap,undefined,'the island has no scrap respawn system anymore')
assert(!game.map.respawnPool,'no respawn pool is tracked')
p.cheats.invincible=true;p.iframes=1e9;p.fuel=100
for(let i=0;i<60;i++)game.tick(.2,{})
p.cheats.invincible=false
assert(carWreck.dead,'scavenged car wreck stays dead and never respawns')
assert.equal(carWreck.x,oldCarPos.x);assert.equal(carWreck.z,oldCarPos.z)
assert(game.map.respawnPool===undefined)

// Return to Junkyard -> carried cargo unloads with 3D flying resource flow into STORAGE container!
Object.assign(p,start,{hp:30})
step(2)
assert.equal(game.cargoUsed(),0)
assert(globalThis.activeFlows()>0,'unloading cargo at Junkyard should spawn 3D resources arcing into the storage container')
step(90)
assert.equal(globalThis.activeFlows(),0,'3D flying resource flow should finish landing inside the storage container')
console.log('PASS  Indestructible rocks/buildings, 4.2s/2.4s scavenge timers, no wreck respawn and 3D storage unload animation')

// 6. Dual-Arm Weapon Installation (ONLY at Junkyard!), Pinned Workbench Footer & Preserved Scroll Position!
p.x=start.x+20;p.z=start.z;step()
Object.assign(p.stash,{metal:900,wood:600,wires:720,glass:500,battery:520})
p.assembled.modules=[];p.equippedMods=[];game.refresh()
assert(!game.equipArm(1,0),'must NOT allow switching/mounting guns outside the Junkyard')
Object.assign(p,start);step()

key('KeyE');step();screen('garage')
// Verify Assemble/Equip button lives in pinned .benchFoot outside .rows, and clicking items preserves .rows scrollTop!
{
	const htmlNow=id('ui').innerHTML
	const footIdx=htmlNow.indexOf('<div class="benchFoot">')
	assert(footIdx>0&&htmlNow.indexOf('data-go="assemble-modules"')>footIdx,'Assemble/Equip button must be inside pinned .benchFoot outside .rows')
	const scrollList=id('ui').querySelectorAll('.rows,.panel').find(e=>e.kind==='rows')
	assert(scrollList,'workbench must expose scrollable .rows container')
	scrollList.scrollTop=185
	click('select11') // click Aux fuel drum at bottom of scrollable module list to preview!
	const afterPreview=id('ui').querySelectorAll('.rows,.panel').find(e=>e.kind==='rows')
	assert.equal(afterPreview.scrollTop,185,'clicking a module to preview must keep list scrollTop still instead of snapping to top')
	click('assemble-modules')
	assert.equal(id('ui').querySelectorAll('.rows,.panel').find(e=>e.kind==='rows').scrollTop,185,'assembling a module must preserve list scrollTop')
	assert.equal(p.maxFuel,160,'newly assembled Aux fuel drum auto-equips without needing any gas to build')
	click('mod-toggle');assert.equal(p.maxFuel,100,'mod-toggle can still unequip a module')
	click('mod-toggle');assert.equal(p.maxFuel,160,'mod-toggle equips it again')
	assert.equal(id('ui').querySelectorAll('.rows,.panel').find(e=>e.kind==='rows').scrollTop,185,'equipping a module must preserve list scrollTop')
}
// Assemble modules: each new module auto-equips (Timber & door armor +25 HP -> max 75)
game.debug.unlockBlueprints()
click('select7');click('assemble-modules');assert.equal(p.max,75,'Timber & door armor auto-equips when assembled (+25 HP)')
for(const idx of [0,1,2,3,4,9,10]){click('select'+idx);click('assemble-modules')}
for(const idx of [0,1,2,3,4,7,9,10]){assert(p.equippedMods.includes(modDefs[idx].key),'assembled module auto-equips: '+modDefs[idx].name)}
assert.equal(p.max,75,'Timber & door armor module raises max hull to 75')

click('select5')
assert(!id('ui').innerHTML.includes('data-go="assemble-modules"'),'cannot assemble optics without a gun')
assert(!game.assemble('modules',5))
// Dual-Arm Weapons Bay: mount Rivet gun (0) on Right Arm, then assemble & mount a 2nd Rivet gun (0) on Left Arm!
click('weapons')
click('arm1');click('select0');click('assemble-guns');click('equip-arm')
assert.deepEqual(p.arms,[-1,0],'Right Arm should mount Rivet gun while Left Arm stays Wrecking Fist')
assert.equal(p.gunCounts[0],1)
assert(game.assemble('modules',5)&&game.assemble('modules',6))
assert(p.equippedMods.includes('hammer'),'mixed gun and fist keeps hammer')
// Assemble 2nd identical Rivet gun and mount it onto Left Arm directly via equip-other-arm!
click('assemble-guns')
assert.equal(p.gunCounts[0],2,'should be able to assemble 2 copies of the exact same weapon')
assert(!game.assemble('guns',0),'must cap identical weapon copies at 2 (one per arm)')
click('equip-other-arm')
assert(!p.equippedMods.includes('hammer')&&p.assembled.modules.includes('hammer'))
assert.deepEqual(p.arms,[0,0],'Both arms must be able to install the exact same weapon ([0, 0])')
step()
assert(globalThis.activeRig().leftArm.isGun&&globalThis.activeRig().rightArm.isGun,'both Left and Right arms must render identical mounted guns')

// Verify mixed dual-arm loadout (Slug rifle Left + Rivet gun Right) also works cleanly
click('arm0');click('select2');click('assemble-guns');click('equip-arm')
assert.deepEqual(p.arms,[2,0],'Both arms should also mount mixed guns (Slug rifle Left, Rivet gun Right)')
// Flamethrower (4th weapon, index 3): assembled with Gas as a crafting material, unlimited ammo, mounts on an arm!
p.stash.gas=(p.stash.gas||0)+12
click('arm0');click('select3')
assert.equal(p.gunCounts[3]||0,0)
const gasBeforeFlame=p.stash.gas||0
click('assemble-guns')
assert.equal(p.gunCounts[3],1,'flamethrower blueprint assembled')
assert.equal(p.stash.gas,gasBeforeFlame-12,'flamethrower crafting consumes stored Gas as a material, not ammo')
click('equip-arm')
assert.deepEqual(p.arms,[3,0],'Flamethrower mounts on the Left Arm')
step()
assert(globalThis.activeRig().leftArm.isGun&&globalThis.activeRig().leftArm.gun.children.length>0,'flamethrower model renders on the arm')
// Switch back to dual identical Rivet guns [0, 0] to verify dual-identical combat volley too!
click('select0');click('equip-arm')
assert.deepEqual(p.arms,[0,0])

// Assemble all 4 legs & 3 chassis and verify all 12 frame combinations + 16-angle bounds!
click('legs')
for(const slot of ['legs','chassis']){
	if(slot==='chassis')click('chassis')
	const indices=slot==='legs'?[1,2,3]:[1,2]
	for(const n of indices){
		click('select'+n);click('assemble-'+slot)
		assert.equal(p[slot],n,'newly assembled '+slot+' auto-equips part '+n)
	}
}
p.crystals=18
click('infuse')
for(const idx of [0,1,2]){click('select'+idx);click('fuse')}
assert.equal(p.energy,true)
assert.equal(p.infusions.shield,1,'Flux shield infusion unlocks the shield module')
assert.equal(p.shieldMax,0,'shield module is not equipped yet')
// Shield module was unlocked by the crystal infusion: assemble & equip it in the Modules bench, giving 40 shield HP.
click('upgrades')
click('select'+shieldModIdx)
assert(id('ui').innerHTML.includes('data-go="assemble-modules"'),'unlocked shield module can be assembled')
click('assemble-modules');assert(p.assembled.modules.includes('shield'),'Flux shield emitter assembled')
assert.equal(p.shieldMax,40,'assembling the Flux shield emitter auto-equips it, giving 40 shield HP');assert.equal(p.shield,40)
// Hover legs: crystals + Infuser + Engineer (Engineer is rescued here) unlock the Anti-grav core, then assemble at the Legs bench.
p.crystals=10
click('infuse');click('select'+hoverInfIdx);click('fuse')
assert.equal(p.infusions.hover,1,'crystals + Infuser + Engineer unlock hover legs')
click('legs');click('select'+hoverLegIdx);click('assemble-legs')
assert.equal(p.legs,hoverLegIdx,'hover legs assembled and auto-equipped')
step()
assert.equal(globalThis.activeRig().base.legs.length,0,'hover legs render as an anti-grav skirt without walking legs')
assert.equal(globalThis.activeRig().base.stance,1.34,'hover legs float at hover stance')

click('chassis');click('select1')
for(const [width,height,limitX,limitY] of [[390,844,1,.44],[320,568,1,.44],[640,360,.53,1],[960,540,.5,1],[1280,720,.557,1]]){
	innerWidth=width;innerHeight=height
	for(let i=0;i<16;i++){
		game.previewYaw=i*Math.PI/8
		step()
		const rig=globalThis.activeRig(),pt=rig.root.position.clone()
		rig.root.traverse(m=>{
			if(!m.isMesh||m.material.map||m.material.side===1)return
			const vertices=m.geometry.attributes.position
			for(let j=0;j<vertices.count;j++){
				pt.fromBufferAttribute(vertices,j).applyMatrix4(m.matrixWorld).project(globalThis.bayCamera)
				const x=(pt.x+1)/2,y=(1-pt.y)/2
				if(!(x>0&&x<limitX&&y>0&&y<limitY))assert.fail('Cropped dual-gun model at '+[width,height,i,x,y])
			}
		})
	}
}
innerWidth=1280;innerHeight=720;game.previewYaw=0
key('KeyE');step();screen('play')

// Fire dual-wielded guns -> both Left Arm (0) and Right Arm (1) fire projectiles!
p.x=0;p.z=0;p.armTimers=[0,0];game.shots.length=0
const seenArms=new Set()
id('game').pointerdown(point)
for(let f=0;f<16;f++){
	step()
	for(const s of game.shots)if(s.friendly)seenArms.add(s.armSide)
}
globalEvents.pointerup(point)
assert(seenArms.has(0)&&seenArms.has(1),'both Left Arm and Right Arm guns should fire')
console.log('PASS  Junkyard-only dual-arm guns + flamethrower, dual-wield firing, Assemble -> Equip, crystal-unlocked shield module & hover legs, and 16-angle bounds')

// 7. Slower bipedal speed (0.74 vs Quadruped 1.2), 2x alien laser speed, and 1-crystal-only from elite aliens!
const sandbox=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[]})
const driver=sandbox.p
sandbox.start({p:structuredClone(p),loot:[],enemies:[]})
sandbox.debug.completeIntro()
driver.equippedMods=[]
function testWalkSpeed(legs){
	Object.assign(driver,{x:start.x,z:start.z,heading:Math.PI/2,fuel:100})
	sandbox.tick(.01)
	sandbox.fit('legs',legs);sandbox.fit('chassis',0)
	sandbox.tick(.02,{dx:1,dz:0})
	return driver.x-start.x
}
const bipedStep=testWalkSpeed(0),quadStep=testWalkSpeed(1),hoverStep=testWalkSpeed(4)
assert(Math.abs((quadStep/bipedStep)-(1.2/.74))<.01,'bipedal mode must walk slower (0.74 vs 1.20)')
assert(Math.abs((hoverStep/bipedStep)-(1.25/.74))<.02,'hover legs are 25% faster than the bipedal frame')

// Footstep sounds fire exactly on the rendered foot-plant cadence (view scale .78 x 2 x leg reach).
const stepEvents=[]
const cadence=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],stepFlashes(){},destroyProp(){}},(t,d)=>{if(t==='sfx'&&d.kind==='step')stepEvents.push({legs:d.arg,walk:cadence.p.walk})})
cadence.start(null)
cadence.debug.completeIntro()
const cp=cadence.p
for(const legs of [0,1,2,3]){
	Object.assign(cp,{x:40,z:0,heading:Math.PI/2,fuel:100,walk:0,legs,iframes:1e9,dash:0})
	stepEvents.length=0
	for(let i=0;i<900;i++)cadence.tick(1/75,{dx:1,dz:0})
	const want=[.78*2*1.06,.78*2*.58,.78*4*(4*.98+Math.PI*2*.44)/30,.78*2*.52][legs]
	assert(stepEvents.length>4,`legs ${legs} should emit footstep sounds while walking`)
	for(let i=1;i<stepEvents.length;i++){
		const gap=stepEvents[i].walk-stepEvents[i-1].walk
		assert(Math.abs(gap-want)<.08,`legs ${legs} footstep cadence ${gap.toFixed(3)}m != planted stride ${want.toFixed(3)}m`)
	}
}
// Hover legs glide silently — no footstep stomps.
Object.assign(cp,{x:40,z:0,heading:Math.PI/2,fuel:100,walk:0,legs:4,iframes:1e9,dash:0,carryX:0,carryZ:0})
stepEvents.length=0
for(let i=0;i<600;i++)cadence.tick(1/75,{dx:1,dz:0})
assert(cp.x-40>30,'hover legs should glide forward')
assert.equal(stepEvents.length,0,'hover legs do not emit footstep stomps')

// Low-level Hound (k=3, elite=false) drops ZERO crystals!
sandbox.loot.length=0
sandbox.enemies.push({x:driver.x,z:driver.z+2.5,k:3,tier:0,elite:false,baseId:-1,hp:5,max:66,speed:0,r:.52,damage:8,t:0,yaw:0,reload:9,flash:0,stun:9})
driver.armTimers=[0,0];driver.yaw=0
for(let j=0;j<6;j++)sandbox.tick(1/75,{fire:true,aim:0})
assert.equal(sandbox.enemies.length,0,'hound should be defeated')
assert.equal(sandbox.loot.length,0,'low-level aliens must NOT drop crystals')

// High-level Crusher (k=2, elite=true) ALSO drops ZERO crystals (crystals only come from veins and base cores)!
sandbox.enemies.push({x:driver.x,z:driver.z+3.2,k:2,tier:2,elite:true,baseId:-1,hp:5,max:321,speed:0,r:.838,damage:17,t:0,yaw:0,reload:9,flash:0,stun:9})
driver.armTimers=[0,0];driver.yaw=0
for(let j=0;j<6;j++)sandbox.tick(1/75,{fire:true,aim:0})
assert.equal(sandbox.enemies.length,0,'crusher should be defeated')
assert.equal(sandbox.loot.length,0,'aliens must NOT drop crystals')

// Ranged alien laser blasts fly 2x faster (13.08 m/s)!
sandbox.shots.length=0
sandbox.enemies.push({x:driver.x+5,z:driver.z+5,k:0,tier:1,elite:false,baseId:-1,hp:129,max:129,speed:2,r:.63,damage:10,t:0,yaw:0,reload:0,flash:0,stun:0})
driver.x=20;driver.z=20;sandbox.enemies[0].x=20;sandbox.enemies[0].z=26
sandbox.tick(.02)
const alienLaser=sandbox.shots.find(s=>!s.friendly)
assert(alienLaser&&Math.abs(Math.hypot(alienLaser.dx,alienLaser.dz)-13.08)<.05,'alien laser blasts must fly 2x faster (13.08 m/s)')

// Flamethrower combat: sprays piercing flame puffs in a cone, burns several aliens at once, uses ZERO fuel as ammo!
Object.assign(driver,{x:20,z:20,yaw:0,heading:0,arms:[3,3],energy:false,armTimers:[0,0],fuel:100,dead:false,iframes:1e9,dash:0,cool:0,carryX:0,carryZ:0,equippedMods:[],hp:driver.max})
driver.chassis=0;driver.legs=0
sandbox.refresh()
driver.arms=[3,3];driver.armTimers=[0,0];driver.yaw=0;driver.heading=0
sandbox.enemies.length=0;sandbox.shots.length=0;sandbox.loot.length=0
const mkFoe=(x,z)=>sandbox.enemies.push({x,z,k:3,tier:0,elite:false,baseId:-1,hp:60,max:60,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99})
// A moving target cannot steer a round after launch. Off-axis enemies do not lower the bore.
driver.arms=[0,0]
mkFoe(22,24)
sandbox.tick(.001,{fire:true,aim:0})
assert.equal(sandbox.shots[0].dy,0)
sandbox.shots.length=0
mkFoe(20,28)
driver.armTimers=[0,0]
sandbox.tick(.001,{fire:true,aim:0})
const tracer=sandbox.shots[0],flight=(28-tracer.z)/tracer.dz
assert(tracer.dy<0&&Math.abs(tracer.y+tracer.dy*flight-.66)<.01)
assert(Math.abs(tracer.x+tracer.dx*flight-20)<.01)
const slope=tracer.dy
sandbox.enemies[1].x+=5
sandbox.tick(.02,{})
assert.equal(tracer.dy,slope)
sandbox.enemies.length=0;sandbox.shots.length=0
// The nozzle can stick beyond a hound or thin cover at point blank.
mkFoe(20,21.36)
driver.armTimers=[0,0]
sandbox.tick(1/75,{fire:true,aim:0})
assert(sandbox.enemies[0].hp<60,'a hound under the barrels cannot duck every shot')
sandbox.enemies.length=0;sandbox.shots.length=0
const cover={x:20,z:21,rect:true,r:2,rz:.09}
sandbox.map.blocks.push(cover)
driver.armTimers=[0,0]
sandbox.tick(1/75,{fire:true,aim:0})
assert.equal(sandbox.shots.length,0,'a muzzle poking through thin cover cannot shoot through it')
sandbox.map.blocks.pop()
driver.arms=[3,3]
mkFoe(20,23.2);mkFoe(20.9,23.4)
driver.armTimers=[0,0]
sandbox.tick(1/75,{fire:true,aim:0})
assert(sandbox.shots.some(s=>s.flame),'flamethrower sprays flame shots (not bullets)')
const fan=sandbox.shots.map(s=>s.angle)
assert(Math.max(...fan)-Math.min(...fan)<.23,'flame cone stays under 13 degrees')
assert(sandbox.shots.every(s=>s.x<19.1&&s.z>21&&s.y>1),'puffs leave the left nozzle')
assert.equal(driver.fuel,100,'flamethrower does not consume mech fuel as ammo')
assert(globalThis.survivalDefs.guns[3].pellets>=3,'flamethrower fires a cone of flame puffs')
for(let i=0;i<170;i++)sandbox.tick(1/75,{fire:true,aim:0})
assert.equal(sandbox.enemies.length,0,'flame cone burns down multiple aliens at once')
assert.equal(driver.fuel,100,'unlimited flamethrower ammo: fuel stays untouched after sustained firing')
// Energy mode swaps in the violet Plasma flamer at the same weapon index.
sandbox.enemies.length=0;sandbox.shots.length=0;sandbox.loot.length=0
driver.energy=true;driver.armTimers=[0,0];driver.yaw=0;driver.heading=0
mkFoe(20,23)
sandbox.tick(1/75,{fire:true,aim:0})
assert(sandbox.shots.some(s=>s.flame&&s.energy),'energy mode fires the Plasma flamer')
console.log('PASS  Slower bipedal speed, hover glide, 1-crystal elite-only drops, 2x faster alien lasers and unlimited-ammo flamethrower')

// 7b. Boost modules/carry, punch & fuel modules, locked roles, survivor rescue, KO timer, radio dialogs.
sandbox.enemies.length=0;sandbox.shots.length=0
const bp=sandbox.p
Object.assign(bp,{x:40,z:0,heading:Math.PI/2,fuel:100,cool:0,dash:0,carryX:0,carryZ:0,equippedMods:[],iframes:1e9,dead:false})
bp.hp=bp.max
sandbox.boost(1,0)
assert(!(bp.dash>0)&&!(bp.cool>0),'boost is locked without the Boost thrusters module')
bp.equippedMods=['boost']
bp.yaw=Math.PI/2;bp.heading=0
sandbox.boost(0,1)
assert.equal(bp.dir,bp.yaw,'thrust follows the upper chassis even while strafing')
assert(bp.carryX>10&&Math.abs(bp.carryZ)<.001)
const baseDash=bp.dash
assert(Math.abs(baseDash-.203)<.015,'base boost duration ~0.2s')
bp.cool=0;bp.dash=0;bp.carryX=0;bp.carryZ=0;bp.equippedMods=['boost','burner']
sandbox.boost(1,0)
assert(Math.abs(bp.dash-baseDash*1.5)<.01,'Afterburner chamber extends boost duration by 50%')
bp.cool=0;bp.dash=.04;bp.carryX=9;bp.carryZ=0;bp.x=40;bp.z=0;bp.equippedMods=['boost']
sandbox.tick(.06,{})
const carry=Math.hypot(bp.carryX,bp.carryZ)
assert(carry>0&&carry<9,'boost momentum lerps down after dash ends')
const glideFrom=bp.x
sandbox.tick(.1,{})
assert(bp.x>glideFrom,'mech keeps gliding briefly after boost finishes')
sandbox.tick(.8,{})
assert(Math.hypot(bp.carryX,bp.carryZ)<.05,'residual boost speed decays back to normal')
// Fuel economizer cuts driving burn by 30%
const fuelSim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],stepFlashes(){},destroyProp(){},respawnScrap(){}})
fuelSim.start(null);fuelSim.debug.completeIntro();fuelSim.enemies.length=0
const fp=fuelSim.p
Object.assign(fp,{x:40,z:0,heading:Math.PI/2,fuel:100,equippedMods:[],iframes:1e9,dead:false});fp.hp=fp.max
fuelSim.tick(.1,{dx:1,dz:0});const burnPlain=100-fp.fuel,xPlain=fp.x-40
Object.assign(fp,{x:40,z:0,heading:Math.PI/2,fuel:100,equippedMods:['economizer'],iframes:1e9})
fuelSim.tick(.1,{dx:1,dz:0});const burnEco=100-fp.fuel,xEco=fp.x-40
assert(burnPlain>0&&xPlain>0&&Math.abs((burnEco/xEco)/(burnPlain/xPlain)-.7)<.03,'Fuel economizer cuts driving fuel burn by 30%')
// Sprint: Shift/sprint stage moves ~1.45x faster and burns 1.25x more fuel per metre.
Object.assign(fp,{x:40,z:0,heading:Math.PI/2,fuel:100,equippedMods:[],iframes:1e9,dead:false,cool:0,dash:0,carryX:0,carryZ:0});fp.hp=fp.max
fuelSim.tick(.2,{dx:1,dz:0});const walkDist=fp.x-40,walkFuel=100-fp.fuel
Object.assign(fp,{x:40,z:0,heading:Math.PI/2,fuel:100,iframes:1e9,cool:0,dash:0,carryX:0,carryZ:0})
fuelSim.tick(.2,{dx:1,dz:0,sprint:true});const sprintDist=fp.x-40,sprintFuel=100-fp.fuel
assert(Math.abs(sprintDist/walkDist-1.45)<.03,'sprinting moves ~1.45x faster')
assert(Math.abs((sprintFuel/sprintDist)/(walkFuel/walkDist)-1.25)<.03,'sprinting drains fuel 1.25x faster per metre')
// The speed slider scales travel only, including sprint and boost.
{
	const sim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],stepFlashes(){}})
	sim.start(null);sim.debug.completeIntro();sim.enemies.length=0
	const q=sim.p
	assert.equal(q.cheats.mechSpeed,1,'new games start at normal mech speed')
	const legacy=structuredClone(q)
	delete legacy.cheats.mechSpeed
	sim.start({p:legacy,loot:[],enemies:[]})
	assert.equal(q.cheats.mechSpeed,1,'older games without a speed setting default to 1x')
	sim.start({p:{...legacy,cheats:{...legacy.cheats,mechSpeed:3.5}},loot:[],enemies:[]})
	assert.equal(q.cheats.mechSpeed,3.5,'explicit speed survives a reload')
	function distanceAt(multiplier,sprint=false,foot=false,boost=false){
		Object.assign(q,{x:40,z:0,heading:Math.PI/2,onFoot:foot,dir:Math.PI/2,dash:boost?.5:0,carryX:0,carryZ:0,fuel:100})
		sim.debug.setMechSpeed(multiplier)
		sim.tick(.05,{dx:1,dz:0,sprint})
		return q.x-40
	}
	for(const args of [[],[true],[false,false,true]]){
		const normal=distanceAt(1,...args)
		assert(normal>0)
		for(const factor of [2.5,10])assert(Math.abs(distanceAt(factor,...args)/normal-factor)<.001)
	}
	assert.equal(distanceAt(1,false,true),distanceAt(10,false,true))
	assert.equal(distanceAt(0),distanceAt(1))
	assert.equal(distanceAt(20),distanceAt(10))
	sim.map.blocks.push({x:42,z:0,r:.25})
	sim.tick(1/75,{}) // Refresh nearby collision candidates after inserting the obstacle.
	distanceAt(10,false,false,true)
	assert(q.x<42,'fast boosts cannot pass through a narrow obstacle')
	console.log('PASS  Debug mech speed slider, saved setting, sprint, boost, collision and on-foot speed')
}
// Wrecking a mech: mech is lost, cargo drops at the wreck, ~half of the resources invested in the base mech and its
// upgrades plus half the infusion crystals drop at the wreck as recoverable loot; respawn is a fresh base mech
// at the Junkyard with NO upgrades. Junkyard storage (stash) and unspent crystals are safe.
{
	const wreckMap={structures:[],scrap:[],destructibles:[],blocks:[],bases:[],stepFlashes(){},destroyProp(){},respawnScrap(){}}
	const deathSim=globalThis.test.simulation(wreckMap,()=>{})
	deathSim.start(null);deathSim.debug.completeIntro();deathSim.enemies.length=0;deathSim.loot.length=0
	const dp=deathSim.p
	const wreckX=120,wreckZ=-80
	Object.assign(dp,{x:wreckX,z:wreckZ,heading:0,yaw:0,hp:5,max:50,iframes:0,dash:0,dead:false,fuel:70})
	dp.cargo={metal:9,wood:3,wires:0,glass:0,battery:0,gas:2}
	dp.stash={metal:20,wood:4,wires:1,glass:0,battery:0,gas:0}
	dp.crystals=5
	dp.arms=[0,-1]
	dp.gunCounts=[1,0,0,0]
	dp.assembled={legs:[0,1],chassis:[0,1],modules:['boost','plating']}
	dp.equippedMods=['boost','plating']
	dp.infusions={weapon:1,drive:0,shield:0,hover:0};dp.energy=true
	deathSim.refresh()
	dp.hp=5;dp.iframes=0;dp.dash=0
	// Lethal enemy laser
	deathSim.shots.push({x:dp.x,z:dp.z,dx:0,dz:0,life:1,damage:100,friendly:false,age:0,color:0xff0000})
	deathSim.tick(.016,{})
	assert.equal(dp.dead,true,'mech HP reaching 0 destroys the mech')
	assert.equal(dp.hp,0)
	// Calculate the expected haul: cargo (metal 9, wood 3, gas 2) + ceil(half) of invested costs:
	// Combined recipe totals are 42 metal, 16 wood, 14 wires, 8 glass and 7 batteries.
	const nearWreck=l=>Math.hypot(l.x-wreckX,l.z-wreckZ)<9
	const dropSum=type=>deathSim.loot.filter(l=>l.type===type&&nearWreck(l)).reduce((n,l)=>n+l.value,0)
	assert.equal(dropSum('metal'),9+47,'cargo + half base/upgrade Metal drops at the wreck')
	assert.equal(dropSum('wood'),3+18,'cargo + half base/upgrade Wood drops at the wreck')
	assert.equal(dropSum('wires'),15,'half of invested Wires drops at the wreck')
	assert.equal(dropSum('glass'),7,'half of invested Glass drops at the wreck')
	assert.equal(dropSum('battery'),8,'half of invested Battery drops at the wreck')
	assert.equal(dropSum('gas'),2,'carried Gas cans spill as recoverable loot')
	assert.equal(dropSum('crystal'),3,'half the crystals spent on infusions (6→3) drop as crystal loot')
	assert(deathSim.loot.every(nearWreck),'all wreck drops scatter around the wreck site, not at the Junkyard')
	assert.equal(deathSim.loot.length,56+21+15+7+8+2+1,'only cargo + about half the build/upgrade investment drops, never a full refund')
	const lootAfterDeath=deathSim.loot.length
	// Rebuild: fresh base mech at the Junkyard, no upgrades, no weapons, no infusions, empty cargo
	deathSim.respawn()
	assert.equal(dp.dead,false)
	assert(Math.hypot(dp.x-homePos.x,dp.z-homePos.z)<.01,'respawn returns to the Junkyard pad')
	assert.equal(dp.hp,50,'new base mech has 50 HP');assert.equal(dp.max,50)
	assert.equal(dp.fuel,100,'new base mech comes with a full 100 Fuel tank');assert.equal(dp.maxFuel,100)
	assert.deepEqual(dp.arms,[-1,-1],'new base mech has only Wrecking Fists (no weapons)')
	assert.deepEqual(dp.gunCounts,[0,0,0,0],'assembled guns are lost with the mech')
	assert.deepEqual(dp.assembled,{legs:[0],chassis:[0],modules:[]},'assembled upgrades/blueprints are lost: fresh base mech')
	assert.deepEqual(dp.equippedMods,[],'no modules equipped on the new base mech')
	assert.equal(dp.legs,0);assert.equal(dp.chassis,0)
	assert.deepEqual(dp.infusions,{weapon:0,drive:0,shield:0,hover:0},'infusions are lost with the mech')
	assert.equal(dp.energy,false);assert.equal(dp.shieldMax,0);assert.equal(dp.shield,0)
	for(const k of ['metal','wood','wires','glass','battery','gas'])assert.equal(dp.cargo[k],0,'wreck rebuild leaves an empty cargo hold: '+k)
	assert.equal(dp.stash.metal,20,'Junkyard storage is safe')
	assert.equal(dp.stash.wood,4);assert.equal(dp.stash.wires,1)
	assert.equal(dp.crystals,5,'unspent crystals are safe')
	assert.equal(deathSim.loot.length,lootAfterDeath,'dropped wreck loot stays on the ground after respawn')
	// The player can drive back to the wreck and recover what fits: crystals + cargo-load of resources.
	Object.assign(dp,{x:wreckX,z:wreckZ,iframes:1e9,dead:false})
	for(let i=0;i<240;i++)deathSim.tick(.02,{})
	assert.equal(dp.crystals,8,'recovered crystal loot adds to crystals (5 + 3)')
	assert.equal(deathSim.cargoUsed(),deathSim.cargoMax(),'driving back to the wreck recovers resources up to cargo capacity')
	assert.equal(deathSim.loot.length,lootAfterDeath-1-deathSim.cargoMax(),'remaining wreck resources stay on the ground for a second trip')
}

// Rescue chain with three rooftop survivors
const sites=[
	{key:'weapons',x:start.x+20,z:start.z,r:2.2,roofX:start.x+20,roofZ:start.z,roofY:4,rescue:true,place:'Roof A'},
	{key:'engineer',x:start.x+34,z:start.z,r:2.2,roofX:start.x+34,roofZ:start.z,roofY:4,rescue:true,place:'Roof B'},
	{key:'scientist',x:start.x+48,z:start.z,r:2.2,roofX:start.x+48,roofZ:start.z,roofY:4,rescue:true,place:'Roof C'}
]
const resEvents=[]
const resSim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:sites,stepFlashes(){},destroyProp(){},respawnScrap(){}},(t,d)=>{if(t==='dialog')resEvents.push(d)})
const rp=resSim.p
resSim.start(null)
resSim.debug.completeIntro()
assert.equal(rp.rescued.length,0,'roles start locked')
assert.equal(resSim.npcs.length,3,'three survivors stranded on roofs')
for(const n of resSim.npcs)assert.equal(n.state,'stranded')
assert(resSim.enemies.filter(e=>e.site).length>=12,'aliens guard the survivors')
Object.assign(rp.stash,{metal:200,wood:120,wires:140,glass:90,battery:100})
Object.assign(rp,{x:start.x,z:start.z,fuel:100,iframes:1e9,dead:false,crystals:30});rp.hp=rp.max
resSim.tick(.02,{})
assert(!resSim.assemble('guns',0),'weapon crafting locked before rescuing the Weapons Specialist')
assert(!resSim.assemble('legs',1),'alternate legs locked before rescuing the Engineer')
assert(!resSim.assemble('chassis',1),'alternate chassis locked before rescuing the Engineer')
assert(!resSim.infuse(0),'infusing locked before rescuing the Scientist')
for(const site of sites){
	// With guards alive, E only shouts from the roof
	Object.assign(rp,{x:site.x+site.r+1.6,z:site.z,iframes:1e9,dead:false});rp.hp=rp.max
	resSim.tick(.03,{})
	const npc=resSim.npcs.find(n=>n.key===site.key)
	assert(resSim.near===site,'standing by the guarded building targets the rescue site')
	assert(resSim.guardCount(site.key)>0,'guards are still alive around '+site.key)
	resSim.interact()
	assert.equal(npc.state,'stranded','cannot rescue while guards are alive')
	for(const e of resSim.enemies)if(e.site===site.key)e.dead=true
	resSim.tick(.03,{})
	resSim.interact()
	assert.equal(npc.state,'follow','rescue starts escort')
	assert(resSim.near!==site,'rescue site clears once following')
	// Knock out the follower with an alien hit; timer must recover and allow repeat knockouts
	Object.assign(rp,{x:npc.x-6.5,z:npc.z,iframes:1e9,dead:false})
	const foe={x:npc.x+.1,z:npc.z,k:3,tier:0,elite:false,baseId:-1,hp:99999,max:99999,speed:0,r:.52,damage:40,t:0,yaw:0,reload:0,flash:0,stun:0}
	resSim.enemies.push(foe)
	for(let i=0;i<120&&npc.state==='follow';i++)resSim.tick(.03,{})
	assert.equal(npc.state,'down','followers can be knocked out, not killed')
	assert(npc.downTimer>0,'knockout starts a recovery countdown')
	for(let i=resSim.enemies.length-1;i>=0;i--)if(resSim.enemies[i]===foe)resSim.enemies.splice(i,1)
	for(let i=0;i<320&&npc.state==='down';i++)resSim.tick(.03,{})
	assert.equal(npc.state,'follow','knocked-out follower gets back up and keeps going')
	assert.equal(npc.hp,npc.maxHp)
	// KO again indefinitely: still no death
	const foe2={...foe,x:npc.x+.1,z:npc.z,stun:0,bite:0}
	resSim.enemies.push(foe2)
	for(let i=0;i<120&&npc.state==='follow';i++)resSim.tick(.03,{})
	assert.equal(npc.state,'down','followers can be knocked out repeatedly')
	for(let i=resSim.enemies.length-1;i>=0;i--)if(resSim.enemies[i]===foe2)resSim.enemies.splice(i,1)
	for(let i=0;i<320&&npc.state==='down';i++)resSim.tick(.03,{})
	assert.equal(npc.state,'follow')
	// Escort home saves the survivor and unlocks their workshop discipline
	Object.assign(rp,{x:start.x,z:start.z,iframes:1e9,dead:false});rp.hp=rp.max
	Object.assign(npc,{x:start.x+1,z:start.z,state:'follow',downTimer:0,hp:npc.maxHp})
	resSim.tick(.03,{})
	assert.equal(npc.state,'saved','reaching the Junkyard saves the survivor')
	assert(rp.rescued.includes(site.key))
	assert(Math.abs(npc.x-homePos.x)<15&&Math.abs(npc.z-homePos.z)<15,'saved survivor '+site.key+' stays standing inside the Junkyard')
}
// Saved survivors remain in the Junkyard at separate spots around the pad (they no longer vanish).
for(const n of resSim.npcs){
	assert.equal(n.state,'saved')
	const sx=n.x,sz=n.z
	resSim.tick(.05,{})
	assert.equal(n.x,sx,'saved survivor stays put in the Junkyard')
	assert.equal(n.z,sz)
}
assert.equal(new Set(resSim.npcs.map(n=>`${n.x.toFixed(1)},${n.z.toFixed(1)}`)).size,3,'three saved survivors stand at separate Junkyard spots')
assert(resEvents.some(d=>d.tone==='radio'||d.speaker==='RADIO'||/RADIO|Distress|radio/i.test(d.speaker||''))||resEvents.length>0,'rescue dialog lines are emitted')
rp.x=start.x;rp.z=start.z;resSim.debug.unlockBlueprints();resSim.tick(.03,{})
assert(resSim.assemble('guns',0),'Weapons Specialist unlocks weapon crafting')
assert(resSim.assemble('legs',1),'Engineer unlocks alternate legs')
assert(resSim.assemble('chassis',1),'Engineer unlocks alternate chassis')
assert(resSim.infuse(0),'Scientist unlocks infusing')
// Hover legs need crystals + Infuser + Engineer NPC. Removing the Engineer locks the infusion and the frame.
rp.crystals=30;rp.infusions.hover=0
rp.rescued=rp.rescued.filter(k=>k!=='engineer');rp.x=start.x;rp.z=start.z;resSim.tick(.03,{})
assert(!resSim.infuse(hoverInfIdx),'hover infusion locked while the Engineer is not rescued')
assert(!resSim.assemble('legs',hoverLegIdx),'hover legs cannot be built without the Engineer')
rp.rescued.push('engineer')
assert(resSim.infuse(hoverInfIdx),'crystals + Infuser + Engineer unlock hover legs')
assert.equal(rp.crystals,20,'Anti-grav core infusion spends 10 crystals')
assert(resSim.assemble('legs',hoverLegIdx),'hover legs assemble once the Anti-grav core is infused')
assert.equal(rp.legs,hoverLegIdx,'newly assembled hover legs auto-equip at the Legs bench')
assert(!resSim.fit('legs',hoverLegIdx),'already-equipped hover legs do not need a second equip click')
// Radio first-equip alert dialog
const radioNpc=resSim.npcs[0];radioNpc.state='stranded'
rp.radioSeen=false;rp.equippedMods=['radio'];rp.rescued=rp.rescued.filter(k=>k!=='weapons')
const beforeEv=resEvents.length
resSim.tick(.03,{})
assert(resEvents.length>beforeEv&&/Survivor beacons|DISTRESS|trapped|Follow the arrow/i.test(resEvents.slice(beforeEv).map(e=>e.text||'').join(' ')),'radio alerts about survivors in danger')

// Debug menu cheats & unlock toggles
rp.rescued=[];rp.cheats={invincible:false,infiniteFuel:false}
resSim.debug.unlockAll();assert.equal(rp.rescued.length,3,'debug unlockAll unlocks all three roles')
resSim.debug.lockAll();assert.equal(rp.rescued.length,0,'debug lockAll locks roles again')
resSim.debug.toggleInvincible();assert.equal(rp.cheats.invincible,true)
resSim.debug.toggleInfiniteFuel();rp.fuel=10;resSim.enemies.length=0;resSim.tick(.03,{});assert.equal(rp.fuel,rp.maxFuel,'infinite fuel cheat refills fuel')
const stashBefore=rp.stash.metal;resSim.debug.addSupplies();assert.equal(rp.stash.metal,stashBefore+50,'debug supply cheat adds materials')
resSim.debug.unlockAllModules()
assert.equal(rp.assembled.modules.length,modDefs.length)
assert(!rp.equippedMods.includes('shield')&&!rp.equippedMods.includes('sight'))
rp.rescued.push('scientist');rp.infusions.shield=1
resSim.debug.unlockAllModules()
assert.equal(rp.shieldMax,40,'all-modules cheat equips the Flux shield emitter (40 shield HP)')
rp.cheats={invincible:false,infiniteFuel:false}

// Shield module mechanics: 40 HP pool absorbs damage first, regenerates after 4s quiet, and a broken shield (0 HP)
// goes offline for a 10s cooldown before restarting at full HP.
rp.equippedMods=['shield'];resSim.refresh()
rp.x=start.x+80;rp.z=start.z+80;resSim.enemies.length=0;resSim.shots.length=0
Object.assign(rp,{hp:100,max:100,iframes:0,dash:0,dead:false,legs:0,chassis:0,shield:40,shieldDelay:0,shieldBreak:0})
const hitByShot=dmg=>{rp.iframes=0;rp.dash=0;resSim.shots.push({x:rp.x,z:rp.z,dx:0,dz:0,life:1,damage:dmg,friendly:false,age:0,color:0xff0000});resSim.tick(.016,{})}
hitByShot(12)
assert.equal(rp.shield,28,'shield HP absorbs damage first')
assert.equal(rp.hp,100,'hull takes no damage while shield HP holds')
for(let i=0;i<105;i++)resSim.tick(.04,{}) // 4.2s quiet → shield regenerates
assert(rp.shield>28&&rp.shield<40,'shield HP slowly recharges after 4s without damage')
rp.iframes=0;rp.shield=5;rp.hp=100
hitByShot(8)
assert.equal(rp.shield,0,'shield HP is depleted by the hit')
assert.equal(rp.hp,97,'damage beyond remaining shield HP spills into the hull')
assert(Math.abs(rp.shieldBreak-10)<.2,'broken shield goes on a 10s cooldown before restarting')
for(let i=0;i<100;i++)resSim.tick(.04,{}) // 4s: still down
assert.equal(rp.shield,0,'shield stays offline during its restart cooldown')
assert(rp.shieldBreak>5,'restart cooldown is still counting down')
for(let i=0;i<160;i++)resSim.tick(.04,{}) // +6.4s: restarts at full HP
assert.equal(rp.shield,40,'shield restarts at full HP once the cooldown ends')
assert.equal(rp.shieldBreak,0)

// Saved survivors stay visible, standing around the Junkyard (live render check).
game.debug.unlockAll();step();step()
for(const key of ['weapons','engineer','scientist']){
	const m=globalThis.viewDebug.npcModels.get(key)
	assert(m&&m.root.visible===true,'rescued survivor '+key+' remains visible standing in the Junkyard')
	assert(Math.hypot(m.root.position.x-homePos.x,m.root.position.z-homePos.z)<7,'saved '+key+' stands near the Junkyard pad')
}

// 7c. Auto sliding gate: opens for the mech, closes behind, collider blocks when shut
const gc=game.map.gate.collider
Object.assign(p,{dead:false,iframes:1e9,x:gc.x+1.4,z:gc.z,fuel:100});p.hp=p.max
step(32)
assert(game.map.gate.open>.5,'Junkyard gate slides open automatically for the approaching mech')
assert.equal(game.map.gate.collider.dead,true,'open gate collider lets the mech pass')
Object.assign(p,{x:start.x,z:start.z})
step(110)
assert(game.map.gate.open<.1,'Junkyard gate closes automatically once the mech leaves')
assert.equal(game.map.gate.collider.dead,false,'closed gate collision seals the only entrance')
console.log('PASS  Boost duration/carry, fuel economizer, role gating, rooftop rescue chain (survivors stay in the Junkyard), hover legs gating, shield HP/cooldown restart, KO timers, radio alerts and auto Junkyard gate')

// 7d. Streetlamps are NOT scavengeable; faulty ones flicker randomly. No always-on mech point light; Twin headlights is a module.
{
	const lamps=game.map.destructibles.filter(o=>o.propKind==='lamp')
	assert(lamps.length>=8,'streetlamps exist on the map')
	assert(!game.map.scrap.some(o=>o.propKind==='lamp'),'streetlamps are never in the scavengeable scrap list')
	for(const l of lamps)assert(!l.scavenge&&!l.scavengeLabel,'streetlamp at '+l.x+','+l.z+' cannot be scavenged')
	assert(lamps.some(l=>l.flicker)&&lamps.some(l=>!l.flicker),'random chance: some streetlamps flicker, others stay steady')
	const flickLamp=lamps.find(l=>l.flicker)
	assert(flickLamp.m.userData.lamp,'streetlamp exposes its own bulb & glow materials for flicker')
	let minL=Infinity,maxL=-Infinity
	for(let tt=0;tt<12;tt+=.2){
		game.map.update({x:flickLamp.x,z:flickLamp.z,onFoot:false},tt,320,false,.016,game.npcs,game.peers)
		const lv=flickLamp.m.userData.lamp.bulb.material.color.r
		minL=Math.min(minL,lv);maxL=Math.max(maxL,lv)
	}
	assert(maxL-minL>.2,'flickering streetlamp brightness visibly stutters over time')
	const steadyLamp=lamps.find(l=>!l.flicker)
	game.map.update({x:steadyLamp.x,z:steadyLamp.z,onFoot:false},3.3,320,false,.016,game.npcs,game.peers)
	assert.equal(steadyLamp.m.userData.lamp.bulb.material.color.r,1,'steady streetlamps keep full brightness')
	const nearLamp=lamps.find(l=>Math.abs(l.x-30)<.01)||lamps[0]
	Object.assign(p,{x:nearLamp.x+1.2,z:nearLamp.z+1.2,iframes:1e9,dead:false});p.hp=p.max
	step(2)
	assert(game.near!==nearLamp,'standing by a streetlamp never offers a scavenge prompt')
	Object.assign(p,{x:start.x,z:start.z});step(2)
	// Headlights: removed the old always-on mech point light; the Twin headlights module turns on twin beams at night.
	assert(globalThis.viewDebug.headlightBeams.length===2,'twin headlight beams exist')
	assert(!globalThis.viewDebug.scene.children.some(o=>o.isPointLight&&o.intensity>.1&&Math.hypot(o.position.x-p.x,o.position.z-p.z)<6),'no default point light is attached to / follows the mech')
	p.elapsed=650 // deep night (10m day / 5m night cycle)
	step()
	assert(!p.equippedMods.includes('headlights'),'headlights module is not equipped yet')
	assert(globalThis.viewDebug.headlightBeams.every(s=>!s.visible&&s.intensity===0),'no headlight beams without the Twin headlights module')
	p.assembled.modules.push('headlights');p.equippedMods.push('headlights');game.refresh()
	step()
	const beams=globalThis.viewDebug.headlightBeams
	assert(beams.every(s=>s.visible&&s.intensity>10),'equipped Twin headlights cast twin beams at night')
	assert(Math.hypot(beams[0].position.x-p.x,beams[0].position.z-p.z)<3,'headlight beams are mounted at the front of the mech')
	const rig=globalThis.activeRig()
	const lampLenses=rig.body.children.filter(c=>c.isMesh&&c.material?.isMeshBasicMaterial&&c.material.color.getHex?.()===0xfff0c0)
	assert(lampLenses.length>=2,'Twin headlights module bolts two glowing lamp lenses onto the cab')
	p.elapsed=10 // daytime
	step()
	assert(beams.every(s=>!s.visible&&s.intensity===0),'headlight beams switch off during the day')
}
console.log('PASS  Streetlamps not scavengeable + random flicker, mech point light removed, Twin headlights module beams at night')

// 7e. Since aliens no longer drop crystals, no alien renders in the crystal-drop infused pool.
{
	const vd=globalThis.viewDebug
	Object.assign(p,{x:0,z:0,iframes:1e9,dead:false,hp:p.max,elapsed:20});p.cheats.invincible=true
	const savedEnemies=game.enemies.splice(0)
	const mkAlien=(eid,x,k,tier,elite,hp)=>({eid,x,z:2,k,tier,elite,baseId:-1,hp,max:hp,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99})
	game.enemies.push(
		mkAlien(101,2.4,3,0,false,66),
		mkAlien(102,3.6,1,2,false,93),
		mkAlien(103,4.8,2,1,true,321),
		mkAlien(104,6.0,0,2,true,129)
	)
	vd.enemies.forEach(b=>b.length=0);vd.infusedEnemies.forEach(b=>b.length=0)
	step()
	assert.equal(vd.infusedEnemies.reduce((n,b)=>n+b.length,0),0,'no aliens carry crystal drop infusions')
	assert.equal(vd.enemies[3].length+vd.enemies[1].length+vd.enemies[2].length+vd.enemies[0].length,4,'all 4 aliens render cleanly')
	game.enemies.length=0;game.enemies.push(...savedEnemies);p.cheats.invincible=false;step()
}
console.log('PASS  Aliens no longer drop crystals or show crystal-drop infusions')

// 7f. Starter-zone alien restriction, gate lamp, on-foot world, repair economy, crystal modules & map marker rules.
{
	// --- Starter zone around the Junkyard has no ranged aliens (Wardens k=0 / Harriers k=1) ---
	const rangedInStarter=game.enemies.filter(e=>!e.site&&(e.k===0||e.k===1)&&Math.hypot(e.x-homePos.x,e.z-homePos.z)<140)
	assert.equal(rangedInStarter.length,0,'no shooting aliens (Wardens/Harriers) exist inside the starter zone around the Junkyard')
	assert(game.enemies.some(e=>e.k===0||e.k===1),'shooting aliens still exist elsewhere on the island')
	assert(game.enemies.some(e=>e.k>=2&&Math.hypot(e.x-homePos.x,e.z-homePos.z)<140),'starter zone still has melee aliens')
	// --- No streetlamp blocks the Junkyard gate ---
	const gateLamps=game.map.destructibles.filter(o=>o.propKind==='lamp'&&Math.hypot(o.x-game.map.gate.collider.x,o.z-game.map.gate.collider.z)<4.5)
	assert.equal(gateLamps.length,0,'no streetlamp blocks the Junkyard gate')

	const flatMap=()=>({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){},respawnScrap(){}})
	// --- Exit / enter, on-foot pistol, shared inventory scavenging, damage on foot ---
	const fMap=flatMap()
	const fsim=globalThis.test.simulation(fMap,()=>{})
	fsim.start(null);fsim.debug.completeIntro();fsim.enemies.length=0;fsim.loot.length=0
	const fp=fsim.p
	Object.assign(fp,{x:homePos.x+60,z:homePos.z+45,heading:0,yaw:0,fuel:80,equippedMods:[],arms:[-1,-1],iframes:1e9,dead:false});fp.hp=fp.max
	assert.equal(fp.hasMech,true,'a deployed mech exists')
	const exitAt={x:fp.x,z:fp.z}
	assert(fsim.exitMech(),'player can exit the mech anywhere')
	assert.equal(fp.onFoot,true);assert.equal(fp.hasMech,true);assert.equal(fp.r,.34)
	assert.equal(fp.mechX,exitAt.x);assert.equal(fp.mechZ,exitAt.z)
	assert(Math.hypot(fp.x-exitAt.x,fp.z-exitAt.z)<2.3,'survivor steps out beside the mech')
	fsim.tick(.6,{dx:1,dz:0})
	assert(Math.hypot(fp.x-exitAt.x,fp.z-exitAt.z)>1.2,'survivor walks around on foot')
	assert.equal(fp.mechX,exitAt.x);assert.equal(fp.mechZ,exitAt.z,'without a Command uplink the mech stays parked where the player exited')
	// Pistol: unlimited ammo, damages aliens.
	const foe={eid:9001,x:fp.x+3,z:fp.z,k:3,tier:0,elite:false,baseId:-1,hp:80,max:80,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99}
	fsim.enemies.push(foe)
	const fuelOnFoot=fp.fuel
	let sawPistolShot=false
	for(let i=0;i<70;i++){
		fsim.tick(.03,{fire:true,aim:Math.PI/2})
		if(fsim.shots.some(s=>s.footShot&&s.friendly))sawPistolShot=true
	}
	assert(sawPistolShot,'on-foot player fires pistol shots with the unlimited-ammo pistol')
	assert(foe.hp<80,'pistol shots damage aliens while on foot: hp='+foe.hp)
	assert.equal(fp.fuel,fuelOnFoot,'pistol uses no fuel or ammo resources')
	// Hostile shots hurt the survivor, not the parked mech.
	const mechHp=fp.hp,survivorHp=fp.playerHp
	fp.playerIframes=0
	fsim.shots.push({x:fp.x,z:fp.z,dx:0,dz:0,life:1,damage:12,friendly:false,age:0,color:0xff0000})
	fsim.tick(.016,{})
	assert.equal(fp.playerHp,survivorHp-12,'hostile fire hurts the on-foot survivor')
	assert.equal(fp.hp,mechHp,'parked mech hull is untouched while the player is on foot')
	// On-foot scavenging goes into the shared inventory.
	fsim.enemies.length=0
	const scrapProp={x:fp.x,z:fp.z+1.1,r:.6,scavenge:true,scavengeTime:.2,propKind:'car',yield:['metal','wires'],m:{visible:true,position:{set(){}},rotation:{set(){}}}}
	fMap.blocks.push(scrapProp);fMap.destructibles.push(scrapProp);scrapProp.dIdx=0
	fsim.tick(.02,{})
	assert.equal(fsim.near,scrapProp,'on-foot survivor can target a wreck to scavenge')
	fsim.setScavengeHold(true)
	for(let i=0;i<30&&!scrapProp.dead;i++)fsim.tick(.02,{})
	assert(scrapProp.dead,'on-foot survivor scavenges the wreck')
	assert(fp.stash.metal>=1&&fp.stash.wires>=1,'on-foot scavenging feeds the shared inventory')
	// Board the mech when close.
	Object.assign(fp,{x:fp.mechX+1,z:fp.mechZ+1,playerIframes:0})
	assert(fsim.enterMech(),'player can board the mech when standing near it')
	assert.equal(fp.onFoot,false);assert.equal(fp.r,.743)
	assert(Math.hypot(fp.x-fp.mechX,fp.z-fp.mechZ)<.001,'boarding puts the player back in the mech')

	// --- Repair: on foot beside the mech, strictly uses mech cargo (NOT Junkyard stash), damage-scaled Metal+Wires+Wood cost & time ---
	fp.hp=30;fp.max=50
	fp.cargo={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0}
	fp.stash={metal:20,wood:20,wires:20,glass:0,battery:0,gas:0}
	assert.equal(fsim.repairQuote().heal,0,'repairs only count mech cargo, not Junkyard stash')
	fp.cargo={metal:2,wood:1,wires:1,glass:0,battery:0,gas:0}
	fp.stash={metal:0,wood:0,wires:0,glass:0,battery:0,gas:0}
	fsim.refresh();fp.hp=30
	assert(!fsim.repair(),'cannot repair while sitting in the mech')
	const qPartial=fsim.repairQuote()
	assert.equal(qPartial.heal,13,'with only 2 Metal / 1 Wire / 1 Wood in cargo the repair covers 13 of the 20 missing HP')
	assert.deepEqual(qPartial.cost,{metal:2,wires:1,wood:1},'repair cost combines Metal, Wires and Wood')
	assert(Math.abs(qPartial.time-(1.2+13*.095))<.001,'repair time = base + per-HP scaling')
	assert(fsim.exitMech(),'exit to repair')
	Object.assign(fp,{x:fp.mechX+1,z:fp.mechZ})
	assert(fsim.repair(),'start repair on foot beside the damaged mech')
	assert(fp.repairDur>0&&fp.repairing>0)
	fsim.tick(.1,{dx:1,dz:0})
	assert.equal(fp.repairDur,0,'moving cancels the repair job');assert.equal(fp.hp,30,'cancelled repair heals nothing');assert.equal(fp.cargo.metal,2,'cancelled repair spends nothing')
	Object.assign(fp,{x:fp.mechX+1,z:fp.mechZ})
	assert(fsim.repair(),'restart repair standing still')
	for(let i=0;i<115;i++)fsim.tick(.03,{})
	assert.equal(fp.hp,43,'partial-resource repair heals only as far as resources allow (13 HP), not a full repair')
	assert.equal(fp.repairDur,0)
	assert.equal(fp.cargo.metal,0);assert.equal(fp.cargo.wires,0);assert.equal(fp.cargo.wood,0,'repair consumes Metal, Wires and Wood from mech cargo')
	// Cost & time rise with more damage (using plentiful cargo supplies).
	fsim.debug.addSupplies()
	for(const k of matKeys){fp.cargo[k]=(fp.cargo[k]||0)+20}
	fp.hp=40;const q10=fsim.repairQuote()
	fp.hp=10;const q40=fsim.repairQuote()
	assert.equal(q10.heal,10);assert.equal(q40.heal,40)
	assert(q40.cost.metal>q10.cost.metal&&q40.cost.wires>q10.cost.wires&&q40.cost.wood>q10.cost.wood,'the more damaged the mech, the more Metal/Wires/Wood it costs to repair')
	assert(q40.time>q10.time*2,'the more damaged the mech, the longer repairs take')
	// Full repair when resources cover it.
	fp.hp=8
	Object.assign(fp,{x:fp.mechX+1,z:fp.mechZ})
	fsim.playerIframes=0
	assert(fsim.repair(),'start full repair with plentiful resources')
	for(let i=0;i<220;i++)fsim.tick(.03,{})
	assert.equal(fp.hp,50,'repair heals the full missing hull when resources allow')
	fsim.enterMech()

	// --- Crystal modules: Scientist gate, crystal costs, recall cooldown, sentry turret, scanner map markers ---
	const mMap=flatMap()
	const msim=globalThis.test.simulation(mMap,()=>{})
	msim.start(null);msim.debug.completeIntro();msim.debug.unlockBlueprints();msim.enemies.length=0;msim.loot.length=0
	const mp=msim.p
	for(const k of matKeys){mp.stash[k]=500;mp.cargo[k]=0}
	mp.crystals=200
	mp.rescued=[]
	msim.tick(.02,{})
	assert(!msim.assemble('modules',modIdx('missiles')),'salvo crafting requires the Weapons Specialist')
	mp.rescued=['weapons','engineer'] // Scientist not rescued yet
	assert(msim.assemble('modules',modIdx('missiles')))
	msim.tick(.02,{})
	assert(!msim.assemble('modules',followModIdx),'crystal module cannot be built before rescuing the Scientist')
	assert(!msim.assemble('modules',recallModIdx),'Return beacon cannot be built before rescuing the Scientist')
	assert(!msim.assemble('modules',turretModIdx),'Sentry turret cannot be built before rescuing the Scientist')
	assert(!msim.assemble('modules',scannerModIdx),'Xeno scanner cannot be built before rescuing the Scientist')
	assert(msim.assemble('modules',radarModIdx),'Long-range radar (detection radius upgrade) can be built without the Scientist')
	assert(mp.equippedMods.includes('radar'),'Long-range radar auto-equips when assembled')
	assert.equal(msim.detectionRadius(),220,'base 100 m detection + auto-equipped Long-range radar (+120 m) = 220 m')
	assert(msim.toggleModule(radarModIdx),'radar can still be unequipped manually')
	assert.equal(msim.detectionRadius(),100,'base map detection radius around the mech is 100 m')
	mp.rescued.push('scientist');msim.tick(.02,{})
	assert(!msim.assemble('modules',followModIdx))
	assert(msim.assemble('modules',modIdx('radio')))
	const cryBefore=mp.crystals
	assert(msim.assemble('modules',followModIdx),'Command uplink assembles once the Scientist is rescued')
	assert.equal(mp.crystals,cryBefore-modDefs[followModIdx].crystals,'assembling a crystal module spends Alien Crystals')
	assert(mp.equippedMods.includes('follow'),'Command uplink auto-equips when assembled')
	mp.arms=[0,-1];mp.gunCounts=[1,0,0,0];mp.energy=false;mp.iframes=1e9;mp.hp=mp.max
	Object.assign(mp,{x:homePos.x+60,z:homePos.z+45,heading:0,yaw:0})
	const followStart={x:mp.x,z:mp.z}
	assert(msim.exitMech(),'exit with Command uplink installed')
	mp.x=mp.mechX+14;mp.z=mp.mechZ
	const followFoe={eid:9100,x:mp.mechX+9,z:mp.mechZ,k:3,tier:0,elite:false,baseId:-1,hp:600,max:600,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99}
	msim.enemies.push(followFoe)
	for(let i=0;i<120;i++)msim.tick(.02,{})
	const followDist=Math.hypot(mp.x-mp.mechX,mp.z-mp.mechZ)
	assert(followDist<=4.9,'Command uplink mech follows the on-foot player and stops nearby: '+followDist.toFixed(2))
	assert(Math.hypot(mp.mechX-followStart.x,mp.mechZ-followStart.z)>4,'the mech actually walks after the player with Command uplink')
	assert(followFoe.hp<600,'the following mech auto-fires its mounted gun to defend the player')
	// Return beacon: teleport + 5 minute recharge.
	msim.enemies.length=0
	Object.assign(mp,{x:homePos.x,z:homePos.z,onFoot:false,r:.743,dead:false,iframes:1e9});mp.mechX=homePos.x;mp.mechZ=homePos.z
	for(const k of matKeys){mp.stash[k]=500;mp.cargo[k]=0}
	mp.crystals=200
	msim.tick(.02,{})
	assert(msim.assemble('modules',recallModIdx),'Return beacon assembles')
	assert(mp.equippedMods.includes('recall'),'Return beacon auto-equips')
	Object.assign(mp,{x:420,z:-310,heading:1,yaw:1});mp.mechX=420;mp.mechZ=-310
	assert(msim.recall(),'Return beacon teleports the mech back to the Junkyard')
	assert(Math.hypot(mp.x-homePos.x,mp.z-homePos.z)<.01,'recall lands on the Junkyard pad')
	assert.equal(mp.recallCool,300,'Return beacon has a 5-minute (300 s) recharge')
	Object.assign(mp,{x:420,z:-310});mp.mechX=420;mp.mechZ=-310
	assert(!msim.recall(),'Return beacon cannot be used while recharging')
	assert.equal(mp.x,420)
	for(let i=0;i<152;i++)msim.tick(2,{})
	assert.equal(mp.recallCool,0,'Return beacon is ready again after 300 seconds')
	// Sentry turret: 360° auto-aim, pistol-level damage.
	for(const k of matKeys){mp.stash[k]=500;mp.cargo[k]=0}
	mp.crystals=200
	Object.assign(mp,{x:homePos.x,z:homePos.z,dead:false,iframes:1e9,onFoot:false});mp.mechX=homePos.x;mp.mechZ=homePos.z
	msim.tick(.02,{})
	assert(msim.assemble('modules',turretModIdx),'Roof sentry turret assembles')
	assert(mp.equippedMods.includes('turret'),'Roof sentry turret auto-equips')
	Object.assign(mp,{x:400,z:400,heading:0,yaw:0});mp.mechX=400;mp.mechZ=400
	const turretFoe={eid:9200,x:400,z:392,k:3,tier:0,elite:false,baseId:-1,hp:500,max:500,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99}
	msim.enemies.push(turretFoe)
	msim.shots.length=0
	let turretShots=[]
	for(let i=0;i<70;i++){
		msim.tick(.02,{})
		for(const s of msim.shots)if(s.turretShot&&!turretShots.includes(s))turretShots.push(s)
	}
	assert(turretShots.length>=1,'sentry turret auto-fires at aliens')
	assert(turretShots.every(s=>s.damage>=6&&s.damage<=9),'sentry turret does pistol-level damage: '+turretShots[0]?.damage)
	assert(Math.abs(Math.sin(mp.turretAim))<.25&&Math.cos(mp.turretAim)<-.7,'sentry turret rotates 360° to aim at an alien behind the mech')
	assert(turretFoe.hp<500,'sentry turret damages aliens behind the mech')
	// Xeno scanner assemble/equip then verify strict map/minimap marker rules with a recording canvas context.
	msim.enemies.length=0
	mp.crystals=200;for(const k of matKeys)mp.stash[k]=500
	Object.assign(mp,{x:homePos.x,z:homePos.z,onFoot:false,dead:false});mp.mechX=homePos.x;mp.mechZ=homePos.z
	msim.tick(.02,{})
	assert(!msim.assemble('modules',scannerModIdx),'scanner needs radar')
	assert(msim.toggleModule(radarModIdx))
	assert(msim.assemble('modules',scannerModIdx),'Xeno scanner assembles')
	assert(mp.equippedMods.includes('scanner'),'Xeno scanner auto-equips when assembled')
	msim.npcs.length=0
	msim.npcs.push({key:'engineer',x:10,z:20,state:'stranded',heading:0})
	msim.map.bases.push({name:'Test Base',x:20,z:-15,active:true,shield:true,pillars:[],guns:[]})
	msim.map.scrap.push({x:5,z:5,dead:false},{x:6,z:6,dead:false},{x:7,z:7,dead:true},{x:307,z:7,dead:false})
	msim.enemies.push({eid:9999,dead:false,x:30,z:30,k:0,tier:0,elite:false,speed:0,r:.6,damage:8,hp:100,max:100,yaw:0,t:0,reload:9,flash:0,stun:99})
	msim.enemies.push({eid:9998,dead:false,x:307,z:-20,k:0,tier:0,elite:false,speed:0,r:.6,damage:8,hp:100,max:100,yaw:0,t:0,reload:9,flash:0,stun:99})
	Object.assign(mp,{x:7,z:7,onFoot:true,hasMech:true,mechX:7,mechZ:7,heading:0,yaw:0})
	const drawMapFn=globalThis.mapDebug.drawMap
	const renderMap=(full=true,size=1000)=>{
		const ops=[]
		const ctx=new Proxy({},{get(t,prop){
			if(prop==='fillText')return txt=>{ops.push({op:'text',txt,color:t.fillStyle})}
			if(prop==='arc')return (x,y,r)=>{ops.push({op:'arc',r,color:t.fillStyle})}
			if(prop==='fill')return ()=>{ops.push({op:'fill',color:t.fillStyle,stroke:t.strokeStyle})}
			if(prop in t)return t[prop]
			return ()=>{}
		},set(t,prop,v){t[prop]=v;return true}})
		drawMapFn({width:size,height:size,getContext:()=>ctx},msim,full)
		const hasColor=col=>ops.some(o=>o.color===col)
		return {ops,hasColor}
	}
	const yellowFills=r=>r.ops.filter(o=>o.op==='fill'&&o.color==='#ffd84a').length
	const purpleFills=r=>r.ops.filter(o=>o.op==='fill'&&o.color==='#b85cff').length
	assert.equal(msim.detectionRadius(),270,'scanner upgrades fitted radar')
	let m=renderMap()
	assert(m.ops.some(o=>o.txt==='JUNKYARD')&&renderMap(false).hasColor('#ffae38'),'permanent Junkyard pin on both maps')
	assert(m.ops.some(o=>o.op==='text'&&o.txt==='?'),'survivors to rescue appear as ? on the map (not limited by the detection radius)')
	assert.equal(yellowFills(m),2,'only alive scavengeables within the detection radius around the mech show as yellow dots (far scrap stays outside 270 m)')
	assert(m.hasColor('#ffb02e'),'parked mech marker is shown on the map')
	assert(m.hasColor('#63fff0'),'player marker is shown on the map')
	assert.equal(purpleFills(m),1,'Xeno scanner reveals aliens as purple dots only within detection radius (near alien visible, far alien at ~300 m hidden)')
	assert.equal(m.ops.filter(o=>o.op==='fill'&&o.color==='#7b1fa2').length,1,'active large alien bases are always shown on the full map')
	assert(m.ops.some(o=>o.op==='text'&&o.txt==='Test Base'),'large alien bases are labelled on the full map')
	for(const bad of ['#ef42f7','#52135d','#ff7657','#ffdd6c','#e47aff','#f9675d','#e68bff']){
		assert(!m.hasColor(bad),'map must not show removed/extra markers: '+bad)
	}
	assert(!m.ops.some(o=>o.op==='text'&&o.txt==='Junkyard'),'old Junkyard map label is removed')
	// Move distant objects into the upgraded detection bubble.
	Object.assign(mp,{x:homePos.x,z:homePos.z,onFoot:false});mp.mechX=homePos.x;mp.mechZ=homePos.z
	msim.tick(.02,{})
	msim.map.scrap.at(-1).x=187;msim.enemies.at(-1).x=187
	assert.equal(msim.detectionRadius(),270,'Xeno scanner + Long-range radar extend detection to 270 m (100 + 50 + 120)')
	Object.assign(mp,{x:7,z:7,onFoot:true,hasMech:true,mechX:7,mechZ:7,heading:0,yaw:0})
	m=renderMap()
	assert.equal(yellowFills(m),3,'with Long-range radar the far scrap at 180 m now appears as a yellow dot')
	assert.equal(purpleFills(m),2,'with Long-range radar the far alien at ~300 m now appears as a purple dot')
	// Minimap uses the same detection bubble around the mech (within its local view window); bases stay off the minimap.
	m=renderMap(false,280)
	assert.equal(purpleFills(m),1,'minimap shows the nearby alien as purple, not the far one')
	assert(!m.ops.some(o=>o.op==='fill'&&o.color==='#7b1fa2')&&!m.ops.some(o=>o.op==='text'&&o.txt==='Test Base'),'large alien bases are only drawn on the full map, not the minimap')
	assert(msim.toggleModule(radarModIdx))
	assert(!mp.equippedMods.includes('scanner')&&mp.assembled.modules.includes('scanner'))
	assert(msim.toggleModule(radarModIdx))
	assert.equal(msim.detectionRadius(),220,'Long-range radar alone extends detection to 220 m (100 + 120)')
	m=renderMap()
	assert(!m.hasColor('#b85cff'),'aliens are hidden on the map without the Xeno scanner')
	assert.equal(m.ops.filter(o=>o.op==='fill'&&o.color==='#7b1fa2').length,1,'large alien bases remain visible on the map without the scanner')
	msim.npcs[0].state='saved'
	m=renderMap()
	assert(!m.ops.some(o=>o.op==='text'&&o.txt==='?'),'saved survivors no longer show a ? marker')
}
console.log('PASS  Starter zone has no shooting aliens, gate lamp moved, Exit/Enter mech + pistol + shared scavenging, damage-scaled repair economy, scientist-gated crystal modules (follow, recall 5min, scanner, 360° turret) and strict map/minimap markers')

// 7g. One gas station per town (lots of fuel), finite salvage (no respawns), settled overflow drops (no hopping toward the mech).
{
	const flat=()=>({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){}})
	const bag=()=>({metal:0,wood:0,wires:0,glass:0,battery:0,gas:0})
	// --- One gas station in every town area, each with lots of fuel to scavenge ---
	const stations=game.map.gasStations||[]
	assert.equal(stations.length,13,'one gas station in every town area (downtown + 12 outer highway hubs)')
	assert.equal(new Set(stations.map(s=>s.town)).size,13,'each gas station belongs to a different town')
	for(const t of game.map.towns){
		assert.equal(stations.filter(s=>Math.hypot(s.x-t.x,s.z-t.z)<60).length,1,'town '+t.name+' has exactly one gas station')
	}
	for(const s of stations){
		assert(s.scavenge&&s.propKind==='station'&&s.scavengeLabel==='Gas station','gas stations are scavengeable station props')
		assert(s.fuelCans===12,'gas stations hold lots of fuel cans: '+s.fuelCans)
		assert(s.keepModel===true,'drained gas stations stay standing')
		for(const dx of [-s.r,s.r])for(const dz of [-s.r,s.r]){
			const {fx,fz}=s.front
			const edge=globalThis.geoDebug.elevation(s.x+dx*fz+dz*fx,s.z-dx*fx+dz*fz)
			assert(Math.abs(edge-s.m.position.y)<.14,s.town+' station sits on level ground')
		}
	}
	{
		const arena=flat()
		const sim=globalThis.test.simulation(arena,()=>{})
		sim.start(null);sim.debug.completeIntro();sim.enemies.length=0
		const heap={...heaps[0],dIdx:0,dead:false}
		arena.blocks.push(heap);arena.destructibles.push(heap)
		Object.assign(sim.p,{x:heap.x+2.1,z:heap.z})
		sim.tick(.02,{});sim.setScavengeHold(true)
		for(let i=0;i<140&&!heap.dead;i++)sim.tick(.02,{})
		assert(heap.dead&&sim.cargoUsed()===1&&sim.p.cargo[heap.yield[0]]===1,'yard heap yields one common part')
	}
	{
		const stMap=flat()
		const stSim=globalThis.test.simulation(stMap,()=>{})
		stSim.start(null);stSim.debug.completeIntro();stSim.enemies.length=0;stSim.loot.length=0
		const sp=stSim.p
		Object.assign(sp,{x:homePos.x+80,z:homePos.z+60,heading:0,yaw:0,fuel:10});sp.cheats.invincible=true;sp.iframes=1e9
		sp.cargo=bag();stSim.refresh()
		const station={x:sp.x+2.2,z:sp.z,r:4.4,scavenge:true,scavengeTime:.2,propKind:'station',fuelCans:18,m:{visible:true,position:{set(){}},rotation:{set(){}}}}
		stMap.blocks.push(station);stMap.destructibles.push(station);station.dIdx=0
		stSim.tick(.02,{})
		assert.equal(stSim.near,station,'a gas station can be scavenged from beside it')
		stSim.setScavengeHold(true)
		for(let i=0;i<40&&!station.dead;i++)stSim.tick(.02,{})
		assert(station.dead,'gas station scavenged')
		assert.equal(sp.fuel,100,'gas station fuel fills the mech tank first')
		const storedGas=(sp.cargo.gas||0)+(sp.stash.gas||0)
		assert(storedGas>=14,'a gas station yields a LOT of stored Gas cans: '+storedGas)
		assert.equal(stSim.cargoUsed(),sp.cargo.gas,'stations only yield gas')
	}
	// --- Overflow drops stay put (no magnet jump toward the mech while walking away); jettisoned cargo too ---
	{
		const dMap=flat()
		const dsim=globalThis.test.simulation(dMap,()=>{})
		dsim.start(null);dsim.debug.completeIntro();dsim.enemies.length=0;dsim.loot.length=0
		const dp=dsim.p
		Object.assign(dp,{x:homePos.x+80,z:homePos.z+60,heading:Math.PI/2,yaw:Math.PI/2,fuel:100});dp.cheats.invincible=true;dp.iframes=1e9
		const cap=dsim.cargoMax()
		dp.cargo={metal:cap-1,wood:0,wires:0,glass:0,battery:0,gas:0}
		dsim.refresh()
		const wreck={x:dp.x+2,z:dp.z,r:1,scavenge:true,scavengeTime:.15,propKind:'car',yield:['metal','wires','glass','battery','wood','metal'],m:{visible:true,position:{set(){}},rotation:{set(){}}}}
		dMap.blocks.push(wreck);dMap.destructibles.push(wreck);wreck.dIdx=0
		dsim.tick(.02,{})
		assert.equal(dsim.near,wreck)
		dsim.setScavengeHold(true)
		for(let i=0;i<40&&!wreck.dead;i++)dsim.tick(.02,{})
		assert(wreck.dead,'wreck scavenged with one free cargo slot')
		assert.equal(dsim.cargoUsed(),cap,'the free slot fills first')
		assert.equal(dsim.loot.length,5,'overflow items drop on the ground')
		assert(dsim.loot.every(l=>l.settled),'overflow drops start settled (not magnetized)')
		const dropped=dsim.loot.map(l=>({x:l.x,z:l.z}))
		for(let i=0;i<60;i++)dsim.tick(.025,{dx:-1,dz:0})
		dsim.loot.forEach((l,i)=>assert.deepEqual({x:l.x,z:l.z},dropped[i],'settled drops never jump toward the mech as you walk away'))
		// Keep driving until out of their vicinity: drops re-arm, then are collected normally on return with cargo room.
		for(let i=0;i<70;i++)dsim.tick(.025,{dx:-1,dz:0})
		assert(dsim.loot.every(l=>!l.settled),'drops re-arm only after the player leaves their vicinity')
		dp.cargo=bag()
		const cx=dropped.reduce((s,l)=>s+l.x,0)/dropped.length,cz=dropped.reduce((s,l)=>s+l.z,0)/dropped.length
		Object.assign(dp,{x:cx,z:cz,dash:0,cool:0,carryX:0,carryZ:0})
		dsim.tick(.02,{})
		for(let i=0;i<40&&dsim.loot.length;i++)dsim.tick(.02,{})
		assert.equal(dsim.loot.length,0,'re-armed drops are collected normally once you come back with room')
		assert.equal(dsim.cargoUsed(),5,'recovered drops fill cargo')
		// Jettisoned cargo stays where it drops instead of snapping back into the mech.
		dp.cargo.glass=2
		assert(dsim.dropCargo('glass'),'jettison 1 Glass from cargo')
		const jett=dsim.loot[dsim.loot.length-1]
		assert(jett&&jett.settled&&jett.type==='glass','jettisoned part is dropped settled')
		for(let i=0;i<60;i++)dsim.tick(.02,{})
		assert.equal(dsim.loot.length,1,'jettisoned part rests on the ground')
		assert.equal(dp.cargo.glass,1,'jettisoned part stays out of cargo instead of flying back')
	}
	console.log('PASS  Gas stations in every town (lots of fuel), finite salvage and settled drops that never hop toward the mech')
}

// 7h. Mouse+keyboard upper torso always tracks the cursor (no click needed) + full gamepad support.
{
	if(document.body.dataset.screen!=='play')globalThis.test.change('play')
	const navDesc=Object.getOwnPropertyDescriptor(globalThis,'navigator')
	let fakePad=null
	Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>fakePad?[fakePad]:[]},configurable:true,writable:true})
	const btn=v=>({pressed:v>.5,value:v})
	const mkPad=(axes=[0,0,0,0],pressed={})=>({connected:true,id:'Mock Pad',mapping:'standard',axes,buttons:Array.from({length:17},(_,i)=>btn(pressed[i]||0))})
	const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
	const bag=()=>({metal:0,wood:0,wires:0,glass:0,battery:0,gas:0})
	const worldYaw=.73 // island camera/touch-stick yaw (island.js)
	// Pick a clear patch of wasteland so movement & aiming aren't blocked by map props.
	let spot=null
	for(let r=0;r<70&&!spot;r++)for(let a=0;a<20&&!spot;a++){
		const x=300+Math.cos(a/20*Math.PI*2)*r*3.5,z=200+Math.sin(a/20*Math.PI*2)*r*3.5
		if(game.map.blocks.every(o=>o.dead||Math.hypot(o.x-x,o.z-z)>9))spot={x,z}
	}
	assert(spot,'found an open patch of island for the input test')
	const parkedEnemies=game.enemies.splice(0)
	try{
		Object.assign(p,start,{hp:50});p.cheats.invincible=true;p.iframes=1e9;p.cheats.infiniteFuel=true
		p.equippedMods=[];p.assembled.modules=[];p.infusions={weapon:0,drive:0,shield:0,hover:0};p.energy=false;p.legs=0;p.chassis=0
		p.arms=[0,0];p.gunCounts=[2,0,0,0];p.cargo=bag();game.refresh()
		Object.assign(p,{x:spot.x,z:spot.z,heading:Math.PI/2,yaw:Math.PI/2,onFoot:false,hasMech:true,dash:0,cool:0,carryX:0,carryZ:0})
		game.loot.length=0;game.shots.length=0
		step(2)
		// Measure each live socket directly, including a rotated chassis and a different weapon on each side.
		p.arms=[0,3];p.gunCounts=[1,0,0,1];game.refresh()
		p.heading=0;p.yaw=1.2
		step(2)
		const rig=globalThis.activeRig()
		for(const side of [0,1]){
			game.shots.length=0
			p.armTimers=[1,1];p.armTimers[side]=0
			const tip=rig.arms[side].tip.getWorldPosition(rig.root.position.clone())
			game.tick(.000001,{aim:p.yaw,fire:true})
			assert.equal(game.shots.length,side?5:1)
			for(const s of game.shots){
				assert.equal(s.armSide,side)
				assert(Math.hypot(s.x-tip.x,s.y-tip.y,s.z-tip.z)<.001,'shot starts at its animated muzzle')
			}
		}
		step(1)
		const puff=globalThis.viewDebug.flameShotPool[0].g
		assert(puff.visible&&Math.abs(puff.position.y-game.shots[0].y)<.001,'flames render at their simulated height')
		game.shots.length=0
		p.arms=[0,0];p.gunCounts=[2,0,0,0];p.armTimers=[0,0];game.refresh()
		// --- Mouse + keyboard: upper torso ALWAYS turns to the cursor, even without clicking ---
		globalEvents.pointermove({pointerType:'mouse',pointerId:1,clientX:innerWidth-4,clientY:innerHeight*.5})
		step(50)
		const aimRight=p.yaw
		globalEvents.pointermove({pointerType:'mouse',pointerId:1,clientX:4,clientY:innerHeight*.5})
		step(60)
		const aimLeft=p.yaw
		assert(Math.abs(wrap(aimRight-aimLeft))>.5,'upper torso follows the mouse cursor left/right without any click: right='+aimRight.toFixed(2)+' left='+aimLeft.toFixed(2))
		assert.equal(game.shots.length,0,'merely aiming at the cursor never fires')
		assert.equal(p.aiming,1,'torso aim flag is set while the cursor is tracked')
		assert.equal(document.body.dataset.input,'kbm','mouse input selects keyboard+mouse prompts')
		// --- Ambient dust motes are WORLD-anchored: moving the mech/camera must not drag them along ---
		{
			const dm=globalThis.viewDebug.dustMesh
			assert(dm&&dm.isInstancedMesh,'ambient dust is rendered as instanced motes')
			assert.equal(dm.position.x,0);assert.equal(dm.position.z,0)
			const readDust=i=>{const arr=dm.instanceMatrix.array;return {x:arr[i*16+12],z:arr[i*16+14]}}
			const base={x:p.x,z:p.z}
			step(2)
			const beforeD=[...Array(10)].map((_,i)=>readDust(i))
			p.x=base.x+6;p.z=base.z+3.5;step(2)
			let stayed=0,valid=0
			for(let i=0;i<10;i++){
				const a=beforeD[i],b=readDust(i)
				const dx=b.x-a.x,dz=b.z-a.z
				// Each axis either keeps its exact world coordinate or wraps by one whole 46 m tile (never shifts by the mech's 6 m move).
				const okAxis=d=>Math.abs(d)<1.2||Math.abs(Math.abs(d)-46)<1.2
				if(okAxis(dx)&&okAxis(dz))valid++
				if(Math.abs(dx)<1.2&&Math.abs(dz)<1.2)stayed++
			}
			assert.equal(valid,10,'ambient dust motes stay fixed in world space when the mech/camera moves (world positions unchanged or wrapped a whole tile)')
			assert(stayed>=6,'most nearby ambient motes keep their exact world position as the camera moves')
			p.x=base.x;p.z=base.z;step(2)
		}
		// --- Co-op tint: the local hero mech is rebuilt with the local player's co-op colour, and returns to stock paint outside co-op ---
		{
			game.coopTint=null;step(2)
			const stockKey=globalThis.viewDebug.modelKey()
			game.coopTint=0x63fff0;step(2)
			const tintKey=globalThis.viewDebug.modelKey()
			assert.notEqual(tintKey,stockKey,'local mech is rebuilt with the co-op tint')
			assert(tintKey.includes(String(0x63fff0)),'local model key carries the local player co-op colour: '+tintKey)
			game.coopTint=null;step(2)
			assert.equal(globalThis.viewDebug.modelKey(),stockKey,'leaving co-op restores the stock-paint model')
		}
		// --- Co-op partner HUD markers: always point toward other players (off-screen edge arrow / on-screen tag + chevron) ---
		{
			const fx=id('fx')
			const ops=[]
			const proxy=new Proxy({},{get(t,prop){
				if(prop==='fillText')return txt=>{ops.push({op:'text',txt:String(txt)})}
				if(prop==='measureText')return txt=>({width:String(txt).length*7})
				if(prop==='beginPath')return ()=>{ops.push({op:'path'})}
				if(prop==='moveTo'||prop==='lineTo')return ()=>{ops.push({op:'line'})}
				if(prop in t)return t[prop]
				return ()=>{}
			},set(t,prop,v){t[prop]=v;return true}})
			const oldGet=fx.getContext
			fx.getContext=()=>proxy
			// Far-off partner → edge-of-screen arrow pointing toward them, with callsign + distance label.
			game.peers.set('t1',{x:p.x+600,z:p.z-400,rx:p.x+600,rz:p.z-400,callsign:'PARTNER',color:0xff9b54,hp:40,max:50,dead:false})
			step(1)
			assert(ops.some(o=>o.op==='text'&&/^PARTNER \d+m$/.test(o.txt)),'off-screen co-op partner gets an edge marker label with distance: '+JSON.stringify(ops.filter(o=>o.op==='text').slice(-3)))
			assert(ops.filter(o=>o.op==='line').length>=3,'the edge marker draws an arrow pointing toward the partner')
			// On-screen partner → overhead nametag + downward pointer chevron aimed at their mech.
			ops.length=0
			const pr=game.peers.get('t1')
			pr.x=p.x+2;pr.z=p.z+2;pr.rx=pr.x;pr.rz=pr.z
			step(1)
			assert(ops.some(o=>o.op==='text'&&o.txt==='PARTNER'),'on-screen co-op partner gets an overhead nametag')
			assert(ops.some(o=>o.op==='path')&&ops.filter(o=>o.op==='line').length>=3,'on-screen partner tag includes a pointer chevron aimed at the mech')
			game.peers.delete('t1');step(1)
			fx.getContext=oldGet
		}
		// --- Gamepad (standard mapping) ---
		fakePad=mkPad([0,1,0,0]) // left stick pushed down (+z)
		const gx=p.x,gz=p.z
		step(40)
		assert(Math.hypot(p.x-gx,p.z-gz)>1.5,'gamepad left stick moves the mech')
		assert.equal(document.body.dataset.input,'pad','gamepad activity switches the UI to gamepad prompts')
		// Partial right-stick tilt aims the torso without firing.
		fakePad=mkPad([0,0,.5,0])
		game.shots.length=0
		step(40)
		assert(Math.abs(wrap(p.yaw-(worldYaw+Math.PI/2)))<.14,'gamepad right stick aims the torso (right = +90° of world yaw): yaw='+p.yaw.toFixed(2))
		assert.equal(game.shots.length,0,'partial right-stick tilt only aims')
		// Even a FULL right-stick deflection only aims — the right stick never fires; RT is the trigger.
		fakePad=mkPad([0,0,1,0])
		step(10)
		assert.equal(game.shots.length,0,'full right-stick deflection never fires weapons')
		// Right trigger fires the mounted guns.
		fakePad=mkPad([0,0,.5,0],{7:1})
		step(6)
		assert(game.shots.some(s=>s.friendly),'gamepad RT fires the mounted guns')
		// D-pad is digital movement while held (down = +z).
		fakePad=mkPad([0,0,0,0],{13:1})
		const dx0=p.x,dz0=p.z
		step(30)
		assert(Math.hypot(p.x-dx0,p.z-dz0)>1,'holding D-pad moves the mech')
		fakePad=mkPad();step(2)
		// In the workshop the left stick rotates the mech preview.
		globalThis.test.change('garage');step(2)
		game.previewYaw=0
		fakePad=mkPad([.9,0,0,0])
		step(20)
		assert(Math.abs(game.previewYaw)>.2,'left stick rotates the mech in the workshop: previewYaw='+game.previewYaw.toFixed(2))
		fakePad=mkPad();step(2)
		globalThis.test.change('play');step(2)
		// A = use: scavenge a wreck beside the mech.
		const wProp={x:p.x+1.4,z:p.z,r:1,scavenge:true,scavengeTime:.15,propKind:'car',yield:['metal'],m:{visible:true,position:{set(){}},rotation:{set(){}}}}
		game.map.blocks.push(wProp);game.map.destructibles.push(wProp);wProp.dIdx=game.map.destructibles.length-1
		step(2)
		assert.equal(game.near,wProp,'wreck detected beside the mech')
		fakePad=mkPad([],{0:1});step(2);fakePad=mkPad()
		for(let i=0;i<30&&!wProp.dead;i++)step(1)
		assert(wProp.dead,'gamepad A scavenges the wreck')
		// X exits and re-enters the mech.
		fakePad=mkPad([],{2:1});step(2);fakePad=mkPad();step(2)
		assert.equal(p.onFoot,true,'gamepad X exits the mech')
		// On foot in the open world the survivor visibly holds the pistol, and rounds leave from the muzzle (right hand).
		step(2)
		assert.equal(globalThis.viewDebug.playerModel.gun.visible,true,'survivor holds a pistol on foot in the open world')
		assert.equal(globalThis.activeRig().driver.visible,false,'no pilot stays inside the mech while the player is on foot')
		p.pistolCool=0;game.shots.length=0
		const px=p.x,pz=p.z
		game.tick(1e-6,{fire:true,aim:0}) // tiny step so the round is still at its spawn point
		const fs=game.shots.find(s=>s.footShot)
		assert(fs,'pistol fires on foot')
		assert(Math.abs(fs.x-(px+.40))<.001&&Math.abs(fs.z-(pz+.60))<.001,'pistol rounds leave from the gun muzzle, not the body centre: shot='+fs.x.toFixed(3)+','+fs.z.toFixed(3)+' p='+px.toFixed(3)+','+pz.toFixed(3))
		// --- Interaction circle around the mech while outside on foot: inside it you can board or repair ---
		step(2)
		const ring=globalThis.viewDebug.mechRing,zone=globalThis.viewDebug.mechZone,ringMat=globalThis.viewDebug.mechRingMat
		assert.equal(zone.geometry.type,'CircleGeometry')
		assert(Math.abs(zone.rotation.x+Math.PI/2)<.4&&zone.rotation.equals(ring.rotation),'interaction disc follows the terrain slope')
		assert(zone.scale.equals(ring.scale),'flat interaction fill pulses with ground ring')
		assert(ring.visible&&zone.visible,'an interaction circle is drawn around the mech while the player is on foot')
		assert(Math.abs(ring.position.x-p.mechX)<.01&&Math.abs(ring.position.z-p.mechZ)<.01,'the circle is centred on the mech')
		assert(Math.abs(ring.scale.x-(game.mechInteractRadius||3.8))<.15,'circle radius matches the board/repair reach: '+ring.scale.x.toFixed(2))
		assert.equal(game.mechInteractRadius,3.8,'board/repair interaction radius')
		assert.equal(ringMat.color.getHex(),0xffd35a,'circle lights up amber while standing inside it')
		assert(globalThis.viewDebug.mechZoneMat.opacity>ringMat.opacity*.1,'zone fill brightens while inside')
		// Outside the circle: the ring turns teal and neither boarding nor repairing is allowed there.
		const mx0=p.mechX,mz0=p.mechZ
		p.hp=30
		p.x=mx0+5.4;p.z=mz0;step(2)
		assert.equal(ringMat.color.getHex(),0x63fff0,'circle is teal while the survivor stands outside it')
		assert(!game.enterMech(),'cannot board the mech from outside the interaction circle')
		assert(!game.repair(),'cannot repair the mech from outside the interaction circle')
		p.x=mx0+2.4;p.z=mz0;step(2)
		assert.equal(ringMat.color.getHex(),0xffd35a,'circle turns amber again after stepping inside')
		p.pistolCool=0
		fakePad=mkPad([],{2:1});step(2);fakePad=mkPad();step(2)
		assert.equal(p.onFoot,false,'gamepad X re-enters the mech when standing beside it')
		assert.equal(globalThis.viewDebug.playerModel.gun.visible,false,'no pistol shown while driving the mech')
		assert.equal(globalThis.activeRig().driver.visible,true,'the pilot is back in the cab while driving')
		assert.equal(globalThis.viewDebug.mechRing.visible,false,'the on-foot interaction circle hides while driving the mech')
		// Y repairs the mech on foot when standing beside it with parts in mech cargo.
		p.hp=30;p.cargo={metal:10,wood:10,wires:10,glass:0,battery:0,gas:0};p.stash=bag();game.refresh();p.hp=30
		fakePad=mkPad([],{2:1});step(2);fakePad=mkPad();step(2)
		assert.equal(p.onFoot,true,'on foot again for the repair check')
		Object.assign(p,{x:p.mechX+1,z:p.mechZ})
		fakePad=mkPad([],{3:1});step(2);fakePad=mkPad()
		assert(p.repairDur>0,'gamepad Y starts repairing the mech on foot')
		for(let i=0;i<260&&p.repairDur>0;i++)step(1)
		assert(p.hp>30,'gamepad Y repair heals the mech')
		// Start pauses the game.
		fakePad=mkPad([],{9:1});step(2);fakePad=mkPad()
		assert.equal(document.body.dataset.screen,'pause','gamepad Start pauses the game')
		key('Escape');step();assert.equal(document.body.dataset.screen,'play','Esc returns to play')
	}finally{
		fakePad=null
		if(navDesc)Object.defineProperty(globalThis,'navigator',navDesc)
		game.enemies.push(...parkedEnemies)
	}
	console.log('PASS  Mouse cursor always aims the upper torso; full gamepad support (sticks, RT fire, A use, X exit/enter, Y repair, Start pause)')
}

// 7i. Stale save layouts never relocate props (trees etc.) into the Junkyard: worldState only applies when worldSig matches.
{
	const mkMap=()=>{
		const prop={x:10,z:10,r:1,propKind:'tree',hp:28,max:28,scavenge:false,m:{visible:true,position:{set(){}},rotation:{set(){}}},dIdx:0}
		return {structures:[],scrap:[],destructibles:[prop],blocks:[prop],bases:[],rescueSites:[],introPiles:[],worldSig:'SIG1',stepFlashes(){},destroyProp(o){o.m.visible=false}}
	}
	const pSave={x:homePos.x+30,z:homePos.z+20,onFoot:false,hasMech:true}
	const baseSave={p:pSave,structures:[],clocks:[],loot:[],enemies:[],npcs:[],worldState:[[0,5,5]]}
	// Old save with a different (or missing) layout signature: its per-index world state is ignored, so no prop is moved or killed.
	for(const worldSig of ['OLD',undefined]){
		const m=mkMap(),s=globalThis.test.simulation(m,()=>{})
		s.start({...baseSave,...(worldSig?{worldSig}:{})})
		assert.equal(m.destructibles[0].x,10,'stale-layout save must not move props')
		assert.equal(m.destructibles[0].z,10)
		assert(!m.destructibles[0].dead,'stale-layout save must not kill fresh props')
	}
	// Matching signature: the saved state applies normally.
	const m3=mkMap(),s3=globalThis.test.simulation(m3,()=>{})
	s3.start({...baseSave,worldSig:'SIG1'})
	assert.equal(m3.destructibles[0].x,5);assert.equal(m3.destructibles[0].z,5);assert.equal(m3.destructibles[0].dead,true)
	console.log('PASS  Save world-state only applies when the destructible layout signature matches (stale saves cannot spawn trees in the Junkyard)')
}

// 7j. Missile salvo module (arc launch + AOE blast + cooldown), mech movement dust and co-op chassis colours.
{
	const mods=globalThis.survivalDefs.modules
	const misIdx=mods.findIndex(m=>m.key==='missiles')
	assert(misIdx>=0,'Missile salvo module exists')
	assert.equal(mods[misIdx].requires,'weapons')
	const flat=()=>({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){}})
	// --- Missile salvo ---
	const events=[]
	const smap=flat()
	const sim=globalThis.test.simulation(smap,(t,d)=>events.push({t,d}))
	sim.start(null);sim.debug.completeIntro();sim.enemies.length=0;sim.loot.length=0
	const sp=sim.p
	Object.assign(sp,{x:homePos.x+90,z:homePos.z+70,yaw:0,heading:0,fuel:100,equippedMods:[],arms:[-1,-1],iframes:1e9,dead:false})
	sp.cheats.invincible=true;sp.hp=sp.max
	assert(!sim.missileSalvo(),'missile salvo needs the Missile salvo module equipped')
	sp.rescued=[]
	sp.assembled.modules=['missiles'];sp.equippedMods=['missiles'];sim.refresh()
	assert(!sp.equippedMods.includes('missiles'),'legacy salvo unequips until Mara is rescued')
	assert(sp.assembled.modules.includes('missiles'),'owned salvo remains in inventory')
	sp.rescued.push('weapons')
	sp.equippedMods=['missiles'];sim.refresh()
	const ax=sp.x,az=sp.z+16
	const mkFoe=(eid,dx,dz)=>({eid,x:ax+dx,z:az+dz,k:3,tier:0,elite:false,baseId:-1,hp:200,max:200,speed:0,r:.52,damage:8,t:0,yaw:0,reload:99,flash:0,stun:99})
	const nearFoe=mkFoe(9501,0,0),sideFoe=mkFoe(9502,3,0),farFoe=mkFoe(9503,14,0)
	sim.enemies.push(nearFoe,sideFoe,farFoe)
	events.length=0
	assert(sim.missileSalvo(),'missile salvo launches when the module is equipped')
	assert.equal(sim.missiles.length,4,'launches a salvo of 4 missiles')
	assert.equal(events.filter(e=>e.t==='sfx'&&e.d.kind==='missile').length,1,'missile launch sound plays')
	assert(sp.missileCool>10,'missile salvo goes on a ~12s cooldown: '+sp.missileCool)
	assert(!sim.missileSalvo(),'cannot launch again while the salvo is recharging')
	for(let i=0;i<8;i++)sim.tick(.05,{})
	assert(sim.missiles.length>0,'missiles are still airborne while arcing up')
	assert.equal(nearFoe.hp,200,'no damage before the missiles land')
	for(let i=0;i<45;i++)sim.tick(.05,{})
	assert.equal(sim.missiles.length,0,'all missiles have landed')
	const blasts=events.filter(e=>e.t==='explosion')
	assert.equal(blasts.length,4,'four area explosions')
	assert(blasts.some(e=>Math.hypot(e.d.x-ax,e.d.z-az)<4.5),'missiles come down on the aim point 16 m ahead')
	assert(nearFoe.hp<200&&sideFoe.hp<200,'enemies inside the blast radius take AOE damage')
	assert(nearFoe.hp<=200-40,'a direct hit from the salvo is a heavy AOE blast: hp='+nearFoe.hp)
	assert.equal(farFoe.hp,200,'enemies far outside the blast radius are untouched')
	assert(events.some(e=>e.t==='sfx'&&e.d.kind==='explosion'),'explosion sound plays')
	const cool0=sp.missileCool
	sim.tick(.5,{})
	assert(sp.missileCool<cool0,'missile cooldown counts down')
	sp.missileCool=0
	assert(sim.exitMech(),'exit mech')
	assert(!sim.missileSalvo(),'cannot launch missiles while outside the mech on foot')
	assert(sim.enterMech(),'board the mech again')
	Object.assign(sp,{onFoot:false,x:sp.mechX,z:sp.mechZ,heading:Math.PI/2,yaw:Math.PI/2,cool:0,dash:0,carryX:0,carryZ:0,hp:sp.max,fuel:100,dead:false})
	sp.cheats.infiniteFuel=false
	// --- Dust events: footsteps (bipedal/crawler) and wheel / track / hover driving ---
	events.length=0;sp.legs=0;sp.walk=0;sp.dustAcc=0;sp.fuel=100
	for(let i=0;i<120;i++)sim.tick(.05,{dx:1,dz:0})
	assert(events.filter(e=>e.t==='dust'&&e.d.kind===0).length>=2,'bipedal mech footfalls kick up dust puffs')
	for(const k of [1,2,4]){
		events.length=0;sp.legs=k;sp.walk=0;sp.dustAcc=0;sp.fuel=100;sp.dead=false;sp.hp=sp.max
		for(let i=0;i<80;i++)sim.tick(.05,{dx:1,dz:0})
		assert(events.some(e=>e.t==='dust'&&e.d.kind===k),'driving with leg type '+k+' emits wheel/tread/hover dust')
	}
	// --- Co-op chassis colours ---
	const rigD=globalThis.rigDebug
	assert(rigD&&typeof rigD.tintedPaint==='function','co-op tint helper exists')
	for(const t of [0x63fff0,0x7aff7a,0xff9b54,0xff82e6])assert.notEqual(rigD.tintedPaint(rigD.paints[0],t),rigD.paints[0],'peer colour '+t.toString(16)+' changes the chassis paint')
	const SceneCtor=globalThis.viewDebug.scene.constructor
	for(let chassis=0;chassis<3;chassis++)for(let legs=0;legs<5;legs++){
		const drive=[2,4].includes(legs)?0:2
		const modules=modDefs.map(m=>m.key).filter(k=>k!=='servos'||drive)
		const rig=globalThis.mechDebug.mech(new SceneCtor(),[-1,2],{gun:3,armor:3,drive,magnet:2},legs,chassis,
			{core:1,drive:1,weapon:1,shield:1,modules})
		assert(rig.turret&&rig.leftArm.ram&&rig.rightArm.isGun)
		const locker=rig.body.getObjectByName('fridge_1')
		assert(locker)
		locker.geometry.computeBoundingBox()
		const centre=locker.geometry.boundingBox.getCenter(locker.position.clone())
		locker.localToWorld(centre);rig.body.worldToLocal(centre)
		assert(Math.abs(centre.x)<.04&&centre.z<-.9,'cargo locker stays centred on the rear rack')
		rig.root.traverse(o=>{
			if(o.isMesh)assert(!o.material?.isMeshBasicMaterial||!o.material.vertexColors,'no crystal meshes on infused mechs')
		})
	}
	console.log('PASS  Fully equipped rigs on 15 chassis/leg combinations')
	const bodyColors=tint=>{
		const sc=new SceneCtor()
		const rig=globalThis.mechDebug.mech(sc,[-1,-1],{gun:0,drive:0,armor:0,magnet:0},0,0,{modules:[],tint})
		// The baked body mesh is the one carrying bake()'s finishID attribute (other children are shared salvage meshes).
		const mesh=rig.body.children.find(m=>m.isMesh&&!m.userData.shared&&m.geometry?.attributes?.finishID&&m.geometry.attributes.color)
		const arr=Array.from(mesh.geometry.attributes.color.array)
		rig.root.removeFromParent?.()
		return arr
	}
	const stockC=bodyColors(undefined),cyanC=bodyColors(0x63fff0),greenC=bodyColors(0x7aff7a)
	const diff=(a,b)=>{let n=0;for(let i=0;i<Math.min(a.length,b.length);i++)if(Math.abs(a[i]-b[i])>1e-4)n++;return n}
	assert(diff(stockC,cyanC)>12,'co-op peer cyan tint recolours the mech chassis')
	assert(diff(cyanC,greenC)>12,'different co-op players get different chassis colours')
	console.log('PASS  Missile salvo module (arc launch → aim point → AOE blast, cooldown), footstep/wheel/tread dust events and co-op chassis colours')
}

// Combat and economy regressions use actual ticks, including arm staggering,
// projectile travel, accuracy at range and the Crusher's charge.
{
	const fixture=()=>({worldSig:'test',structures:[],destructibles:[],scrap:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){}})
	const arena=fixture()
	const sim=globalThis.test.simulation(arena,noop)
	const q=sim.p
	const startAt=(x=60,z=60)=>{
		sim.start({p:{x,z,hasMech:true,onFoot:false,rescued:['weapons','engineer','scientist']}})
		q.iframes=0
	}
	const foe=(k,hp,range,speed=0)=>{
		const e={eid:55,k,x:q.x,z:q.z+range,baseId:-1,hp,max:hp,r:k===2?.86:.52,speed,damage:k===2?16:7,stun:0,flash:0,reload:0,yaw:0,t:0}
		sim.enemies.push(e)
		return e
	}
	startAt()
	const brute=foe(2,310,3,2.55)
	sim.tick(.02,{aim:0,fire:true})
	assert(brute.charge>0&&brute.stun<=0&&brute.hp<310,'fist hits cannot cancel a Crusher charge')
	for(let i=0;i<65;i++)sim.tick(.02,{aim:0,fire:true})
	assert(q.hp<50&&brute.hp>0,'Crusher punishes stationary fist spam')
	startAt()
	foe(2,310,6)
	for(let i=0;i<65;i++)sim.tick(.02,{dx:1})
	assert.equal(q.hp,50,'moving across the locked arc dodges the discharge')
	startAt()
	const hound=foe(3,50,2)
	for(let i=0;i<65;i++)sim.tick(.02,{aim:0,fire:true})
	assert(hound.dead,'first patrol is manageable with bare fists')
	const times=[]
	for(const energy of [false,true])for(let id=0;id<4;id++){
		startAt()
		q.arms=[id,id];q.gunCounts[id]=2;q.energy=energy;q.infusions.weapon=+energy
		const target=foe(2,310,5)
		target.reload=99;q.cheats.invincible=true
		let frames=0
		while(!target.dead&&frames<900){sim.tick(1/60,{aim:0,fire:true});frames++}
		times.push(frames)
		assert(target.dead&&frames>=60,'weapon time to kill at 5 m out of range '+id+' / '+frames)
		if(energy)assert(frames<times[id],'energy upgrade must reduce kill time for gun '+id)
	}
	console.log('PASS  Crusher lightning, evasion and fist resistance. Dual guns vs 310 HP at 5m, ballistic then energy (s)',times.map(f=>(f/60).toFixed(2)).join(' '))
	startAt(homePos.x,homePos.z)
	sim.debug.unlockBlueprints()
	for(const k of matKeys)q.stash[k]=200
	q.crystals=50
	assert(!sim.assemble('modules',modIdx('burner'))&&!sim.infuse(1))
	assert(sim.assemble('modules',modIdx('boost'))&&sim.assemble('modules',modIdx('burner')))
	assert(sim.toggleModule(modIdx('boost'))&&!q.equippedMods.includes('burner'))
	assert(q.assembled.modules.includes('burner')&&!sim.toggleModule(modIdx('burner')))
	assert(sim.assemble('modules',modIdx('servos'))&&sim.assemble('legs',2))
	assert(!q.equippedMods.includes('servos')&&!sim.toggleModule(modIdx('servos')))
	assert(sim.assemble('modules',modIdx('plating'))&&sim.assemble('modules',modIdx('cage')))
	assert(sim.toggleModule(modIdx('plating'))&&!q.equippedMods.includes('cage')&&q.max===50)
	sim.start({p:{hasMech:true,arms:[0,0],gunCounts:[1,0,0,0],legs:4,chassis:2,rescued:['weapons','engineer'],
		assembled:{legs:[0,4],chassis:[0],modules:['shield','burner','sight']},equippedMods:['shield','burner','sight','tank']}})
	assert.deepEqual(q.arms,[0,-1])
	assert.deepEqual([q.legs,q.chassis,q.equippedMods],[0,0,['sight']],'stale saved gear falls back to owned compatible parts')
	assert(sim.equipArm(0,-1)&&!q.equippedMods.includes('sight'))
	const veins=game.map.veins
	for(const b of game.map.bases){
		const offset=b.boss?25.2:0
		const near=veins.filter(v=>Math.hypot(v.x-b.x,v.z-b.z)<=32+offset)
		assert(near.length>=2&&near.length<=3)
		assert(near.every(v=>Math.hypot(v.x-b.x,v.z-b.z)>=20+offset&&[1,2].includes(v.crystalYield)))
	}
	assert.deepEqual([...new Set(veins.map(v=>v.crystalYield))].sort(),[1,2])
	for(const {crystalYield} of veins){
		const vein={x:60,z:62,dIdx:0,r:.87,hp:1,max:1,scavenge:true,scavengeTime:2.8,propKind:'vein',crystalYield,m:{visible:true}}
		arena.destructibles[0]=arena.blocks[0]=vein
		startAt()
		q.cargo.metal=sim.cargoMax()
		sim.interact()
		for(let i=0;i<150;i++)sim.tick(.02,{})
		assert(vein.dead&&q.crystals===crystalYield&&sim.cargoUsed()===sim.cargoMax())
		sim.start(saved())
		assert(vein.dead&&q.crystals===crystalYield,'harvest persists on reload')
	}
	console.log('PASS  Gear dependencies, stale saves and '+veins.length+' finite crystal outcrops')
}

// Navigation, the ground mesh and both charts must agree about trails and water.
{
	const {groundY,waterline,elevation,inland,shore,inRoad,routes,lake,piers}=globalThis.geoDebug
	for(const [x,z] of piers){
		assert(groundY(x,z)<waterline&&waterline<elevation(x,z),'seabed, water and pier are vertically separated')
	}
	const buildings=game.map.objects.filter(o=>o.front)
	const parked=game.map.scrap.filter(o=>o.parked)
	const parking=buildings.filter(o=>o.front.parking)
	assert(buildings.length>300&&parking.length>25&&parked.length>40)
	for(const type of ['dealer','plaza','retail','greenhouse','house','tower','warehouse','hotel','observatory','plant']){
		assert(buildings.some(o=>o.front.type===type),'missing roadside '+type)
	}
	assert.equal(buildings.filter(o=>o.front.type==='fuel').length,13)
	for(const o of buildings){
		const {fx,fz,curbX,curbZ,setback,w,d,x,z,type}=o.front
		const reach=o.rz+setback
		assert(Math.hypot(fx-Math.sin(o.angle),fz-Math.cos(o.angle))<1e-6,'front door faces street')
		assert(Math.hypot(curbX-o.x-fx*reach,curbZ-o.z-fz*reach)<1e-6,'consistent curb setback')
		assert(!inRoad(curbX-.2*fx,curbZ-.2*fz)&&inRoad(curbX+.2*fx,curbZ+.2*fz),'front walk ends at curb')
		for(const u of [-o.r,0,o.r])for(const v of [-o.rz,0,o.rz]){
			assert(!inRoad(o.x+u*fz+v*fx,o.z-u*fx+v*fz),type+' footprint clear of traffic')
		}
		for(const b of game.map.blocks){
			if(b.front||b.parked)continue
			const dx=b.x-x,dz=b.z-z
			assert(Math.abs(dx*fx+dz*fz)>=d+b.r||Math.abs(dx*fz-dz*fx)>=w+b.r,
				type+' plot obstructed by '+(b.propKind||b.district)+' at '+[b.x,b.z])
		}
	}
	for(const car of parked){
		assert(car.propKind==='car'&&car.scavenge&&!inRoad(car.x,car.z))
		assert(parking.some(o=>{
			const {fx,fz,w,setback}=o.front,dx=car.x-o.x,dz=car.z-o.z
			const side=Math.abs(dx*fz-dz*fx),depth=dx*fx+dz*fz-o.rz
			return side>2.3&&side+1<w&&depth>3&&depth+2.3<setback
		}),'each parked car fits in a marked bay away from the central entrance')
	}
	const oblique=buildings.find(o=>o.front.type==='house'&&Math.min(Math.abs(o.front.fx),Math.abs(o.front.fz))>.45)
	assert(oblique,'houses follow curved roads')
	const sim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[oblique],bases:[]})
	sim.start(null);sim.debug.completeIntro();sim.enemies.length=0
	const {fx,fz}=oblique.front
	Object.assign(sim.p,{x:oblique.x+fx*5.5,z:oblique.z+fz*5.5,fuel:100})
	for(let i=0;i<50;i++)sim.tick(.02,{dx:-fx,dz:-fz})
	const gap=(sim.p.x-oblique.x)*fx+(sim.p.z-oblique.z)*fz-oblique.rz
	assert(Math.abs(gap-sim.p.r)<.03,'angled facade stops the mech at the wall, gap '+gap)
	console.log('PASS  Curb placement, rotated collisions and clear frontages for '+buildings.length+' buildings, '+parking.length+' lots, '+parked.length+' parked cars')
	const districts=key=>game.map.objects.filter(o=>o.district===key)
	assert(districts('city').length>=75)
	for(const [x,z] of [[-185,-185],[185,185],[0,-430]]){
		assert(districts('metro').filter(o=>Math.hypot(x-o.x,z-o.z)<74).length>=10,'outer city at '+[x,z])
	}
	assert(districts('suburb').length>=45&&districts('hotel').length>=4&&districts('resort').length>=6)
	assert(districts('palm').length>=150&&districts('beach').length>=20)
	assert(districts('grid').length>=20&&districts('plant').length===3)
	assert(districts('observatory')[0].m.position.y>=20)
	const trees=game.map.destructibles.filter(o=>o.propKind==='tree')
	assert(trees.length>=4500&&trees.some(o=>o.m.scale.x>2.4)&&trees.some(o=>o.m.scale.x<.75))
	for(const o of game.map.scrap){
		if(o.propKind==='car')assert(inRoad(o.x,o.z,6)||Math.hypot(o.x,o.z)<42||Math.hypot(o.x-homePos.x,o.z-homePos.z)<20,'vehicles follow roads')
		if(o.scavengeLabel==='Scrap pile')assert(inRoad(o.x,o.z,22)||Math.hypot(o.x-homePos.x,o.z-homePos.z)<20,'piles stay near streets or inside the Junkyard')
	}
	let area=0
	for(let z=-650;z<=650;z+=5)for(let x=-650;x<=650;x+=5)if(shore(x,z)>0)area+=25
	assert(Math.abs(area/1901188-.5)<.025,'island has half the former land area (minus east-west river)')
	assert(shore(lake.x,lake.z)<-60&&inland(lake.x,lake.z)<-50)
	assert.equal(elevation(0,0),0)
	let high=0
	for(const {line,width} of routes){
		for(const {x,z} of line){
			const onDrawbridge=(game.drawbridges||[]).some(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.len)
			assert(onDrawbridge||shore(x,z)>width/2,'road clears both shores at '+[x,z])
			assert(inRoad(x,z),'placement recognises the rendered centreline')
			assert(game.map.bases.every(b=>Math.hypot(x-b.x,z-b.z)>12.6+width/2))
			assert(Math.hypot(elevation(x+1,z)-elevation(x,z),elevation(x,z+1)-elevation(x,z))<.28)
			high=Math.max(high,elevation(x,z))
		}
	}
	assert(high>30,'pass climbs at least 30m above the port')
	for(const base of game.map.bases){
		for(const part of base.parts)assert(Math.abs(part.m.position.y-base.floor.position.y)<.01,'level shield and buildings')
	}
	for(const district of ['city','town','suburb','harbor','port']){
		assert(game.map.objects.filter(o=>o.district===district).length>=10,district+' has buildings and landmarks')
	}
	assert(game.map.scrap.filter(o=>o.district==='port'&&o.propKind==='container').length>=10)
	for(const [x,z,w,d] of piers){
		assert(shore(x,z)<0&&inland(x,z)>1,'piers are walkable over water')
		const sim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[]})
		sim.start(null);sim.debug.completeIntro();sim.enemies.length=0
		const east=x>0
		Object.assign(sim.p,{x:east?x-w/2-3:x,z:east?z:z+d/2+3,fuel:100})
		for(let i=0;i<500;i++)sim.tick(.02,east?{dx:1}:{dz:-1})
		assert(inland(sim.p.x,sim.p.z)>.83&&shore(sim.p.x,sim.p.z)<-5,'mech reaches the end of the pier and stops before open water')
	}
	console.log('PASS  Terrain grades, curved road clearance, level strongholds, settlements and walkable docks')
}


// Patrols, terrain and resource nodes all respect the full Nexus perimeter.
{
	const boss=game.map.bases.find(b=>b.boss)
	for(const b of game.map.bases){
		const radius=b.boss?37.8:12.6
		assert(!game.map.objects.some(o=>(o.rock||o.propKind==='tree'||o.propKind==='vein')&&Math.hypot(o.x-b.x,o.z-b.z)<radius+1))
	}
	const arena={structures:[],scrap:[],destructibles:[],blocks:[],bases:[{...boss,id:0,parts:[],pillars:[],bossPillars:[],guns:[],field:{g:{}}}]}
	const sim=globalThis.test.simulation(arena,()=>{})
	sim.start(null);sim.debug.completeIntro()
	const guards=sim.enemies.filter(e=>e.baseId===0)
	assert(guards.length>=10&&guards.every(e=>Math.hypot(e.x-boss.x,e.z-boss.z)>40),'Nexus garrison spawns outside shield')
	const e=guards[0]
	Object.assign(e,{x:boss.x+43,z:boss.z,k:3,stun:0,speed:3})
	Object.assign(sim.p,{x:e.x+6,z:e.z})
	sim.enemies.splice(0,sim.enemies.length,e)
	for(let i=0;i<20;i++)sim.tick(.02,{})
	assert(e.x>boss.x+43.8,'Nexus defenders pursue nearby players outside the dome')
	sim.p.x=boss.x+63
	for(let i=0;i<100;i++)sim.tick(.02,{})
	assert(Math.hypot(e.x-boss.x,e.z-boss.z)>40&&Math.abs(e.z-boss.z)>1,'idle defender patrols outside the shield')
}
{
	const wall={yardWall:true,x:67,z:145,rect:true,r:10,rz:.24,hp:180,max:180,top:2.2}
	const flat=()=>({structures:[],scrap:[],destructibles:[],blocks:[wall],bases:[],yardWalls:[wall]})
	const sim=globalThis.test.simulation(flat(),()=>{})
	sim.start(null);sim.debug.completeIntro()
	sim.enemies.length=0
	for(const k of Object.keys(sim.p.stash))sim.p.stash[k]=200
	const alien={eid:6000,x:67,z:149,k:3,r:.54,baseId:-1,hp:100,max:100,speed:1,t:0,stun:10,flash:0,reload:10}
	sim.enemies.push(alien)
	assert(sim.placeDefense('turret',67,143))
	assert(sim.placeDefense('floodlight',62,141))
	for(let i=0;i<36;i++)sim.tick(.02,{})
	assert.equal(alien.hp,100,'no turret shots without power')
	const vd=globalThis.viewDebug
	sim.night=1
	vd.updateDefenses(sim,true,1)
	const lamp=vd.defenseViews.get(sim.defenses[1].id).root.userData.floodSpot
	assert.equal(lamp.intensity,0)
	assert(sim.placeDefense('windmill',59,136))
	vd.updateDefenses(sim,true,2)
	assert(lamp.intensity>0)
	const rotor=vd.defenseViews.get(sim.defenses[2].id).rotor
	assert(rotor.geometry.index.count>0)
	const facing=rotor.rotation.z
	vd.updateDefenses(sim,true,3)
	assert.notEqual(facing,rotor.rotation.z)
	for(let i=0;i<20;i++)sim.tick(.02,{})
	assert(alien.hp<100&&wall.hp===180,'powered turret shoots past intact fence')
	assert(sim.placeDefense('turret',72,137)&&sim.placeDefense('turret',76,137))
	assert(sim.placeDefense('floodlight',76,141))
	assert.deepEqual(sim.grid,{capacity:12,demand:13,used:11,offline:1})
	assert.equal(sim.defenses.at(-1).powered,false)
	const hostGrid={...sim.grid}
	const guest=globalThis.test.simulation(flat(),()=>{})
	guest.startGuestSession('grid-test',sim.exportSharedSnapshot())
	assert.deepEqual(guest.grid,hostGrid,'guest grid agrees with host')
	sim.save();sim.start(saved())
	assert.deepEqual(sim.grid,hostGrid,'grid survives save and load')
	assert(sim.placeDefense('windmill',59,131))
	assert.equal(sim.grid.offline,0)
	assert(sim.removeDefense(sim.defenses.at(-1).id))
	assert.deepEqual(sim.grid,hostGrid,'removing a mill sheds excess loads')
	sim.shots.push({x:59,z:136,dx:0,dz:0,age:0,life:.6,damage:999})
	sim.tick(.02,{})
	assert.equal(sim.grid.capacity,0,'a destroyed windmill stops generating')
	assert.equal(sim.grid.offline,5)
	vd.updateDefenses(game,false,0)
	console.log('PASS  Nexus patrols, clean bases, working windmills, grid overload, save/load, co-op, floodlights and elevated turret fire')
}

// 8. Island Strongholds (6 sub-bases + 1 Final Boss Base)
assert.equal(game.available(),7,'island should have 6 sub-bases + 1 Final Boss Base')
assert.equal(game.map.bases.filter(b=>!b.boss).length,6,'6 sub-bases power the Final Boss dome')
assert.equal(game.map.bases.filter(b=>b.boss).length,1,'1 Final Boss Base (Overlord Nexus)')
const active=game.map.bases[0]
assert.equal(active.pillars[0].max,155+65*active.tier,'shield pillar scaling')
assert.equal(active.core.max,740+320*active.tier,'power core scaling')
console.log('Island:',game.map.objects.length,'props,',game.map.destructibles.length,'destructibles,',game.enemies.length,'aliens')
console.log('PASS  Coastal map, 6 strongholds, tiered alien & pillar HP, and full simulation integrity')

// 9. PeerJS 4-PIN Co-op: host/guest connect with base mechs, separate inventories/upgrades, shared NPC unlocks & shots.
const mockRegistry=new Map()
let mockAnon=0
class MockConnection{
	constructor(){this.handlers={};this.open=false;this.peer=null}
	on(ev,fn){(this.handlers[ev]??=[]).push(fn);return this}
	emit(ev,...args){for(const fn of [...(this.handlers[ev]||[])])fn(...args)}
	send(msg){if(!this.peer||!this.peer.open)throw new Error('closed');const target=this.peer;setTimeout(()=>{if(target.open)target.emit('data',JSON.parse(JSON.stringify(msg)))},2)}
	close(){if(!this.open)return;this.open=false;const other=this.peer;setTimeout(()=>{this.emit('close');if(other&&other.open){other.open=false;other.emit('close')}},2)}
}
class MockPeer{
	constructor(id){
		this.handlers={};this.open=false;this.destroyed=false;this.id=id||('mock-'+(++mockAnon))
		if(mockRegistry.has(this.id)){setTimeout(()=>this.emit('error',{type:'unavailable-id'}),2);return}
		mockRegistry.set(this.id,this)
		setTimeout(()=>{if(!this.destroyed){this.open=true;this.emit('open',this.id)}},2)
	}
	on(ev,fn){(this.handlers[ev]??=[]).push(fn);return this}
	emit(ev,...args){for(const fn of [...(this.handlers[ev]||[])])fn(...args)}
	connect(id){
		const a=new MockConnection(),b=new MockConnection();a.peer=b;b.peer=a
		const host=mockRegistry.get(id)
		setTimeout(()=>{
			if(!host||host.destroyed||!host.open){a.emit('error',{type:'peer-unavailable'});return}
			a.open=true;b.open=true
			host.emit('connection',b)
			a.emit('open')
		},2)
		return a
	}
	destroy(){this.destroyed=true;this.open=false;if(mockRegistry.get(this.id)===this)mockRegistry.delete(this.id)}
}
globalThis.MockPeer=MockPeer

const coopMap=()=>({structures:[],destructibles:[],bases:[],blocks:[],scrap:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){},respawnScrap(){}})
const coopWait=ms=>new Promise(r=>setTimeout(r,ms))
const hostGame=globalThis.test.simulation(coopMap(),()=>{})
const guestGame=globalThis.test.simulation(coopMap(),()=>{})
for(const sim of [hostGame,guestGame]){
	const v={x:54,z:56,hp:1,max:1,dIdx:0,r:.87,propKind:'vein',scavenge:true,scavengeTime:.18,crystalYield:2,m:{visible:true}}
	sim.map.blocks.push(v);sim.map.destructibles.push(v)
}
let guestJoined=0
const hostCoop=globalThis.test.createCoop(hostGame,{})
const guestCoop=globalThis.test.createCoop(guestGame,{onJoined:()=>guestJoined++})
for(let n=1;n<=globalThis.savesDebug.SLOT_COUNT;n++)globalThis.savesDebug.clearSlot(n)
globalThis.savesDebug.setActiveSlot(1)
hostCoop.host('2468');await coopWait(70)
assert.equal(hostCoop.state.status,'hosting','host registers 4-PIN room')
assert.equal(hostCoop.state.pin,'2468')
assert.equal(hostGame.p.onFoot,false,'host deploys with assembled base mech')
assert.equal(hostGame.coopTint,0xffcc48,'host mech gets the host co-op colour locally (same colour everyone sees for the host)')
guestCoop.setPinInput('24');guestCoop.inputDigit('6');guestCoop.inputDigit('8')
assert.equal(guestCoop.state.joinInput,'2468','PIN keypad input')
guestCoop.join();await coopWait(140)
assert.equal(guestCoop.state.status,'connected','guest connects via 4-PIN')
assert.equal(guestJoined,1,'guest automatically enters play')
assert.equal(guestGame.p.onFoot,false,'guest joins with base mech assembled')
assert.deepEqual(guestGame.p.arms,[-1,-1])
assert.deepEqual(guestGame.p.assembled.legs,[0])
assert.equal(hostCoop.state.peerCount,1)
assert.equal(hostGame.peers.size,1,'host sees partner mech')
assert(guestGame.peers.has('host'),'guest sees host mech')
// Every player sees the same co-op colour for a given player — including their own mech locally.
const guestPeerOnHost=hostGame.peers.get('p1')
assert.equal(guestGame.coopTint,guestCoop.state.myColor,'guest locally tints their mech with their assigned co-op colour')
assert.equal(guestPeerOnHost.color,guestGame.coopTint,'host sees the guest in exactly the colour the guest sees on their own mech')
assert.equal(guestGame.peers.get('host').color,hostGame.coopTint,'guest sees the host in the host colour the host sees for themselves')
// Independent inventory & upgrades
const boostIdx=globalThis.survivalDefs.modules.findIndex(m=>m.key==='boost')
guestGame.debug.unlockBlueprints()
guestGame.p.stash.metal=18;guestGame.p.stash.wires=10;guestGame.p.stash.battery=6
assert(guestGame.assemble('modules',boostIdx),'guest assembles own module')
assert(guestGame.p.equippedMods.includes('boost'),'guest module auto-equips when assembled')
guestGame.p.cargo.wood=4
hostGame.p.stash.metal=77
hostGame.p.rescued.push('weapons')
hostCoop.step(.1);await coopWait(50)
assert(guestGame.p.rescued.includes('weapons'),'shared NPC unlock syncs host -> guest')
const idlePkt=hostGame.buildWorldPacket()
assert(!idlePkt.structures&&!idlePkt.rescued&&!idlePkt.npcs&&!idlePkt.enemies&&!idlePkt.ed,'unchanged world ticks omit redundant structures/npcs/enemies')
assert.equal(guestGame.p.cargo.wood,4,'guest keeps own inventory after world sync')
assert.equal(hostGame.p.stash.metal,77,'host inventory independent of guest')
assert(guestGame.p.equippedMods.includes('boost')&&!hostGame.p.equippedMods.includes('boost'),'guest upgrades independent from host')
// Guest projectiles replicate visually to host
guestGame.p.arms=[0,0];guestGame.p.armTimers=[0,0];guestGame.p.energy=false
guestGame.tick(1/75,{fire:true,aim:0});await coopWait(50)
assert(hostGame.shots.some(s=>s.visual&&s.y>0&&Number.isFinite(s.dy)),'host receives guest muzzle height and trajectory')
// Harvesting is decided by the host, even if both peers finish simultaneously.
const beforeOre=guestGame.p.crystals
Object.assign(guestGame.p,{x:54,z:54})
guestGame.tick(.02,{})
guestGame.interact()
for(let i=0;i<15;i++)guestGame.tick(.02,{})
await coopWait(80)
assert(hostGame.map.destructibles[0].dead&&guestGame.map.destructibles[0].dead)
assert.equal(guestGame.p.crystals,beforeOre+2)
assert(!hostGame.applyRemoteScavenge(0),'duplicate claim refused')
assert.equal(hostGame.p.crystals,0)
// Disconnect cleans up both sides
guestCoop.disconnect();await coopWait(60)
assert.equal(hostCoop.state.peerCount,0,'disconnect removes guest from host')
assert.equal(hostGame.peers.size,0,'host clears partner mech')
const localSlot=globalThis.savesDebug.slotKey(1),priorSave=localStorage.getItem(localSlot)
guestGame.save()
assert.equal(localStorage.getItem(localSlot),priorSave,'a disconnected guest cannot overwrite the local slot')
assert.equal(guestGame.coopTint,null,'leaving co-op removes the guest mech tint')
hostCoop.disconnect();await coopWait(30)
assert.equal(hostGame.coopTint,null,'leaving co-op removes the host mech tint')
// Joining a PIN with no host retries a couple of times, then fails with a clear message (never hangs).
guestCoop.join('0000')
await coopWait(2800)
assert.equal(guestCoop.state.status,'error','joining a missing PIN ends in an error state')
assert.match(guestCoop.state.error,/No host found at PIN 0000/,'clear error when no host answers the PIN')
assert.equal(guestCoop.state.joinAttempt,3,'missing-PIN join retries before giving up')
console.log('PASS  PeerJS 4-PIN host/join, assembled base mechs, independent inventories/upgrades, shared NPC unlocks and shot sync')

// 10. Save slots: multiple independent saves, slot summaries, legacy migration, save-slot screen and co-op host slot picker.
{
	const S=globalThis.savesDebug
	const uiScreen=globalThis.mapDebug.screen
	for(let n=1;n<=S.SLOT_COUNT;n++)S.clearSlot(n)
	S.setActiveSlot(1)
	assert.equal(S.getActiveSlot(),1,'default active slot is 1')
	// Legacy single-save migration moves junkmech.island.v4 into slot 1.
	localStorage.setItem('junkmech.island.v4',JSON.stringify({p:{x:5,z:6,onFoot:false,hasMech:true,elapsed:410,crystals:7}}))
	assert.equal(S.firstEmptySlot(),1)
	S.migrateLegacySave()
	assert.equal(localStorage.getItem('junkmech.island.v4'),null,'legacy save key is removed after migration')
	assert.equal(S.slotSummary(1)?.hasMech,true,'legacy save migrated into slot 1')
	assert.equal(S.slotSummary(1)?.crystals,7)
	assert.equal(S.slotSummary(1)?.day,1,'slot summary reports the in-game day (elapsed / 900)')
	assert.equal(S.firstEmptySlot(),2,'next new game goes to the first empty slot')
	assert(S.anyCoopSlot(),'a slot with a built mech unlocks co-op')
	// Two independent slots: saving while slot 2 is active never touches slot 1.
	const flat=()=>({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){}})
	S.setActiveSlot(2)
	const sim=globalThis.test.simulation(flat(),()=>{})
	sim.start(null);sim.debug.completeIntro()
	sim.p.x=222;sim.p.z=333;sim.save()
	assert.equal(saved(1).p.x,5,'saving slot 2 leaves slot 1 untouched')
	assert.equal(saved(2).p.x,222,'slot 2 holds its own world')
	assert.equal(S.slotSummaries().filter(Boolean).length,2,'two slots now hold saves')
	assert.equal(S.slotSummary(2)?.hasMech,true)
	assert(S.slotSummary(2)?.savedAt>0,'saves record a timestamp for the slot list')
	// Deleting a slot clears only that slot.
	S.clearSlot(2)
	assert.equal(S.slotSummary(2),null,'deleted slot is empty')
	assert(S.slotSummary(1),'other slots survive a delete')
	// Save-slot screen: Load / Host Co-op / New Game / Delete for a mech save; New Game for empty slots.
	uiScreen('saves',game,0,undefined)
	let html=id('ui').innerHTML
	assert(html.includes('data-go="slot-load-1"')&&html.includes('data-go="slot-host-1"')&&html.includes('data-go="slot-del-1"'),'filled slot shows Load / Host Co-op / Delete')
	assert(html.includes('data-go="slot-new-1"')&&html.includes('data-go="slot-new-2"'),'New Game is offered for filled and empty slots')
	assert(html.includes('Save Slots')&&html.includes('SLOT 1'),'save-slot screen lists the slots')
	// An intro-only save (no mech yet) cannot host co-op.
	S.setActiveSlot(2)
	localStorage.setItem(S.slotKey(2),JSON.stringify({p:{x:1,z:2,onFoot:true,hasMech:false,elapsed:10}}))
	uiScreen('saves',game,0,undefined)
	html=id('ui').innerHTML
	assert(html.includes('data-go="slot-load-2"')&&!html.includes('data-go="slot-host-2"'),'slot without a built mech has no Host Co-op button')
	// Co-op host picker lists only hostable slots and shows which slot is being hosted.
	S.setActiveSlot(1);game.hostSlot=1
	globalThis.test.change('title');globalThis.test.change('coop')
	uiScreen('coop',game,0,undefined)
	html=id('ui').innerHTML
	assert(html.includes('Host 4-PIN Game · Slot 1'),'host button names the slot being hosted: '+html.slice(html.indexOf('coop-host')-60,html.indexOf('coop-host')+120))
	assert(html.includes('data-go="coop-slot-1"')&&!html.includes('data-go="coop-slot-2"'),'host picker lists only slots with a built base mech')
	assert(html.includes('class="slotChip on" data-go="coop-slot-1"'),'the selected host slot is highlighted')
	assert(html.includes('Hosting the world from <b>Slot 1</b>'),'host card explains which save slot will be hosted')
	// Title reflects the populated slot list.
	S.clearSlot(2);S.setActiveSlot(1)
	uiScreen('title',game,0,undefined)
	html=id('ui').innerHTML
	assert(html.includes('data-go="saves"')&&html.includes('Save Slots (1/4)'),'title shows the Save Slots entry with used/total count')
	assert(html.includes('Continue · Slot 1'),'title Continue names the active slot')
	assert(html.includes('data-go="coop"'),'co-op is unlocked on the title because slot 1 has a built mech')
	// Clean up slots for any later test.
	for(let n=1;n<=S.SLOT_COUNT;n++)S.clearSlot(n)
	S.setActiveSlot(1);game.hostSlot=1
	globalThis.test.change('play');step();screen('play')
	console.log('PASS  Save slots: 4 independent saves, legacy migration, summaries, save-slot screen and co-op host slot picker')
}

// Aliens must never occupy the same space as the mech (getting stuck underfoot where punches/guns whiff).
{
	const flat=()=>({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],introPiles:[],stepFlashes(){},destroyProp(){}})
	const sim=globalThis.test.simulation(flat(),()=>{})
	sim.start(null);sim.debug.completeIntro()
	sim.p.x=20;sim.p.z=20;sim.p.hp=sim.p.max=200;sim.p.fuel=100
	sim.enemies.length=0
	// Spawn a Hound directly underfoot at the mech's exact position.
	const hound={eid:999,x:20,z:20,k:3,tier:0,elite:false,baseId:-1,hp:50,max:50,speed:4.08,r:.52,damage:7,t:0,reload:1,flash:0,stun:0,bite:0,burn:0,yaw:0,gait:0,dead:false}
	sim.enemies.push(hound)
	for(let i=0;i<20;i++)sim.tick(.05,{dx:0,dz:0,fire:false})
	const minSep=sim.p.r+hound.r+.04
	const sep1=Math.hypot(hound.x-sim.p.x,hound.z-sim.p.z)
	assert(sep1>=minSep,`alien placed underfoot must be pushed outside mech radius (${sep1.toFixed(3)} < ${minSep.toFixed(3)})`)
	// Walk the mech directly toward the alien: they still cannot overlap.
	for(let i=0;i<25;i++){
		const vx=hound.x-sim.p.x,vz=hound.z-sim.p.z,vl=Math.hypot(vx,vz)||1
		sim.tick(.05,{dx:vx/vl,dz:vz/vl,fire:false})
	}
	const sep2=Math.hypot(hound.x-sim.p.x,hound.z-sim.p.z)
	assert(sep2>=minSep,`mech walking into alien must stay separated (${sep2.toFixed(3)} < ${minSep.toFixed(3)})`)
	// Punching toward the separated alien lands cleanly.
	const aimToHound=Math.atan2(hound.x-sim.p.x,hound.z-sim.p.z)
	const hpBefore=hound.hp
	for(let i=0;i<10;i++)sim.tick(.05,{dx:0,dz:0,aim:aimToHound,fire:true})
	assert(hound.hp<hpBefore,`punch toward separated alien should hit (hp ${hound.hp}/${hpBefore})`)
	console.log('PASS  Alien-mech non-overlap separation prevents underfoot trapping and keeps melee/guns able to hit')
}

// 11. Points of Interest (4 corner Radio Towers, Ambush Roadblocks, Wrecked Convoys, Derelict Cargo Ship, Distress Beacons) & Blueprint Progression.
{
	const pois=game.map.pois||[]
	assert.equal(pois.length,12,'island must place all 12 POIs')
	const towers=pois.filter(q=>q.type==='tower')
	assert.equal(towers.length,4,'4 corner Radio Towers placed')
	assert(towers.some(q=>q.x<0&&q.z<0),'NW Radio Tower in NW quadrant')
	assert(towers.some(q=>q.x>0&&q.z<0),'NE Radio Tower in NE quadrant')
	assert(towers.some(q=>q.x<0&&q.z>0),'SW Radio Tower in SW quadrant')
	assert(towers.some(q=>q.x>0&&q.z>0),'SE Radio Tower in SE quadrant')
	assert.equal(pois.filter(q=>q.type==='roadblock').length,3,'3 Ambush Roadblocks placed')
	assert.equal(pois.filter(q=>q.type==='convoy').length,2,'2 Wrecked Convoys placed')
	assert.equal(pois.filter(q=>q.type==='ship').length,1,'1 Derelict Cargo Ship placed')
	assert.equal(pois.filter(q=>q.type==='beacon').length,2,'2 Distress Beacons placed')

	const poiSim=globalThis.test.simulation(game.map,()=>{})
	poiSim.start(null);poiSim.debug.completeIntro();poiSim.enemies.length=0
	const pp=poiSim.p
	pp.rescued=['weapons','engineer','scientist']
	for(const k of matKeys)pp.stash[k]=200
	pp.crystals=50
	pp.x=homePos.x;pp.z=homePos.z;poiSim.tick(.02,{})
	// Starter module (Salvage radio) needs NO blueprint, while radar / Quadruped / Twin pipes require POI blueprints.
	assert(poiSim.assemble('modules',modIdx('radio')),'Salvage radio requires no blueprint')
	assert(!poiSim.assemble('modules',modIdx('radar')),'Long-range radar is locked behind NW Radio Tower blueprint')
	assert(!poiSim.assemble('legs',1),'Quadruped legs are locked behind Pine Valley Convoy blueprint')
	assert(!poiSim.assemble('guns',1),'Twin pipes is locked behind Highland Distress Beacon blueprint')

	// Repair NW Radio Tower: strictly spends mech cargo, dispatches Alien Dropship, counts down holdout, awards blueprint + sensor boost!
	const nw=pois.find(q=>q.id==='nw_tower')
	for(const k of matKeys)pp.cargo[k]=0
	pp.x=nw.x;pp.z=nw.z;poiSim.tick(.02,{})
	assert.equal(poiSim.near,nw,'standing at NW Radio Tower targets it for interaction')
	poiSim.interact()
	assert.equal(nw.state,'idle','POI repair requires resources in mech cargo, not Junkyard stash')
	for(const k of matKeys)pp.cargo[k]=20
	const metalBefore=pp.cargo.metal
	poiSim.interact()
	assert.equal(nw.state,'active','interacting with enough cargo repairs and activates the tower')
	assert(pp.cargo.metal<metalBefore,'repairing the tower spends required metal from mech cargo')
	assert(poiSim.dropships.length>0,'activating the tower dispatches an alien dropship')
	pp.cheats.invincible=true
	for(let i=0;i<16;i++)poiSim.tick(.1,{})
	assert(poiSim.enemies.some(e=>e.poiId===nw.id),'dropship deploys the alien swarm')
	for(let i=0;i<220;i++)poiSim.tick(.1,{})
	assert.equal(nw.state,'done','surviving the holdout completes the Radio Tower')
	assert(pp.blueprints.includes('bp_radar'),'completing NW Radio Tower awards bp_radar blueprint')
	assert.equal(poiSim.detectionRadius(),135,'repaired Radio Tower boosts base detection radius by +35 m')
	pp.x=homePos.x;pp.z=homePos.z;poiSim.tick(.02,{})
	assert(poiSim.assemble('modules',modIdx('radar')),'Long-range radar assembles once bp_radar is discovered')

	// Ambush Roadblock: triggers dropship ambush, clearing all ambushers completes it and unlocks bp_boost!
	const rb=pois.find(q=>q.id==='rb_west')
	pp.x=rb.x;pp.z=rb.z;poiSim.tick(.05,{})
	assert.equal(rb.state,'active','entering an Ambush Roadblock triggers the ambush')
	assert(poiSim.dropships.length>0,'roadblock ambush arrives via alien dropship')
	for(let i=0;i<16;i++)poiSim.tick(.1,{})
	const ambushers=poiSim.enemies.filter(e=>!e.dead&&e.poiId===rb.id)
	assert(ambushers.length>=5,'dropship deploys the roadblock ambush pack')
	for(const e of ambushers)e.dead=true
	poiSim.tick(.05,{})
	assert.equal(rb.state,'done','clearing all ambush aliens secures the roadblock')
	assert(pp.blueprints.includes('bp_boost'),'securing West Highway Roadblock awards bp_boost blueprint')

	// 30 m Junkyard build radius & 30 m Windmill electricity radius checks
	const fieldSim=globalThis.test.simulation({structures:[],scrap:[],destructibles:[],blocks:[],bases:[],rescueSites:[],pois:[],introPiles:[],stepFlashes(){},destroyProp(){}},()=>{})
	fieldSim.start(null);fieldSim.debug.completeIntro()
	for(const k of matKeys){fieldSim.p.stash[k]=100;fieldSim.p.cargo[k]=0}
	fieldSim.p.x=homePos.x+80;fieldSim.p.z=homePos.z
	assert(!fieldSim.placeDefense('barrier',homePos.x+84,homePos.z),'building >30m from Junkyard cannot pull from Junkyard stash')
	for(const k of matKeys)fieldSim.p.cargo[k]=60
	assert(fieldSim.placeDefense('windmill',homePos.x+84,homePos.z),'building >30m from Junkyard pulls from mech cargo')
	assert(fieldSim.placeDefense('turret',homePos.x+100,homePos.z),'turret 16m from windmill')
	assert(fieldSim.placeDefense('turret',homePos.x+125,homePos.z),'turret 41m from windmill')
	const nearTurret=fieldSim.defenses.find(d=>d.key==='turret'&&Math.abs(d.x-(homePos.x+100))<1)
	const farTurret=fieldSim.defenses.find(d=>d.key==='turret'&&Math.abs(d.x-(homePos.x+125))<1)
	assert.equal(nearTurret.powered,true,'turret within 30m of windmill is powered')
	assert.equal(farTurret.powered,false,'turret beyond 30m of windmill is offline')
	console.log('PASS  12 POIs, Dropships, Cargo/30m build & 30m power radius, and Blueprint progression')
}

// 12. East-West River split, 2 Boss-guarded Windmill Drawbridges, South/North NPC & Nexus placement.
{
	const brSim=globalThis.test.simulation(game.map,()=>{})
	brSim.start(null);brSim.debug.completeIntro()
	assert.equal(brSim.drawbridges.length,3,'3 drawbridges span the curved East-West river')
	const [westB,cityB,eastB]=brSim.drawbridges
	assert(westB.x<-300&&cityB.x===0&&eastB.x>300,'drawbridges sit at west, Foundry City center, and east ends of the river')
	// South vs North placement checks
	const wSite=game.map.rescueSites.find(s=>s.key==='weapons')
	const eSite=game.map.rescueSites.find(s=>s.key==='engineer')
	const sSite=game.map.rescueSites.find(s=>s.key==='scientist')
	const nexus=game.map.bases.find(b=>b.boss)
	assert(homePos.z>-110,'Junkyard is on the south half')
	assert(wSite.z>-110&&eSite.z>-110,'Weapons Specialist and Engineer are on the south half')
	assert(sSite.z<-150,'Scientist is on the north half')
	assert(nexus.z<-200,'Overlord Nexus is on the north half')
	// Each drawbridge starts raised and guarded by a Boss Alien
	assert(!westB.lowered&&!eastB.lowered,'drawbridges start raised')
	const westBoss=brSim.enemies.find(e=>!e.dead&&e.bridgeId===westB.id)
	assert(westBoss&&westBoss.boss,'West Drawbridge is guarded by a Boss Alien')
	// Building a Windmill alone (while boss is alive) does NOT lower the drawbridge
	for(const k of matKeys)brSim.p.cargo[k]=40
	brSim.p.x=westB.x;brSim.p.z=westB.z+25
	let placedMill=false
	for(const [ox,oz] of [[8,22],[-10,22],[12,25],[-12,25],[0,26],[14,20],[-14,20]]){
		if(brSim.placeDefense('windmill',westB.x+ox,westB.z+oz)){placedMill=true;break}
	}
	assert(placedMill,'place Windmill within 30 m of West Drawbridge')
	brSim.tick(.05,{})
	assert.equal(westB.lowered,false,'drawbridge stays raised while its Boss Alien is still alive')
	// Defeating the Boss Alien with the Windmill powered lowers the drawbridge!
	westBoss.dead=true
	brSim.tick(.05,{})
	assert.equal(westB.lowered,true,'defeating the Boss Alien + 1 Windmill within 30 m lowers the drawbridge')
	console.log('PASS  East-West river split, 2 Boss-guarded Windmill Drawbridges, and North/South NPC & Nexus placement')
}
