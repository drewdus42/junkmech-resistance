import {Group} from 'three'
import {routes,inRoad,elevation,shore} from './geography.js'
import {baseRadius} from './strongholds.js'
import {inYard} from './yard.js'
import {box,bake,cyl,PI} from './model.js'
import {bush} from './props.js'

// Each address has an exact curb point and a unit vector pointing out of
// the front door. Local +X runs along the street, local +Z toward traffic.
function addresses(){
	const list=[]
	for(const {line,width} of routes){
		for(let i=1;i<line.length;i++){
			const a=line[i-1],b=line[i]
			const n=Math.ceil((b.d-a.d)/1.9)
			for(let k=0;k<n;k++){
				const t=(k+.5)/n
				const lerp=key=>a[key]+(b[key]-a[key])*t
				const nx=lerp('nx'),nz=lerp('nz'),mag=Math.hypot(nx,nz)
				for(const s of [-1,1]){
					const fx=nx*s/mag,fz=nz*s/mag
					const x=lerp('x')-fx*width*.5,z=lerp('z')-fz*width*.5
					list.push({x,z,fx,fz})
				}
			}
		}
	}
	return list
}

function intersects(a,b){
	const x=b.x-a.x,z=b.z-a.z
	if(Math.abs(x)>a.span+b.span||Math.abs(z)>a.span+b.span)return false
	const cos=Math.abs(a.fx*b.fx+a.fz*b.fz),sin=Math.abs(a.fx*b.fz-a.fz*b.fx)
	return Math.abs(x*a.fx+z*a.fz)<a.d+b.d*cos+b.w*sin&&
		Math.abs(x*a.fz-z*a.fx)<a.w+b.w*cos+b.d*sin&&
		Math.abs(x*b.fx+z*b.fz)<b.d+a.d*cos+a.w*sin&&
		Math.abs(x*b.fz-z*b.fx)<b.w+a.w*cos+a.d*sin
}

function forecourt(o,parking,parkCar){
	const {r,rz,front,angle,x,z}=o
	const g=new Group(),w=front.w-.12,depth=front.setback
	const y=elevation(x,z)
	const level=(u,v)=>elevation(x+front.fz*u+front.fx*v,z-front.fx*u+front.fz*v)-y
	const residential=front.type==='house'
	const concrete=0xbeb4a2
	// Paving stops short of the curb. The ground texture carries the last
	// strip around bends and over small changes in grade.
	if(residential){
		for(let j=0;j<3;j++){
			const v=rz+(j+.5)*depth/3
			box(g,concrete,0,level(0,v)+.02,v,1.3,.054,depth/3-.04)
		}
	}else if(front.type!=='fuel'){
		const n=Math.ceil(w*1.25)
		for(let i=0;i<n;i++){
			const u=w*((i+.5)*2/n-1)
			box(g,i%3?concrete:0xb5aa99,u,level(u,rz+.51)+.02,rz+.46,w*2/n-.025,.098,1.06)
		}
	}
	if(parking){
		const pitch=2.64,start=-pitch*parking/2,center=rz+3.85
		box(g,0x565862,0,.013,center,w*2,.048,5.59)
		for(let i=0;i<=parking;i++)box(g,0xe3dfc8,start+pitch*i,.049,center,.082,.018,4.97)
		for(let i=0;i<parking;i++){
			const u=start+pitch*(i+.5)
			box(g,0xe6ac47,u,.125,rz+1.78,1.44,.16,.21)
			// Leave the bay nearest the doors open for access.
			if(Math.abs(u)<1.4||front.type!=='dealer'&&(i+Math.floor(Math.abs(x)))%3===1)continue
			// Keep display rows varied without advancing the island's salvage RNG.
			const model=front.type==='dealer'?[0,3,null,2,1][i]:Math.floor(Math.abs(x*7+z*13)+i)%4
			const car=parkCar(x+front.fz*u+front.fx*(center+.21),z-front.fx*u+front.fz*(center+.21),true,angle+(i%2?0:PI),model)
			car.m.position.y=y+.044
			car.parked=true
		}
		for(const s of [-1,1]){
			box(g,concrete,s*(w-.14),.14,center,.23,.22,5.57)
			bush(g,s*(w-.26),.18,rz+1.48,.91)
		}
	}else if(!residential&&front.type!=='fuel'&&r>3.4){
		const u=(x>0?1:-1)*(r-.59)
		cyl(g,0x85523c,u,.3,rz+.54,.32,.5,.4,8)
		bush(g,u,.56,rz+.54,1.38)
	}
	if(g.children.length){bake(g);o.m.add(g)}
}

