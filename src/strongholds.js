import * as T from 'three'
import {PI,TAU,group,box,cyl,ball,rod,hoop,bake,shadow,glow,bright,texture} from './model.js'
import {crystalCluster} from './power.js'

// Six alien strongholds spread across the 5x island, from mid-island outposts to deep wasteland citadels!
export const sites=[
	['Breakwater',-155,165,1],
	['Dusty Crossing',175,-150,1],
	['Ironwood',-340,-315,2],
	['Red Mesa',345,320,2],
	['Black Refinery',-485,275,3],
	['Crown Point',475,-460,3]
]
export const radius=12.6
const black=0x261c40,alloy=0x5b4b79,shell=0xb28ad3,purple=0x8b39ca,crystal=0xff5cf8,energy=bright(0xff99fa),hot=bright(0xff485f)

function foot(g,r,n=8){
	shadow(g,0,0,r*3.7,r*3.34,.82,.124)
	cyl(g,black,0,.209,0,r,.343,r*.91,n)
	cyl(g,alloy,0,.477,0,r*.91,.22,r*.841,n)
	cyl(g,energy,0,.59,0,r*.848,.08,r*.85,n)
}
function pillar(g){
	foot(g,1.238,6)
	cyl(g,black,0,1.816,0,.812,2.55,.46,6)
	cyl(g,energy,0,2.278,0,.508,1.78,.478,6)
	for(let i=0;i<4;i++){
		const a=group(g);a.rotation.y=PI*i/2
		rod(a,alloy,[0,.562,.683],[0,2.261,.623],.356,.174,5)
		rod(a,shell,[0,2.22,.623],[0,3.451,.84],.197,.015,5)
		box(a,energy,0,1.252,.947,.12,.946,.095)
	}
	cyl(g,black,0,3.042,0,.553,.225,.64,6)
	cyl(g,crystal,0,3.587,0,.455,.912,.009,5)
	glow(g,crystal,0,3.289,0,2.67)
}
function turret(g){
	foot(g,1.57)
	cyl(g,purple,0,1.254,0,1.132,1.26,.806,8)
	for(let j=0;j<8;j++){
		const a=group(g);a.rotation.y=j*PI/4
		box(a,alloy,0,1.174,1.117,.435,1.29,.44,.056).rotation.x=-.19
	}
	cyl(g,black,0,1.871,0,1.21,.34,1.32,10)
	ball(g,shell,0,2.063,0,1.156,.741,1.156)
	hoop(g,hot,0,2.161,0,1.149,.091,true)
	ball(g,hot,0,2.781,0,.462)
	glow(g,0xff2434,0,2.887,0,2.514)
}
function nursery(g){
	foot(g,2.16)
	cyl(g,black,0,1.036,0,1.858,.98,1.568,10)
	ball(g,purple,0,1.441,0,1.69,1.552,1.69)
	for(let j=0;j<6;j++){
		const a=group(g);a.rotation.y=j*PI/3
		ball(a,shell,0,1.56,1.386,.718,1.241,.613,12)
		ball(a,energy,0,1.476,1.838,.354,.766,.336,12)
		rod(a,black,[0,1.471,1.557],[0,3.511,1.273],.42,.011,5)
	}
	hoop(g,black,0,2.886,0,.734,.144,true)
	ball(g,energy,0,2.958,0,.574,.61,.574)
	glow(g,crystal,0,2.991,0,2.783)
}
function core(g){
	foot(g,2.491,12)
	cyl(g,purple,0,.801,0,2.011,.37,1.479,12)
	for(let i=0;i<6;i++){
		const a=group(g);a.rotation.y=i*TAU/6
		rod(a,alloy,[0,.674,1.665],[0,2.146,1.992],.551,.334,6)
		rod(a,shell,[0,2.051,1.992],[0,3.91,1.611],.343,.021,6)
		ball(a,energy,0,2.036,2.223,.189)
	}
	cyl(g,energy,0,1.846,0,.426,1.972,.562)
	hoop(g,energy,0,1.41,0,1.46,.073,true)
	ball(g,crystal,0,2.907,0,1.276,1.276,1.276,10)
	hoop(g,black,0,2.907,0,1.431,.133,true).rotation.x=1.98
	hoop(g,energy,0,2.907,0,1.457,.049,true).rotation.x=1.91
	glow(g,0xff5cff,0,3.644,0,4.878,.89)
	hoop(g,shell,0,4.747,0,1.037,.111,true)
}
const cells=texture(256,222,c=>{
	c.fillStyle='#aa47fc';c.fillRect(0,0,256,222)
	c.lineWidth=4;c.strokeStyle='#ffc3ff'
	for(let j=-1;j<6;j++)for(let i=-1;i<7;i++){
		c.beginPath()
		for(let k=0;k<6;k++){
			const a=k*TAU/6
			c.lineTo(i*64+(j%2)*32+Math.sin(a)*36.96,j*55.5+Math.cos(a)*36.96)
		}
		c.closePath();c.stroke()
	}
})
cells.wrapT=cells.wrapS=T.RepeatWrapping;cells.repeat.set(19,1)
function barrier(groupNode){
	const g=group(groupNode)
	const m=new T.Mesh(new T.CylinderGeometry(radius,radius,3.33,96,1,true),new T.MeshBasicMaterial({
		color:0xffc9ff,map:cells,transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide
	}))
	g.add(m);m.position.y=1.734
	for(const h of [.19,3.372])hoop(g,energy,0,h,0,radius,.059,true,96)
	return {g,m}
}
export function makeBases(scene,add){
	const all=[],structures=[]
	for(const [name,x,z,tier] of sites){
		const base={id:all.length,name,x,z,tier,parts:[],pillars:[],guns:[],active:true,shield:true,clock:4}
		all.push(base)
		const ground=group(scene,x,0,z)
		cyl(ground,0x514263,0,.041,0,radius+.548,.072,radius+.548,48)
		cyl(ground,0x665876,0,.08,0,radius-.493,.045,radius-.493,48)
		for(let i=0;i<12;i++){
			const g=group(ground);g.rotation.y=i*TAU/12
			box(g,0x443750,0,.106,6.95,.182,.024,10.43)
			box(g,purple,0,.128,10.9,2.291,.038,.485)
		}
		bake(ground)
		hoop(ground,bright(0xd980ff),0,.17,0,4.32,.042,true,48)
		base.floor=ground
		base.field=barrier(ground)
		function part(type,fn,angle,offset,r,hp,height){
			const g=group(scene)
			fn(g);bake(g)
			if(type==='core'||type==='pillar')crystalCluster(g,0,type==='core'?.22:.16,0,type==='core'?1.45:.85)
			const o=add(g,x+Math.sin(angle)*offset,z+Math.cos(angle)*offset,r,angle)
			o.hp=o.max=hp;o.type=type;o.base=base;o.top=height;o.reload=1+angle*.34
			structures.push(o);base.parts.push(o)
			return o
		}
		// Shorter first siege, then scale toward the deep-island garrisons.
		base.core=part('core',core,0,0,2.18,740+320*tier,5.02)
		for(let i=0;i<4;i++){
			const a=i*PI*.5+.21
			base.pillars.push(part('pillar',pillar,a,radius,1.031,155+65*tier,4.21))
			if(i%2===0||tier===3&&i===3)base.guns.push(part('turret',turret,a+.6,7.47,1.476,185+65*tier,3.53))
			else part('hatchery',nursery,a+.642,7.25,1.906,245+75*tier,3.87)
		}
	}
	function update(player,t,max){
		cells.offset.y=t*.058
		for(const b of all){
			b.floor.visible=b.active&&Math.hypot(player.x-b.x,player.z-b.z)<max+radius
			b.field.g.visible=b.shield
			b.field.m.material.opacity=.48+Math.sin(t*2)*.065+(b.flash>0?.32:0)
		}
	}
	return {all,structures,update}
}
export function syncBase(b){
	b.active=!b.core.dead
	b.shield=b.active&&b.pillars.some(o=>!o.dead)
	if(!b.active)for(const o of b.parts){o.hp=0;o.dead=true}
	b.floor.visible=b.active
	b.field.g.visible=b.shield
}
