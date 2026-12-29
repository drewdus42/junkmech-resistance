import {retail,greenhouse,showroom} from './retail.js'
import {Group,BufferGeometry,Float32BufferAttribute} from 'three'
import {PI,group,mesh,box,ball,cyl,rod,bake,shadow,label,random} from './model.js'
import {salvaged} from './salvage.js'
import {shop,bush,lamp} from './props.js'
import {cities,estates,inRoad,roads,piers,elevation,waterline} from './geography.js'

const iron=0x414449,cream=0xede1bb,glass=0x305363,wood=0x905638,ochre=0xeaa02e
const paint=[0xa74b36,0x3c737c,0xd79838,0x687e58,0x5a6680]
// The gable follows the roof pitch. Each end is a single triangular face.
const gable=new BufferGeometry()
gable.setAttribute('position',new Float32BufferAttribute([0,0,2.7, 0,1.34,0, 0,0,-2.7],3))
gable.computeVertexNormals()
function cottage(p,i){
	const g=group(p),c=[0x9cb1a1,0xc17a51,0xd9be85,0x83959e,0xc99077][i%5]
	const roof=[iron,0x914534,0x476565][i%3]
	box(g,0x867467,0,.06,0,6.5,.53,5.6)
	box(g,c,0,1.52,0,6.2,2.6,5.4)
	const upper=i===1||i===4,flat=i===3,lift=upper?2.44:0
	if(upper){
		box(g,c,0,4.03,0,6.2,2.47,5.4)
		box(g,cream,0,2.83,0,6.35,.16,5.51)
		for(const s of [-1,1]){
			box(g,glass,3.1*s,4.04,.48,.08,1.4,1.08)
			box(g,cream,3.13*s,3.32,.48,.16,.13,1.23)
		}
		if(i===4){
			box(g,wood,0,2.66,3.09,5.9,.19,1.17)
			box(g,cream,0,3.53,3.62,5.92,.1,.1)
			for(let k=-6;k<=6;k++)box(g,cream,k*.48,3.08,3.62,.07,.89,.07)
			box(g,glass,0,3.82,2.71,1.08,2.21,.08)
		}
	}
	for(const s of [-1,1]){
		if(!flat){
			box(g,roof,0,3.39+lift,s*1.52,6.95,.25,3.46).rotation.x=s*.46
			mesh(g,gable,c,s*3.1,2.81+lift,0).rotation.y=s>0?PI:0
		}
		for(const x of [-2,1.95])for(let floor=0;floor<=(upper?1:0);floor++){
			const y=1.77+floor*2.31
			box(g,cream,x,y,s*2.72,1.48,1.24,.12)
			box(g,glass,x,y,s*2.8,1.3,1.09,.06)
			box(g,cream,x,y,s*2.85,.06,1.08,.08)
			box(g,cream,x,y,s*2.85,1.32,.075,.08)
			if(i===1||i===2)for(const t of [-1,1])box(g,roof,x+t*.87,y,s*2.78,.26,1.22,.09)
		}
		box(g,wood,s*1.06,1.27,3.21,.095,2.1,.095)
		bush(g,s*2.3,.01,3.1,1.3)
	}
	if(flat){
		box(g,cream,0,2.94,0,6.89,.29,6.16)
		box(g,iron,0,3.12,0,6.53,.09,5.86)
		box(g,c,-1.26,3.56,-.48,3.85,1.02,3.88)
		box(g,glass,-1.26,3.71,1.48,3.4,.48,.08)
		box(g,cream,-1.26,4.15,-.48,4.25,.2,4.29)
		for(let j=0;j<3;j++)box(g,glass,-2.58+j*1.29,4.37,-.46,1.22,.085,2.32).rotation.x=.11
	}else{
		box(g,roof,0,4.16+lift,0,7,.14,.19)
		box(g,0x994d32,1.9,3.92+lift,-.8,.75,1.84,.75)
		box(g,cream,1.9,4.86+lift,-.8,.87,.17,.87)
	}
	box(g,paint[i%5],0,1.31,2.78,1.14,2.14,.14)
	box(g,glass,0,1.81,2.87,.74,.7,.04)
	box(g,cream,0,2.44,3.17,2.7,.17,1.26)
	box(g,0xa99a83,0,.14,3.27,2.52,.28,1.23)
	box(g,iron,2.95,.59,4.35,.09,1.18,.09)
	box(g,paint[(i+1)%5],2.95,1.13,4.35,.34,.31,.49)
	// Low garden fence, hedging and a border of flowers behind the mailbox.
	for(const side of [-1,1]){
		for(const y of [.34,.68])box(g,cream,side*3.29,y,0,.09,.1,7.6)
		for(let k=-3;k<=3;k++)box(g,cream,side*3.29,.43,k*1.24,.12,.92,.13)
		for(let k=-2;k<3;k++){
			const x=side*(1.96+k*.36)
			ball(g,0x536d39,x,.26,-3.32,.46,.53,.41,6)
			ball(g,[0xe89937,cream,0xde654c][(i+k+3)%3],x,.48,3.32,.12,.16,.11,5)
		}
	}
	shadow(g,0,0,10,9)
	bake(g)
	return g
}

