import {PI,box,cyl,disc,rod,ball,hoop,group,decal,texture,bright} from './model.js'
import {iron,black,rust,red,steel,silver,ochre,ivory,sides,plate,bolt} from './rig.js'
import {salvaged} from './salvage.js'
import {plasma,plasmaHot} from './power.js'

const enamel=0xe4e0cc,dumpsterGreen=0x5d7250,trim=0x5e574c,leather=0x46382d,brass=0xcd9952
const stop=texture(128,128,c=>{
	c.fillStyle='#f4eed8'
	c.font='900 39px Impact, sans-serif'
	c.textAlign='center'
	c.fillText('STOP',64,80,105)
})

// Exposed junkyard survivor seated in a salvaged car seat gripping twin levers.
// Kept as a standalone exported group so the mech can hide the pilot while the player is outside on foot.
export function driver(g){
	salvaged(g,'car_seat_1',0,.64,-.08,1.18,PI)
	const clothes=0x5b6344,skin=0xc48e65
	plate(g,clothes,0,1.25,.17,.58,.68,.34,.1).rotation.x=-.1
	cyl(g,skin,0,1.58,.2,.115,.17)
	ball(g,skin,0,1.80,.24,.20,.26,.22,12)
	plate(g,0x5a3d2d,0,1.66,.36,.3,.13,.15,.05)
	box(g,skin,0,1.74,.46,.075,.086,.068)
	// Salvaged helmet & welding goggles.
	cyl(g,dumpsterGreen,0,1.98,.2,.27,.18,.19,10)
	cyl(g,black,0,1.91,.23,.28,.06,.27,10)
	box(g,leather,0,1.84,.42,.41,.1,.08)
	const sticks=[]
	for(const s of sides){
		box(g,0x222d32,s*.094,1.84,.47,.15,.08,.03)
		box(g,0x9bc0aa,s*.096,1.87,.49,.09,.018,.01)
		rod(g,leather,[s*.21,1.53,.33],[s*.14,1.05,.38],.042)
		box(g,brass,s*.17,1.35,.38,.084,.072,.02)
		rod(g,clothes,[s*.25,1.46,.2],[s*.37,1.16,.37],.13,.104)
		// Pivot each control lever + pilot forearm/hand at the joystick base so the pilot wiggles the sticks while walking!
		const stick=group(g,s*.39,.78,.64)
		rod(stick,skin,[-s*.03,.39,-.28],[0,.44,.10],.095,.078)
		rod(stick,black,[0,0,0],[0,.54,.14],.034)
		box(stick,red,0,.55,.14,.08,.09,.08)
		box(stick,leather,0,.44,.11,.15,.15,.17,.04)
		sticks.push(stick)
		rod(g,iron,[s*.19,.97,.21],[s*.2,.91,.67],.15,.14)
		rod(g,iron,[s*.2,.91,.67],[s*.17,.59,.82],.136,.112)
		box(g,leather,s*.17,.55,.83,.23,.19,.31,.04)
	}
	g.userData.sticks=sticks
}

function cage(g,paint,type){
	plate(g,iron,0,.49,-.01,1.68,.48,1.88,.15)
	plate(g,paint,0,1.2,-.62,1.56,1.88,.48,.12)
	plate(g,black,0,1.31,-.34,1.3,1.54,.12,.06)
	for(const s of sides){
		const x=.64*s
		rod(g,trim,[x,.4,1.03],[x,1.2,1.03],.058)
		rod(g,iron,[x,1.2,1.03],[x,2.24,.47],.06)
		rod(g,iron,[x,2.24,.47],[x,2.24,-.66],.062)
		rod(g,iron,[x,2.24,-.63],[x,.58,-.8],.06)
		rod(g,steel,[x,.98,1.03],[x,1,-.59],.042)
		box(g,paint,x,.75,.12,.11,.45,1.63)
	}
	for(const [h,z] of [[2.24,.48],[2.24,-.62],[1.04,1.04],[.53,1.04]])rod(g,iron,[-.68,h,z],[.68,h,z],.062)
	// Corrugated car-hood roof with mismatched rusty patch sheet.
	plate(g,paint,0,2.27,-.2,1.52,.13,1.14,.05)
	box(g,type===1?dumpsterGreen:rust,.46,2.35,-.24,.42,.045,1.04)
	for(const x of [-.48,-.26,.04])box(g,trim,x,2.34,-.2,.042,.042,.86)
	// Salvaged red fire extinguisher strapped to the roll bar.
	salvaged(g,'fire_extinguisher_1',.56,1.25,-.54,1.05,-.4)
	// Heavy wire-mesh windshield guard.
	const meshTop=type===1?2.16:1.06
	const step=type===1?.22:.14
	for(let x=-.56;x<=.58;x+=step)rod(g,iron,[x,.58,1.04],[x+.06,meshTop,type===1?.52:1.04],.016)
	for(let y=.68;y<meshTop;y+=.2)rod(g,black,[-.62,y,1.04-(y-.58)*(type===1?.32:0)],[.62,y,1.04-(y-.58)*(type===1?.32:0)],.016)
}

