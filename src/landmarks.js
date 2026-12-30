import {Group,CylinderGeometry} from 'three'
import {PI,TAU,group,box,cyl,mesh,ball,rod,bake,shadow,label,random} from './model.js'
import {shop,bush,lamp} from './props.js'
import {elevation,shore,coastline,inRoad,onQuay} from './geography.js'

const cream=0xffebbe,coral=0xce573c,blue=0x29898a,wood=0xa1673b,glass=0x285064,steel=0x424754
const paints=[coral,blue,0xffab32,0x769046,0x3e7cb5]

function dome(p){
	const g=group(p)
	cyl(g,0x716f71,0,.22,0,7.2,1.2,7.1,20)
	cyl(g,cream,0,2.4,0,6.5,3.4,6.5,20)
	for(let j=0;j<20;j++){
		const f=group(g)
		f.rotation.y=j*TAU/20
		box(f,glass,0,2.8,6.44,1.63,1.1,.13)
		box(f,0xa8acac,0,2.15,6.46,1.85,.22,.27)
	}
	cyl(g,steel,0,4.25,0,6.86,.65,6.86,32)
	cyl(g,0x90989b,0,4.72,0,6.68,.4,6.68,32)
	for(let j=0;j<10;j++){
		const a=j*PI/20,b=a+PI/20
		cyl(g,j%2?0xe1dccc:0xeee9db,0,4.91+3*(Math.sin(a)+Math.sin(b)),0,
			6.5*Math.cos(a),6*(Math.sin(b)-Math.sin(a)),6.5*Math.cos(b),32)
	}
	// Open observing slit, rails and a refractor aimed above the bay.
	for(let j=-6;j<9;j++){
		const a=(j+.5)*PI/18
		for(const x of [-1.51,0,1.51]){
			box(g,x?0x979ea4:0x28303a,x,4.91+6.04*Math.cos(a),6.48*Math.sin(a),x?.22:2.88,.37,1.22).rotation.x=a
		}
	}
	rod(g,steel,[0,6,1],[0,11.6,8.84],1.28,.95,16)
	for(const u of [.45,.8,.99])rod(g,cream,[0,6+5.6*u,1+u*7.84],[0,6.29+5.6*u,1.4+u*7.84],1.19,1.19,16)
	rod(g,glass,[0,11.8,9.12],[0,11.88,9.24],.92,.92,16)
	box(g,steel,0,1.7,6.6,2.2,2.88,.3)
	box(g,blue,0,3.39,6.96,5,.57,1.7)
	for(let i=0;i<4;i++)box(g,0xb4a58c,0,.34-.1*i,7+i*.42,3,.79-.2*i,.52)
	shadow(g,0,0,20,20)
	bake(g)
	label(g,'RIDGE OBSERVATORY',0,3.41,7.83,4.76,.53,'#163449','#fffad1')
	return g
}