function office(p,i){
	const g=group(p),h=9+i*1.73
	const trim=i===3?0xe0c68b:0xa5b8bb,pane=i===3?0x34555b:0x415772
	box(g,iron,0,1.49,0,7.44,2.98,7.44)
	box(g,pane,0,(3+h)/2,0,7.08,h-3,7.08)
	for(let j=0;j<4;j++){
		const wall=group(g)
		wall.rotation.y=j*PI/2
		for(let k=-2;k<=2;k++){
			box(wall,glass,k*1.32,1.46,3.74,1.22,2.76,.09)
			box(wall,trim,k*1.58,h/2,3.58,.16,h,.23)
		}
		for(let y=3;y<h-.6;y+=2.21){
			box(wall,iron,0,y,3.56,7.25,.44,.13)
			box(wall,trim,0,y+.25,3.6,7.25,.084,.2)
		}
	}
	box(g,trim,0,2.87,4.16,5.4,.21,1.62)
	for(const s of [-1,1])box(g,cream,s*2.52,1.41,4.73,.19,2.82,.19)
	box(g,trim,0,h,0,7.53,.34,7.53)
	box(g,iron,0,h+.7,-.29,5.81,1.24,4.91)
	box(g,trim,0,h+1.39,-.29,5.98,.15,5)
	for(const x of [-1.32,1.32]){
		cyl(g,iron,x,h+1.58,-.33,.98,.36,.98,10)
		for(let j=-2;j<=2;j++)box(g,0x77777c,x+j*.32,h+1.8,-.33,.09,.12,1.72-Math.abs(j)*.18)
	}
	shadow(g,0,0,12,12);bake(g)
	return g
}

function warehouse(p,i){
	const g=group(p)
	box(g,paint[i],0,2.6,0,10,5.2,10)
	for(let k=-4;k<=4;k++){
		box(g,iron,k,2.58,5.01,.07,5.15,.09)
		for(const s of [-1,1])box(g,iron,5.02*s,2.58,k,.09,5.15,.07)
	}
	for(const s of [-1,1]){
		box(g,0x666967,0,5.64,s*2.62,10.6,.23,5.56).rotation.x=.22*s
		box(g,cream,3.8*s,2.4,5.1,.63,4.8,.25)
		box(g,ochre,2.8*s,.54,5.36,.25,1.08,.25)
	}
	box(g,iron,0,2.1,5.12,5.5,4.2,.29)
	for(let j=0;j<13;j++)box(g,0x908b81,0,.19+.28*j,5.28,5.03,.25,.07)
	shadow(g,0,0,15,15);bake(g)
	label(g,'DOCK  0'+(i+1),0,4.59,5.26,4.9,.88,'#293841','#ffe1a1')
	return g
}

function crane(p){
	const g=group(p)
	for(const s of [-1,1]){
		for(const t of [-1,1]){
			rod(g,ochre,[s*2.25,0,t*2.1],[s*1.04,7.2,t*1.2],.36,.24,5)
			box(g,iron,s*2.25,.42,t*2.1,1.02,.84,1.1)
		}
		rod(g,ochre,[-2,1.7,s*1.86],[1.24,6.4,s*1.31],.12)
		box(g,ochre,4.2,8,s*.71,20,.38,.3)
		box(g,ochre,4.2,9.35,s*.71,20,.24,.24)
		for(let j=0;j<14;j++)rod(g,ochre,[-5.7+j*1.4,j%2?8:9.35,s*.71],[-4.3+j*1.4,j%2?9.35:8,s*.71],.09)
		rod(g,iron,[0,13,s*.53],[13,9.35,s*.71],.065)
		rod(g,iron,[0,13,s*.53],[-5,9.35,s*.71],.065)
		rod(g,ochre,[0,9,s*.53],[0,13,s*.53],.16)
		for(const x of [9,10])rod(g,iron,[x,8,s*.44],[x,4.5,s*.44],.043)
	}
	box(g,iron,0,7.37,0,4.4,.74,3.45)
	box(g,0xc5572e,-4.2,8.12,0,3,2.2,2.38)
	box(g,ochre,2.25,7,0,2,1.72,1.9)
	box(g,glass,2.75,7.25,0,1.2,.89,1.96)
	box(g,ochre,9.5,4.4,0,2,.4,2.5)
	box(g,0xc34925,0,13.16,0,.76,.45,1.48)
	bake(g)
	return g
}

