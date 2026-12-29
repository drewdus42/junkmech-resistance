import {group,box,ball,cyl,rod,bake,shadow,label,bright} from './model.js'
import {bush} from './props.js'

const brick=0xb55c44,ivory=0xf4e5c3,glass=0x2e5364,steel=0x454854,teal=0x347e79,orange=0xf3a537
const tenants=[
	['BAKERY',0xce6951,'#a53525'],['BOOKS',0x538c79,'#1e514a'],['FLORIST',0x758e48,'#446231'],
	['HARDWARE',0xe4a337,'#593e33'],['MARKET',0x468c92,'#145060'],['NOODLES',0xcf4932,'#832d22'],
	['RECORDS',0x676093,'#433866'],['SURF CO.',0x3884a3,'#26567a'],['COFFEE',0xad6b46,'#603729']
]
function hvac(g,x,y,z){
	box(g,0xb6b4ab,x,y+.38,z,1.62,.74,1.44)
	cyl(g,steel,x,y+.77,z,.55,.09,.55,10)
	for(let i=-2;i<=2;i++)box(g,0x878b87,x+i*.19,y+.84,z,.054,.05,1.01-Math.abs(i)*.13)
}
function frontUnit(parent,x,z,w,i){
	const [name,c,sign]=tenants[i%tenants.length],g=group(parent,x,0,z)
	box(g,glass,0,1.56,0,w-.38,2.63,.13)
	box(g,steel,0,1.34,.12,1.44,2.66,.09)
	box(g,0x54828a,0,1.45,.18,1.22,2.18,.07)
	box(g,ivory,.4,1.23,.24,.063,.53,.06)
	for(const s of [-1,1]){
		box(g,ivory,s*(w/2-.12),1.6,.12,.24,3.18,.26)
		box(g,c,s*w*.302,.34,.15,w*.356,.59,.18)
		box(g,ivory,s*w*.302,1.64,.13,.069,2.34,.11)
		box(g,ivory,s*w*.302,.66,.21,w*.356,.085,.22)
	}
	for(let j=0;j<9;j++){
		const x=w*((j+.5)/9-.5),color=j%2?ivory:c
		box(g,color,x,2.75,.65,w/9+.01,.1,1.31).rotation.x=.28
		box(g,color,x,2.45,1.26,w/9+.01,.27,.08)
	}
	box(g,steel,0,3.58,.17,w-.36,1.09,.32)
	label(g,name,0,3.58,.346,w-.47,.95,sign,'#fff1bb')
	if(i%3===2){
		for(const s of [-1,1]){
			box(g,0x9e623f,s*1.6,.32,.53,.97,.49,.65)
			bush(g,s*1.6,.54,.53,1.21)
			for(let j=-1;j<=1;j++)ball(g,j===0?orange:0xe75b4a,s*1.6+j*.24,1.02,.58,.135,.134,.124,6)
		}
	}
}

// Arcaded strip plazas share a parapet but each tenant has its own entrance.
export function retail(p,i,units=1){
	const g=group(p),w=units===1?7.4:15.6,d=units===1?6.2:7.2,h=4.26
	box(g,[brick,0xb79873,0x94a7a1][i%3],0,h/2,0,w,h,d)
	box(g,steel,0,h,0,w+.38,.23,d+.34)
	box(g,0x807e7b,0,h+.15,0,w,.12,d)
	for(let j=0;j<units;j++){
		const x=w*((j+.5)/units-.5)
		frontUnit(g,x,d/2,w/units,i+j)
		if(j%2===0&&(units>1||i%2))hvac(g,x-1.12,h+.21,-1.51)
		box(g,0x62626a,x,1.28,-d/2-.05,1.32,2.56,.12)
	}
	for(const s of [-1,1]){
		box(g,ivory,0,h+.33,s*d/2,w+.22,.36,.27)
		box(g,ivory,s*w/2,h+.33,0,.24,.36,d)
		for(const k of [-1,0,1])box(g,glass,s*(w*.5+.02),2.27,k*1.6,.1,1.37,1.23)
	}
	if(units>1){
		for(let j=0;j<4;j++)box(g,ivory,-7.68+j*5.12,1.27,d/2+1.03,.18,2.53,.18)
		box(g,teal,1.89,4.68,0,3.92,.95,3.33)
		for(let j=0;j<5;j++)box(g,steel,1.89,5.24,-1.2+j*.57,3.45,.09,.16)
	}else if(i%2===0){
		// Red tiled pitched roof on the older row of shops.
		for(const s of [-1,1]){
			box(g,brick,0,5.06,s*1.53,7.86,.26,3.72).rotation.x=.37*s
			for(let j=-3;j<=3;j++)box(g,0x9b4835,j,5.19,s*1.53,.09,.11,3.64).rotation.x=.37*s
		}
		box(g,brick,0,5.74,0,7.92,.24,.27)
	}
	shadow(g,0,0,w+4,d+4,.65);bake(g);return g
}

