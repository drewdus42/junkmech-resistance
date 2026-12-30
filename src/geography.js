import * as T from 'three'
// Six alien sub-bases + Final Boss Base (Overlord Nexus) near Power Station!
export const sites=[
	['Highfield Outpost',-62,468,1],
	['North Pass Citadel',72,-395,1],
	['Ironwood',-340,-315,2],
	['Red Mesa',345,320,2],
	['Black Refinery',-418,254,3],
	['Crown Point',377,-371,3],
	['Overlord Nexus',345,-265,4,true]
]


// One metric space for the navigation mask, terrain triangles, charts and road ribbons.
export const extent=736,cell=4
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
export const lake={x:-312,z:-76,rx:107,rz:84}
export const forests=[
	[-114,-286,130,112],[239,102,115,66],[-388,232,116,134],
	[107,367,82,137],[382,-310,140,98],[-523,-167,109,159]
]
export function woodland(x,z){
	return forests.some(([a,b,w,h])=>((x-a)/w)**2+((z-b)/h)**2<1+.12*Math.sin(.08*x+.04*z))
}
// Residential loops branching from the regional routes.
export const estates=[[-329,152,10],[-143,313,12],[291,152,13]]
export const districts=[
	// centre, flat radius, elevation
	[0,0,58,0],[0,-72,38,0],[185,0,59,8],[-185,0,40,0],
	[0,185,59,9],[0,-185,44,9],[185,185,46,9],[-185,185,40,9],
	[185,-185,42,9],[-185,-185,42,9],[430,0,45,9],[-430,0,40,0],
	[0,430,47,8],[0,-430,46,13],[-312,22,43,0],[495,42,66,0],
	[-361,354,21,21],[265,-265,36,9],
	...estates.map(([x,z,h])=>[x,z,46,h]),
	...sites.map(([,x,z,tier,isBoss])=>[x,z,isBoss?52:30,isBoss?8:z<-380?13:z>400?8:tier===1?9:tier===2?10:3])
]
// Clockwise shore. The two arms around the terminal and western headlands
// double back, so this cannot be represented by a single radius per angle.
const headlands=[
	[-542,-15],[-604,-42],[-615,-81],[-547,-106],[-491,-74],[-477,-149],
	[-526,-229],[-474,-296],[-443,-371],[-356,-415],[-331,-477],[-265,-524],
	[-225,-503],[-197,-419],[-147,-410],[-105,-507],[-52,-543],[60,-528],
	[142,-465],[175,-438],[234,-485],[331,-451],[443,-424],[503,-471],
	[556,-452],[502,-385],[442,-346],[419,-290],[466,-226],[522,-234],
	[582,-193],[539,-153],[456,-150],[478,-76],[572,-88],[630,-62],
	[648,-5],[623,18],[595,-25],[533,-21],[532,0],[532,80],[538,99],
	[612,81],[633,118],[603,156],[492,157],[477,197],[543,237],[536,297],
	[455,298],[424,370],[394,462],[348,498],[306,454],[285,472],
	[238,493],[95,491],[48,481],[21,537],[-28,560],[-117,534],[-158,453],
	[-208,435],[-234,496],[-314,547],[-416,518],[-476,435],[-495,354],
	[-471,287],[-531,236],[-584,247],[-577,207],[-482,145],[-488,76],
	[-569,123],[-600,80],[-527,50],[-505,15]
]
const coastCurve=new T.CatmullRomCurve3(headlands.map(([x,z])=>new T.Vector3(x,0,z)),true,'catmullrom',.37)
export const coastline=coastCurve.getPoints(headlands.length*12).map(({x,z})=>[z>=-8&&z<=89&&Math.abs(x-532)<6?532:x,z])
// Cache the nearest candidate edges per tile. All pixels in a tile are
// within half a diagonal of its centre, so farther edges cannot win.
const edgeCache=new Map()
function seaDistance(x,z){
	const tx=Math.floor(x/20),tz=Math.floor(z/20),id=tx+256*tz
	let bin=edgeCache.get(id)
	if(!bin){
		const cx=tx*20+10,cz=tz*20+10
		const edges=[],cross=[]
		let best=Infinity
		for(let i=1;i<coastline.length;i++){
			const [a,b]=coastline[i-1],[u,v]=coastline[i],dx=u-a,dz=v-b
			if(Math.max(b,v)>=cz-10&&Math.min(b,v)<=cz+10)cross.push([a,b,dx,dz])
			const d=Math.sqrt((a-cx)**2+(b-cz)**2)
			best=Math.min(best,d)
			if(d<=best+48)edges.push([a,b,dx,dz,1/(dx*dx+dz*dz),d])
		}
		bin={edges:edges.filter(e=>e[5]<best+48),cross}
		edgeCache.set(id,bin)
	}
	let inside=false,best=Infinity
	for(const [a,b,dx,dz] of bin.cross)if((b>z)!==(b+dz>z)&&x<a+dx*(z-b)/dz)inside=!inside
	for(const [a,b,dx,dz,inv] of bin.edges){
		const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)*inv))
		best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2)
	}
	return (inside?1:-1)*Math.sqrt(best)
}
export function lakeRadius(a){
	const r=1+.09*Math.sin(3*a+.8)+.053*Math.cos(5*a-1)+.055*Math.cos(8*a)
	return Math.min(r,76/(lake.rz*Math.max(.1,Math.sin(a))))
}
function lakeEdge(x,z){
	const u=(x-lake.x)/lake.rx,v=(z-lake.z)/lake.rz
	return (Math.hypot(u,v)-lakeRadius(Math.atan2(v,u)))*lake.rz
}
// Winding East-West river splitting the island into South Half (Junkyard, Weapons, Engineer) and North Half (Scientist, Power Station, Nexus).
export const riverZ=x=>-117+12*Math.sin(x*.0072-1.1)-6*Math.cos(x*.014)
export const riverHalfW=7.5
// Three drawbridges (West, Foundry City center, and East): each guarded by a Boss Alien and lowered by 1 Windmill within 30 m.
export const drawbridges=[
	{id:'west_bridge',name:'West Drawbridge',x:-445,z:Math.round(riverZ(-445)),w:12,len:24,lowered:false,open:0},
	{id:'city_bridge',name:'Foundry Drawbridge',x:0,z:Math.round(riverZ(0)),w:12,len:24,lowered:false,open:0},
	{id:'east_bridge',name:'East Drawbridge',x:395,z:Math.round(riverZ(395)),w:12,len:24,lowered:false,open:0}
]
export function shore(x,z){
	const ocean=seaDistance(x,z)
	const river=Math.abs(z-riverZ(x))-riverHalfW
	const land=Math.min(ocean,river)
	return x< -150&&x> -480&&z<70&&z> -230?Math.min(land,lakeEdge(x,z)):land
}
// Wooden finger piers and reinforced container wharves extend beyond the shore; lowered drawbridges span the river.
export const piers=[[-326,-9,4,22],[-303,-7,4,18],[545,14,32,9],[545,67,32,9]]
export function inland(x,z){
	let d=shore(x,z)
	if(d<5){
		for(const [cx,cz,w,h] of piers)d=Math.max(d,Math.min(w/2-Math.abs(x-cx),h/2-Math.abs(z-cz)))
		for(const b of drawbridges)if(b.lowered)d=Math.max(d,Math.min(b.w/2-Math.abs(x-b.x),b.len/2-Math.abs(z-b.z)))
	}
	return d
}
export function onQuay(x,z){
	return x>=446&&x<=534&&z>=-2&&z<=86||x>=-346&&x<=-278&&z>=-2&&z<=35
}

