import {logo} from './logo.js'
import {dialImg} from './dial.js'
import {guns,basePieces,moduleLock,blueprintLock,energyGuns,infusions,modules,materials,materialKeys,saved,parts,survivorRoles,mechBuildCost,mechBuildTime,cinematicTime,CYCLE_LEN,YARD_BUILD_RADIUS} from './survival.js'
import {home,yaw,distance} from './island.js'
import {outline,lakeOutline,extent} from './ground.js'
import {elevation,shore,woodland,routes,piers,riverZ,riverHalfW} from './geography.js'
import {project,projectDir} from './view.js'
import {isMuted,getAudioSettings} from './audio.js'
import {HOTKEY_DEFS,getKey,keyLabel,keyGlyphName} from './hotkeys.js'
import {slotSummaries,getActiveSlot,slotDetail,SLOT_COUNT} from './saves.js'

export const GAME_VERSION='v0.10.0'
const ui=document.querySelector('#ui')
const id=k=>document.getElementById(k)

const icons={
	metal:'<path d="M9 1h6l1 3 3 1 3 5-2 2v3l1 2-4 4-3-1-2 2H8l-2-3H3l-2-6 2-2-1-3 4-4 2 1z"/><circle cx="11.7" cy="11.7" r="4" fill="#2b2129"/>',
	wood:'<path d="M3 7 17 3l4 5-14 4zm0 7 14-4 4 5-14 4z"/>',
	wires:'<path d="M7 4a5 5 0 0 1 10 0v2h3v3h-3v6h3v3h-3v2a5 5 0 0 1-10 0v-2H4v-3h3V9H4V6h3zm3 1v14h4V5z"/>',
	glass:'<path d="M12 2 21 9l-9 13L3 9zm0 3.4L6.6 9.5 12 17.6l5.4-8.1z"/>',
	battery:'<path d="M6 4h3v2h6V4h3v2h3v15H3V6h3zm2 6v2H6v2h2v2h2v-2h2v-2h-2v-2zm6 2v2h4v-2z"/>',
	gas:'<path d="M7 2h7l5 5v14H5V5l2-3zm1 3v3h5V5zm2 6-3 3 3 5 3-5z"/>',
	cargo:'<path d="M3 7 12 2l9 5v10l-9 5-9-5zm9-2.2L6.2 8 12 11.2 17.8 8zm-7 5.7v5.3l6 3.3v-5.3zm14 0-6 3.3v5.3l6-3.3z"/>',
	fist:'<path d="M6 10V6a2 2 0 0 1 4 0v3V5a2 2 0 0 1 4 0v4V6a2 2 0 0 1 4 0v7l-2 7H8l-4-6v-4a2 2 0 0 1 2-2z"/>',
	hull:'<path d="M12 2 22 6v6c0 4-5 8-10 11C7 20 2 16 2 12V6z"/><path fill="#4b3443" d="M11 6h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',
	pause:'<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
	play:'<path d="M5 2 22 12 5 22Z"/>',
	tool:'<path d="M22 5a7 7 0 0 1-8 9l-8 8c-3 2-6-1-4-4l8-8a7 7 0 0 1 9-8l-5 5 3 3z"/>',
	map:'<path d="M2 5 8 2v17l-6 3zm8-3 5 3v17l-5-3zm7 3 5-3v17l-5 3z"/>',
	close:'<path d="m4 7 3-3 5 5 5-5 3 3-5 5 5 5-3 3-5-5-5 5-3-3 5-5z"/>',
	full:'<path d="M2 2h8v3H5v5H2zm20 0v8h-3V5h-5V2zM2 22v-8h3v5h5v3zm20 0h-8v-3h5v-5h3z"/>',
	boost:'<path d="M2 4h6l6 8-6 8H2l6-8zm10 0h5l6 8-6 8h-5l6-8z"/>',
	crystal:'<path d="m12 1 5 7-5 14L7 8zM1 8l5 3 4 11-8-7zm22 0-5 3-4 11 8-7z"/>',
	soundOn:'<path d="M3 9h4l5-5v16l-5-5H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zm2.5-7.3-1.5 1.5a7.5 7.5 0 0 1 0 11.6L19 19.3a9.6 9.6 0 0 0 0-14.6z"/>',
	soundOff:'<path d="M3 9h4l5-5v16l-5-5H3zm13.6 3 2.7 2.7-1.4 1.4-2.7-2.7-2.7 2.7-1.4-1.4 2.7-2.7-2.7-2.7 1.4-1.4 2.7 2.7 2.7-2.7 1.4 1.4z"/>',
	coop:'<path d="M8 10a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm8 0a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zM2 19c0-3 3-5 6-5s6 2 6 5v2H2zm12 2v-2c0-1.6-.6-3-1.7-4 .8-.6 1.8-1 3.7-1 3 0 6 2 6 5v2z"/>',
	help:'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm.1 16.4a1.35 1.35 0 1 1 0-2.7 1.35 1.35 0 0 1 0 2.7zm2.4-6.4-1 .9c-.7.6-1 1.1-1 2h-2.1v-.5c0-.9.4-1.6 1.2-2.3l.6-.6c.3-.3.5-.7.5-1.1 0-.9-.7-1.5-1.7-1.5-1 0-1.7.6-1.8 1.7H8.1c.1-2.1 1.7-3.5 3.9-3.5 2.3 0 3.9 1.4 3.9 3.3 0 .8-.3 1.4-.9 1.6z"/>',
	gear:'<path d="M19.4 13a7.8 7.8 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.4h-4L10.6 6a7.6 7.6 0 0 0-1.7 1L6.5 6l-2 3.4 2 1.6a7.8 7.8 0 0 0 0 2l-2 1.6 2 3.4 2.4-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.4 1 2-3.4zM12 15.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z"/>',
	bug:'<path d="M8 8a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0zM3 9h4v2H3zm14 0h4v2h-4zM3 14h4v2H3zm14 0h4v2h-4zM9 2h2v4H9zm4 0h2v4h-2z"/>',
	exit:'<path d="M10 3H4v18h6v-2H6V5h4zm4.6 3.6L13.2 8l2.4 3H9v2h6.6l-2.4 3 1.4 1.4L19.8 12z"/>',
	enter:'<path d="M4 3h9v18H4zm2 2v14h5V5zm9 3 5 4-5 4v-3h-4v-2h4z"/>',
	pistol:'<path d="M3 6h15l4 2-1 4h-7l-1 3H8l1-3H6l-1 4H2zm7 2v2h3V8z"/>',
	missile:'<path d="M12 1.6c2.3 2.2 3.7 5.7 3.7 9.6l2.8 4.3v3.1l-3.2-1.5L12 22l-3.3-2.9-3.2 1.5v-3.1L8.3 11.2c0-3.9 1.4-7.4 3.7-9.6zm0 5.3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM9.4 19.1 12 20.9l2.6-1.8L12 17.6z"/>',
	robot:'<path d="M9 2h6v2h2v3h2v7h-2v4h-3v3h-2v-3h-2v3H7v-4H5V7h2V4h2zm1 6v3h1V8zm3 0v3h1V8z"/>',
	slots:'<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z"/>',
}

const icon=k=>`<svg class="icon mat-${k}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icons[k]||icons.metal}</svg>`
const square=(action,k,name,layout='')=>`<button aria-label="${name}" title="${name}" class="square" data-go="${action}"${layout?` data-layout="${layout}"`:''}>${icon(k)}</button>`
const btn=(action,label,k='play')=>`<button class="big" data-go="${action}">${icon(k)} ${label}</button>`
const close=square('back','close','Back')

// ---------------------------------------------------------------------------
// PromptFont control glyphs. Every hint shows the right art for the active device:
// `.in-kbm` = keyboard/mouse, `.in-pad` = gamepad, `.in-touch` = touch (body[data-input]).
// ---------------------------------------------------------------------------
const glyph=name=>`<i class="pf pf-${name}" aria-hidden="true"></i>`
const inKbm=html=>`<span class="in-kbm">${html}</span>`
const inPad=html=>`<span class="in-pad">${html}</span>`
const keyPrompt=(kb,padName)=>`${kb?inKbm(glyph(kb)):''}${padName?inPad(glyph(padName)):''}`
const kp=(kb,padName)=>`<span class="kp">${inKbm(glyph(kb))}${inPad(glyph(padName))}</span>`
// Resolve the PromptFont glyph (or key label fallback) for any remappable hotkey action ID.
const bindGlyph=actionId=>{
	const code=getKey(actionId),g=keyGlyphName(code)
	return g?glyph(g):`<kbd>${keyLabel(code)}</kbd>`
}
const bindPrompt=(actionId,padName)=>`${inKbm(bindGlyph(actionId))}${padName?inPad(glyph(padName)):''}`
const bindKp=(actionId,padName)=>`<span class="kp">${inKbm(bindGlyph(actionId))}${padName?inPad(glyph(padName)):''}</span>`

const help=()=>`<div class="guide">
	<b>${kp('keyboard-wasd','analog-l')}${kp('keyboard-arrows','xbox-dpad')}</b><span>Move (burns Gas) · push the stick fully to sprint</span>
	<b>${bindKp('sprint','xbox-left-trigger')}</b><span>Sprint (1.25× Gas drain)</span>
	<b>${inKbm(glyph('mouse-any')+glyph('mouse-left'))}${inPad(glyph('analog-r')+glyph('xbox-right-trigger'))}</b><span>Aim &amp; fire · upper torso always faces the mouse cursor on keyboard + mouse</span>
	<b>${bindKp('boost','xbox-b')}</b><span>Boost (needs Boost thrusters)</span>
	<b>${bindKp('use','xbox-a')}</b><span>Use: scavenge wrecks, rescue rooftop survivors, enter workshop, build mech</span>
	<b>${bindKp('mech','xbox-x')}</b><span>Exit / enter the mech anywhere</span>
	<b>${bindKp('repair','xbox-y')}</b><span>Repair the mech on foot (Metal + Wires + Wood)</span>
	<b>${bindKp('recall','xbox-right-shoulder')}</b><span>Return beacon module: teleport you &amp; the mech back to the Junkyard</span>
	<b>${bindKp('missiles','analog-r-click')}</b><span>Missile salvo module: arc 4 missiles onto your aim point · area blast · 12 s recharge</span>
	<b>${bindKp('inventory','analog-l-click')}</b><span>Open parts inventory &amp; cargo</span>
	<b>${bindKp('map','xbox-view')}${bindKp('pause','xbox-menu')}</b><span>Island map / pause</span>
</div><p class="credit">Gamepad (standard mapping): left stick move · right stick aim · RT fire · LT sprint · A use · B boost · X exit/enter mech · Y repair · RB recall · L3 inventory · R3 missile salvo · View map · Menu pause. Menus: D-pad/stick jumps to the nearest button, LB/RB switch workshop tabs, left stick rotates the workshop preview.<br>PromptFont by Yukari "Shinmera" Hafner · shinmera.com/promptfont · SIL OFL</p>`
const notes=()=>`<p>You start with twin hydraulic <b>Wrecking Fists</b> and no guns. Scavenge cars, fuel tankers and town gas stations for <b>Gas</b>—it fills your mech's fuel tank first, and any overflow is stored as a <b>Gas</b> resource that auto-pours when Fuel drops low. Haul salvaged <b>Metal, Wood, Wires, Glass, Batteries &amp; Gas</b> back to the Junkyard pad. Build a <b>Salvage radio</b> module to reveal POIs and track rooftop survivors in danger—escort them home and discover <b>Blueprints</b> at POIs to unlock <b>weapons</b>, <b>legs &amp; chassis</b>, <b>modules</b>, and <b>crystal infusing</b> at the workshop. Look for violet outcrops around strongholds. Each yields 1–2 crystals, even with a full hold. Sidestep the purple line before a Crusher fires.</p><p><b>On foot:</b> press <b>Exit Mech</b> (${bindPrompt('mech','xbox-x')}) anywhere to step out with your unlimited-ammo <b>pistol</b>. Your inventory is shared with the mech, and you can scavenge wrecks on foot. Stand beside a damaged mech and press <b>Repair</b> (${bindPrompt('repair','xbox-y')}) to patch it over time using Metal, Wires &amp; Wood—the worse the damage, the more it costs and the longer it takes. Without a <b>Command uplink</b> module the mech stays parked where you left it. Crystal modules (Xeno scanner, Command uplink, Return beacon, Roof sentry turret) require the Scientist rescued.</p>`

function armName(p,wId){
	if(wId<0)return 'Wrecking fist'
	return (p.energy?energyGuns:guns)[wId]?.name||'Wrecking fist'
}

function loadoutSummary(p){
	const l=p.arms[0]<0?'Fist':(p.energy?energyGuns:guns)[p.arms[0]].name
	const r=p.arms[1]<0?'Fist':(p.energy?energyGuns:guns)[p.arms[1]].name
	return l==='Fist'&&r==='Fist'?'Twin Wrecking Fists':`L: ${l}  ·  R: ${r}`
}

function recipeBadges(cost,pool,crystals=0,haveCrystals=0){
	const entries=Object.entries(cost||{})
	if(!entries.length&&!crystals)return '<span class="tag free">Starter</span>'
	return `<span class="recipe">${entries.map(([k,n])=>{
		const ok=(pool?.[k]||0)>=n
		return `<b class="ing ${ok?'ok':'short'}" title="${materials[k].name}">${icon(k)}${n}</b>`
	}).join('')}${crystals?`<b class="ing ${(haveCrystals||0)>=crystals?'ok':'short'}" title="Alien crystals">${icon('crystal')}${crystals}</b>`:''}</span>`
}

function missingText(cost,pool,crystals=0,haveCrystals=0){
	const miss=Object.entries(cost||{}).filter(([k,n])=>(pool?.[k]||0)<n).map(([k,n])=>`${n-(pool?.[k]||0)} ${materials[k].name}`)
	if(crystals>(haveCrystals||0))miss.push(`${crystals-(haveCrystals||0)} crystal${crystals-(haveCrystals||0)===1?'':'s'}`)
	return miss.length?'Need '+miss.join(', '):'Ready'
}

function stashStrip(game){
	const total=game.totalParts()
	return `<div class="stashBar">${materialKeys.map(k=>`<span title="${materials[k].name}">${icon(k)}<b>${total[k]||0}</b></span>`).join('')}<span class="charge" title="Alien crystals">${icon('crystal')}<b>${game.p.crystals}</b></span></div>`
}

function tabs(mode,p){
	const names={garage:'Modules',weapons:'Arms',legs:'Legs',chassis:'Chassis',infuse:'Infuse'}
	// Hide workshop tabs whose entire discipline is still locked behind an unrescued NPC.
	const keys=Object.keys(names).filter(k=>k!=='infuse'||p?.rescued?.includes('scientist'))
	return `<div class="tabs">${keys.map(key=>mode===key
		?`<b>${names[key]}</b>`
		:`<button data-go="${key==='garage'?'upgrades':key}">${names[key]}</button>`).join('')}</div>`
}

// Modules that cannot yet be built because their required NPC isn't rescued (or, for the flux shield,
// because the crystal infusion hasn't unlocked it) are hidden from the workshop list entirely.
function moduleVisible(m,p){
	if(m.requires&&!p.rescued.includes(m.requires))return false
	if(m.key==='shield'&&!(p.infusions.shield&&p.rescued.includes('scientist')))return false
	return true
}