function powerPlant(scene,add,valid,plan){
	const g=group(scene)
	box(g,0x817e74,0,.09,0,17,.42,15)
	box(g,0x80605a,0,3.2,0,16,6.4,14)
	for(let i=-7;i<=7;i++){
		box(g,0xb4b5aa,i,4.72,7.04,.95,2.2,.2)
		box(g,glass,i,4.72,7.17,.79,1.89,.1)
	}
	for(const s of [-1,1]){
		box(g,steel,s*5,1.72,7.15,4,3.44,.26)
		cyl(g,steel,s*5,6.7,-3,1.44,.8,1.44,12)
		for(let j=0;j<7;j++)cyl(g,j%2?cream:coral,s*5,8+j*2,-3,1.25-j*.06,2,1.19-j*.06,12)
		for(let j=0;j<4;j++)box(g,0xc5bda0,s*(3+j),6.8,2,.53,.9,6)
	}
	shadow(g,0,0,22,22);bake(g)
	label(g,'ISLAND POWER',0,2.55,7.22,5.84,1.23,'#46353a','#ffcc66')
	plan.place(()=>g,265,-265,{district:'plant',type:'plant',r:8.45,d:7.6,height:21,setback:3,range:16,accept:(x,z)=>z<-210})
	for(const z of [-275,-259]){
		const tower=group(scene)
		const rings=[[0,6.1],[3,5.6],[9,3.74],[13,3.48],[17,3.83],[17.6,4.09]]
		for(let j=1;j<rings.length;j++){
			const [a,r]=rings[j-1],[b,q]=rings[j]
			cyl(tower,j===1||j===5?0x807a72:0xd2caba,0,(a+b)/2,0,r,b-a,q,24)
		}
		cyl(tower,0x3a3942,0,17.62,0,3.54,.1,3.54,24)
		for(let j=0;j<12;j++){
			const f=group(tower);f.rotation.y=j*PI/6
			box(f,steel,0,1.39,5.85,1.34,2.6,.48)
		}
		shadow(tower,0,0,18,18);bake(tower)
		add(tower,281,z,6.14,0,false,18).district='plant'
	}
	const pole=new Group()
	for(const s of [-1,1]){
		for(const v of [-1,1])rod(pole,steel,[s*1.34,-.5,v*1.34],[s*.44,13,v*.44],.12,.08,5)
		for(let j=0;j<5;j++){
			const w=1.3-.16*j,y=j*2.4
			for(const v of [-1,1]){
				rod(pole,steel,[s*w,y,v*w],[-s*(w-.16),y+2.4,v*(w-.16)],.062,.062,4)
				rod(pole,steel,[v*w,y,s*w],[v*(w-.16),y+2.4,-s*(w-.16)],.062,.062,4)
			}
		}
		rod(pole,steel,[0,10.4,0],[s*3.4,12,0],.116)
		cyl(pole,blue,s*3,11.68,0,.19,.73,.19,7)
	}
	box(pole,steel,0,12,0,7,.22,.31)
	box(pole,steel,0,13.25,0,1.7,.22,.31)
	bake(pole)
	// Straight spans between towers, with a parabolic sag relative to both insulators.
	function connect(path){
		let last
		for(let j=1;j<path.length;j++){
			const [a,b]=path[j-1],[u,v]=path[j],n=Math.ceil(Math.hypot(u-a,v-b)/39)
			for(let i=j===1?0:1;i<=n;i++){
				let x,z
				for(let k=0;k<24;k++){
					x=a+(u-a)*i/n+Math.cos(k*2.4)*k*.74
					z=b+(v-b)*i/n+Math.sin(k*2.4)*k*.74
					if(!inRoad(x,z,2)&&valid(x,z,2.2))break
					x=null
				}
				if(x===null)continue
				const o=add(pole.clone(),x,z,1.35,0,false,13.5)
				o.district='grid'
				if(last){
					const dx=x-last.x,dz=z-last.z,dy=elevation(x,z)-elevation(last.x,last.z)
					const span=group(scene)
					for(const offset of [-3,0,3]){
						const p=t=>[offset+t*dx,(offset?11.38:13.38)+dy*t-6*t*(1-t),dz*t]
						for(let k=0;k<8;k++)rod(span,0x282433,p(k/8),p((k+1)/8),.044,.044,4)
					}
					bake(span)
					add(span,last.x,last.z).reach=Math.hypot(dx,dz)
				}
				last=o
			}
		}
	}
	connect([[265,-250],[210,-210],[130,-195],[45,-195],[-80,-185],[-185,-185]])
	connect([[281,-250],[345,-210],[395,-165],[420,-40],[332,131],[236,154],[135,208],[41,236]])
}