export function beachWidth(x,z){
	if(Math.abs(z-riverZ(x))<32)return 4
	return (x>32&&x<291&&z>440?31:14)+3*Math.sin(x*.067+z*.093)+1.4*Math.cos(z*.24-x*.124)
}
export const cities=[[-185,-185],[185,185],[0,-430]]
function rawHeight(x,z){
	const edge=shore(x,z)
	if(edge<=2)return 0
	if(cities.some(([a,b])=>Math.abs(x-a)<56&&Math.abs(z-b)<55))return z< -350?13:9
	if(edge<=10)return 0
	if(x>=34&&x<=285&&z>376)return 0
	if(Math.abs(x)<110&&z>=-108&&z<=65)return 0
	let h=12+5*Math.sin(.019*x+.007*z)*Math.cos(.016*z)+2.2*Math.sin(.04*x-.022*z)+1.3*Math.cos(.048*z+.016*x)
	for(const [a,b,w,height] of peaks){
		const d=((x-a)**2+(z-b)**2)/(w*w)
		if(d<1)h+=height*(1-d)**2
	}
	for(const [a,b,r,level] of districts){
		if(Math.abs(x-a)>r+86||Math.abs(z-b)>r+86)continue
		const d=Math.hypot(x-a,z-b)
		if(d<=r)return level
		h=mix(level,h,smooth((d-r)/82))
	}
	h*=smooth((edge-9)/65)
	for(const [a,b,level] of foundations){
		if(Math.abs(x-a)>36||Math.abs(z-b)>36)continue
		h=mix(level,h,smooth((Math.hypot(x-a,z-b)-12)/24))
	}
	// Level pad for the expanded Junkyard compound on the north side of the highway between Glenview and Sycamore.
	if(Math.abs(x-64)<=44&&Math.abs(z-136)<=44){
		const yd=Math.hypot(x-64,z-136)
		if(yd<=25)return 10
		h=mix(10,h,smooth((yd-25)/19))
	}
	return h
}
// Small level foundations for isolated buildings, independent of terrain LOD.
const foundations=[
	[310,196,10],[-310,-212,5],[88,-92,5],[-260,260,12],[275,-250,19],
	[56,52,2],[-78,34,3],[82,-38,4],[-295,201,9],[-46,-89,0],[46,-89,0],
	[-215,-196,9],[-215,-174,9],[185,-88,11],[-198,82,7],[198,-82,10]
]
const peaks=[[-74,-303,179,44],[325,-289,168,24],[-385,383,180,25],[118,335,118,16],[-530,-90,117,19],[538,204,154,23],[122,-580,129,23],[-80,607,142,23],[-92,88,64,6]]
const stride=extent*2/cell+1
const heights=new Float32Array(stride*stride)
for(let j=0;j<stride;j++)for(let i=0;i<stride;i++)heights[i+j*stride]=rawHeight(i*cell-extent,j*cell-extent)
// Limit grades from both directions, including diagonals. Two smoothing
// passes round off transitions into the flat town and stronghold pads.
for(const direction of [1,-1]){
	for(let k=1;k<stride-1;k++)for(let j=1;j<stride-1;j++){
		const i=direction===1?k*stride+j:heights.length-1-(k*stride+j)
		if(heights[i]<=0)continue
		const prev=i-direction*stride
		heights[i]=Math.max(0,Math.min(heights[i],
			.972+Math.min(heights[i-direction],heights[prev]),
			1.37+Math.min(heights[prev+1],heights[prev-1])))
	}
}
for(let pass=0;pass<2;pass++){
	const prev=heights.slice()
	for(let i=stride+1;i<prev.length-stride-1;i++){
		if(prev[i]>0)heights[i]=(prev[i]*4+prev[i-1]+prev[i+1]+prev[i-stride]+prev[i+stride])/8
	}
}
// Cut a level forecourt into the Eastgate descent. Blend the shoulders
// into the hill without moving this station or changing nearby loot sites.
for(let z=-20;z<=8;z+=cell)for(let x=428;x<=456;x+=cell){
	const i=(z+extent)/cell*stride+(x+extent)/cell
	const margin=Math.max(0,Math.abs(x-442)-6,Math.abs(z+6)-6)
	heights[i]=mix(7.66,heights[i],smooth(margin/8))
}
// Grade the intertidal sand after land smoothing. The sea sits 34 cm
// below the quay, with a shallow shelf continuing underneath the boats.
export const waterline=-.34
for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
	const k=i+j*stride
	if(heights[k]>0)continue
	const x=i*cell-extent,z=j*cell-extent
	if(onQuay(x,z))continue
	const d=shore(x,z)
	if(d<7)heights[k]=Math.max(-3,(d-7)*.086+Math.min(0,d)*.12)
}
export function groundY(x,z){
	const u=(x+extent)/cell,v=(z+extent)/cell,i=Math.floor(u),j=Math.floor(v)
	if(i<0||i>=stride-1||j<0||j>=stride-1)return -3
	const k=i+j*stride,a=u-i,b=v-j
	// Match the diagonal used by the render mesh, even between vertices.
	return a+b<=1?heights[k]*(1-a-b)+heights[k+1]*a+heights[k+stride]*b:
		heights[k+stride+1]*(a+b-1)+heights[k+1]*(1-b)+heights[k+stride]*(1-a)
}
export function elevation(x,z){
	const y=groundY(x,z)
	if(y>=0||onQuay(x,z))return Math.max(0,y)
	for(const [a,b,w,h] of piers)if(Math.abs(a-x)<=w/2+.1&&Math.abs(b-z)<=h/2+.1)return 0
	for(const b of drawbridges)if(Math.abs(b.x-x)<=b.w/2+.6&&Math.abs(b.z-z)<=b.len/2+1)return Math.max(0,y)
	return y
}