function modulesBay(game,preview){
	const {p}=game,pool=game.totalParts()
	const visible=modules.map((m,i)=>({m,i})).filter(({m})=>moduleVisible(m,p))
	const cur=visible.find(v=>v.i===preview)||visible[0]
	const idx=cur.i,mod=cur.m
	const cry=mod.crystals||0
	const isBuilt=p.assembled.modules.includes(mod.key)
	const isEquipped=p.equippedMods.includes(mod.key)
	const affordable=game.canAfford(mod.cost)&&(p.crystals||0)>=cry

	const rows=visible.map(({m,i})=>{
		const built=p.assembled.modules.includes(m.key)
		const eq=p.equippedMods.includes(m.key)
		const lock=moduleLock(m,p)
		const state=lock?'<span class="tag">Locked</span>':eq?'<span class="tag eq">Equipped</span>':built?'<span class="tag built">Assembled</span>':recipeBadges(m.cost,pool,m.crystals||0,p.crystals||0)
		return `<button class="row ${i===idx?'chosen':''}" data-go="select${i}" aria-pressed="${i===idx}">
			<span>${m.name}<em>${m.desc}</em></span><strong>${state}</strong></button>`
	}).join('')

	const lock=moduleLock(mod,p)
	const mainAction=lock?`<button class="big" disabled>${lock}</button>`:isEquipped
		?btn('mod-toggle','Unequip module','tool')
		:isBuilt
		?btn('mod-toggle','Equip module','tool')
		:affordable
		?btn('assemble-modules','Assemble module','tool')
		:`<button class="big" disabled>${missingText(mod.cost,pool,cry,p.crystals||0)}</button>`

	return `<small>JUNKYARD WORKBENCH</small><h2>Modules</h2>${stashStrip(game)}${tabs('garage',p)}
		<div class="rows moduleGrid">${rows}</div>
		<div class="benchFoot"><p class="fitHint">New modules equip automatically. Incompatible modules stay in storage.</p>${mainAction}</div>`
}

function outfitter(game,slot,preview){
	const {p}=game,pool=game.totalParts()
	const locked=!p.rescued.includes('engineer')
	// Alternate legs/chassis are hidden until the Engineer is rescued (only the starter frame is shown).
	const visible=parts[slot].map((part,i)=>({part,i})).filter(({i})=>i===0||!locked)
	const cur=visible.find(v=>v.i===preview)||visible[0]
	const idx=cur.i,part=cur.part
	const built=p.assembled[slot].includes(idx)
	const fitted=idx===p[slot]
	const affordable=game.canAfford(part.cost)

	const hoverLocked=pl=>slot==='legs'&&!!pl.hover&&!p.infusions.hover
	const rows=visible.map(({part:pl,i})=>{
		const {name,desc,cost}=pl
		const bpLock=i>0?blueprintLock(slot,i,p):''
		const state=p[slot]===i?'<span class="tag eq">Equipped</span>':p.assembled[slot].includes(i)?'<span class="tag built">Assembled</span>':bpLock?'<span class="tag">Blueprint</span>':recipeBadges(cost,pool)
		return `<button class="row ${i===idx?'chosen':''}" data-go="select${i}" aria-pressed="${i===idx}">
			<span>${name}<em>${desc}</em></span><strong>${state}</strong></button>`
	}).join('')

	const hoverNeedsInfusion=hoverLocked(part)
	const bpLock=idx>0?blueprintLock(slot,idx,p):''
	const action=bpLock
		?`<button class="big" disabled>${bpLock}</button>`
		:hoverNeedsInfusion
		?`<button class="big" disabled>${icon('crystal')} Infuse Anti-grav core to unlock Hover legs</button>`
		:fitted
		?btn('back','Back outside')
		:built
		?btn('fit','Equip '+part.name,'tool')
		:affordable
		?btn('assemble-'+slot,'Assemble '+part.name,'tool')
		:`<button class="big" disabled>${missingText(part.cost,pool)}</button>`

	const note=locked
		?'<p class="lockNote">Rescue the Engineer from a rooftop to unlock alternate '+slot+'.</p>'
		:slot==='legs'&&!p.infusions.hover
		?'<p class="fitHint">Hover legs also need the Anti-grav core from the Crystal Infuser.</p>'
		:'<p class="fitHint">Assemble from parts — new parts auto-equip onto the mech; swap or equip older ones anytime.</p>'

	return `<small>JUNKYARD WORKBENCH</small><h2>${slot==='legs'?'Legs':'Chassis'}</h2>${stashStrip(game)}${tabs(slot,p)}
		<div class="rows">${rows}</div>
		<div class="benchFoot">${note}${action}</div>`
}

// Dual-Arm Weapons Bay: install up to 2 guns (Left Arm & Right Arm), or keep hydraulic Wrecking Fists!
function weaponsBay(game,preview){
	const {p}=game,pool=game.totalParts()
	const armSlot=game.selectedArm??1
	const armLabel=armSlot===0?'Left Arm':'Right Arm'
	const list=p.energy?energyGuns:guns
	// preview: 0..guns.length-1 = gun blueprints; guns.length = Wrecking fist (-1)
	const FIST=guns.length
	const weaponsLocked=!p.rescued.includes('weapons')
	// Guns cannot be built until the Weapons Specialist is rescued, so they are hidden from the workshop until then.
	const idx=weaponsLocked?FIST:(preview===FIST?FIST:Math.min(FIST-1,Math.max(0,preview)))

	const armPicker=`<div class="armSwitch">
		<button class="${armSlot===0?'activeArm':''}" data-go="arm0"><small>LEFT ARM</small><b>${armName(p,p.arms[0])}</b></button>
		<button class="${armSlot===1?'activeArm':''}" data-go="arm1"><small>RIGHT ARM</small><b>${armName(p,p.arms[1])}</b></button>
	</div>`

	const gunRows=weaponsLocked?'':list.map((w,i)=>{
		const count=p.gunCounts[i]||0
		const onThis=p.arms[armSlot]===i
		const onOther=p.arms[1-armSlot]===i
		const gBpLock=blueprintLock('guns',i,p)
		const badge=onThis&&onOther
			?'<span class="tag eq">Both arms (2/2)</span>'
			:onThis
			?`<span class="tag eq">${armLabel} (${count}/2)</span>`
			:count>=2
			?'<span class="tag built">Built 2/2</span>'
			:count===1&&onOther
			?`<span class="dualBadge"><span class="tag built">1/2 on ${armSlot===0?'Right':'Left'}</span>${recipeBadges(guns[i].cost,pool)}</span>`
			:count===1
			?'<span class="tag built">Built 1/2</span>'
			:gBpLock
			?'<span class="tag">Blueprint</span>'
			:recipeBadges(guns[i].cost,pool)
		return `<button class="row ${i===idx?'chosen':''}" data-go="select${i}" aria-pressed="${i===idx}">
			<span>${w.name}<em>${w.desc}${count===1?' · Assemble a 2nd copy to mount on both arms':''}</em></span><strong>${badge}</strong></button>`
	}).join('')

	const fistFitted=p.arms[armSlot]===-1
	const fistRow=`<button class="row ${idx===FIST?'chosen':''}" data-go="select${FIST}" aria-pressed="${idx===FIST}">
		<span>Wrecking fist<em>Heavy hydraulic melee punch (no ammo or slot required)</em></span>
		<strong>${fistFitted?`<span class="tag eq">${armLabel}</span>`:'<span class="tag free">Built-in</span>'}</strong></button>`

	let action=''
	if(idx===FIST){
		action=fistFitted?btn('back','Back outside'):btn('unequip-arm','Fit Wrecking Fist on '+armLabel,'fist')
	}else{
		const baseGun=guns[idx],shownGun=list[idx]
		const count=p.gunCounts[idx]||0
		const onThis=p.arms[armSlot]===idx
		const onOther=p.arms[1-armSlot]===idx
		const affordable=game.canAfford(baseGun.cost)

		const otherLabel=armSlot===0?'Right Arm':'Left Arm'
		if(onThis){
			// Mounted on this arm: can assemble a 2nd copy right here for the other arm, mount an already-built 2nd copy on the other arm, or strip back to fist!
			action=count<2
				?`<div class="dualAct">${affordable?btn('assemble-guns','Assemble 2nd '+baseGun.name+' (for '+otherLabel+')','tool'):`<button class="big" disabled>2nd copy: ${missingText(baseGun.cost,pool)}</button>`}<button class="miniAct" data-go="unequip-arm">${icon('fist')} Remove from ${armLabel}</button></div>`
				:!onOther
				?`<div class="dualAct">${btn('equip-other-arm','Mount 2nd '+shownGun.name+' on '+otherLabel,'tool')}<button class="miniAct" data-go="unequip-arm">${icon('fist')} Remove from ${armLabel}</button></div>`
				:btn('unequip-arm','Remove from '+armLabel,'fist')
		}else if(count>0&&(!onOther||count>=2)){
			// Free assembled copy ready to mount on this arm!
			action=btn('equip-arm','Mount '+shownGun.name+' on '+armLabel,'tool')
		}else if(count===1&&onOther){
			// 1 copy is on the other arm: always show Assemble 2nd Copy (enabled or showing missing parts) + Move option!
			action=`<div class="dualAct">${affordable?btn('assemble-guns','Assemble 2nd '+baseGun.name+' for '+armLabel,'tool'):`<button class="big" disabled>2nd copy: ${missingText(baseGun.cost,pool)}</button>`}<button class="miniAct" data-go="equip-arm">Move from ${otherLabel} instead</button></div>`
		}else{
			const gBpLock=blueprintLock('guns',idx,p)
			action=gBpLock
				?`<button class="big" disabled>${gBpLock}</button>`
				:affordable
				?btn('assemble-guns','Assemble '+baseGun.name,'tool')
				:`<button class="big" disabled>${missingText(baseGun.cost,pool)}</button>`
		}
	}

	// Energy-mode toggle only appears when it can actually be used (fused, or Scientist rescued to unlock it).
	const energyBtn=p.infusions.weapon
		?`<button class="togglePower" data-go="power">${p.energy?'Energy':'Ballistic'} &nbsp; ⇄ &nbsp; Switch to ${p.energy?'ballistic':'energy'}</button>`
		:(p.rescued.includes('scientist')?`<button class="togglePower" data-go="infuse">${icon('crystal')} Unlock energy weapons · 6</button>`:'')

	return `<small>JUNKYARD WORKBENCH</small><h2>Arm Mounts</h2>${stashStrip(game)}${tabs('weapons',p)}
		${armPicker}
		${energyBtn}
		<div class="rows compactRows">${gunRows}${fistRow}</div>
		<div class="benchFoot">${weaponsLocked?'<p class="lockNote">Rescue the Weapons Specialist from a rooftop to unlock weapon crafting.</p>':'<p class="fitHint">Guns can only be mounted or swapped here at the Junkyard.</p>'}${action}</div>`
}

function infusionBay(game,preview){
	const {p}=game
	const locked=!p.rescued.includes('scientist')
	const hasEngineer=p.rescued.includes('engineer')
	const needsEngineer=inf=>inf.key==='hover'&&!hasEngineer
	// Hover-leg infusion can't be built without the Engineer, so it is hidden from the bench until then.
	const visible=infusions.map((inf,i)=>({inf,i})).filter(({inf})=>locked||!needsEngineer(inf))
	const cur=visible.find(v=>v.i===preview)||visible[0]
	const idx=cur.i,selected=cur.inf
	const cost=selected.cost-p.crystals
	const rows=visible.map(({inf,i})=>{
		const {name,key,cost,desc}=inf
		const badge=p.infusions[key]?`<span class="tag eq">${key==='shield'||key==='hover'?'Unlocked':'Fused'}</span>`
			:`${icon('crystal')}${cost}`
		return `<button class="row ${i===idx?'chosen':''}" data-go="select${i}" aria-pressed="${i===idx}">
			<span>${name}<em>${desc}</em></span><strong>${badge}</strong></button>`
	}).join('')
	const action=locked?`<button class="big" disabled>Rescue the Scientist to unlock</button>`
		:p.infusions[selected.key]?btn('back','Back outside')
		:selected.key==='drive'&&!p.equippedMods.includes('boost')?'<button class="big" disabled>Equip Boost thrusters</button>'
		:cost>0?`<button class="big" disabled>Need ${cost} more ${cost===1?'crystal':'crystals'}</button>`
		:btn('fuse','Infuse · '+selected.cost,'crystal')
	const hint=locked?'<p class="lockNote">Rescue the Scientist from a rooftop to unlock crystal infusing.</p>'
		:selected.key==='shield'?'<p class="fitHint">Unlocks the Flux shield emitter in the Modules bench: 40 shield HP, then a 10 s restart cooldown if it breaks.</p>'
		:selected.key==='hover'?'<p class="fitHint">Unlocks Hover legs at the Legs bench.</p>'
		:'<p class="fitHint">Harvest violet outcrops near strongholds for 1–2 crystals or hunt infused aliens for 1.</p>'
	return `<small>JUNKYARD WORKBENCH</small><h2>Infuse <span class="money charge">${icon('crystal')} ${p.crystals}</span></h2>${tabs('infuse',p)}
		<div class="rows">${rows}</div>
		<div class="benchFoot">${hint}${action}</div>`
}

function inventoryModal(game){
	const {p}=game
	const used=game.cargoUsed(),cap=game.cargoMax()
	const pourBtn=n=>n>0?`<button class="dropBtn pourBtn" title="Pour 1 Gas into the mech fuel tank (+40 Fuel)" data-go="refuel">+</button>`:''
	const cargoCells=materialKeys.map(k=>{
		const n=p.cargo[k]||0
		return `<div class="invCell ${n?'has':''}">
			<span>${icon(k)} ${materials[k].name}</span>
			<div><b>${n}</b>${k==='gas'?pourBtn(n):''}${n>0?`<button class="dropBtn" title="Jettison 1 ${materials[k].name}" data-go="drop-${k}">−</button>`:''}</div>
		</div>`
	}).join('')
	const stashCells=materialKeys.map(k=>{
		const n=p.stash[k]||0
		return `<div class="invCell ${n?'has':''}"><span>${icon(k)} ${materials[k].name}</span><div>${k==='gas'?pourBtn(n):''}<b>${n}</b></div></div>`
	}).join('')+`<div class="invCell charge ${p.crystals?'has':''}"><span>${icon('crystal')} Alien Crystals</span><b>${p.crystals}</b></div>`

	const modNames=p.equippedMods.length
		?p.equippedMods.map(k=>modules.find(m=>m.key===k)?.name||k).join(', ')
		:'None equipped'

	return `<div class="cover"><div class="panel invPanel">${close}
		<div class="invHead">
			<div><small>TAB · FIELD MANIFEST</small><h2>Parts Inventory</h2></div>
			<div class="invBadges">
				<span class="invBadge fuel">${icon('gas')} Tank <b>${Math.round(p.fuel)} / ${p.maxFuel}</b></span>
				<span class="invBadge">${icon('cargo')} Cargo <b>${used} / ${cap}</b></span>
				<span class="invBadge charge">${icon('crystal')} Crystals <b>${p.crystals}</b></span>
			</div>
		</div>
		<div class="invCols">
			<section class="invBox">
				<h3>${icon('cargo')} Mech Cargo Hold <strong>${used} / ${cap}</strong></h3>
				<div class="invGrid">${cargoCells}</div>
			</section>
			<section class="invBox">
				<h3>${icon('tool')} Junkyard Storage <strong>Safe</strong></h3>
				<div class="invGrid">${stashCells}</div>
			</section>
		</div>
		<p class="invNote">Gas fills the tank first; overflow is stored as Gas and auto-pours when Fuel drops below 40. Tap <b>+</b> or press ${keyPrompt('keyboard-f','xbox-left-shoulder')} to pour a can (+40 Fuel). Unload cargo at the yellow Junkyard pad to move it into Storage. Jettisoned (−) parts stay on the ground where they fall.</p>
		<div class="loadoutStrip">
			<span><b>Left Arm:</b> ${armName(p,p.arms[0])}</span>
			<span><b>Right Arm:</b> ${armName(p,p.arms[1])}</span>
			<span><b>Frame:</b> ${parts.chassis[p.chassis].name} / ${parts.legs[p.legs].name}</span>
			<span><b>Modules:</b> ${modNames}</span>
		</div>
		${btn('back','Resume','play')}
	</div></div>`
}

