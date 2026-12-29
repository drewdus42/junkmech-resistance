import {PI,TAU,group,box,bake,shadow,hoop,bright,label,rod,cyl,glow,clamp} from './model.js'
import {garage,drum,tire} from './props.js'
import {salvaged} from './salvage.js'
import {elevation} from './geography.js'

// Junkyard sits on the north side of the highway between Glenview and Sycamore (shifted 20 m left), with a driveway to the gate.
export const YARD_DX=81, YARD_DZ=119
export const home={x:-14+YARD_DX,z:17.5+YARD_DZ}
// Open-top salvage storage container right next to the yellow workshop pad where unloaded resources fly in!
export const storageBin={x:-18.4+YARD_DX,y:1.55,z:16.2+YARD_DZ}
export const inYard=(x,z)=>x<0+YARD_DX&&x>-34+YARD_DX&&z>0+YARD_DZ&&z<34+YARD_DZ

export function createYard(scene,add,blocks,cars,junkHeaps,makeDestructible){
	const baseY=elevation(home.x,home.z)
	const workshop=add(garage(scene),-14+YARD_DX,10.45+YARD_DZ,3.89,0,true,5.08)
	workshop.yardHQ=true;workshop.hp=600;workshop.max=600;workshop.dead=false;workshop.top=5.5;workshop.label='Junkyard HQ'
	const yard=group(scene)
	const yardWalls=[]
	function fence(x,z,length,vertical=false){
		const wx=x+YARD_DX,wz=z+YARD_DZ
		const f=group(scene,wx,elevation(wx,wz),wz)
		if(vertical)f.rotation.y=PI/2
		for(let i=0;i<length*2;i++){
			const j=i*.5-length*.5+.25
			const h=1.64+.16*Math.sin(i*12.34)
			box(f,i%7===3?0x9e5d3c:0x6d797b,j,h*.5,0,.49,h,.13)
			box(f,0x899493,j,h*.5,.085,.085,h,.065)
			if(i%5===0)box(f,0x6e442f,j,1,.11,.17,2.06,.22)
		}
		box(f,0x704630,0,.5,-.12,length,.14,.16)
		bake(f)
		const w={x:wx,z:wz,r:vertical?.24:length*.5,rz:vertical?length*.5:.24,rect:true,m:f,yardWall:true,hp:180,max:180,dead:false,top:2.2,label:'Junkyard Wall'}
		blocks.push(w)
		yardWalls.push(w)
	}
	// Expanded perimeter (+5 m in all directions: x in [-33, -1], z in [1, 33]), keeping the main workshop & pad centered!
	fence(-17,1.03,32)
	fence(-33,17,32,true)
	fence(-27,33,12);fence(-16,33,10);fence(-6,33,10)
	fence(-1,7.5,13,true);fence(-1,26.5,13,true)

	// Sliding gate with hazard chevrons and wide clearance for any mech frame (on the expanded east wall x = -1).
	for(const z of [14,20]){
		box(yard,0x463d3c,-1,1.99,z,.36,4.17,.36)
		for(let i=0;i<6;i++)box(yard,0xf5b52e,-1,1.38+i*.43,z,.37,.19,.37).rotation.x=-.22
		cyl(yard,bright(0xffb434),-1,4.29,z,.15,.34)
	}
	const sign=group(yard,-1,3.72,17);sign.rotation.y=PI/2
	box(sign,0x352e3b,0,0,0,6.85,.97,.28)
	label(sign,'JUNKYARD',0,0,.17,6.57,.87,'#2c3338','#ffcc58')
	label(sign,'EXIT',0,0,-.17,3.01,.87,'#2c3338','#ffcc58').rotation.y=PI

	// Auto-sliding double gate leaves (closed they meet at gateZ, open they slide onto the fence line).
	const gateX=-1+YARD_DX,gateZ=17+YARD_DZ
	const gateGroup=group(yard,-1,0,0)
	const gateLeaves=[-1,1].map(side=>{
		const leaf=group(gateGroup,0,0,17+side*1.5)
		box(leaf,0x5e6a6c,0,2.56,0,.09,.12,3.0)
		box(leaf,0x9e5d3c,0,.35,0,.09,.12,3.0)
		for(let i=-2;i<=2;i++)box(leaf,i%2?0x7b878a:0x6a7678,0,1.46,i*.56,.07,2.3,.14)
		for(const z of [-1.44,1.44])box(leaf,0x3b3538,0,1.46,z,.13,2.86,.16)
		for(let i=-2;i<=2;i++)box(leaf,0xf5b52e,0,2.15,i*.56,.095,.16,.28).rotation.x=.55
		bake(leaf)
		return leaf
	})
	const gateBlock={x:gateX,z:gateZ,r:.26,rz:3.02,rect:true,gate:true,dead:false}
	blocks.push(gateBlock)
	const gate={open:0,leaves:gateLeaves,collider:gateBlock}
	function updateGate(player,dt,npcs,peers){
		const canOpen=o=>o&&(!o.onFoot||!!o.hasMech||!!o.hasBuiltMech)
		const nearGate=o=>canOpen(o)&&Math.hypot(o.x-gateX,o.z-gateZ)<4.9
		const inDoor=o=>o&&Math.abs(o.x-gateX)<1.7&&Math.abs(o.z-gateZ)<3.95
		let want=nearGate(player)
		if(!want&&peers)for(const r of peers.values())if(nearGate(r)||inDoor(r)){want=true;break}
		const allowed=canOpen(player)||(peers&&peers.size>0)
		if(!want&&allowed&&npcs)for(const n of npcs)if(n.state==='follow'&&Math.hypot(n.x-gateX,n.z-gateZ)<5.3){want=true;break}
		if(!want&&allowed){
			if((canOpen(player)&&inDoor(player))||(npcs&&npcs.some(n=>n.state==='follow'&&inDoor(n))))want=true
		}
		const speed=want?5.5:3.2
		gate.open+=clamp((want?1:0)-gate.open,-speed*dt,speed*dt)
		const slide=gate.open*2.72
		gateLeaves[0].position.z=15.5-slide
		gateLeaves[1].position.z=18.5+slide
		gateBlock.dead=gate.open>.42
	}

	// Salvage crane on the SW edge of the compound.
	const crane=group(yard,-22,0,11.4)
	cyl(crane,0x453e43,0,.41,0,1.06,.8,.92,10)
	box(crane,0xeba32e,0,1.39,0,1.61,1.37,1.94,.16)
	box(crane,0x2d4552,0,1.67,.05,1.64,.61,1.92,.14)
	rod(crane,0xcf7824,[0,1.84,-.37],[2.76,6.19,1.27],.39,.23,5)
	rod(crane,0x5d5351,[0,1.76,1.01],[2.69,6.19,1.26],.1)
	rod(crane,0x312c31,[2.76,6.19,1.27],[2.76,3.74,1.27],.036)
	cyl(crane,0x48434a,2.76,3.66,1.27,.79,.29,.44)
	bake(yard)

	// Dedicated open-top Storage Container right beside the yellow pad for unloaded resources!
	salvaged(yard,'ShippingContainer2',-18.4,0,16.2,.62,0)
	label(yard,'STORAGE',-18.4+.86,1.1,16.2,1.9,.42,'#2c353a','#ffd666').rotation.y=PI/2
	// Keep a clear lane from the pad to the gate. All stacked pieces share
	// one collider and salvage record so clearing a pile never leaves a floating car.
	function wreck(g,x,z,r,a,label,car=false){
		const o=add(g,x+YARD_DX,z+YARD_DZ,r,a)
		o.yardJunk=true
		return makeDestructible(o,car?'car':'appliance',car?84:32,{
			scavenge:true,label,time:car?4.2:2.4,top:car?3.12:1.7
		})
	}
	for(const [i,[x,z,a]] of [[-25.1,9.8,.08],[-25.1,15.6,.2],[-29.45,5.5,-.08],[-21.7,3.6,1.53],[-5.3,5.5,-.21]].entries()){
		const stack=group(scene),k=i%4
		stack.add(cars[k].clone())
		const upper=cars[3-k].clone()
		upper.position.set(.08,[1.49,1.21,1.49,1.03][k],.1)
		upper.rotation.y=i%2?-.17:.14
		stack.add(upper)
		wreck(stack,x,z,1.62,a,'Stacked cars',true)
	}
	const appliances=group(scene)
	salvaged(appliances,'pallet_cluster_1',0,0,1.8,.95,.3)
	salvaged(appliances,'fridge_1',.1,0,-1.4,1.05,-.4)
	salvaged(appliances,'oven_1',0,0,-.1,.96,-.25)
	salvaged(appliances,'soda_vending_machine',-1.2,0,-2,.95,.2)
	salvaged(appliances,'TV',.1,1.08,-.1,.95,-.5)
	wreck(appliances,-8.2,9.6,1.45,0,'Old appliances')
	const fire=group(scene)
	salvaged(fire,'burning_barrel')
	glow(fire,0xff8c32,0,1.35,0,2.2,.62)
	wreck(fire,-9.6,13.1,.46,0,'Burn barrel')
	for(let i=0;i<2;i++){
		const tires=group(scene),barrels=group(scene)
		for(let j=0;j<2;j++){
			for(let k=0;k<4-j;k++)tire(tires,.48-j*.95,.14+k*.26,0)
			drum(barrels,0,(j-.5)*1.05,j===1)
		}
		bake(tires);bake(barrels)
		wreck(tires,-18.88-i*1.9,12.2,.81,0,'Old tires')
		wreck(barrels,-7.6,22.72+i*2.1,.77,0,'Oil drums')
	}
	for(const [i,[x,z]] of [[-30,10],[-29.7,13.1],[-30,18.1],[-30,21],[-26.9,27.8],[-24.2,29.3],
		[-18.5,29.6],[-15.6,29.4],[-11.3,4],[-8.1,4.1],[-4.3,10],[-4.5,22.4],[-8.7,28.9]].entries()){
		const heap=wreck(junkHeaps[i%junkHeaps.length].clone(),x,z,1.12,i*2.38,'Scrap heap')
		// Picked-over yard heaps contain one common part. Starter piles have their own recipe.
		heap.yield=[['metal','wires','metal','wood'][i%4]]
	}

	yard.position.set(YARD_DX,baseY,YARD_DZ)
	const yardObj=add(yard,YARD_DX,YARD_DZ)
	yardObj.yard=true
	yard.position.set(YARD_DX,baseY,YARD_DZ)
	for(const [x,z,r] of [[-22+YARD_DX,11.4+YARD_DZ,1.15],[storageBin.x,storageBin.z,1.45]])blocks.push({x,z,r})

	const pad=group(scene,home.x,baseY+.138,home.z)
	cyl(pad,0x564b46,0,-.068,0,2.74,.125,2.74,24)
	cyl(pad,0x7d7061,0,-.02,0,2.48,.1,2.48,24)
	hoop(pad,bright(0xffc93d),0,.062,0,2.31,.063,true,48)
	for(let i=0;i<20;i++){
		const a=i*TAU/20
		box(pad,bright(0xffdd5c),Math.sin(a)*2.55,.043,Math.cos(a)*2.55,.39,.052,.22).rotation.y=a
	}
	shadow(pad,0,0,5.0,4.95,.36,.044,0xffa000)
	bake(pad)
	return {workshop,pad,gate,updateGate,yardWalls}
}