// Arterials, lakeshore highway, mountain passes, and individual town streets.
// Every through road shares exact control points at its junctions.
export const routes=[],roads=[],junctions=[]
const nodes=new Map()
const buckets=new Map()
const key=(x,z)=>Math.floor(x/32)+128*Math.floor(z/32)
function route(width,points,closed=false){
	for(const p of points){
		const id=p.join()
		if(nodes.get(id)===1)junctions.push(p)
		nodes.set(id,(nodes.get(id)||0)+1)
	}
	const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),closed)
	const line=[]
	let length=0
	for(let i=0;i<points.length-(closed?0:1);i++){
		const a=points[i],b=points[(i+1)%points.length]
		const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3.5)
		for(let j=0;j<=steps;j++){
			if(i&&j===0)continue
			const t=(i+j/steps)/(points.length-(closed?0:1))
			const p=curve.getPoint(t),dir=curve.getTangent(t)
			const last=line.at(-1)
			if(last){
				const dx=p.x-last.x,dz=p.z-last.z
				length+=Math.hypot(dx,dz)
				const seg=[last.x,last.z,p.x,p.z,width,dx,dz,1/(dx*dx+dz*dz),routes.length]
				roads.push(seg)
				for(let bx=Math.floor((p.x-36)/32);bx<=Math.floor((p.x+36)/32);bx++)
				for(let bz=Math.floor((p.z-36)/32);bz<=Math.floor((p.z+36)/32);bz++){
					const id=bx+bz*128
					if(!buckets.has(id))buckets.set(id,[])
					buckets.get(id).push(seg)
				}
			}
			line.push({x:p.x,z:p.z,nx:dir.z,nz:-dir.x,d:length})
		}
	}
	routes.push({line,width,length})
}
const highway=points=>route(10.3,points),lane=(points,loop=false)=>route(6.8,points,loop)
highway([[-489,14],[-463,1],[-430,0],[-402,7],[-362,30],[-312,29],[-265,25],[-218,2],[-185,0],[-151,0],[-92,-21],[-49,0],[-35,0],[0,0],[35,0],[57,0],[106,25],[155,0],[185,0],[218,0],[292,-39],[357,16],[399,0],[430,0],[455,30],[482,40],[519,40]])
// Central highway crosses at Foundry Drawbridge (x = 0); West & East highways cross via West & East Drawbridges!
highway([[-18,-504],[0,-476],[0,-455],[0,-430],[0,-395],[43,-320],[-19,-251],[0,-214],[0,-185],[0,-158],[0,Math.round(riverZ(0))],[0,-105],[0,-68],[0,-34],[0,0],[0,34],[0,58],[-25,99],[0,154],[0,185],[0,218],[23,264],[-17,345],[0,399],[0,430],[0,466],[-47,518]])
highway([[-430,0],[-456,-68],[-445,-82],[-445,Math.round(riverZ(-445))],[-445,-145],[-437,-158],[-375,-212],[-291,-194],[-219,-185],[-185,-185],[-155,-185],[-80,-168],[-31,-185],[0,-185],[28,-185],[111,-212],[156,-185],[185,-185],[219,-185],[292,-185],[380,-205],[395,-145],[395,Math.round(riverZ(395))],[395,-75],[430,-33],[430,0]])
highway([[-430,0],[-407,98],[-329,152],[-258,215],[-218,185],[-185,185],[-154,190],[-81,221],[-28,185],[0,185],[31,185],[46,160],[67,160],[90,160],[114,160],[154,185],[185,185],[215,185],[291,152],[363,166],[430,32],[430,0]])
lane([[-185,-185],[-185,-160]])
lane([[-162,-84],[-185,-34],[-185,0],[-185,34],[-219,101],[-185,156],[-185,185],[-185,217],[-143,313],[-201,394],[-98,432],[0,430]])
lane([[185,-185],[195,-164]])
lane([[169,-79],[185,-30],[185,0],[185,34],[158,75],[185,150],[185,185],[185,214],[229,321],[108,421],[0,430]])
lane([[-430,0],[-450,108],[-462,215],[-452,305],[-360,285],[-258,215]])
lane([[-437,-158],[-412,-307],[-332,-372],[-268,-439],[-149,-385],[-60,-431],[0,-430],[80,-434],[170,-380],[262,-402],[376,-422],[402,-307],[380,-205]])
lane([[229,321],[320,353],[420,280],[452,166],[470,86],[482,40]])
lane([[-185,-185],[-211,-302],[-149,-385]])
lane([[-149,-385],[-132,-345],[-71,-302],[-93,-267],[-47,-241],[-19,-251]])
lane([[111,-212],[156,-321],[262,-402]])
lane([[-35,0],[-35,-34],[0,-34],[35,-34],[35,0],[35,34],[0,34],[-35,34]],true)
for(const x of [-35,35])lane([[x,-34],[x,-68],[x,-105],[0,-105]])
lane([[-35,-68],[0,-68],[35,-68]])
for(const [x,z] of districts.slice(2,14)){
	// Local access on the side of each district away from the nearest base.
	if(x===0&&z===430)lane([[x-31,z],[x,z]])
	else if(x===-430)lane([[x,z],[x,z+30]])
	else if(x===-185&&z===-185)lane([[x,z],[x,z-30]])
	if(x===0&&z===-185||x===185&&z===0||x===0&&z===185){
			lane([[x-30,z],[x-35,z+30],[x-10,z+36],[x,z+30]])

		lane([[x,z-30],[x+30,z-36],[x+43,z-8],[x+34,z+27],[x,z+30]])
	}
}
// Ridge pass and the new oceanfront boulevard.
lane([[-452,305],[-478,374],[-454,430],[-416,475],[-390,470],[-413,450],[-446,421],[-409,380],[-353,381],[-347,419],[-362,448],[-333,468],[-290,454],[-259,403],[-201,394]])
lane([[-353,381],[-347,361],[-347,342]])
lane([[265,-265],[278,-225],[292,-185]])
// Short flush apron connecting the Junkyard south gate (67, 152) directly onto the straight Glenview-Sycamore highway (z = 160).
lane([[67,153.5],[67,160]])
lane([[0,430],[49,444],[104,445],[165,445],[221,445],[273,439],[312,400],[320,353]])
lane([[49,444],[55,403],[111,398],[165,400],[230,398],[273,439]])
for(const x of [104,165,221])lane([[x,445],[x,x===221?396:400]])
// Expand downtown in both directions, leaving its original centre intact.
for(const s of [-1,1]){
	lane([[s*35,-104],[s*70,-104],[s*70,-68],[s*70,-34],[s*70,5],[s*70,36],[s*35,34]])
	for(const z of [-68,-34])lane([[s*35,z],[s*70,z]])
}
for(const [x,z] of cities){
	for(const s of [-1,1])lane([[x-39,z],[x-37,z+s*36],[x,z+s*36],[x+37,z+s*36],[x+39,z]])

}
lane([[-329,152],[-341,170],[-332,187],[-319,186],[-310,170]])
lane([[-143,313],[-124,318],[-119,338],[-137,348],[-156,337]])
lane([[291,152],[283,170],[290,185],[312,181],[317,163],[309,154]])
lane([[-312,29],[-312,10]])
lane([[482,40],[482,10],[518,10]])
lane([[482,40],[482,71],[518,71]])

export function inRoad(x,z,margin=0,ignore=-1){
	const list=buckets.get(key(x,z))
	if(!list)return false
	for(const [a,b,,,width,dx,dz,inv,id] of list){
		if(id===ignore)continue
		const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)*inv))
		if((x-a-t*dx)**2+(z-b-t*dz)**2<(width*.5+margin)**2)return true
	}
	return false
}
export function roadside(segment,offset){
	const [x,z,u,v]=segment
	const angle=Math.atan2(u-x,v-z)
	return {x:(x+u)*.5+offset*Math.cos(angle),z:(z+v)*.5-offset*Math.sin(angle),angle}
}