function debugLockPanel(game){
	const pin=game.debugPin||'',err=game.debugPinErr||''
	const pad=[1,2,3,4,5,6,7,8,9,'clear',0,'back'].map(k=>{
		if(k==='clear')return `<button class="key" data-go="dbgpin-clear">CLR</button>`
		if(k==='back')return `<button class="key" data-go="dbgpin-back">⌫</button>`
		return `<button class="key" data-go="dbgpin-${k}">${k}</button>`
	}).join('')
	return `<div class="cover"><div class="panel dbgLockPanel">
		<small>TESTING TOOLS</small>
		<h2>Debug Passcode</h2>
		<p>Enter the 4-digit passcode to unlock the Debug Menu.</p>
		${pinBoxes(pin)}
		${err?`<div class="coopErr">${err}</div>`:''}
		<div class="keypad">${pad}</div>
		<div class="dbgFoot">${btn('back','Cancel','close')}</div>
	</div></div>`
}

function debugPanel(game){
	const speed=game.debug.mechSpeed
	const {p}=game
	const roleRows=Object.entries(survivorRoles).map(([key,info])=>{
		const on=p.rescued.includes(key)
		return `<button class="row" data-go="debug-role-${key}-${on?'off':'on'}"><span>${info.role} · ${info.name}<em>${info.unlock} — ${on?'unlocked, click to lock':'locked, click to unlock'}</em></span><strong>${on?'<span class="tag eq">Unlocked</span>':'<span class="tag locked">Locked</span>'}</strong></button>`
	}).join('')
	const modCount=modules.filter(m=>p.equippedMods.includes(m.key)).length
	return `<div class="dbgHead"><small>TESTING TOOLS</small><h2>Debug Menu</h2></div>
		<div class="dbgGrid">
			<section class="dbgSec"><h3>Unlock roles</h3><div class="rows compactRows">${roleRows}</div>
				<div class="dbgBtns"><button class="miniAct" data-go="debug-unlock-all">Unlock all roles</button><button class="miniAct" data-go="debug-lock-all">Lock all roles</button></div>
			</section>
			<section class="dbgSec"><h3>Cheats</h3>
			<label class="dbgSpeed" for="mechSpeed">Mech speed
				<output id="mechSpeedValue" for="mechSpeed">${speed}×</output>
				<input id="mechSpeed" type="range" min="1" max="10" step="0.5" value="${speed}">
			</label>
			<div class="dbgBtns">
				<button class="miniAct" data-go="debug-supplies">+50 all materials</button>
				<button class="miniAct" data-go="debug-crystals">+30 crystals</button>
				<button class="miniAct" data-go="debug-refill">Refill hull / fuel / boost</button>
				<button class="miniAct" data-go="debug-kill-guards">Clear rooftop guards</button>
				<button class="miniAct" data-go="debug-tp-marker">Teleport to Marker</button>
				<button class="miniAct" data-go="debug-all-mods">Fit compatible modules (${modCount}/${modules.length})</button>
				<button class="miniAct ${p.cheats?.invincible?'on':''}" data-go="debug-invincible">Invincible: ${p.cheats?.invincible?'ON':'OFF'}</button>
				<button class="miniAct ${p.cheats?.infiniteFuel?'on':''}" data-go="debug-infinite-fuel">Infinite fuel: ${p.cheats?.infiniteFuel?'ON':'OFF'}</button>
				<button class="miniAct ${p.cheats?.freeBuild?'on':''}" data-go="debug-free-build">No build cost: ${p.cheats?.freeBuild?'ON':'OFF'}</button>
				<button class="miniAct" data-go="debug-weather">Weather: ${(game.weather?.state||'clear').toUpperCase()}</button>
			</div>
			<p class="fitHint">Debug unlocks and cheats are applied to the current save immediately.</p></section>
		</div>
		<div class="dbgFoot">${btn('back','Back','play')}</div>`
}

function moduleButtons(edit=false){
	const button=(id,key,symbol,label,title)=>{
		const attrs=edit?'data-edit':`id="${id}Btn" data-go="${key}" title="${title}" hidden`
		return `<button type="button" class="chip ${id}Chip${edit?' layoutItem':''}" data-layout="${key}" ${attrs}>${icon(symbol)}<span>${label}</span>${edit?'<b>Ready</b>':`<b id="${id}Txt"></b>`}</button>`
	}
	return button('recall','recall','crystal','Recall','Return to the Junkyard · 5 minute recharge')+
		button('missile','missiles','missile','Missiles','Missile salvo at aim point (V / R3) · 12 s recharge')
}

function minimap(edit=false){
	return `<div class="miniGroup${edit?' layoutItem':''}" data-layout="minimap"${edit?' data-edit':''}>
		<button type="button" class="minimap" ${edit?'aria-label="Move minimap"':'data-go="map" aria-label="Island map"'}><canvas id="mini" width="280" height="280"></canvas></button>
		<div id="clock"></div>
	</div>`
}

function settingsTabs(tab){
	const t=(id,label)=>tab===id?`<b class="setTab on">${label}</b>`:`<button class="setTab" data-go="settab-${id}">${label}</button>`
	return `<div class="tabs setTabs">${t('layout','HUD Layout')}${t('hotkeys','Hotkeys')}${t('audio','Audio')}</div>`
}

function hotkeysSettingsPanel(game){
	const rebinding=game.rebinding||''
	const row=d=>{
		const listening=rebinding===d.id
		const code=getKey(d.id)
		const g=keyGlyphName(code)
		const badge=listening?'Press any key…':(g?`${glyph(g)} <span>${keyLabel(code)}</span>`:keyLabel(code))
		return `<button class="hkRow${listening?' listening':''}" data-go="bind-${d.id}"><span>${d.label}</span><b class="hkKey">${badge}</b></button>`
	}
	const coreRows=HOTKEY_DEFS.filter(d=>d.group==='core').map(row).join('')
	const modRows=HOTKEY_DEFS.filter(d=>d.group==='module').map(row).join('')
	const buildRows=HOTKEY_DEFS.filter(d=>d.group==='build').map(row).join('')
	return `<div class="cover"><div class="panel setPanel">
		<div class="dbgHead"><small>SETTINGS</small><h2>Controls &amp; Hotkeys</h2></div>
		${settingsTabs('hotkeys')}
		<p class="setNote">${rebinding?'Press a key to assign it, or press <b>Esc</b> to cancel.':'Click any control to remap it. Module actions and Base Building have their own dedicated keys.'}</p>
		<div class="hkGrid">
			<section class="dbgSec"><h3>Core Controls</h3><div class="hkList">${coreRows}</div></section>
			<section class="dbgSec"><h3>Module Actions</h3><div class="hkList">${modRows}</div><h3 style="margin-top:10px">Base Building</h3><div class="hkList">${buildRows}</div><p class="setNote">Scroll the mouse wheel to rotate the selected piece.</p></section>
		</div>
		<div class="settingsBtns">
			<button class="textbtn" data-go="hotkeys-reset">Reset Hotkeys</button>
			<button class="textbtn" data-go="back">Done</button>
		</div>
	</div></div>`
}

function audioSettingsPanel(){
	const a=getAudioSettings()
	const snd=a.muted?'soundOff':'soundOn'
	const pct=v=>Math.round((v??1)*100)
	const slider=(id,label,val)=>`<label class="dbgSpeed audRow" for="aud-${id}"><span>${label}</span><output id="aud-${id}-val" for="aud-${id}">${pct(val)}%</output><input id="aud-${id}" type="range" min="0" max="100" step="1" value="${pct(val)}"></label>`
	return `<div class="cover"><div class="panel setPanel audPanel">
		<div class="dbgHead"><small>SETTINGS</small><h2>Game Audio</h2></div>
		${settingsTabs('audio')}
		<div class="audBox">
			${slider('master','Master Volume',a.master)}
			${slider('sfx','Sound Effects',a.sfx)}
			${slider('engine','Engine & Mech Loops',a.engine)}
		</div>
		<div class="settingsBtns">
			<button class="textbtn" data-go="sound">${icon(snd)} Sound: ${a.muted?'Muted':'On'}</button>
			<button class="textbtn" data-go="audio-test">Test Sound</button>
			<button class="textbtn" data-go="audio-reset">Reset Audio</button>
			<button class="textbtn" data-go="back">Done</button>
		</div>
	</div></div>`
}

function settingsPanel(game){
	const tab=game.settingsTab||'layout'
	if(tab==='hotkeys')return hotkeysSettingsPanel(game)
	if(tab==='audio')return audioSettingsPanel()
	const snd=isMuted()?'soundOff':'soundOn'
	return `<div class="settingsStage">
		<div class="settingsHead">
			<small>SETTINGS</small><h2>Controls &amp; Layout</h2>
			${settingsTabs('layout')}
			<p>Drag the minimap, joysticks or buttons to move them. Positions save automatically.</p>
			<div class="settingsBtns">
				<button class="textbtn" data-go="sound">${icon(snd)} Sound: ${isMuted()?'Off':'On'}</button>
				<button class="textbtn" data-go="layout-reset">Reset controls</button>
				<button class="textbtn" data-go="back">Done</button>
			</div>
		</div>
		<div class="topright">
			<button type="button" class="square layoutItem" data-layout="sound" data-edit aria-label="Sound">${icon(snd)}</button>
			<button type="button" class="square layoutItem" data-layout="map" data-edit aria-label="Map">${icon('map')}</button>
			<button type="button" class="square layoutItem" data-layout="pause" data-edit aria-label="Pause">${icon('pause')}</button>
		</div>
		${minimap(true)}
		${moduleButtons(true)}
		<div class="twinStick leftStick layoutItem" data-layout="moveStick" data-edit><span>MOVE</span><i></i></div>
		<div class="twinStick rightStick layoutItem" data-layout="aimStick" data-edit><span>AIM / FIRE</span><i></i></div>
		<div class="boost layoutItem" data-layout="boost" data-edit><button id="dash" type="button">${icon('boost')}<span>Boost</span></button></div>
		<button type="button" class="action layoutItem" data-layout="action" data-edit><span>Scavenge / Rescue</span></button>
		<button type="button" class="mechBtn layoutItem" data-layout="mechToggle" data-edit>${icon('robot')}<span>Exit Mech</span><b class="in-kbm">${bindGlyph('mech')}</b><b class="in-pad">${glyph('xbox-x')}</b></button>
		<div class="hotkeys layoutItem" data-layout="inventory" data-edit><button type="button" class="chip bagChip">${icon('cargo')}<b class="in-kbm">${bindGlyph('inventory')}</b><b class="in-pad">${glyph('analog-l-click')}</b><span>Cargo</span></button></div>
	</div>`
}

function pinBoxes(str=''){
	return `<div class="pinBoxes">${[0,1,2,3].map(i=>{
		const ch=str[i]||''
		return `<span class="pinSlot ${ch?'filled':i===str.length?'active':''}">${ch||'·'}</span>`
	}).join('')}</div>`
}