function vessel(p,freighter=false){
	const g=group(p)
	// Local +Z is the bow. Taper the stem and keep the wheelhouse aft.
	box(g,0x863c30,0,-.16,-.45,2.55,.61,6.6)
	box(g,freighter?0x334454:0x337778,0,.23,-.45,2.76,.54,6.65)
	box(g,cream,0,.56,-.45,2.8,.13,6.7)
	for(const s of [-1,1]){
		box(g,iron,s*1.36,.71,-.45,.09,.34,6.7)
		box(g,cream,s*.68,.48,3.43,1.81,.49,.14).rotation.y=s*.67
		for(let k=-3;k<3;k++)ball(g,iron,s*1.39,.31,k,.12,.2,.2,6)
	}
	cyl(g,0x674b37,0,.25,2.81,1.38,.67,1.42,4)
	box(g,cream,0,1.17,-2.24,2.12,1.13,1.54)
	box(g,glass,0,1.49,-2.24,2.17,.42,1.62)
	box(g,0xad4130,0,1.83,-2.24,2.34,.21,1.85)
	cyl(g,iron,0,2.48,-2.45,.065,1.35,.05,6)
	box(g,cream,0,3.09,-2.45,.85,.11,.16)
	if(freighter){
		for(let i=0;i<4;i++)for(let j=0;j<3;j++){
			const h=(i+j)%3===0?1:2
			for(let k=0;k<h;k++)box(g,paint[(i+j*2+k)%5],(j-1)*.78,.92+k*.61,-.81+i*1.02,.73,.58,.98)
		}
		g.scale.set(3.75,2.85,4.6)
	}else{
		for(const s of [-1,1])rod(g,wood,[s*.85,.7,-.4],[s*1.48,2.56,.6],.048)
		box(g,ochre,0,.85,.88,1.45,.46,1.5)
	}
	bake(g)
	return g
}