export function streetPlan(add,blocks,bases,parkCar){
	const edges=addresses(),lots=[],cells=new Map()
	function occupied(x,z,r=0){
		const bin=cells.get(Math.floor(x/24)+128*Math.floor(z/24))
		return !!bin?.some(a=>Math.abs((x-a.x)*a.fx+(z-a.z)*a.fz)<a.d+r&&
			Math.abs((x-a.x)*a.fz-(z-a.z)*a.fx)<a.w+r)
	}
	function reserve(plot){
		lots.push(plot)
		const reach=plot.span+10
		for(let i=Math.floor((plot.x-reach)/24);i<=Math.floor((plot.x+reach)/24);i++)
		for(let j=Math.floor((plot.z-reach)/24);j<=Math.floor((plot.z+reach)/24);j++){
			const id=i+128*j
			if(!cells.has(id))cells.set(id,[])
			cells.get(id).push(plot)
		}
	}

	// The search hints select a neighbourhood, never the final position.
	// Test both sides of every nearby street in order of distance to the hint.
	function place(proto,ax,az,{type='shop',district='town',r=3.79,d=r,height=7,
		parking=0,setback=parking?7.45:type==='house'?3.1:type==='fuel'?1.28:1.98,
		range=13,accept,space=.62}={}){
		const w=Math.max(r+space,parking*1.32+.58)
		const distance=d+setback,candidates=[]
		for(const a of edges){
			if(Math.abs(a.x-ax)>range+distance||Math.abs(a.z-az)>range+distance)continue
			const x=a.x-a.fx*distance,z=a.z-a.fz*distance
			const score=(x-ax)**2+(z-az)**2
			if(score<=range*range&&(!accept||accept(x,z,a)))candidates.push({a,x,z,score})
		}
		candidates.sort((a,b)=>a.score-b.score)
		search:for(const {a,x,z} of candidates){
			const {fx,fz}=a
			const rear=type==='house'?1:.29
			const depth=d+(setback+rear)/2+.04
			const plot={x:x+fx*(setback-rear)/2,z:z+fz*(setback-rear)/2,w,d:depth,span:Math.hypot(w,depth),fx,fz,
				curbX:a.x,curbZ:a.z,setback,parking,type}
			if(occupied(x,z,1)||inYard(x,z)||inRoad(x,z,Math.min(r,d))||shore(x,z)<Math.min(d,r)+2)continue
			if(bases.some(b=>Math.hypot(x-b.x,z-b.z)<baseRadius(b)+9.4+Math.max(d,r)))continue
			if(lots.some(b=>intersects(plot,b)))continue
			for(const b of blocks){
				if(b.front||b.parked)continue
				const dx=b.x-plot.x,dz=b.z-plot.z,rad=b.lotClearance??(b.rect?b.r*1.42:b.r)
				if(Math.abs(dx)>plot.span+rad||Math.abs(dz)>plot.span+rad)continue
				if(Math.abs(dx*fx+dz*fz)<depth+rad&&Math.abs(dx*fz-dz*fx)<w+rad)continue search
			}
			const y=elevation(x,z)
			// Check both corners and the middle of each face, including the
			// apron. Reject bends and junctions that cut across an entrance.
			for(const u of [-w,0,w]){
				for(const v of [-d-rear,0,d,distance-.83]){
					const px=x+fz*u+fx*v,pz=z-fx*u+fz*v
					if(inRoad(px,pz,.14)||inYard(px,pz)||shore(px,pz)<1.5)continue search
					if(Math.abs(elevation(px,pz)-y)>(parking?.026:.126))continue search
				}
				if(!inRoad(a.x+fz*u+fx*.85,a.z-fx*u+fz*.85))continue search
			}
			const model=typeof proto==='function'?proto():proto.clone()
			const o=add(model,x,z,r,Math.atan2(fx,fz),true,height)
			o.rz=d;o.district=district;o.front=plot
			reserve(plot)
			forecourt(o,parking,parkCar)
			return o
		}
	}
	return {place,occupied,lots}
}