function door(p,s,color,yaw){
	const d=group(p,s*.79,.46,.07)
	d.rotation.y=s*(PI/2-yaw)
	plate(d,color,0,.43,0,1.42,.86,.16,.11)
	box(d,trim,0,.21,.09,1.34,.066,.032)
	box(d,black,-s*.42,.67,.1,.31,.086,.05)
	box(d,steel,-s*.42,.68,.14,.24,.054,.04)
	box(d,iron,0,.86,0,1.36,.078,.174)
	rod(d,color,[s*.64,.8,0],[s*.56,1.67,0],.054)
	rod(d,color,[s*.56,1.67,0],[-s*.28,1.67,0],.056)
	rod(d,color,[-s*.28,1.67,0],[-s*.68,.81,0],.056)
	box(d,color,-s*.6,1.03,.15,.16,.11,.31)
	plate(d,black,-s*.6,1.09,.3,.14,.2,.28,.05)
	for(let i=0;i<3;i++)box(d,rust,.24-.19*i,.33+i*.05,.088,.22,.072,.034).rotation.z=-.34
}

// Front-load household washing machine with porthole drum window and dials.
export function washer(g,x,y,z,scale,yaw=0){
	const m=group(g,x,y,z)
	m.scale.setScalar(scale)
	m.rotation.y=yaw
	plate(m,enamel,0,0,0,1.08,1.14,.72,.048)
	box(m,trim,0,.3,.37,1.04,.032,.034)
	plate(m,steel,-.31,.43,.36,.36,.14,.058,.024)
	for(let i=0;i<3;i++)disc(m,i===0?red:trim,.08+i*.165,.43,.39,i===0?.086:.048,.086,8)
	for(const [n,r,c] of [[0,.4,0xc8c2ae],[1,.36,iron],[2,.295,black],[3,.23,0x37494e]]){
		disc(m,c,0,-.11,.36+n*.02,r,.05,16)
	}
	hoop(m,silver,0,-.11,.42,.35,.036,false,16)
	box(m,ivory,.31,-.06,.46,.074,.2,.044)
	for(const [rx,ry] of [[-.45,-.47],[.41,.24],[-.47,.2]])box(m,rust,rx,ry,.36,.13,.052,.03)
	return m
}

function roadSign(p,x,y,z,yaw=-.34){
	const m=group(p,x,y,z)
	m.rotation.z=-.18;m.rotation.y=yaw
	for(const [i,c] of [black,ivory,0xa8281c].entries()){
		const board=disc(m,c,0,0,.026*i,[.39,.37,.34][i],.044,8)
		board.rotateY(PI/8)
	}
	decal(m,stop,0,0,.08,.64,.64)
	for(const h of [-.24,.24])bolt(m,0,h,.086,.02)
}

function truckNose(g,paint,width,meshGrille,infused){
	plate(g,paint,0,.58,1.04,width,.72,.4,.09)
	box(g,steel,0,.28,1.22,width+.16,.13,.22)
	plate(g,black,0,.62,1.24,.92,.54,.09,.07)
	if(meshGrille){
		for(let i=-4;i<=4;i++)box(g,infused?plasma:steel,i*.095,.61,1.29,.042,.44,.07)
	}else{
		for(let i=-3;i<=3;i++){
			box(g,steel,i*.12,.61,1.28,.032,.44,.05).rotation.z=.45
			box(g,steel,i*.12,.61,1.28,.032,.44,.05).rotation.z=-.45
		}
	}
	for(const s of sides){
		const x=(width*.5-.18)*s
		disc(g,iron,x,.64,1.24,.15,.14,10)
		disc(g,infused?plasmaHot:bright(0xffe0a2),x,.64,1.32,.108,.034,10)
	}
}