function palm(p){
	const g=group(p)
	for(let k=0;k<8;k++){
		const pt=i=>[.011*i*i,.65*i,.035*i]
		rod(g,k%2?0xa07246:0x895732,pt(k),pt(k+1),.26-.012*k,.21-.013*k,7)
	}
	for(let i=0;i<11;i++){
		const a=i*2.4,f=group(g,.71,5.16,.28)
		f.rotation.y=a
		f.rotation.x=i%2?-.34:.13
		const hue=[0x42804a,0x5c963c,0x87a736,0x397455][i%4]
		for(let j=0;j<4;j++){
			const z=.37+.7*j
			const m=box(f,hue,0,.74*z-.27*z*z,z,[.37,.71,.56,.21][j],.104,.85)
			m.rotation.x=.54*z-.74
			m.rotation.z=.19*Math.sin(i+j)
			if(j===1||j===2)for(const s of [-1,1]){
				const frond=box(f,hue,s*.33,.74*z-.27*z*z-.12,z+.1,.22,.065,.74)
				frond.rotation.set(.54*z-.62,s*.62,-s*.43)
			}
		}
	}
	for(let j=0;j<3;j++)ball(g,0x80502b,.67+Math.sin(j*2)*.22,4.98,.28+Math.cos(j*2)*.26,.18,.23,.18,6)
	shadow(g,0,0,3,3,.46);bake(g)
	return g
}
function parasol(p,paint){
	const g=group(p)
	cyl(g,wood,0,1.14,0,.057,2.32,.052,7)
	ball(g,cream,0,2.6,0,.095,.084,.095,7)
	for(let j=0;j<10;j++){
		const wedge=new CylinderGeometry(.07,1.49,.61,2,1,false,j*TAU/10,TAU/10)
		mesh(g,wedge,j%2?paint:cream,0,2.29,0)
	}
	for(const s of [-1,1]){
		box(g,cream,s*.88,.21,1.05,.69,.16,1.73)
		box(g,paint,s*.88,.31,1.05,.59,.08,1.61)
		box(g,cream,s*.88,.48,.12,.69,.15,.77).rotation.x=.83
		for(const z of [.42,1.65])box(g,wood,s*.88,.09,z,.55,.24,.09)
	}
	shadow(g,0,.4,4,4,.45);bake(g)
	return g
}

function hotel(p,i){
	const g=group(p),levels=4+i%3,h=3*levels,paint=paints[i]
	box(g,cream,0,h*.5,0,12,h,10)
	for(const s of [-1,1]){
		for(let k=0;k<levels;k++){
			const y=k*3
			box(g,glass,0,y+1.52,s*5,11.5,2.35,.15)
			box(g,paint,0,y+.15,s*5.38,12.4,.31,1.23)
			box(g,cream,0,y+.91,s*5.91,12,.12,.1)
			for(let j=-5;j<=5;j++){
				box(g,cream,j,y+.57,s*5.89,.059,.87,.07)
				if(j%2===0)box(g,cream,j,y+1.47,5.11*s,.16,3,.24)
			}
			for(const z of [-3,0,3])box(g,glass,6*s,y+1.5,z,.16,1.7,1.8)
		}
		box(g,paint,5.8*s,h/2,5.61,.52,h,1.05)
	}
	box(g,paint,0,h,0,12.4,.46,11.6)
	box(g,cream,0,h+.29,0,11.9,.17,11.1)
	box(g,blue,-1.55,h+.4,-1,6,.14,4.7)
	for(let j=-3;j<=3;j+=2)box(g,coral,j,h+.54,3,.84,.26,1.92)
	box(g,cream,4,h+1.28,-2,2.4,2.23,4)
	box(g,paint,0,2.81,6.1,7,.43,2.9)
	shadow(g,0,0,18,18);bake(g)
	label(g,['HOTEL SOL','PALMS','SURFRIDER','HOTEL LUNA','SEABIRD'][i],0,h-.31,6.05,8.5,1.56,'#225765','#ffeaa4')
	return g
}

