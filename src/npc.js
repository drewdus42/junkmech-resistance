import {group,box,ball,cyl,rod,shadow,bake,glow} from './model.js'

// Low-poly human survivors with distinct silhouettes: weapons specialist, engineer, scientist.
const looks={
	weapons:{coat:0x9a3d2c,pants:0x38363a,shirt:0xd9b46a,skin:0xc48e65,hat:0x2e2a32,pack:0x6b5a46,accent:0xf5b52e,boot:0x231f22},
	engineer:{coat:0x4d7a5c,pants:0x3d4b58,shirt:0xe0d6b8,skin:0xb07b55,hat:0xf0b429,pack:0x7a4a32,accent:0xffd24a,boot:0x2a2422},
	scientist:{coat:0xe9e6dc,pants:0x3a4a5e,shirt:0x66d9c8,skin:0xd3a17c,hat:0x4c465e,pack:0x4b4560,accent:0xcf8cff,boot:0x27232c},
	player:{coat:0x5b6344,pants:0x3d3f46,shirt:0xd9b46a,skin:0xc48e65,hat:0x3b3a3d,pack:0x6b5a46,accent:0xffb347,boot:0x231f22}
}

export function survivor(parent,kind){
	const c=looks[kind]||looks.engineer
	const root=group(parent),body=group(root)
	shadow(root,0,0,1.15,1.02,.62)
	// Legs & boots
	for(const s of [-1,1]){
		box(body,c.pants,s*.14,.48,0,.17,.7,.2,.035)
		box(body,c.boot,s*.14,.09,.06,.2,.17,.34,.04)
		box(body,0x1d1a1e,s*.14,.05,.06,.22,.06,.36,.02)
	}
	// Torso / coat
	box(body,c.coat,0,1.16,0,.57,.62,.31,.055)
	if(kind==='scientist')box(body,c.coat,0,.83,-.02,.58,.36,.3,.045)
	if(kind==='weapons')box(body,c.shirt,0,1.22,.15,.34,.36,.06,.02)
	box(body,0x2b2628,0,.87,0,.60,.06,.34,.025)
	box(body,0xd9b34c,0,.87,.17,.12,.09,.035,.02)
	// Arms & hands
	for(const s of [-1,1]){
		rod(body,c.coat,[s*.31,1.37,.02],[s*.37,.94,.14],.115,.095,7)
		ball(body,c.skin,s*.37,.86,.19,.085,.09,.085,8)
	}
	// Backpack + role gear
	box(body,c.pack,0,1.2,-.22,.42,.48,.2,.04)
	if(kind==='weapons'){
		rod(body,0x9a9991,[.14,1.02,-.3],[.22,1.68,-.33],.035)
		box(body,c.accent,.14,1.15,-.32,.16,.24,.06,.02)
	}else if(kind==='engineer'){
		box(body,0xd6b13a,-.12,1.18,-.33,.16,.36,.07,.02)
		box(body,0x40383a,.12,1.16,-.33,.14,.3,.07,.02)
		rod(body,0x9a9991,[.18,1.4,-.3],[.32,1.7,-.3],.03)
	}else{
		cyl(body,c.accent,0,1.5,-.33,.085,.46,.085,8)
		cyl(body,0x2a2434,0,1.75,-.33,.10,.07,.10,8)
	}
	// Neck & head
	cyl(body,c.skin,0,1.5,.02,.095,.14,.095,8)
	ball(body,c.skin,0,1.66,.02,.195,.215,.19,10)
	box(body,c.skin,0,1.65,.2,.075,.08,.07,.02)
	for(const s of [-1,1])box(body,0x222026,s*.08,1.69,.175,.065,.05,.03,.01)
	// Role headgear
	if(kind==='weapons'){
		cyl(body,c.hat,0,1.8,.01,.205,.09,.2,10)
		box(body,c.hat,0,1.77,.2,.28,.055,.17,.02)
		box(body,c.accent,0,1.8,.1,.42,.045,.28,.015)
		// bandana over the lower face
		box(body,0xb3382e,0,1.58,.15,.28,.1,.12,.02)
	}else if(kind==='engineer'){
		cyl(body,c.hat,0,1.81,.02,.225,.14,.20,10)
		cyl(body,c.hat,0,1.74,.03,.29,.035,.27,12)
		box(body,c.accent,0,1.87,.02,.1,.05,.26,.015)
	}else{
		cyl(body,c.hat,0,1.79,0,.205,.1,.2,10)
		box(body,0x262233,0,1.68,.17,.27,.095,.05,.02)
		for(const s of [-1,1])box(body,0x8be6ff,s*.08,1.68,.195,.09,.055,.02,.01)
	}
	bake(body)
	// The player survivor holds a pistol in their right hand (visible only in the open-world on-foot mode).
	// It is added after bake() so it stays a separate node the view can hide during the intro / build screens.
	let gun=null
	if(kind==='player'){
		gun=group(body,.40,.90,.22)
		// Grip running through the fist
		box(gun,0x1c1f25,0,-.05,-.02,.078,.17,.088,.02).rotation.x=-.24
		// Frame, slide and barrel (pointing forward along +z)
		box(gun,0x2c313b,0,.005,.055,.072,.06,.21,.014)
		box(gun,0x596170,0,.062,.06,.085,.085,.30,.016)
		cyl(gun,0x444b58,0,.064,.255,.03,.17,.03,8).rotation.x=Math.PI/2
		box(gun,0x14161b,0,.11,.2,.026,.026,.045)
		box(gun,0x14161b,0,.04,.165,.02,.03,.03)
	}
	const beacon=glow(root,c.accent,0,2.3,0,1.7,.72)
	const model={root,body,beacon,kind,phase:Math.random()*6,gun}
	return model
}

export function poseSurvivor(m,moving,t,down,downAmt=1){
	const b=m.body
	if(down){
		const k=Math.min(1,downAmt)
		b.rotation.x=-1.38*k
		b.rotation.z=.14*k
		b.position.y=.3*k
		b.position.z=-.05*k
		m.beacon.position.y=1.0
		m.beacon.visible=true
	}else{
		b.rotation.x=moving?.1*Math.sin(t*10.5):0
		b.rotation.z=moving?.045*Math.sin(t*10.5):.1*Math.sin(t*2.8+m.phase)
		b.position.y=moving?Math.abs(Math.sin(t*10.5))*.055:0
		b.position.z=0
		m.beacon.position.y=2.3
	}
}