export function showroom(p){
	const g=group(p)
	box(g,steel,0,.26,0,12,.64,7.5)
	box(g,0x33657a,0,2.32,0,11.94,3.53,7.41)
	for(const side of [-1,1]){
		for(let i=-3;i<=3;i++)box(g,ivory,i*1.96,2.28,side*3.75,.14,3.62,.18)
		for(let i=-2;i<=2;i++)box(g,ivory,side*5.96,2.28,i*1.81,.17,3.62,.12)
		box(g,steel,side*.68,1.53,3.88,1.31,3.03,.12)
		box(g,glass,side*.68,1.56,3.97,1.14,2.64,.08)
		box(g,ivory,side*.21,1.41,4.04,.06,.81,.06)
	}
	box(g,0xe06129,0,4.32,0,12.44,.96,7.95)
	box(g,ivory,0,4.89,0,12.68,.19,8.11)
	box(g,0x869094,0,5,0,12.1,.08,7.64)
	hvac(g,-4,5,-1.7)
	box(g,steel,0,5.15,3.73,9,1.91,.57)
	label(g,'COAST AUTO',0,5.17,4.03,8.7,1.66,'#203b56','#ffe294')
	for(const s of [-1,1]){
		cyl(g,steel,s*5.66,3.91,4.17,.063,7.82,.063,7)
		ball(g,bright(0xffd981),s*5.66,7.83,4.17,.14,.14,.14,7)
	}
	for(let j=-6;j<=6;j++){
		const x=j*.86,y=7.75-.79*(1-(j/6)**2)
		rod(g,steel,[x-.43,y-.022*j,4.17],[x+.43,y+.022*j,4.17],.025)
		cyl(g,[orange,ivory,0xe15439][(j+6)%3],x,y-.34,4.17,.01,.71,.35,3)
	}
	shadow(g,0,0,16,12);bake(g);return g
}

export function greenhouse(p){
	const g=group(p)
	box(g,0x866f57,0,.21,0,9.18,.53,7.15)
	for(const s of [-1,1]){
		const bay=group(g,s*2.24,0,0)
		box(bay,0x559b91,0,1.56,0,4.4,2.55,6.92)
		for(const u of [-1,1]){
			box(bay,0x92cac0,u*1.13,3.48,0,2.68,.13,7.13).rotation.z=-u*.55
			for(let k=-3;k<=3;k++){
				const z=k*1.17
				box(bay,ivory,u*2.25,1.59,z,.1,2.81,.1)
				rod(bay,ivory,[u*2.27,2.91,z],[0,4.31,z],.069,.069,5)
			}
			for(const y of [1.4,2.81])box(bay,ivory,u*2.25,y,0,.1,.09,7.15)
			for(let k=-1;k<=1;k++)box(bay,ivory,k*1.11,2.11,u*3.49,.088,k?2.95:4.1,.12)
			for(let k=0;k<5;k++)box(bay,0x6bb6ad,0,2.91+k*.24,u*3.39,4.19-k*.73,.28,.15)
		}
		box(bay,teal,0,4.25,0,.18,.14,7.24)
		box(g,woodColor,s*2.97,.32,3.87,2.65,.57,.72)
		for(let j=-1;j<=1;j++){
			bush(g,s*2.97+j*.79,.61,3.87,1.43)
			ball(g,j?0xec7243:orange,s*2.97+j*.79,1.13,3.87,.21,.17,.19,6)
		}
	}
	box(g,teal,0,1.38,3.59,1.84,2.71,.28)
	box(g,glass,0,1.63,3.78,1.49,1.78,.13)
	box(g,ivory,0,2.99,3.69,4.42,.82,.21)
	label(g,'NURSERY',0,2.99,3.81,4.29,.73,'#315943','#fff6d8')
	shadow(g,0,0,14,11);bake(g);return g
}
const woodColor=0x9a6444