export function landmarks(scene,add,valid,makeDestructible,plan){
	const rng=random(6729),cache=new Group()
	plan.place(()=>dome(cache),-361,354,{district:'observatory',type:'observatory',r:7.25,height:12,setback:3.1,range:19})
	powerPlant(scene,add,valid,plan)
	const palmTree=palm(cache),shades=paints.map(c=>parasol(cache,c))
	function plant(x,z,s){
		if(onQuay(x,z)||inRoad(x,z,1.3)||!valid(x,z,2.4,3))return
		const o=add(palmTree.clone(),x,z,.38*s,rng(0,TAU),false,s*6.3)
		o.m.scale.setScalar(s)
		o.district='palm'
		makeDestructible(o,'tree',26,{top:s*4.9})
	}
	const shops=['SURF SHOP','TACOS','SALT & LIME','BEACH MART','SEAFOOD','ICE CREAM','ARCADE','PIZZA','SUNWEAR','GIFT SHOP']
	for(const [i,x] of [72,124,186,244,144].entries()){
		const options={district:'hotel',type:'hotel',r:6.28,d:5.8,height:15+3*(i%3),range:18,
			accept:(x,z,a)=>a.fz>.86&&z<440&&a.z>431}
		plan.place(()=>hotel(cache,i),x,430,{...options,parking:4})||
			plan.place(()=>hotel(cache,i),x,430,{...options,setback:2.68})
	}
	for(const [i,x] of [68,82,94,117,131,145,176,191,207,235].entries()){
		for(const z of [412,432]){
			if(i===6&&z===412)continue
			plan.place(()=>shop(cache,[0xffc990,0xd58066,0x73a3a0,0xe3d398][i%4],paints[i%5],4.5+i%3,shops[i]),
				x,z,{district:'resort',height:7.6,range:15,accept:(u,v)=>v<439&&v>403&&u<260&&u>54})
		}
	}
	for(let x=59;x<268;x+=8){
		const board=group(scene)
		for(let k=0;k<16;k++)box(board,k%3?0xbe8555:0xc89361,k*.5-3.75,.025,0,.48,.094,3.42)
		for(const s of [-1,1])box(board,cream,0,.1,1.7*s,8,.18,.14)
		if(x%3===0){
			for(const u of [-1,1])box(board,steel,u,.29,1.32,.09,.58,.58)
			box(board,wood,0,.57,1.28,2.5,.14,.61)
			box(board,wood,0,.96,1.56,2.5,.48,.12)
		}
		bake(board);add(board,x,453)
		plant(x,456,rng(.78,1.29))
		if(x%3===1)makeDestructible(add(lamp(scene,0,0),x,450,.32,PI,false,5),'lamp',20,{top:4.2})
	}
	for(let x=60;x<269;x+=9){
		let z=456
		while(shore(x,z)>0&&z<520)z++
		for(let j=0;j<2;j++){
			const v=z-7-8*j+rng(-1.1,1.1)
			if(v<461||rng()<.26||Math.abs(x-159)<8)continue
			const o=add(shades[Math.floor(rng(0,5))].clone(),x,v,.63,rng(-.6,.6),false,2.6)
			o.district='beach'
		}
	}
	const stand=group(scene)
	for(const s of [-1,1])for(const t of [-1,1])box(stand,wood,s*1.39,1.6,t*1.29,.2,3.4,.2)
	box(stand,cream,0,2.51,0,5,.24,4.8)
	box(stand,coral,0,3.27,0,3.4,1.41,3)
	box(stand,glass,0,4.39,0,3.37,.91,2.96)
	box(stand,coral,0,4.94,0,4.21,.23,3.7)
	for(let j=0;j<7;j++)box(stand,wood,-1.73,.19+j*.35,4.83-j*.39,.98,.17,.44)
	box(stand,cream,0,3.23,1.53,.94,.29,.12)
	box(stand,cream,0,3.23,1.53,.29,.95,.12)
	cyl(stand,steel,1.21,5.92,0,.045,2,.045,6)
	box(stand,0xebc141,2,6.61,0,1.5,.66,.09)
	bake(stand);add(stand,159,469,2,0,true,6).district='beach'

	const dunes=paints.map((c,j)=>{
		const g=group(cache)
		for(let k=0;k<7;k++){
			const a=k*2.4
			if(j<2)ball(g,k%2?0xba9071:0x94816a,Math.cos(a)*.52,.04,Math.sin(a)*.49,.2,.21,.38,6)
			else rod(g,k%2?0x929349:0x748245,[0,0,0],[.55*Math.sin(a),rng(.27,.73),.49*Math.cos(a)],.108,.02,4)
		}
		if(j===0)rod(g,0x987051,[-1.35,.11,.53],[.86,.16,.73],.09,.18,6)
		if(j===4)bush(g,.43,0,.38,1.26)
		bake(g);return g
	})
	// Sample each coastal segment by length, then grow loose clusters inland.
	for(let j=1;j<coastline.length;j++){
		const [x,z]=coastline[j-1],[u,v]=coastline[j]
		const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
		if(!len)continue
		for(let k=0;k<len;k+=4){
			const d=rng(4,19),a=x+(k*dx-d*dz)/len,b=z+(k*dz+d*dx)/len
			if(a>50&&a<274&&b>440||onQuay(a,b)||inRoad(a,b,1.4)||!valid(a,b,1.5,2))continue
			if(rng()<.29&&d>7)plant(a,b,rng(.69,1.68))
			else{
				const o=add(dunes[Math.floor(rng(0,d<8?2:5))].clone(),a,b,0,rng(0,TAU))
				o.m.scale.setScalar(rng(.62,1.82))
			}
		}
	}
}