function coopPanel(game,coop){
	const st=coop?.state||{role:'none',status:'idle',pin:'',joinInput:'',error:'',peerCount:0}
	const active=st.role!=='none'&&(st.status==='hosting'||st.status==='connected'||st.status==='connecting')
	const errHtml=st.error?`<p class="coopErr">${st.error}</p>`:''

	if(active){
		const isHost=st.role==='host'
		const statusLabel=st.status==='connecting'
			?(isHost?'Registering 4-PIN room on PeerJS…':`Connecting to PIN ${st.pin}…${(st.joinAttempt||0)>1?` (attempt ${st.joinAttempt}/3)`:''}`)
			:st.status==='hosting'
			?'Waiting for co-op partner to enter this 4-PIN code…'
			:`Connected · ${1+(game.peers?.size||0)} Mechs Online`
		const meRow=`<div class="squadRow"><span class="sqDot" style="background:#${(st.myColor||0xffcc48).toString(16).padStart(6,'0')}"></span><b>${isHost?'YOU (HOST)':'YOU ('+(st.myCallsign||'PARTNER')+')'}</b><em>${parts.chassis[game.p.chassis]?.name||'Scavenger'} · ${game.p.hp}/${game.p.max} HP</em></div>`
		const peerRows=[...(game.peers?.values()||[])].map(r=>{
			const col='#'+(r.color||0x63fff0).toString(16).padStart(6,'0')
			const frame=parts.chassis[r.chassis||0]?.name||'Scavenger'
			return `<div class="squadRow"><span class="sqDot" style="background:${col}"></span><b>${r.callsign||'PARTNER'}</b><em>${r.dead?'Wrecked':`${frame} · ${Math.max(0,Math.round(r.hp||0))}/${r.max||50} HP`}</em></div>`
		}).join('')
		return `<small>PEERJS WEBRTC MULTIPLAYER</small><h2>Co-op Squad</h2>
			<div class="coopActiveBox">
				<small>${isHost?'SHARE THIS 4-PIN JOIN CODE':'CONNECTED TO 4-PIN ROOM'}</small>
				${pinBoxes(st.pin)}
				<div class="coopStatus ${st.status}">${statusLabel}</div>
				${isHost&&st.pin?`<button class="miniAct" data-go="coop-copy">Copy 4-PIN (${st.pin})</button>`:''}
			</div>
			<div class="squadList">${meRow}${peerRows}</div>
			<p class="fitHint">Partners deploy with a base mech assembled, keep their own cargo &amp; upgrades, and share world progression &amp; rescued survivor unlocks.</p>
			${errHtml}
			<div class="coopFootBtns">
				${st.status!=='connecting'?btn('coop-play',isHost?'Play while hosting':'Resume Co-op','play'):''}
				<button class="miniAct dangerAct" data-go="coop-leave">Disconnect Co-op</button>
			</div>`
	}

	const keypad=`<div class="pinPad">
		${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" class="pinKey" data-go="pin-${n}">${n}</button>`).join('')}
		<button type="button" class="pinKey subKey" data-go="pin-clear">CLR</button>
		<button type="button" class="pinKey" data-go="pin-0">0</button>
		<button type="button" class="pinKey subKey" data-go="pin-back">⌫</button>
	</div>`
	const readyJoin=st.joinInput.length===4
	// Host picker: choose which save slot's world to host (only slots with a built base mech are hostable).
	const hostSlot=Number(game.hostSlot)||getActiveSlot()
	const hostable=game.hostCurrent?[]:slotSummaries().filter(s=>s&&s.hasMech)
	const hostInfo=hostable.find(s=>s.slot===hostSlot)||hostable[0]
	const hostPick=game.hostCurrent?'':hostable.length
		?`<div class="hostSlots">
			<small>HOST FROM SAVE SLOT</small>
			<div class="hostSlotBtns">${hostable.map(s=>`<button class="slotChip ${s.slot===(hostInfo?.slot??hostSlot)?'on':''}" data-go="coop-slot-${s.slot}" title="Host Slot ${s.slot} — ${slotDetail(s)}"><b>Slot ${s.slot}</b><em>Day ${s.day} · ${s.rescued}/3 saved</em></button>`).join('')}</div>
		</div>
		<p class="hostSlotNote">Hosting the world from <b>Slot ${hostInfo?.slot??hostSlot}</b> — ${slotDetail(hostInfo)}.</p>`
		:'<p class="lockNote">No save slot has a built base mech yet — build your mech in a New Game first.</p>'
	return `<small>PEERJS WEBRTC MULTIPLAYER</small><h2>Co-op Mode</h2>
		<div class="coopCols">
			<section class="coopCard">
				<h3>${icon('coop')} Host Squad</h3>
				<p>Generate a <b>4-digit PIN</b> code so a friend can drop into your island. Strongholds &amp; rescued survivors are shared; cargo &amp; mech upgrades stay personal.</p>
				${hostPick}
				${(game.hostCurrent?game.p.hasMech:hostable.length)?btn('coop-host',game.hostCurrent?'Host 4-PIN Game':`Host 4-PIN Game · Slot ${hostInfo?.slot??hostSlot}`,'coop'):`<button class="big" disabled>${icon('coop')} Host 4-PIN Game</button>`}
			</section>
			<section class="coopCard">
				<h3>${icon('play')} Join with 4-PIN</h3>
				<p>Enter the host's 4-digit PIN. You'll deploy <b>already in an assembled base mech</b> with your own inventory &amp; upgrades.</p>
				${pinBoxes(st.joinInput)}
				${keypad}
				<button class="big" data-go="coop-join" ${readyJoin?'':'disabled'}>${icon('coop')} ${readyJoin?'Join PIN '+st.joinInput:'Enter 4-Digit PIN'}</button>
			</section>
		</div>
		${errHtml}`
}

export function screen(mode,game,preview,coop){
	const {p}=game
	const sameMode=ui.dataset.mode===mode
	const savedScroll=sameMode?Array.from(ui.querySelectorAll?.('.rows,.panel')||[],el=>el.scrollTop):null
	ui.dataset.mode=mode
	const panel=(title,inner)=>`<div class="cover"><div class="panel"><h2>${title}</h2>${inner}</div></div>`
	if(mode==='title'){
		const snd=isMuted()?'soundOff':'soundOn',sv=saved(),hasSave=!!sv
		const slots=slotSummaries(),used=slots.filter(Boolean).length
		// Co-op unlocks only after a base mech has been built in a New Game (any save slot with hasMech).
		const coopLocked=!slots.some(s=>s&&s.hasMech)
		const activeSlot=getActiveSlot()
		ui.innerHTML=`<div id="logo">${logo}</div>
			<div class="topright">${square('sound',snd,'Toggle sound')}${square('full','full','Fullscreen')}</div>
			<div class="start">
				<div class="startBtns">${btn(hasSave?'continue':'newgame',hasSave?`Continue · Slot ${activeSlot}`:'New Game',hasSave?'play':'tool')}</div>
				<div class="menuBtns">
					${coopLocked
						?`<button class="textbtn lockedBtn" disabled title="Build your base mech in a New Game to unlock Co-op">${icon('coop')}<span>Co-op · build your mech first</span></button>`
						:`<button class="textbtn coopMenuBtn" data-go="coop">${icon('coop')}<span>Co-op (4-PIN)</span></button>`}
					<button class="textbtn" data-go="saves">${icon('slots')}<span>Save Slots (${used}/${SLOT_COUNT})</span></button>
					<button class="textbtn" data-go="help">${icon('help')}<span>How to play</span></button>
					<button class="textbtn" data-go="settings">${icon('gear')}<span>Settings</span></button>
					<button class="textbtn" data-go="debug">${icon('bug')}<span>Debug</span></button>
					${hasSave?`<button class="textbtn" data-go="newgame">${icon('play')}<span>New Game</span></button>`:''}
				</div>
			</div>
			<div class="verBadge">${GAME_VERSION}</div>`
	}else if(mode==='coop'){
		ui.innerHTML=`<div class="cover"><div class="panel coopPanel">${close}${coopPanel(game,coop)}</div></div>`
	}else if(mode==='saves'){
		const active=getActiveSlot(),slots=slotSummaries()
		const rows=slots.map((s,i)=>{
			const n=i+1
			if(!s){
				return `<div class="slotRow empty">
					<div class="slotInfo"><b>SLOT ${n}</b><em>Empty slot</em></div>
					<div class="slotBtns"><button class="miniAct slotGo" data-go="slot-new-${n}">New Game</button></div>
				</div>`
			}
			return `<div class="slotRow ${n===active?'activeSlot':''}">
				<div class="slotInfo"><b>SLOT ${n}${n===active?' · ACTIVE':''}</b><em>${slotDetail(s)}</em></div>
				<div class="slotBtns">
					<button class="miniAct slotGo" data-go="slot-load-${n}">Load</button>
					${s.hasMech?`<button class="miniAct slotCoop" data-go="slot-host-${n}" title="Host a 4-PIN co-op room from this save">Host Co-op</button>`:''}
					<button class="miniAct" data-go="slot-new-${n}" title="Overwrite this slot with a New Game">New Game</button>
					<button class="miniAct dangerAct" data-go="slot-del-${n}" title="Delete this save">Delete</button>
				</div>
			</div>`
		}).join('')
		ui.innerHTML=`<div class="cover"><div class="panel savesPanel">${close}
			<small>SAVE SLOTS</small><h2>Save Slots</h2>
			<p class="fitHint">Load a save, start a New Game in any slot, or host Co-op from a slot with a built base mech.</p>
			<div class="slotList">${rows}</div>
			${btn('back','Done','play')}
		</div></div>`
	}else if(mode==='debug-lock'){
		ui.innerHTML=debugLockPanel(game)
	}else if(mode==='debug'){
		ui.innerHTML=`<div class="cover"><div class="panel debugPanel">${close}${debugPanel(game)}</div></div>`
	}else if(mode==='settings'){
		ui.innerHTML=settingsPanel(game)
		if((game.settingsTab||'layout')==='layout')drawMinimap(game)
	}else if(mode==='play'){
		const snd=isMuted()?'soundOff':'soundOn'
		ui.innerHTML=`<div class="meters">
				<div class="vitals">
					<section class="chip hull" title="Hull integrity">${icon('hull')}<div class="bar"><i id="health"></i><b id="hp"></b><div id="shield"></div></div></section>
					<section class="chip fuelChip" title="Mech fuel tank — scavenged Gas fills the tank first; stored Gas auto-pours when Fuel drops below 40">${icon('gas')}<div class="bar fuelBar"><i id="fuelFill"></i><b id="fuelTxt"></b></div><span id="gasStock" class="gasStock" title="Stored Gas cans — auto-pulled into the tank" hidden></span></section>
					<section class="chip playerChip" id="playerChip" title="Survivor health on foot" hidden>${icon('hull')}<div class="bar playerBar"><i id="playerHealth"></i><b id="playerHpTxt"></b></div></section>
				</div>
				<div class="vitalBtns">
					<button class="chip cargoChip" id="cargoBox" data-go="inventory" title="Open Parts Inventory (Tab)">${icon('cargo')}<span id="cargoTxt"></span></button>
					<button class="chip repair" data-go="repair" title="Repair the mech on foot: uses Metal, Wires &amp; Wood"><span>Repair</span><b class="in-kbm">${bindGlyph('repair')}</b><b class="in-pad">${glyph('xbox-y')}</b></button>
				</div>
				<div class="partsHud" id="partsHud">${materialKeys.map(k=>`<span title="${materials[k].name}">${icon(k)}<b id="res-${k}">0</b></span>`).join('')}<span class="charge" title="Alien crystals">${icon('crystal')}<b id="crystals">0</b></span></div>
				<div id="radio" hidden></div>
			</div>
			${minimap()}
			${moduleButtons()}
			<div class="topright">
				<button id="coopHud" class="chip coopChip" data-go="coop" hidden></button>
				<button id="baseBuildBtn" class="chip bagChip" data-go="basebuild-toggle" title="Base Building (${keyLabel(getKey('buildToggle'))})">${icon('tool')}<span>Build</span></button>
				<div class="hotkeys" data-layout="inventory"><button class="chip bagChip" data-go="inventory" title="Open Parts Inventory (${keyLabel(getKey('inventory'))})">${icon('cargo')}<b class="in-kbm">${bindGlyph('inventory')}</b><b class="in-pad">${glyph('analog-l-click')}</b><span>Cargo</span></button></div>
				${square('sound',snd,'Toggle sound','sound')}${square('map','map','Island map (M)','map')}${square('pause','pause','Pause (Esc)','pause')}
			</div>
			<div id="dayDial" class="dayDial" aria-hidden="true"><div class="dayDialMask"><img id="dayDialImg" src="${dialImg}" alt=""></div><span id="dayNum">DAY 1</span></div>
			<div id="baseBuildBar" class="baseBuildBar" hidden></div>
			<div id="zone" hidden></div><div class="notice" id="notice" hidden></div><div class="hint" id="tip"></div>
			<div id="dialog" hidden><b id="dlgWho"></b><span id="dlgText"></span><button data-go="dialog" aria-label="Dismiss dialog">×</button></div>
			<button id="action" class="action" data-go="use" data-layout="action" hidden><i id="scavBar"></i><span id="actionTxt"></span></button>
			<div id="moveStick" class="twinStick leftStick" data-layout="moveStick" aria-label="Move stick (inner ring walk, outer ring sprint)"><span>MOVE</span><i></i></div>
			<div id="aimStick" class="twinStick rightStick ${p.energy?'energyStick':''}" data-layout="aimStick" aria-label="Aim stick (inner ring aim, outer ring fire)"><span>${p.arms[0]<0&&p.arms[1]<0?'PUNCH':'FIRE'}</span><i></i></div>
			<div class="boost" data-layout="boost">${p.equippedMods.includes('boost')?`<button id="dash" data-go="boost">${icon('boost')}<span>Boost</span></button>`:''}</div>
			<button id="mechToggle" class="mechBtn" data-layout="mechToggle" data-go="mech-exit" hidden></button>
			<div id="introHud" hidden></div><div id="montage" hidden><b>ASSEMBLING MECH</b><span id="montageStage"></span><div class="montBar"><i id="montageBar"></i></div></div>
			<div id="cinematic" data-go="advancecinema" hidden><div class="cineText"><b id="cineTitle"></b><span id="cineSub"></span><strong id="cineNext" hidden>Tap or click to continue ▸</strong></div></div><button id="cineSkip" class="textbtn" data-go="skipcinema" hidden>Skip intro ▸</button>
			<canvas id="fx"></canvas>`
		messageUntil=0
		dialogUntil=0
	}else if(mode==='inventory'){
		ui.innerHTML=inventoryModal(game)
	}else if(mode==='build'||mode==='garage'||mode==='weapons'||mode==='infuse'||parts[mode]){
		let content=''
		if(mode==='build'){
			content=`<small>JUNKYARD · DAY 1</small><h2>Build your mech</h2>
				<p>You're on foot inside the Junkyard. Scavenge the scrap piles around the yard—together they hold <b>exactly enough parts</b> to assemble your starter mech. Then step onto the yellow pad and press ${bindPrompt('use','xbox-a')} to build it.</p>
				<div class="rows">
					<div class="row chosen"><span>Mech status<em>On foot — scavenging for parts</em></span><strong><span class="tag built">ON FOOT</span></strong></div>
				</div>
				<div class="benchFoot">${btn('launch','Start scavenging','tool')}</div>`
		}else if(mode==='infuse'){
			content=infusionBay(game,preview)
		}else if(parts[mode]){
			content=outfitter(game,mode,preview)
		}else if(mode==='weapons'){
			content=weaponsBay(game,preview)
		}else{
			content=modulesBay(game,preview)
		}
		ui.innerHTML=`<div class="workshop"><span class="rotateHint">↔ &nbsp; Drag to rotate</span><div class="panel">${close}${content}</div></div>`
	}else if(mode==='pause'){
		ui.innerHTML=`<div class="cover"><div class="panel pausePanel">${close}
			<small>GAME MENU</small><h2>Paused</h2>
			<button class="big resumeBtn" data-go="back">${icon('play')} Resume</button>
			<div class="pauseGrid">
				${p.hasMech
					?`<button class="menuTile" data-go="coop">${icon('coop')}<b>Co-op (4-PIN)</b><em>Host or join a squad</em></button>`
					:`<button class="menuTile lockedTile" disabled title="Build your base mech first to unlock Co-op">${icon('coop')}<b>Co-op (locked)</b><em>Build your base mech first</em></button>`}
				<button class="menuTile" data-go="settings">${icon('gear')}<b>Settings</b><em>Controls &amp; layout</em></button>
				<button class="menuTile" data-go="help">${icon('help')}<b>How to play</b><em>Controls &amp; tips</em></button>
				<button class="menuTile" data-go="debug">${icon('bug')}<b>Debug menu</b><em>Cheats &amp; unlocks</em></button>
				<button class="menuTile" data-go="newgame">${icon('play')}<b>New Game</b><em>Restart the story</em></button>
				<button class="menuTile dangerAct" data-go="menu">${icon('exit')}<b>Save &amp; exit</b><em>Back to title</em></button>
			</div>
		</div></div>`
	}else if(mode==='help'){
		ui.innerHTML=`<div class="cover"><div class="panel helpPanel">${close}
			<small>FIELD MANUAL</small><h2>How to play</h2>
			<div class="helpScroll">${notes()}${help()}<p class="mobileHelp">Touch: left stick inner ring walks, outer ring sprints. Right stick inner ring aims, outer ring fires. Tap the amber Action button to scavenge, rescue or enter the workshop. Cargo opens the Parts Inventory. A gamepad also works: left stick move, right stick aim, RT fire, A use, B boost, X exit/enter mech, Y repair, LB pour Gas, RB recall, Back map, Start pause.</p></div>
			${btn('back','Got it','play')}
		</div></div>`
	}else if(mode==='map'){
		const hasWp=game.waypoints?.has('self')
		ui.innerHTML=`<div class="mapWrap"><div class="mapPanel">
			<div class="mapHead"><h2>${icon('map')} Island Map</h2>
				<div class="legend"><b style="color:#63fff0">▲ You</b><b style="color:#ffb02e">◆ Mech</b><b style="color:#ffd84a">● Scrap</b><b style="color:#ee9aff">● Crystals</b><b style="color:#ffd24a">? Survivors</b><b style="color:#ec85ff">✦ Bases · ${game.available()}</b>${p.equippedMods.includes('scanner')?'<b style="color:#b85cff">● Aliens</b>':''}<b style="color:#ffe08a">◎ Detect ${Math.round(game.detectionRadius?.()??100)} m</b><b style="color:#7affd4">◇ Tap to pin · Drag/Scroll/Pinch to zoom</b></div>
				<div class="mapTools">
					<button class="textbtn mapZoomBtn" data-go="map-zoom-out" title="Zoom out (-)">−</button>
					<button class="textbtn mapZoomBtn" data-go="map-zoom-reset" title="Reset view (0)">${mapView.zoom.toFixed(1).replace(/\.0$/,'')}×</button>
					<button class="textbtn mapZoomBtn" data-go="map-zoom-in" title="Zoom in (+)">+</button>
					${hasWp?'<button class="textbtn wpClrBtn" data-go="wp-clear">Clear Pin</button>':''}
				</div>
				${close}
			</div>
			<div class="mapStage"><canvas id="atlas" width="1000" height="1000"></canvas></div>
		</div></div>`
		drawMap(id('atlas'),game,true)
	}else if(mode==='wrecked'){
		ui.innerHTML=`<div class="cover"><div class="panel wreckPanel">${close}<small>WRECKED</small><h2>Mech destroyed</h2><p>Your mech is lost. Its cargo hold and <b>about half</b> of the resources spent on the base mech, its weapons and its upgrades — plus half the crystals spent on infusions — are scattered at the wreck site. Drive back to recover them.</p><p class="wreckNote">You rebuild at the Junkyard in a fresh <b>base mech with no upgrades</b>. Junkyard storage, crystals and rescued survivors are safe.</p>${btn('respawn','Rebuild at Junkyard','tool')}</div></div>`
	}else if(mode==='gameover'){
		ui.innerHTML=`<div class="cover"><div class="panel wreckPanel"><small>DEFEAT</small><h2>Junkyard Destroyed</h2><p>The alien swarm tore down your Junkyard headquarters. Without the workshop, the resistance cannot rebuild.</p><div class="menuBtns">${btn('continue','Load Last Save','play')}${btn('newgame','New Game','tool')}</div></div></div>`
	}else if(mode==='victory'){
		ui.innerHTML=`<div class="cover"><div class="panel wreckPanel"><small>VICTORY</small><h2>Island Liberated!</h2><p>You powered down all six alien sub-bases, dropped the dome shield, and destroyed the Overlord Nexus. The island is free!</p><div class="menuBtns">${btn('back','Keep Exploring','play')}${btn('newgame','New Game','tool')}</div></div></div>`
	}
	if(savedScroll?.length){
		const nextEls=ui.querySelectorAll?.('.rows,.panel')||[]
		savedScroll.forEach((top,i)=>{if(top&&nextEls[i])nextEls[i].scrollTop=top})
	}
}

let messageUntil=0,dialogUntil=0
export function message(text){
	if(!id('notice'))return
	id('notice').textContent=text
	messageUntil=performance.now()+2150
}
export function dialog(data){
	if(!data)return
	const el=id('dialog');if(!el)return
	el.hidden=false
	el.dataset.tone=data.tone||'talk'
	const who=id('dlgWho'),txt=id('dlgText')
	if(who)who.textContent=data.speaker+(data.role?' · '+data.role:'')
	if(txt)txt.textContent=data.text
	dialogUntil=performance.now()+Math.max(4600,Math.min(9800,(data.text||'').length*52))
}
export function hideDialog(){
	const el=id('dialog');if(el)el.hidden=true
	dialogUntil=0
}

function drawMinimap(game){
	drawMap(id('mini'),game,false)
	const day=1+Math.floor(game.p.elapsed/900)
	const waveTag=game.night>.41&&game.waveActive?` · Wave ${game.waveNum||day}`:''
	const wst=game.weather?.state
	const wTag=wst&&wst!=='clear'?(' · '+wst[0].toUpperCase()+wst.slice(1)):''
	id('clock').textContent='Day '+day+'  ·  '+(game.night>.41?'Night'+waveTag:'Daylight')+wTag
}

// Bake the static relief once. Only markers, visibility and orientation change in play.
let relief
function terrainChart(){
	if(relief)return relief
	relief=document.createElement('canvas')
	relief.width=relief.height=extent*2
	const c=relief.getContext('2d')
	c.translate(extent,extent)
	outline(c);c.fillStyle='#d8c18a';c.fill()
	c.save();c.clip()
	for(let z=-extent;z<extent;z+=5)for(let x=-extent;x<extent;x+=5){
		if(shore(x,z)<(Math.abs(z-riverZ(x))<30?2:10))continue
		const h=elevation(x,z),s=elevation(x+4,z+3)-elevation(x-4,z-3)
		const trees=woodland(x,z)
		const tone=Math.max(23,Math.round((trees?34:h>25?50:48)+s*3-(Math.floor(h/5)!==Math.floor(elevation(x+5,z)/5)?6:0)))
		c.fillStyle='hsl('+(trees?139:h>25?41:77)+',24%,'+tone+'%)'
		c.fillRect(x,z,5,5)
	}
	c.restore()
	// Paint the winding East-West river water in blue (#327c8c) with soft sand banks, clipped cleanly inside the island outline.
	c.save()
	outline(c);c.clip()
	c.beginPath()
	for(let x=-extent;x<=extent;x+=8){
		const rz=riverZ(x)
		if(x===-extent)c.moveTo(x,rz)
		else c.lineTo(x,rz)
	}
	c.lineCap='round';c.lineJoin='round'
	c.lineWidth=riverHalfW*2+6;c.strokeStyle='#efd18a';c.stroke()
	c.lineWidth=riverHalfW*2+1;c.strokeStyle='#327c8c';c.stroke()
	c.restore()
	lakeOutline(c);c.fillStyle='#327c8c';c.fill();c.lineWidth=3;c.strokeStyle='#efd18a';c.stroke()
	c.lineCap=c.lineJoin='round'
	for(const {line,width} of routes){
		c.beginPath()
		for(const p of line)c.lineTo(p.x,p.z)
		c.lineWidth=width+2;c.strokeStyle='#cdbf99';c.stroke()
		c.lineWidth=width-1;c.strokeStyle=width>8?'#535451':'#797668';c.stroke()
	}
	c.fillStyle='#bb9c76'
	for(const [x,z,w,d] of piers)c.fillRect(x-w/2,z-d/2,w,d)
	return relief
}
const districtsOnMap=[
	['FOUNDRY CITY',-35,-75],['Mill Park',197,15],['Glenview',12,210],
	['Lake Harbor',-310,26],['Alder Lake',-319,-76],['Pine Hollow',-188,-226],
	['Eastgate',387,-59],['Shipping Port',514,69],['North Pass',0,-453],
	['Observatory',-361,354],['Power Station',265,-265],['Sunset Beach',169,474],['Sycamore',155,241],['Highfield',0,458],['Cinder Ridge',270,-286],['Fir Woods',-531,-137]
]
const mapView={zoom:1,panX:0,panZ:0}
function clampMapPan(){
	const lim=extent*(1-1/mapView.zoom)
	mapView.panX=Math.max(-lim,Math.min(lim,mapView.panX))
	mapView.panZ=Math.max(-lim,Math.min(lim,mapView.panZ))
}
export function getMapView(){return {...mapView}}
export function resetMapView(){mapView.zoom=1;mapView.panX=0;mapView.panZ=0}
export function panMapByPixels(canvas,dxPx,dyPx){
	if(!canvas)return
	const rect=canvas.getBoundingClientRect()
	if(!rect.width||!rect.height)return
	const w=canvas.width,h=canvas.height
	const scale=Math.min(w,h)/((extent*2)/mapView.zoom)
	const sx=(dxPx*(w/rect.width))/scale
	const sy=(dyPx*(h/rect.height))/scale
	const c=Math.cos(-yaw),s=Math.sin(-yaw)
	mapView.panX-=sx*c-sy*s
	mapView.panZ-=sx*s+sy*c
	clampMapPan()
}
export function zoomMapAtClient(canvas,factor,clientX,clientY){
	const before=clientX!=null&&canvas?atlasClientToWorld(canvas,clientX,clientY):null
	mapView.zoom=Math.max(1,Math.min(6,mapView.zoom*factor))
	if(mapView.zoom<=1.01){mapView.zoom=1;mapView.panX=0;mapView.panZ=0;return}
	if(before&&canvas){
		const after=atlasClientToWorld(canvas,clientX,clientY)
		if(after){
			mapView.panX+=before.x-after.x
			mapView.panZ+=before.z-after.z
		}
	}
	clampMapPan()
}
export function panMapWorld(dx,dz){
	const c=Math.cos(-yaw),s=Math.sin(-yaw)
	const step=90/mapView.zoom
	mapView.panX+=(dx*c-dz*s)*step
	mapView.panZ+=(dx*s+dz*c)*step
	clampMapPan()
}

export function atlasClientToWorld(canvas,clientX,clientY){
	if(!canvas)return null
	const rect=canvas.getBoundingClientRect()
	if(!rect.width||!rect.height)return null
	const w=canvas.width,h=canvas.height
	const cx=(clientX-rect.left)*(w/rect.width)
	const cy=(clientY-rect.top)*(h/rect.height)
	const scale=Math.min(w,h)/((extent*2)/mapView.zoom)
	const dx=(cx-w/2)/scale,dz=(cy-h/2)/scale
	const c=Math.cos(-yaw),s=Math.sin(-yaw)
	return {x:dx*c-dz*s+mapView.panX,z:dx*s+dz*c+mapView.panZ}
}

export function drawMap(canvas,game,full){
	if(full&&canvas.clientWidth>0&&canvas.clientHeight>0){
		const dpr=Math.min(globalThis.devicePixelRatio||1,1.5)
		const tw=Math.round(canvas.clientWidth*dpr),th=Math.round(canvas.clientHeight*dpr)
		if(canvas.width!==tw||canvas.height!==th){canvas.width=tw;canvas.height=th}
	}
	const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
	const p=game.p
	c.setTransform(1,0,0,1,0,0);c.fillStyle='#327c8c';c.fillRect(0,0,w,h)
	c.translate(w/2,h/2)
	const viewSpan=full?(extent*2)/mapView.zoom:110
	const scale=Math.min(w,h)/viewSpan
	c.scale(scale,scale)
	c.rotate(yaw)
	if(full)c.translate(-mapView.panX,-mapView.panZ)
	else c.translate(-p.x,-p.z)

	c.drawImage(terrainChart(),-extent,-extent)
	for(const o of game.map.blocks)if(o.rect&&!o.dead){
		if(!full&&(Math.abs(o.x-p.x)>88||Math.abs(o.z-p.z)>88))continue
		if(o.front){
			c.save();c.translate(o.x,o.z);c.rotate(-o.angle)
			if(o.front.parking){
				c.fillStyle='#646468';c.fillRect(-o.front.w,o.rz,o.front.w*2,o.front.setback)
			}
			c.fillStyle='#c18555';c.fillRect(-o.r,-o.rz,o.r*2,o.rz*2)
			c.restore()
		}else{
			c.fillStyle='#c18555';c.fillRect(o.x-o.r,o.z-(o.rz||o.r),o.r*2,2*(o.rz||o.r))
		}
	}
	// Large alien strongholds: ALWAYS shown on the full island map (never gated by the detection radius), not on the minimap.
	const activeBases=(game.map.bases||[]).filter(b=>b.active)
	if(full){
		for(const b of activeBases){
			c.beginPath();c.arc(b.x,b.z,76,0,Math.PI*2)
			c.fillStyle='rgba(168,60,220,.2)';c.fill()
			c.strokeStyle='rgba(236,134,255,.85)';c.lineWidth=5;c.stroke()
		}
	}
	// Detection bubbles (yellow scrap dots + scanner alien dots) are centred on the mech and limited to its sensor radius;
	// the Long-range radar (+120 m) and Xeno scanner (+50 m) modules extend that radius.
	const detectR=game.detectionRadius?game.detectionRadius():100
	const mcx=p.onFoot&&p.hasMech?p.mechX:p.x,mcz=p.onFoot&&p.hasMech?p.mechZ:p.z
	const inDetect=o=>full?Math.hypot(o.x-mcx,o.z-mcz)<=detectR:(distance(p,o)<58&&Math.hypot(o.x-mcx,o.z-mcz)<=detectR)
	if(full){
		c.beginPath();c.arc(mcx,mcz,detectR,0,Math.PI*2)
		c.fillStyle='rgba(255,216,74,.07)';c.fill()
		c.strokeStyle='rgba(255,222,120,.4)';c.lineWidth=6;c.stroke()
	}
	// Constant screen-space marker scale regardless of full-map zoom level.
	const inv=full?1/mapView.zoom:1
	const dot=(o,col,r)=>{
		const rr=r*inv
		c.beginPath();c.arc(o.x,o.z,rr,0,Math.PI*2);c.fillStyle=col;c.fill()
		c.strokeStyle='#292237';c.lineWidth=(full?2.6:.72)*inv;c.stroke()
	}
	// Scavengeable piles & cars: yellow dots within detection radius of the mech.
	for(const o of game.map.scrap)if(!o.dead&&(!o.yardJunk||p.hasMech)&&inDetect(o)){
		dot(o,o.propKind==='vein'?'#ee9aff':'#ffd84a',full?4.7:1.9)
	}
	if(full)for(const [name,x,z] of districtsOnMap){
		c.save();c.translate(x,z);c.rotate(-yaw)
		c.textAlign='center';c.textBaseline='middle'
		c.font=`bold ${(23*inv).toFixed(1)}px Arial, sans-serif`
		c.lineWidth=7*inv;c.strokeStyle='#233031';c.strokeText(name,0,0)
		c.fillStyle='#ffedc8';c.fillText(name,0,0)
		c.restore()
	}
	// Survivors to rescue: question-mark badges ONLY once the Salvage Radio module is unlocked.
	const radioUnlocked=!!(p.equippedMods?.includes('radio')||p.assembled?.modules?.includes('radio'))
	if(radioUnlocked)for(const n of game.npcs||[]){
		if(n.state==='saved')continue
		if(!full&&distance(p,n)>58)continue
		const r=(full?24:5.2)*inv
		const down=n.state==='down'
		c.beginPath();c.arc(n.x,n.z,r,0,Math.PI*2)
		c.fillStyle=down?'#571b18':'#3b2a12';c.fill()
		c.strokeStyle=down?'#ff6b5e':'#ffd24a';c.lineWidth=(full?7:1.1)*inv;c.stroke()
		c.save();c.translate(n.x,n.z);c.rotate(-yaw)
		c.fillStyle=down?'#ffb0a8':'#ffe27a';c.font=`900 ${((full?38:10.4)*inv).toFixed(1)}px Impact, sans-serif`;c.textAlign='center';c.textBaseline='middle'
		c.fillText('?',0,(full?5:1)*inv)
		c.restore()
	}
	// Drawbridges across the East-West River (always visible on the full map so players can find both crossings).
	for(const b of game.drawbridges||[]){
		if(!full&&distance(p,b)>64)continue
		const r=(full?22:5)*inv
		c.save();c.translate(b.x,b.z);c.rotate(-yaw)
		c.beginPath();c.roundRect?.(-r,-r*.65,r*2,r*1.3,r*.28)??c.rect(-r,-r*.65,r*2,r*1.3)
		c.fillStyle=b.lowered?'#17422a':'#4a1f1b';c.fill()
		c.strokeStyle=b.lowered?'#5dff9e':'#ff9d42';c.lineWidth=(full?6:1.2)*inv;c.stroke()
		c.fillStyle=b.lowered?'#89ffb8':'#ffd68a'
		c.font=`900 ${((full?22:7.5)*inv).toFixed(1)}px Arial, sans-serif`;c.textAlign='center';c.textBaseline='middle'
		c.fillText(b.lowered?'=':'▲',0,0)
		if(full){
			c.font=`bold ${(22*inv).toFixed(1)}px Arial, sans-serif`
			c.lineWidth=6*inv;c.strokeStyle='rgba(12,18,26,.92)'
			const bl=b.lowered?`${b.name} (OPEN)`:`${b.name} (LOCKED)`
			c.strokeText(bl,0,-r-16*inv)
			c.fillStyle=b.lowered?'#89ffb8':'#ffd68a';c.fillText(bl,0,-r-16*inv)
		}
		c.restore()
	}
	// Points of Interest (Radio Towers, Roadblocks, Convoys, Cargo Ship, Distress Beacons): revealed by Salvage Radio!
	if(radioUnlocked)for(const q of game.map.pois||[]){
		if(!full&&distance(p,q)>58)continue
		const done=q.state==='done',active=q.state==='active'
		const r=(full?21:4.8)*inv
		c.save();c.translate(q.x,q.z);c.rotate(-yaw)
		c.beginPath();c.arc(0,0,r,0,Math.PI*2)
		c.fillStyle=done?'#173a28':active?'#123c48':'#1d2c3c';c.fill()
		c.strokeStyle=done?'#5dff9e':active?'#63fff0':'#49d8ff';c.lineWidth=(full?6:1.1)*inv;c.stroke()
		const glyph=done?'✓':q.type==='tower'?'R':q.type==='roadblock'?'X':q.type==='convoy'?'C':q.type==='ship'?'S':'!'
		c.fillStyle=done?'#7affb2':'#b8f6ff'
		c.font=`900 ${((full?28:8.5)*inv).toFixed(1)}px Arial, sans-serif`;c.textAlign='center';c.textBaseline='middle'
		c.fillText(glyph,0,(full?2:.5)*inv)
		if(full){
			c.font=`bold ${(21*inv).toFixed(1)}px Arial, sans-serif`
			c.lineWidth=6*inv;c.strokeStyle='rgba(12,18,26,.92)'
			c.strokeText(q.name,0,-r-16*inv)
			c.fillStyle=done?'#89ffb8':'#b8f6ff';c.fillText(q.name,0,-r-16*inv)
		}
		c.restore()
	}
	// Xeno scanner module: aliens within the mech's detection radius are revealed as purple dots.
	if(p.equippedMods?.includes('scanner')){
		for(const o of game.enemies){
			if(o.dead)continue
			if(!inDetect(o))continue
			dot(o,'#b85cff',full?6:2.0)
		}
	}
	// Large alien base icons + names on the full map (always visible, constant screen scale).
	if(full){
		const activeSubs=activeBases.filter(b=>!b.boss).length
		for(const b of activeBases){
			const br=(b.boss?38:30)*inv
			c.beginPath();c.arc(b.x,b.z,br,0,Math.PI*2)
			c.fillStyle=b.boss?'#a31545':'#7b1fa2';c.fill()
			c.strokeStyle=b.boss?'#ffd25a':'#f0b3ff';c.lineWidth=7*inv;c.stroke()
			c.beginPath();c.arc(b.x,b.z,(b.boss?16:12)*inv,0,Math.PI*2)
			c.fillStyle=b.boss?'#ffdf78':'#ff7af5';c.fill()
			c.save();c.translate(b.x,b.z);c.rotate(-yaw)
			c.font=`bold ${(28*inv).toFixed(1)}px Arial, sans-serif`;c.textAlign='center';c.textBaseline='middle'
			c.lineWidth=8*inv;c.strokeStyle='rgba(18,8,28,.92)'
			const bLbl=b.boss?(activeSubs>0?`${b.name} (${activeSubs}/6)`:`${b.name} · SHIELD DOWN`):b.name
			c.strokeText(bLbl,0,-54*inv)
			c.fillStyle=b.boss?'#ffe28a':'#ffe6ff';c.fillText(bLbl,0,-54*inv)
			c.restore()
		}
	}
	// Parked / following mech marker while the player is on foot (orange diamond).
	if(p.hasMech&&p.onFoot){
		const mx=p.mechX,mz=p.mechZ
		if(full||Math.hypot(p.x-mx,p.z-mz)<58){
			c.save();c.translate(mx,mz);c.rotate(-(p.mechHeading||0))
			c.fillStyle='#ffb02e';c.strokeStyle='#1d2430';c.lineWidth=(full?9:1)*inv
			const r=(full?24:3.5)*inv
			c.beginPath();c.moveTo(0,-r);c.lineTo(r,0);c.lineTo(0,r);c.lineTo(-r,0);c.closePath();c.fill();c.stroke()
			c.restore()
		}
	}
	// Co-op partner mechs.
	if(game.peers?.size){
		for(const r of game.peers.values()){
			if(!full&&distance(p,r)>58)continue
			const col='#'+(r.color||0x7aff7a).toString(16).padStart(6,'0')
			const rx=r.rx??r.x,rz=r.rz??r.z
			c.save();c.translate(rx,rz);c.rotate(-(r.rYaw??r.yaw??0))
			c.fillStyle=r.dead?'#ff5b4d':col;c.strokeStyle='#1d2430';c.lineWidth=(full?8:.9)*inv
			const rr=(full?23:3.0)*inv
			c.beginPath();c.moveTo(0,rr*1.35);c.lineTo(-rr*.85,-rr*.9);c.lineTo(rr*.85,-rr*.9);c.closePath()
			c.fill();c.stroke()
			c.restore()
		}
	}
	// Player & co-op waypoints (diamond beacons).
	if(game.waypoints?.size){
		for(const [,wp] of game.waypoints.entries()){
			if(!full&&distance(p,wp)>58)continue
			const col='#'+(wp.color??0x63fff0).toString(16).padStart(6,'0')
			const r=(full?22:4.2)*inv
			c.save();c.translate(wp.x,wp.z);c.rotate(-yaw)
			c.beginPath();c.arc(0,0,r*1.45,0,Math.PI*2)
			c.strokeStyle=col;c.lineWidth=(full?5:1)*inv;c.stroke()
			c.fillStyle=col;c.strokeStyle='#1d2430';c.lineWidth=(full?6:1.1)*inv
			c.beginPath();c.moveTo(0,-r);c.lineTo(r*.75,0);c.lineTo(0,r);c.lineTo(-r*.75,0);c.closePath();c.fill();c.stroke()
			if(full){
				const lbl='MARKER'
				c.font=`bold ${(24*inv).toFixed(1)}px Arial, sans-serif`;c.textAlign='center';c.textBaseline='middle'
				c.lineWidth=7*inv;c.strokeStyle='rgba(18,12,28,.92)';c.strokeText(lbl,0,-r-20*inv)
				c.fillStyle=col;c.fillText(lbl,0,-r-20*inv)
			}
			c.restore()
		}
	}
	// A screen-sized pin stays upright even when panned off the chart.
	const dx=home.x-(full?mapView.panX:p.x),dz=home.z-(full?mapView.panZ:p.z)
	const hx=(dx*Math.cos(yaw)-dz*Math.sin(yaw))*scale,hz=(dx*Math.sin(yaw)+dz*Math.cos(yaw))*scale
	const unit=full?Math.min(1.6,Math.max(.85,Math.min(w,h)/580)):Math.min(w,h)/190
	const reach=full?Math.max(1,Math.abs(hx)/(w/2-39*unit),Math.abs(hz)/(h/2-39*unit)):
		Math.max(1,Math.hypot(hx,hz)/(w/2-26*unit))
	c.save()
	c.setTransform(unit,0,0,unit,w/2+hx/reach,h/2+hz/reach)
	c.beginPath();c.moveTo(0,0);c.lineTo(-8,-11);c.arc(0,-16,9,Math.PI*.82,Math.PI*2.18);c.closePath()
	c.lineWidth=2.2;c.strokeStyle='#251c29';c.fillStyle='#ffae38';c.fill();c.stroke()
	c.beginPath();c.moveTo(-5,-16);c.lineTo(0,-21);c.lineTo(5,-16);c.lineTo(4,-16)
	c.lineTo(4,-12);c.lineTo(-4,-12);c.lineTo(-4,-16);c.closePath();c.fillStyle='#2a2332';c.fill()
	if(full){
		c.font='900 11px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle'
		c.lineWidth=3;c.strokeText('JUNKYARD',0,-32);c.fillStyle='#ffcd68';c.fillText('JUNKYARD',0,-32)
	}
	c.restore()
	// Player position + facing arrow (teal). While driving, the player arrow IS the mech.
	c.save();c.translate(p.x,p.z);c.rotate(-p.yaw)
	c.fillStyle='#63fff0';c.strokeStyle='#1d2430';c.lineWidth=(full?9:.9)*inv
	const pr=(full?27:3.5)*inv
	c.beginPath();c.moveTo(0,pr*1.35);c.lineTo(-pr*.85,-pr*.9);c.lineTo(pr*.85,-pr*.9);c.closePath()
	c.fill();c.stroke()
	c.restore()
}

let update=0
export function hud(game,flash,coop){
	const {p,near}=game
	const action=id('action'),s=performance.now()
	if(!action)return
	const onFoot=!!p.onFoot,building=onFoot&&p.montage>0
	const cineOn=onFoot&&p.cinematic>0
	const introFoot=onFoot&&!p.hasMech
	const footworld=onFoot&&!!p.hasMech
	document.body.classList.toggle('onfoot',introFoot)
	document.body.classList.toggle('footworld',footworld)
	document.body.classList.toggle('building',building)
	document.body.classList.toggle('cinematic',cineOn)
	const cineEl=id('cinematic'),cineSkip=id('cineSkip')
	if(cineEl){
		cineEl.hidden=!cineOn
		if(cineSkip)cineSkip.hidden=!cineOn
		if(cineOn){
			id('cineNext').hidden=!p.cineHold
			const ct=p.cinematic
			const segs=[
				[0,3.2,'THE ALIENS HAVE INVADED','The island has fallen. Someone has to stand up and fight back.'],
				[3.2,6.6,'THEIR STRONGHOLDS SPREAD ACROSS THE ISLAND','Aliens patrol every street and every rooftop.'],
				[6.6,9.9,'SOME SURVIVORS ARE STILL TRAPPED','Holding out on a rooftop, surrounded by the invaders.'],
				[9.9,cinematicTime,ct<11.7?'ALL WE HAVE IS SCRAP...':'WHAT CAN WE DO TO HELP?',ct<11.7?'Just a junkyard full of scrap... and one stubborn survivor.':'Someone has to stand up. Time to build something that fights back.']
			]
			const seg=segs.find(s=>ct>=s[0]&&ct<s[1])||segs[segs.length-1]
			const local=ct-seg[0],dur=seg[1]-seg[0]
			const fade=Math.max(0,Math.min(1,local*4,(dur-local)*4))
			id('cineTitle').textContent=seg[2]
			id('cineSub').textContent=seg[3]
			const tx=cineEl.firstElementChild
			if(tx)tx.style.opacity=fade.toFixed(2)
		}
	}
	const introEl=id('introHud')
	if(introEl){
		introEl.hidden=!introFoot||building||cineOn
		if(!introEl.hidden){
			const total=game.totalParts(),left=(game.map.introPiles||[]).filter(o=>!o.dead).length
			const costKeys=Object.keys(mechBuildCost)
			const touchNow=!!(globalThis.matchMedia?.('(pointer: coarse)')?.matches)||!!document.body.classList?.contains?.('touch')
			const buildHint=touchNow?'walk up to a pile and tap <b>Scavenge</b>':`walk up and hold ${bindPrompt('use','xbox-a')}`
			introEl.innerHTML=`<b>BUILD YOUR FIRST MECH</b><div class="introParts">${costKeys.map(k=>`<span class="${(total[k]||0)>=mechBuildCost[k]?'ok':''}">${icon(k)}<em>${Math.min(total[k]||0,mechBuildCost[k])}/${mechBuildCost[k]}</em></span>`).join('')}</div><p>${left>0?`Scavenge the Junkyard scrap piles (${left} left) — ${buildHint}.`:`All parts salvaged! Step onto the yellow pad and ${touchNow?'tap <b>Build Mech</b>':`press ${bindPrompt('use','xbox-a')}`} to build your mech.`}</p>`
		}
	}
	const montEl=id('montage')
	if(montEl){
		montEl.hidden=!building||cineOn
		if(building&&!cineOn){
			const step=Math.min(11,Math.floor(p.montage/.27))
			id('montageBar').style.width=(((step+1)/12)*100).toFixed(1)+'%'
			id('montageStage').textContent=step<4?'Assembling the legs...':step<8?'Mounting the body, cab & engine...':'Fitting the hydraulic arms...'
		}
	}
	const dialEl=id('dayDial'),dialImgEl=id('dayDialImg'),dayNumEl=id('dayNum')
	if(dialEl){
		const showDial=!cineOn&&!building&&!introFoot
		dialEl.hidden=!showDial
		if(showDial&&dialImgEl){
			// 0° = noon (300 s), +120° = sunrise (left band at top, 0 s), -120° = sunset (right band at top, 600 s), -180° = midnight (750 s).
			const cyclePhase=(p.elapsed||0)%CYCLE_LEN
			const deg=-((cyclePhase-300)/CYCLE_LEN)*360
			dialImgEl.style.transform=`rotate(${deg.toFixed(2)}deg)`
		}
		if(showDial&&dayNumEl)dayNumEl.textContent='DAY '+(1+Math.floor((p.elapsed||0)/CYCLE_LEN))
	}
	id('vignette').style.boxShadow=flash>0?`inset 0 0 72px 24px rgba(255,46,13,${flash*2})`:''
	id('health').style.width=100*p.hp/p.max+'%'
	id('hp').textContent=p.hp+' / '+p.max
	const shieldEl=id('shield')
	if(shieldEl){
		const sm=p.shieldMax||0
		shieldEl.style.width=(sm?100*Math.max(0,Math.min(1,p.shield/sm)):0)+'%'
		shieldEl.style.opacity=(p.shieldBreak>0?.35:1)
	}

	const fuelPct=Math.max(0,Math.min(100,100*p.fuel/p.maxFuel))
	id('fuelFill').style.width=fuelPct+'%'
	const lowFuel=p.fuel<22
	id('fuelFill').parentElement?.classList?.toggle('lowFuel',lowFuel)
	id('fuelTxt').textContent=p.fuel<=.5?'EMPTY':Math.round(p.fuel)+'%'
	const playerChip=id('playerChip')
	if(playerChip){
		playerChip.hidden=!footworld
		if(footworld){
			const pm=p.playerMax||100,ph=Math.max(0,Math.min(pm,p.playerHp??pm))
			const phEl=id('playerHealth');if(phEl)phEl.style.width=(100*ph/pm)+'%'
			const ptEl=id('playerHpTxt');if(ptEl)ptEl.textContent=ph+' / '+pm
		}
	}

	const used=game.cargoUsed(),cap=game.cargoMax(),full=used>=cap
	id('cargoTxt').textContent=full?`FULL ${used}/${cap}`:`${used}/${cap}`
	id('cargoBox').classList?.toggle('cargoFull',full)

	// Show combined Junkyard + mech inventory when within 30 m of the Junkyard; otherwise mech cargo only.
	const hudParts=distance(p,home)<=YARD_BUILD_RADIUS?game.totalParts():p.cargo
	for(const k of materialKeys){
		const el=id('res-'+k)
		if(el)el.textContent=hudParts[k]||0
	}
	id('crystals').textContent=p.crystals

	const b=game.zone
	const zone=id('zone')
	zone.hidden=!b
	if(b){
		const left=b.pillars.filter(o=>!o.dead).length
		zone.textContent=b.name+'  ·  '+(left?'Shield pillars  '+left+'/4':'Power core  '+Math.ceil(b.core.hp/b.core.max*100)+'%')
	}
	const coopBtn=id('coopHud')
	if(coopBtn){
		const st=coop?.state
		const showCoop=st&&st.role!=='none'&&(st.status==='hosting'||st.status==='connected'||st.status==='connecting')
		coopBtn.hidden=!showCoop
		if(showCoop){
			const count=1+(game.peers?.size||0)
			coopBtn.innerHTML=`${icon('coop')}<span>PIN <b>${st.pin||'----'}</b> · ${count}P</span>`
			coopBtn.classList?.toggle('live',count>1)
		}
	}

	const dashBtn=id('dash')
	if(dashBtn){
		dashBtn.style.opacity=(p.cool>0||p.fuel<1.5)?.48:1
		const sp=dashBtn.querySelector('span')
		if(sp)sp.textContent=p.cool>0?p.cool.toFixed(1)+'s':'Boost'
	}
	// Exit / Enter mech button (visible whenever a mech exists; on foot it enables inside the mech's interaction circle).
	const mechReach=game.mechInteractRadius??3.8
	const mechDist=p.onFoot&&p.hasMech?Math.hypot(p.x-p.mechX,p.z-p.mechZ):0
	const mechBtn=id('mechToggle')
	if(mechBtn){
		const show=!!p.hasMech&&!p.dead&&!cineOn&&!building
		mechBtn.hidden=!show
		if(show){
			const near=mechDist<=mechReach
			mechBtn.disabled=p.onFoot&&!near
			mechBtn.dataset.go=p.onFoot?'mech-enter':'mech-exit'
			mechBtn.classList?.toggle('enterMode',p.onFoot)
			mechBtn.classList?.toggle('near',p.onFoot&&near)
			mechBtn.innerHTML=p.onFoot
				?`${icon('enter')}<span>${near?'Enter Mech':'Mech '+Math.round(mechDist)+'m'}</span>${near?`<b class="in-kbm">${bindGlyph('mech')}</b><b class="in-pad">${glyph('xbox-x')}</b>`:''}`
				:`${icon('robot')}<span>Exit Mech</span><b class="in-kbm">${bindGlyph('mech')}</b><b class="in-pad">${glyph('xbox-x')}</b>`
		}
	}
	// Return beacon button (only when the module is equipped; shows the 5-minute recharge countdown).
	const recallBtn=id('recallBtn')
	if(recallBtn){
		const show=!!p.hasMech&&!p.dead&&p.equippedMods.includes('recall')
		recallBtn.hidden=!show
		if(show){
			const cd=Math.max(0,p.recallCool||0)
			recallBtn.disabled=cd>0
			recallBtn.classList?.toggle('cooling',cd>0)
			const total=Math.ceil(cd),m=Math.floor(total/60),sec=total%60
			const txt=id('recallTxt')
			if(txt)txt.textContent=cd>0?`${m}:${String(sec).padStart(2,'0')}`:'Ready'
		}
	}
	// Missile salvo button (only when the module is equipped; shows the 12 s recharge countdown).
	const missileBtn=id('missileBtn')
	if(missileBtn){
		const show=!!p.hasMech&&!p.dead&&!p.onFoot&&p.rescued.includes('weapons')&&p.equippedMods.includes('missiles')
		missileBtn.hidden=!show
		if(show){
			const cd=Math.max(0,p.missileCool||0)
			missileBtn.disabled=cd>0
			missileBtn.classList?.toggle('cooling',cd>0)
			const txt=id('missileTxt')
			if(txt)txt.textContent=cd>0?Math.ceil(cd)+'s':'Ready'
		}
	}
	const aimLabel=id('aimStick')?.querySelector?.('span')
	if(aimLabel)aimLabel.textContent=p.onFoot?'FIRE / PISTOL':((p.arms[0]<0&&p.arms[1]<0)?'PUNCH':'FIRE')
	id('notice').hidden=messageUntil<s
	const dlg=id('dialog')
	if(dlg&&(cineOn||s>dialogUntil))dlg.hidden=true

	// PromptFont key hints follow the active device (keyboard E / gamepad A); touch keeps short labels with no key glyph.
	const touchUI=!!(globalThis.matchMedia?.('(pointer: coarse)')?.matches)||!!document.body.classList?.contains?.('touch')
	const keyHint=bindKp('use','xbox-a')
	let actionLabel='',actionPct=0
	const repairKey=bindKp('repair','xbox-y')
	const mechNear=p.onFoot&&p.hasMech?mechDist:999
	if(p.onFoot&&p.hasMech&&p.hp<p.max&&mechNear<=mechReach&&!building&&!cineOn){
		// On-foot repair prompt: shows live repair progress, or how many hull points the available parts cover.
		const repairing=p.repairDur>0
		actionPct=repairing?Math.min(100,Math.round((p.repairing||0)*100)):0
		if(repairing)actionLabel=touchUI?`Repairing… ${actionPct}%`:`Repairing hull… ${actionPct}%`
		else{
			const q=game.repairQuote?.()
			actionLabel=q&&q.heal>0?`${repairKey}Repair Mech (+${q.heal})`:(touchUI?'Need Metal · Wires · Wood':'No repair parts (Metal · Wires · Wood)')
		}
	}else if(near&&!building&&!cineOn){
		const scavenging=p.scavengeTarget===near&&p.scavengeProgress>0
		actionPct=scavenging?Math.min(100,Math.round(p.scavengeProgress*100)):0
		if(near.rescue){
			const info=survivorRoles[near.key],guards=game.guardCount?game.guardCount(near.key):0
			actionLabel=guards>0
				?`Clear the aliens (${guards}) to rescue ${info.name}`
				:`${keyHint}Rescue ${info.role}`
		}else if(near.poi){
			if(near.state==='active'){
				if(near.holdTime>0){
					actionPct=Math.min(100,Math.round((1-Math.max(0,near.timer)/near.holdTime)*100))
					actionLabel=`${near.name} · Defend (${Math.ceil(near.timer)}s)`
				}else{
					const left=(game.enemies||[]).filter(e=>!e.dead&&e.poiId===near.id).length
					actionLabel=`${near.name} · Clear ambush (${left} left)`
				}
			}else if(near.repairCost){
				const costStr=Object.entries(near.repairCost).map(([k,n])=>`${n} ${materials[k].name}`).join(', ')
				actionLabel=`${keyHint}Repair ${near.name} (${costStr})`
			}else{
				actionLabel=`${keyHint}Breach ${near.name}`
			}
		}else if(near===home){
			actionLabel=p.onFoot
				?(p.hasMech?'Unload Cargo':(game.canAfford(mechBuildCost)?`${keyHint}Build Mech`:'Scavenge all piles first'))
				:`${keyHint}Workshop`
		}else actionLabel=scavenging
			?(touchUI?`Scavenging… ${actionPct}%`:`Scavenging ${near.scavengeLabel||'wreck'}… ${actionPct}%`)
			:near.propKind==='vein'?keyHint+'Harvest crystals'
			:full&&!(p.fuel<p.maxFuel-.5&&['car','tank','station'].includes(near.propKind))
			?'Cargo Full · Return to Yard'
			:touchUI?'Scavenge':`${keyHint}Scavenge ${near.scavengeLabel||'wreck'}`
	}
	id('actionTxt').innerHTML=actionLabel
	id('scavBar').style.width=actionPct+'%'
	action.hidden=!actionLabel

	const storedGas=(p.cargo.gas||0)+(p.stash.gas||0)
	const gasStockEl=id('gasStock')
	if(gasStockEl){
		gasStockEl.hidden=storedGas<=0
		if(storedGas>0)gasStockEl.innerHTML=`${icon('gas')}<b>${storedGas}</b>`
	}
	const bbBtn=id('baseBuildBtn'),bbBar=id('baseBuildBar')
	if(bbBtn)bbBtn.hidden=!p.hasMech||building||cineOn
	if(bbBar){
		const activeKey=game.buildPiece||''
		bbBar.hidden=!activeKey||!p.hasMech||building||cineOn
		const {capacity,demand,offline}=game.grid
		const barKey=[activeKey,capacity,demand,offline].join('/')
		if(!bbBar.hidden&&bbBar.dataset.key!==barKey){
			bbBar.dataset.key=barKey
			const status=offline?offline+' offline · Add windmill':'Demand / supply'
			bbBar.innerHTML=`<div class="bbPower${offline?' low':''}"><b>Power ${demand} / ${capacity}</b><small>${status}</small></div>`+basePieces.map(bp=>{
				const costStr=Object.entries(bp.cost).map(([k,n])=>`${n} ${materials[k].name}`).join(', ')
				return `<button class="bbPick${activeKey===bp.key?' on':''}" data-go="basebuild-pick-${bp.key}"><b>${bp.name}${bp.power?' · '+(bp.power>0?'+':'')+bp.power+' power':''}</b><small>${costStr}</small></button>`
			}).join('')+`<button class="bbPick${activeKey==='remove'?' on':''}" data-go="basebuild-pick-remove"><b>Remove</b><small>100% refund</small></button>`+
				(activeKey==='remove'
					?`<button class="bbAct place" data-go="basebuild-remove">Remove Piece</button>`
					:`<button class="bbAct" data-go="basebuild-rot">Rotate</button><button class="bbAct place" data-go="basebuild-place">Place (Click)</button>`)+
				`<button class="bbAct" data-go="basebuild-toggle">Done</button>`
		}
	}
	const damagedBldg=game.findDamagedBuilding?.(5.8)
	const activePoi=(game.map.pois||[]).find(q=>q.state==='active'&&distance(p,q)<46)
	const nearBridge=(game.drawbridges||[]).find(b=>!b.lowered&&Math.hypot(p.x-b.x,p.z-(b.z+17))<36)
	let tipText=''
	if(game.buildPiece==='remove')tipText=`REMOVE MODE  ·  Move near a placed piece and Click to remove (100% refund)  ·  ${keyLabel(getKey('buildRemove'))} to build  ·  Esc to exit`
	else if(game.buildPiece)tipText=`BASE BUILD MODE  ·  ${keyLabel(getKey('buildPrev'))} / ${keyLabel(getKey('buildNext'))} select  ·  Mouse wheel rotates  ·  Click to place  ·  ${keyLabel(getKey('buildRemove'))} remove mode  ·  ${keyLabel(getKey('buildToggle'))} or Esc to exit`
	else if(nearBridge){
		if(nearBridge.bossAlive&&!nearBridge.powered)tipText=`${nearBridge.name.toUpperCase()} LOCKED  ·  Defeat the Bridge Boss & build 1 Windmill within 30 m to lower it`
		else if(nearBridge.bossAlive)tipText=`${nearBridge.name.toUpperCase()} POWERED  ·  Defeat the Bridge Boss to lower the drawbridge`
		else tipText=`${nearBridge.name.toUpperCase()} CLEAR  ·  Build 1 Windmill within 30 m to power & lower the drawbridge`
	}
	else if(activePoi){
		if(activePoi.holdTime>0)tipText=`${activePoi.name.toUpperCase()}  ·  DEFEND SIGNAL (${Math.ceil(activePoi.timer)}s left)  ·  Stay nearby to complete blueprint download`
		else{
			const left=(game.enemies||[]).filter(e=>!e.dead&&e.poiId===activePoi.id).length
			tipText=`${activePoi.name.toUpperCase()}  ·  AMBUSH ACTIVE (${left} alien${left===1?'':'s'} remaining)`
		}
	}
	else if(damagedBldg)tipText=`Press ${bindPrompt('repair','xbox-y')} to repair ${damagedBldg.label||basePieces.find(b=>b.key===damagedBldg.key)?.name||'Structure'} (FREE)`
	else if(p.onFoot&&p.hasMech){
		if(p.hp<p.max)tipText=`Stand beside your mech and press ${bindPrompt('repair','xbox-y')} to repair it (Metal + Wires + Wood)`
		else if((p.playerHp??100)<(p.playerMax||100))tipText=`Pistol: unlimited ammo · board your mech (${bindPrompt('mech','xbox-x')}) to stay safe`
	}else if(p.fuel<=.5)tipText='OUT OF GAS  ·  Scavenge a car, fuel tanker or town gas station for Gas!'
	else if(full)tipText='CARGO FULL  ·  Return to the Junkyard pad to unload into Storage'
	else if(p.shieldBreak>0)tipText=`SHIELD COLLAPSED  ·  Restarting in ${Math.ceil(p.shieldBreak)}s`
	else if(p.hasMech&&!p.onFoot&&!p.assembled?.modules?.includes('radio')&&p.elapsed<90)tipText=`Build the Salvage radio module at the Junkyard workshop first to locate survivors`
	else if(p.elapsed<14)tipText=`${inKbm(glyph('mouse-left')+' Punch')}${inPad(glyph('xbox-right-trigger')+' Fire')}  ·  ${bindPrompt('sprint','xbox-left-trigger')} Sprint  ·  ${bindPrompt('use','xbox-a')} Scavenge/Rescue  ·  ${bindPrompt('mech','xbox-x')} Exit Mech  ·  ${bindPrompt('boost','xbox-b')} Boost (module)`
	else if(p.hp<18)tipText=`Exit the mech (${bindPrompt('mech','xbox-x')})  ·  stand beside it  ·  ${bindPrompt('repair','xbox-y')} Repair (Metal + Wires + Wood)`
	id('tip').innerHTML=tipText

	if(s>update){
		update=s+98;drawMinimap(game)
	}
	const fx=id('fx')
	if(fx.width!==innerWidth||fx.height!==innerHeight){fx.width=innerWidth;fx.height=innerHeight}
	const ctx=fx.getContext('2d')
	ctx.clearRect(0,0,innerWidth,innerHeight)
	const damagedProps=(game.map.destructibles||[]).filter(o=>!o.dead&&o.hp<o.max&&distance(o,p)<20)
	for(const o of [...game.enemies,...game.map.structures,...damagedProps]){
		if(o.dead||(!o.base&&o.hp>=o.max)||distance(o,p)>20)continue
		const [x,y]=project(o.x,o.top||[2.49,2.53,3.02,1.732][o.k]||2.0,o.z)
		const w=o.base?71:o.rect?52:34
		if(o.base){
			ctx.font='bold 11px Arial';ctx.textAlign='center'
			const label=o.type==='core'&&o.base.shield?'SHIELDED':o.type.toUpperCase()
			ctx.fillStyle='#25172fde';ctx.fillRect(x-w/2-2,y-18,w+4,17)
			ctx.fillStyle='#fff2f8';ctx.fillText(label,x,y-6)
		}
		ctx.fillStyle='#211924';ctx.fillRect(x-w/2-2,y-2,w+4,8)
		ctx.fillStyle=o.base?'#fd6afb':o.propKind?'#ffbc48':'#ff6a50'
		ctx.fillRect(x-w/2,y,w*Math.max(0,o.hp)/o.max,4)
	}

	// Co-op partner HUD markers: on-screen → colored nametag + hull bar + a downward pointer chevron aimed at their
	// mech; off-screen → an edge-of-screen arrow ALWAYS pointing toward the partner (robust even behind the camera).
	if(game.peers?.size){
		const mx=64,my=78,mb=148
		for(const r of game.peers.values()){
			const rx=r.rx??r.x,rz=r.rz??r.z
			const col='#'+(r.color||0x63fff0).toString(16).padStart(6,'0')
			const [sx,sy]=project(rx,2.85,rz)
			const [ndx,ndy,behind]=projectDir(rx,2.85,rz)
			const onScreen=!behind&&sx>mx&&sx<innerWidth-mx&&sy>my&&sy<innerHeight-mb
			if(onScreen){
				const w=56,tag=r.dead?`${r.callsign||'PARTNER'} · WRECKED`:(r.callsign||'PARTNER')
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='alphabetic'
				const tw=Math.max(w+6,(ctx.measureText(tag)?.width??tag.length*7)+12)
				ctx.fillStyle='#191422e0';ctx.fillRect(sx-tw/2,sy-23,tw,16)
				ctx.fillStyle=r.dead?'#ff7b6e':col;ctx.fillText(tag,sx,sy-11)
				if(!r.dead){
					ctx.fillStyle='#211924';ctx.fillRect(sx-w/2-2,sy-5,w+4,8)
					ctx.fillStyle=col;ctx.fillRect(sx-w/2,sy-3,w*Math.max(0,Math.min(1,(r.hp||0)/Math.max(1,r.max||50))),4)
				}
				// Downward pointer chevron below the tag, aimed at the partner's mech.
				ctx.fillStyle=r.dead?'#ff5b4d':col;ctx.strokeStyle='#1f1722';ctx.lineWidth=2
				ctx.beginPath();ctx.moveTo(sx,sy+14);ctx.lineTo(sx-7,sy+7);ctx.lineTo(sx-3,sy+7);ctx.lineTo(sx,sy+9.5);ctx.lineTo(sx+3,sy+7);ctx.lineTo(sx+7,sy+7);ctx.closePath();ctx.fill();ctx.stroke()
			}else{
				const cx=innerWidth/2,cy=innerHeight/2
				let dx=ndx,dy=ndy
				const tx=Math.abs(dx)>.001?(dx>0?(innerWidth-mx-cx):(mx-cx))/dx:1e9
				const ty=Math.abs(dy)>.001?(dy>0?(innerHeight-mb-cy):(my-cy))/dy:1e9
				const t=Math.min(tx,ty),ax=cx+dx*t,ay=cy+dy*t
				const pulse=1+.08*Math.sin(s*.006)
				ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(dy,dx))
				ctx.fillStyle=r.dead?'#ff5b4d':col;ctx.strokeStyle='#1f1722';ctx.lineWidth=3
				ctx.beginPath();ctx.moveTo(22*pulse,0);ctx.lineTo(-9,-12);ctx.lineTo(-3,0);ctx.lineTo(-9,12);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.restore()
				const lx=Math.max(mx+46,Math.min(innerWidth-mx-46,ax-dx*30)),ly=Math.max(my+12,Math.min(innerHeight-mb-12,ay-dy*30))
				const lbl=`${r.callsign||'PARTNER'} ${Math.round(Math.hypot(rx-p.x,rz-p.z))}m`
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*6.8)+12
				ctx.fillStyle='#191422e0';ctx.fillRect(lx-tw/2,ly-9,tw,18)
				ctx.fillStyle=col;ctx.fillText(lbl,lx,ly)
			}
		}
	}

	// Always show health bars on damaged Junkyard HQ, Junkyard walls, and placed base defenses (project() adds ground elevation).
	const structBars=[]
	if(game.map.workshop&&game.map.workshop.hp<game.map.workshop.max)structBars.push(game.map.workshop)
	for(const w of game.map.yardWalls||[])if(!w.dead&&w.hp<w.max)structBars.push(w)
	for(const d of game.defenses||[])if(!d.dead&&(d.hp<d.max||d.powered===false))structBars.push(d)
	for(const o of structBars){
		const [x,y]=project(o.x,o.top||(o.key==='floodlight'?5.6:o.key==='gate'?4.6:o.key==='turret'?5:o.key==='windmill'?10.9:2.4),o.z)
		if(x<0||x>innerWidth||y<0||y>innerHeight)continue
		if(o.powered===false){
			ctx.save();ctx.fillStyle='#241a22';ctx.fillRect(x-35,y-21,70,17)
			ctx.font='bold 10px Arial';ctx.fillStyle='#ffb454';ctx.textAlign='center';ctx.fillText('NO POWER',x,y-9)
			ctx.restore()
			if(o.hp>=o.max)continue
		}
		const w=o.yardHQ?68:46
		ctx.fillStyle='#211924';ctx.fillRect(x-w/2-2,y-2,w+4,8)
		ctx.fillStyle=o.yardHQ?'#ffbe48':'#7affb2'
		ctx.fillRect(x-w/2,y,w*Math.max(0,o.hp)/Math.max(1,o.max),4)
	}

	// Junkyard (Home) always-on HUD indicator so you always know which way back to base.
	if(!p.dead&&p.hasMech){
		const homeDist=Math.hypot(home.x-p.x,home.z-p.z)
		if(homeDist>14){
			const mx=64,my=78,mb=148
			const col='#ffbe48'
			const lbl=`JUNKYARD ${Math.round(homeDist)}m`
			const [sx,sy]=project(home.x,2.6,home.z)
			const [ndx,ndy,behind]=projectDir(home.x,2.6,home.z)
			const onScreen=!behind&&sx>mx&&sx<innerWidth-mx&&sy>my&&sy<innerHeight-mb
			if(onScreen){
				ctx.fillStyle=col;ctx.strokeStyle='#1f1722';ctx.lineWidth=2.5
				ctx.beginPath();ctx.moveTo(sx,sy-11);ctx.lineTo(sx+10,sy-2);ctx.lineTo(sx+7,sy-2);ctx.lineTo(sx+7,sy+8);ctx.lineTo(sx-7,sy+8);ctx.lineTo(sx-7,sy-2);ctx.lineTo(sx-10,sy-2);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*6.8)+12
				ctx.fillStyle='#191422e0';ctx.fillRect(sx-tw/2,sy-30,tw,17)
				ctx.fillStyle=col;ctx.fillText(lbl,sx,sy-21.5)
			}else{
				const cx=innerWidth/2,cy=innerHeight/2
				const dx=ndx,dy=ndy
				const tx=Math.abs(dx)>.001?(dx>0?(innerWidth-mx-cx):(mx-cx))/dx:1e9
				const ty=Math.abs(dy)>.001?(dy>0?(innerHeight-mb-cy):(my-cy))/dy:1e9
				const t=Math.min(tx,ty),ax=cx+dx*t,ay=cy+dy*t
				ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(dy,dx))
				ctx.fillStyle=col;ctx.strokeStyle='#1f1722';ctx.lineWidth=2.5
				ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-7,-9);ctx.lineTo(-2,0);ctx.lineTo(-7,9);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.restore()
				const lx=Math.max(mx+54,Math.min(innerWidth-mx-54,ax-dx*30)),ly=Math.max(my+12,Math.min(innerHeight-mb-12,ay-dy*30))
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*6.8)+12
				ctx.fillStyle='#191422e0';ctx.fillRect(lx-tw/2,ly-9,tw,18)
				ctx.fillStyle=col;ctx.fillText(lbl,lx,ly)
			}
		}
	}

	// Waypoint HUD beacons & edge-of-screen diamond markers (distinct from player arrows; labeled MARKER in owner's color).
	if(game.waypoints?.size){
		const mx=64,my=78,mb=148
		for(const [,wp] of game.waypoints.entries()){
			const col='#'+(wp.color??0x63fff0).toString(16).padStart(6,'0')
			const distM=Math.round(Math.hypot(wp.x-p.x,wp.z-p.z))
			const lbl=`MARKER ${distM}m`
			const [sx,sy]=project(wp.x,2.4,wp.z)
			const [ndx,ndy,behind]=projectDir(wp.x,2.4,wp.z)
			const onScreen=!behind&&sx>mx&&sx<innerWidth-mx&&sy>my&&sy<innerHeight-mb
			if(onScreen){
				const pulse=1+.1*Math.sin(s*.007)
				ctx.fillStyle=col;ctx.strokeStyle='#1f1722';ctx.lineWidth=2.5
				ctx.beginPath();ctx.moveTo(sx,sy-13*pulse);ctx.lineTo(sx+9*pulse,sy);ctx.lineTo(sx,sy+13*pulse);ctx.lineTo(sx-9*pulse,sy);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*6.8)+12
				ctx.fillStyle='#191422e0';ctx.fillRect(sx-tw/2,sy-32,tw,17)
				ctx.fillStyle=col;ctx.fillText(lbl,sx,sy-23.5)
			}else{
				const cx=innerWidth/2,cy=innerHeight/2
				const dx=ndx,dy=ndy
				const tx=Math.abs(dx)>.001?(dx>0?(innerWidth-mx-cx):(mx-cx))/dx:1e9
				const ty=Math.abs(dy)>.001?(dy>0?(innerHeight-mb-cy):(my-cy))/dy:1e9
				const t=Math.min(tx,ty),ax=cx+dx*t,ay=cy+dy*t
				const pulse=1+.1*Math.sin(s*.007)
				ctx.save();ctx.translate(ax,ay)
				ctx.beginPath();ctx.arc(0,0,13*pulse,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke()
				ctx.fillStyle=col;ctx.strokeStyle='#1f1722';ctx.lineWidth=2.5
				ctx.beginPath();ctx.moveTo(0,-10*pulse);ctx.lineTo(8*pulse,0);ctx.lineTo(0,10*pulse);ctx.lineTo(-8*pulse,0);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.restore()
				const lx=Math.max(mx+52,Math.min(innerWidth-mx-52,ax-dx*30)),ly=Math.max(my+12,Math.min(innerHeight-mb-12,ay-dy*30))
				ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*6.8)+12
				ctx.fillStyle='#191422e0';ctx.fillRect(lx-tw/2,ly-9,tw,18)
				ctx.fillStyle=col;ctx.fillText(lbl,lx,ly)
			}
		}
	}

	// Radio status strip + edge-of-screen survivor pointer.
	const radioEl=id('radio')
	if(radioEl){
		const hasRadio=p.equippedMods.includes('radio')
		const active=(game.npcs||[]).filter(n=>n.state!=='saved')
		const followers=active.filter(n=>n.state!=='stranded')
		let target=null,score=1e9
		for(const n of active){
			if(n.state==='stranded'&&!hasRadio)continue
			const d=distance(p,n)
			const sc=(n.state==='follow'||n.state==='down')?d-45:d
			if(sc<score){score=sc;target=n}
		}
		radioEl.hidden=!(hasRadio||followers.length)
		radioEl.classList.toggle('alarm',target?.state==='down')
		if(!radioEl.hidden){
			if(target){
				const info=survivorRoles[target.key],d=Math.round(distance(p,target))
				const status=target.state==='down'?`DOWN ${Math.max(0,target.downTimer).toFixed(1)}s`:target.state==='follow'?'Following':`Trapped on ${target.site?.place||'roof'}`
				radioEl.innerHTML=`<b>${hasRadio?'RADIO':'SQUAD'}</b> <span style="color:#${info.color.toString(16).padStart(6,'0')}">${info.name}</span> · ${info.role} · ${status} · ${d}m`
			}else radioEl.innerHTML='<b>RADIO</b> <span>No distress signals</span>'
		}
		if(target&&hasRadio){
			const n=target
			const ny=(n.state==='stranded'?(n.site?.roofY??n.roofY??0):1.25)+1.25
			const [sx,sy]=project(n.x,ny,n.z)
			const [ndx,ndy,behind]=projectDir(n.x,ny,n.z)
			const mx=62,my=78,mb=150
			const onScreen=!behind&&sx>mx&&sx<innerWidth-mx&&sy>my&&sy<innerHeight-mb
			if(!onScreen){
				const cx=innerWidth/2,cy=innerHeight/2
				const dx=ndx,dy=ndy
				const tx=Math.abs(dx)>.001?(dx>0?(innerWidth-mx-cx):(mx-cx))/dx:1e9
				const ty=Math.abs(dy)>.001?(dy>0?(innerHeight-mb-cy):(my-cy))/dy:1e9
				const t=Math.min(tx,ty),ax=cx+dx*t,ay=cy+dy*t
				const info=survivorRoles[n.key],col='#'+info.color.toString(16).padStart(6,'0')
				ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(dy,dx))
				const pulse=1+.12*Math.sin(s*.008)
				ctx.fillStyle=n.state==='down'?'#ff5b4d':col
				ctx.strokeStyle='#1f1722';ctx.lineWidth=3
				ctx.beginPath();ctx.moveTo(24*pulse,0);ctx.lineTo(-8,-13);ctx.lineTo(-2,0);ctx.lineTo(-8,13);ctx.closePath();ctx.fill();ctx.stroke()
				ctx.restore()
				const lx=Math.max(mx+40,Math.min(innerWidth-mx-40,ax-dx*30)),ly=Math.max(my+10,Math.min(innerHeight-mb-10,ay-dy*30))
				const lbl=n.state==='down'?`${info.name} DOWN ${Math.max(0,n.downTimer).toFixed(1)}s`:`${info.role} ${Math.round(distance(p,n))}m`
				ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
				const tw=(ctx.measureText(lbl)?.width??lbl.length*7.2)+14
				ctx.fillStyle='#1b1524de';ctx.fillRect(lx-tw/2,ly-10,tw,20)
				ctx.fillStyle=n.state==='down'?'#ffb0a8':col;ctx.fillText(lbl,lx,ly)
			}
		}
	}
}