// Public wrapper: the seated pilot as its own un-baked group attached to the cab.
export function cabDriver(parent){driver(parent)}

export function cab(body,type,paint,mods={}){
	const infused=!!mods.shield
	cage(body,paint,type)
	if(type===0){
		// SCAVENGER: stripped base frame — fridge, washer, STOP sign, engine & wall machine are now fitted as modules!
		door(body,-1,ochre,.18)
		box(body,iron,.96,.44,.04,.84,.1,1.06)
		box(body,ochre,.74,.62,.52,.42,.2,.3,.04)
	}else if(type===1){
		// BREAKER (Concept 02): Heavy green Dumpster body, red truck door, truck radiator grille,
		// Washing Machine wedged into the right shoulder, propane tanks & toolbox on roof rack!
		door(body,-1,red,.22)
		plate(body,dumpsterGreen,0,1.08,-.64,2.34,1.34,1.16,.12)
		for(const z of [-.28,-.64,-1.0])box(body,0x495b3e,0,1.06,z,2.42,.98,.08)
		box(body,black,0,1.78,-.66,2.44,.12,1.22)
		washer(body,.92,1.36,.24,.94,.08)
		plate(body,dumpsterGreen,.88,.58,.38,1.06,.48,1.0,.08)
		truckNose(body,rust,1.66,true,infused)
		// Keep the rear service crossbar and exhaust paths clear.
		salvaged(body,'propane_tank',-.92,1.82,-.56,.51)
		salvaged(body,'toolbox_1',.89,1.82,-.54,.91,.25)
	}else{
		// DYNAMO (Concept 04): Rusty truck nose with mesh grille, White Kitchen Stove/Oven built
		// prominently into the cab flank/front corner, twin 55-gallon oil drums, and rear generator!
		door(body,-1,0x487f88,.18)
		truckNose(body,0xa85232,1.56,false,infused)
		box(body,iron,.88,.54,.44,.94,.11,1.22)
		salvaged(body,'oven_1',.86,.6,.46,.98,.32)
		for(const h of [.96,1.44])box(body,black,.86,h,.46,1.06,.055,1.12)
		salvaged(body,'OilBarrel1',-.93,.58,-.88,1)
		salvaged(body,'barrel_damaged_blue',.93,.56,-.88,.97,.4)
		salvaged(body,'generator_1',0,.85,-1.07,.58)

	}
}

// Mismatched donor car fenders bolting over the mech's shoulder joints.
export function fender(body,x,y,s,type,armor){
	const c=[[0x647d56,red],[dumpsterGreen,ochre],[rust,0x467982]][type][s>0?0:1]
	const f=group(body,x,y+.04,.01)
	const w=.62+armor*.075
	for(let i=-2;i<=2;i++){
		const a=i*.48
		box(f,c,0,.6*Math.cos(a)-.15,.62*Math.sin(a),w,.21,.34,.048).rotation.x=a
		box(f,trim,s*w*.47,.52*Math.cos(a)-.15,.53*Math.sin(a),.058,.15,.3).rotation.x=a
	}
	box(f,trim,0,.02,.58,w,.17,.2)
	box(f,bright(0xffc780),0,.04,.69,.26,.08,.022)
	for(let j=0;j<3;j++)box(f,rust,j*.07-.15,.55,.11-.03*j,.11,.024,.13)
	if(armor){
		const mat=armor===1?steel:0x5d4a40
		plate(f,mat,s*w*.42,-.04,.03,.13,.72,.95,.09)
		plate(f,rust,s*w*.24,.24,-.2,.14,.46,.58,.07).rotation.x=.3
		for(let j=0;j<3;j++)box(f,0xf5b52e,s*w*.43,.34-j*.34,.44,.06,.11,.16)
	}
}