export function settlements(scene,add,valid,makeDestructible,towns,plan){
	const rng=random(91813)
	const groupCache=new Group()
	const homes=paint.map((_,i)=>cottage(groupCache,i))
	const stores=paint.map((c,i)=>shop(groupCache,c,paint[(i+1)%5],5.25+i*.64))
	const towers=paint.map((c,i)=>i%2?office(groupCache,i):shop(groupCache,c,paint[(i+2)%5],9+i*1.73))
	function nearestRoad(x,z){
		let bestD=Infinity,toX=0,toZ=1
		for(const s of roads){
			const t=Math.max(0,Math.min(1,((x-s[0])*s[5]+(z-s[1])*s[6])*s[7]))
			const px=s[0]+t*s[5],pz=s[1]+t*s[6]
			const d=Math.hypot(px-x,pz-z)-s[4]*.5
			if(d<bestD){bestD=d;toX=px-x;toZ=pz-z}
		}
		return {dist:bestD,angle:Math.atan2(toX,toZ)}
	}
	const shops=Array.from({length:9},(_,i)=>retail(groupCache,i))
	const plazas=[0,3,6].map(i=>retail(groupCache,i,3))
	const glasshouse=greenhouse(groupCache),dealer=showroom(groupCache)
	const {place}=plan
	for(const [i,z] of [13,29,52,68].entries()){
		place(()=>warehouse(groupCache,i),471,z,{type:'warehouse',district:'port',r:5.29,height:6.3,range:13,
			setback:2.32,accept:(x,z,a)=>x<479&&x>458&&z>5&&z<80&&a.fx>.8})
	}
	// Larger destinations have first pick of uninterrupted road frontage.
	for(const [x,z] of [[-56,-89],[185,22],[-185,-185],[174,173]]){
		place(dealer,x,z,{type:'dealer',district:Math.abs(x)<100?'city':'commercial',
			r:6.23,d:4.02,height:7,parking:5,range:44})
	}
	for(const [i,[x,z]] of [[51,-52],[2,-436],[-182,0],[213,189],[0,192],[-184,-182],[119,412]].entries()){
		place(plazas[i%3],x,z,{type:'plaza',district:Math.abs(x)<100&&Math.abs(z)<130?'city':'commercial',
			r:7.93,d:3.72,height:5.4,parking:5,range:37,accept:(a,b)=>b<439})
	}
	for(const [x,z] of [...estates,[0,452],[207,-188],[29,202],[-428,19],[-5,-207]]){
		const opts={type:'greenhouse',district:'nursery',r:4.61,d:3.66,height:4.46,range:29}
		place(glasshouse,x,z,{...opts,parking:3})||place(glasshouse,x,z,opts)
	}
	function store(x,z,district,high=false,range=10,accept){
		const i=Math.floor(rng(0,5)),low=!high&&rng()<.56
		const proto=high?towers[i]:low?shops[Math.floor(rng(0,shops.length))]:stores[i]
		const spec={district,type:high?'tower':low?'retail':'shop',height:high?12+i*1.73:low?5.8:7+i*.64,
			range,accept,r:3.79,d:low?3.16:3.79,space:low?.25:.78}
		if(low&&rng()<.18&&place(proto,x,z,{...spec,parking:3}))return
		place(proto,x,z,spec)
	}
	function house(x,z,district='suburb',range=11){
		const i=Math.floor(rng(0,homes.length))
		place(homes[i],x,z,{district,type:'house',height:i===1||i===4?7.4:4.85,r:3.25,d:2.86,range})
	}
	const downtown=(x,z)=>Math.abs(x)<105&&z<63&&z> -109
	for(const s of [-1,1])for(const z of [-95,-84,-74,-56,-45,-22,-11,11,22,46,57])for(const x of [11,22,46,57,81,92]){
		store(s*x,z,'city',x<60&&z<10&&rng()<.68,14,downtown)
	}
	for(const [cx,cz] of cities){
		for(const dx of [-47,-25,-12,12,25,47])for(const dz of [-46,-24,-11,11,24,46]){
			if(Math.abs(dx)+Math.abs(dz)>73)continue
			store(cx+dx,cz+dz,'metro',Math.abs(dx)+Math.abs(dz)<44,14)
		}
	}
	for(const [x,z] of estates){
		for(const dx of [-18,-7,5,17,30])for(const dz of [-11,10,23,38])house(x+dx,z+dz)
	}
	for(let t=1;t<towns.length;t++){
		const town=towns[t],suburb=[1,3,4,11].includes(t)
		if(!cities.some(([x,z])=>x===town.x&&z===town.z)){
			for(const side of [-1,1])for(const off of [-30,-19,-8,8,19,30]){
				const x=town.x+off,z=town.z+side*11
				if(suburb||Math.abs(off)>20)house(x,z)
				else store(x,z,'town',false,15)
			}
			if(suburb)for(const off of [-24,-12,0,12,24])for(const s of [-1,1]){
				house(town.x+off,town.z+s*46)
				for(const w of [25,46])house(town.x+s*w,town.z+off)
			}
		}
		// Streetlamps lining the main road through every town & suburb hub.
		for(const off of [-26,-10,10,26])for(const side of [-1,1]){
			const lx=town.x+off,lz=town.z+side*6.1
			if(inRoad(lx,lz,.2)||!valid(lx,lz,1.2,8))continue
			const nr=nearestRoad(lx,lz)
			if(nr.dist>4.5)continue
			makeDestructible(add(lamp(scene,0,0),lx,lz,.42,nr.angle,false,4.2),'lamp',20,{top:3.8})
		}
	}
	// Streetlamps along outer city streets.
	for(const [cx,cz] of cities){
		for(const off of [-32,-14,14,32])for(const side of [-1,1]){
			const lx=cx+off,lz=cz+side*6.1
			if(!inRoad(lx,lz,.2)&&valid(lx,lz,1.2,10)){
				const nr=nearestRoad(lx,lz)
				if(nr.dist<=4.5)makeDestructible(add(lamp(scene,0,0),lx,lz,.42,nr.angle,false,4.2),'lamp',20,{top:3.8})
			}
		}
	}
	// Timber quay, mooring posts, stacked traps and a bait shop at the boat ramp.
	const quay=group(scene)
	box(quay,wood,0,-.18,0,50,.46,.5)
	for(let i=-24;i<=24;i+=3){
		cyl(quay,iron,i,.19,0,.17,1.05,.18,8)
		cyl(quay,cream,i,.72,0,.2,.1,.2,8)
		if(i%6===0)ball(quay,iron,i,.03,-.28,.4,.4,.17,6)
	}
	for(const x of [-23,-10,6,21]){
		for(let j=0;j<3;j++){
			const u=x+(j%2)*1.02,z=2.1
			box(quay,j%2?0x95714b:0x516459,u,.38+.76*Math.floor(j/2),z,.96,.73,1.18)
			for(const s of [-1,1])box(quay,iron,u+s*.36,.39+.76*Math.floor(j/2),z,.06,.78,1.23)
		}
	}
	bake(quay)
	add(quay,-312,.35).district='harbor'
	for(const [x,z,text] of [[-332,16,'BAIT & TACKLE'],[-294,16,'LAKE HARBOR']]){
		const sign=group(scene)
		for(const s of [-1,1])box(sign,wood,s*2.15,1.48,0,.16,3,.16)
		box(sign,iron,0,2.61,0,5.42,1.38,.26)
		bake(sign)
		label(sign,text,0,2.61,.14,5.3,1.27,'#204855','#ffe1ab')
		const marker=add(sign,x,z,.21)
		marker.district='harbor';marker.lotClearance=2.73
	}
	for(const [x,z] of [[-339,12],[-285,9],[-315,19],[-300,20]]){
		const pile=group(scene)
		salvaged(pile,'pallet_cluster_1',0,0,0,.75,.13)
		salvaged(pile,'box_1',0,.62,0,.7,.35)
		makeDestructible(add(pile,x,z,1.12),'appliance',32,{scavenge:true,label:'Dock supplies',time:2.4,top:1.6})
	}
	for(const [x,z] of [[-333,10],[-322,11],[-300,11],[-289,11],[-326,41],[-298,41]]){
		house(x,z,'harbor',12)
	}
	for(const [x,z,w,d] of piers){
		const g=group(scene),port=x>0
		box(g,port?0x67676b:wood,0,-.23,0,w,.45,d)
		const len=port?w:d,half=(port?d:w)*.5
		for(let i=0;i<len;i++){
			const t=i-len/2+.5
			box(g,port?0x928d81:i%3?0xb58451:0x996e48,port?t:0,0,port?0:t,port?.96:w,.055,port?d:.96)
			if(i%4===0)for(const s of [-1,1]){
				cyl(g,iron,port?t:s*half,-.18,port?s*half:t,.18,1.48,.18,7)
				cyl(g,port?ochre:cream,port?t:s*half,.54,port?s*half:t,.19,.12,.19,7)
			}
		}
		bake(g);add(g,x,z).district=port?'port':'harbor'
	}
	for(const [x,z,a] of [[-330,-10,.08],[-322,-14,-.15],[-307,-7,.08],[-299,-12,3.2]]){
		const boat=add(vessel(scene),x,z,0,a)
		boat.district='harbor';boat.m.position.y=waterline
	}
	const ship=add(vessel(scene,true),542,40)
	ship.district='port';ship.m.position.y=waterline
	const edge=group(scene)
	box(edge,iron,0,-.24,0,1.1,.63,84)
	for(let z=-40;z<=40;z+=2){
		box(edge,z%4?iron:ochre,-.28,.12,z,.6,.12,1.99)
		if(z%8===0)cyl(edge,iron,.12,.32,z,.27,.7,.25,8)
	}
	bake(edge)
	add(edge,531.4,40).district='port'
	for(const z of [26,54])add(crane(scene),526,z,3,0,true,13).district='port'
	for(const x of [493,504,515])for(const z of [21,29,51,59]){
		const g=group(scene)
		const layers=(x+z)%3===0?2:1
		for(let level=0;level<layers;level++){
			const c=paint[(x+z+level*2)%paint.length],y=1.25+2.51*level
			box(g,c,0,y,0,5.96,2.48,2.5)
			for(const s of [-1,1]){
				for(let k=-2.7;k<2.9;k+=.4)box(g,c,k,y,s*1.25,.13,2.33,.12)
				for(const t of [-1,1]){
					box(g,iron,s*3,y,t*.67,.08,2.41,.086)
					box(g,iron,s*3,y,t*1.22,.12,2.5,.12)
					box(g,iron,0,y+t*1.19,s*1.26,6,.12,.12)
				}
				box(g,cream,1.94,y+.46,s*1.33,1.25,.54,.05)
			}
		}
		shadow(g,0,0,8,5);bake(g)
		const o=add(g,x,z,3,0,true,layers*2.51)
		o.rz=1.31
		o.district='port'
		// Keep the Engineer's rescue container at (493, 59) indestructible so Gus stays supported.
		if(!(x===493&&z===59))makeDestructible(o,'container',105,{scavenge:true,label:'Cargo container',time:3.6,top:layers*2.51+.25})
	}
	for(const [x,z] of [[-339,3],[-285,3],[529,6],[529,76],[489,32],[489,48]]){
		makeDestructible(add(lamp(scene,0,0),x,z,.42,PI,false,4.2),'lamp',20,{top:3.8})
	}
}
