import {group,PI,box,disc,ball,rod,pipe,bright,glow,bake,shadow} from './model.js'
import {sides,plate,hub,black,iron,steel} from './rig.js'
import {finish,cloneFinish} from './patina.js'
import {crystal,plasma,plasmaHot} from './power.js'
export {mech} from './mech.js'

const marrow=0xe2d2ac, tendon=0xa42f37, basalt=0x302939, sinew=0x601a2c
const shells=[0x68548b,0x768443,0x9e372c,0x645552]
const optics=[0xff3c35,0xc1ff25,0xff360e,0xff981f]
function tissue(g,x,y,z,w,h,d){
	const m=ball(g,tendon,x,y,z,w,h,d,10)
	m.userData.finish=finish.hide
	return m
}
function fang(g,a,b,r,c=marrow){
	return rod(g,c,a,b,r,.004,5)
}
// Each host has a bone jaw under a sharp, inset optical implant.
function mask(g,k,x,y,z,size){
	const h=group(g,x,y,z),c=shells[k]
	h.scale.setScalar(size)
	h.rotation.x=-.224
	plate(h,black,0,-.052,-.013,.667,.627,.532,.155)
	plate(h,c,0,.164,-.092,.761,.355,.779,.153).rotation.x=-.218
	rod(h,iron,[0,.277,.314],[0,.467,-.632],.148,.024,5)
	plate(h,basalt,0,.027,.262,.674,.251,.181,.062)
	if(k===0){
		// Forward range finder, with the living jaw still visible below it.
		disc(h,steel,0,.092,.333,.215,.178,8)
		disc(h,black,0,.092,.434,.169,.09,8)
		disc(h,bright(optics[k]),0,.092,.493,.117,.044,8)
		disc(h,bright(0xffdd8a),0,.092,.524,.051,.036,8)
	}else if(k===3){
		plate(h,iron,0,.042,.407,.366,.26,.542,.098).rotation.x=.241
		for(const s of sides)box(h,bright(optics[k]),s*.221,.073,.372,.134,.081,.075).rotation.z=s*.431
		for(const s of sides)fang(h,[s*.12,-.035,.625],[s*.115,-.282,.731],.08)
	}else{
		box(h,bright(optics[k]),0,.052,.363,.531,.076,.053)
		if(k===2)for(let j=-1;j<=1;j++)box(h,steel,j*.124,-.197,.42,.06,.238,.058).rotation.x=-.192
	}
	glow(h,optics[k],0,.058,k===0?.566:.401,.858,.88)
	tissue(h,0,-.224,.237,.233,.168,.152)
	for(const s of sides){
		if(k!==0)plate(h,steel,s*.286,.139,.311,.291,.086,.151,.04).rotation.z=s*.451
		if(k===1||k===3)fang(h,[s*.309,.138,-.016],[s*.56,.48,-.702],.146,c)
		rod(h,marrow,[s*.274,-.098,.144],[s*.28,-.237,.417],.124,.087,6)
		fang(h,[s*.28,-.234,.415],[s*.141,-.511,.536],.094)
		fang(h,[s*.091,-.114,.371],[s*.081,-.306,.4],.065)
	}
}
function limb(actor,x,y,z,phase,amplitude,build){
	const pivot=group(actor.head,x,y,z)
	build(pivot)
	bake(pivot)
	actor.limbs.push({pivot,phase,amplitude})
}
function joint(g,x,y,z,r){
	hub(g,black,x,y,z,r,r*1.96,8)
	hub(g,steel,x,y,z,r*.65,r*2.134,6)
}
function talon(g,s,length,width,color){
	const knee=[s*width,-length*.39,-.234],ankle=[s*width*1.25,-length*.888,.06]
	rod(g,sinew,[0,0,0],knee,.147,.106,6)
	rod(g,color,[0,.011,.061],[knee[0],knee[1]+.083,knee[2]+.079],.183,.115,5)
	joint(g,...knee,.122)
	rod(g,iron,knee,ankle,.099,.077,6)
	rod(g,steel,[knee[0],knee[1],knee[2]+.091],[ankle[0],ankle[1]+.056,.158],.037)
	fang(g,[ankle[0],ankle[1],ankle[2]],[ankle[0],-length,.364],.116)
}
// Gunship grown around a suspended spinal column. Four trailing, barbed conduits.
function warden(a){
	const g=a.head
	tissue(g,0,1.22,-.104,.479,.402,.577)
	plate(g,basalt,0,1.364,-.068,.958,.574,1.083,.22)
	mask(g,0,0,1.334,.38,1.08)
	for(let i=0;i<5;i++){
		plate(g,iron,0,1.662,.107-i*.166,.416,.128,.121,.038)
		box(g,a.infused?plasmaHot:tendon,0,1.729,.107-i*.166,.176,.039,.069)
	}
	for(const s of sides){
		const pod=group(g,s*.535,1.382,-.101)
		pod.rotation.z=s*.447
		plate(pod,shells[0],0,.042,0,.383,.724,1.105,.151)
		if(a.infused)crystal(pod,0,.19,.035,1.07,-s*.55,0,-.87)
		else fang(pod,[0,.274,.075],[0,.912,-.968],.208,steel)
		plate(pod,iron,0,.072,-.152,.401,.778,.119)
		hub(pod,black,s*.189,.061,.062,.148,.084,8)
		hub(pod,steel,s*.246,.061,.062,.091,.061,6)
		disc(pod,black,0,0,-.548,.168,.129,8)
		disc(pod,a.infused?plasma:0xd3371e,0,0,-.621,.131,.043,8)
		disc(pod,black,0,-.131,.49,.166,.301,8)
		disc(pod,bright(0xff4716),0,-.131,.65,.089,.022,8)
		pipe(g,a.infused?plasma:tendon,[[s*.564,1.31,-.431],[s*.519,.903,-.446],[s*.215,1.056,.228]],.064)
		for(let j=0;j<2;j++)limb(a,s*(.391-.258*j),1.05,.013-j*.219,s*1.15+j*2,.206,p=>{
			let start=[0,0,0]
			for(let i=1;i<=5;i++){
				const end=[s*Math.sin(i*.559)*.225,-i*(.153+.026*j),-.023*i*i+j*.185]
				rod(p,i%2?black:shells[0],start,end,.131-i*.011,.087-i*.009,6)
				start=end
			}
			fang(p,start,[0,-.973,-.817+j*.399],.099)
		})
	}
}
// Long-legged hunter with a venom injector on each forearm.
function harrier(a){
	const g=a.head
	tissue(g,0,1.24,-.109,.292,.479,.338)
	plate(g,iron,0,1.289,-.072,.51,.574,.547,.17)
	mask(g,1,0,1.497,.198,.875)
	for(let i=0;i<3;i++)plate(g,steel,0,1.067+.147*i,-.394,.212,.094,.156,.033)
	for(const s of sides){
		const phase=s>0?0:PI
		rod(g,basalt,[s*.159,1.245,-.032],[s*.434,1.485,-.067],.122,.185,6)
		rod(g,shells[1],[s*.382,1.308,-.103],[s*.586,1.817,-.465],.217,.131,5)
		if(a.infused)crystal(g,s*.53,1.68,-.38,.84,-s*.54,0,-.68)
		else fang(g,[s*.584,1.794,-.453],[s*.838,2.156,-.899],.139)
		pipe(g,a.infused?plasma:0x99d524,[[s*.378,1.514,-.162],[s*.491,1.012,-.404],[s*.183,1.149,.217]],.055)
		limb(a,s*.17,1.058,0,phase,.377,p=>talon(p,s,1.031,.162,shells[1]))
		limb(a,s*.456,1.387,-.028,phase+PI,.157,p=>{
			rod(p,sinew,[0,0,0],[s*.18,-.462,.12],.136,.11)
			const forearm=group(p,s*.164,-.443,.27)
			disc(forearm,basalt,0,0,.12,.146,.654,8)
			disc(forearm,shells[1],0,0,.118,.167,.374,6)
			disc(forearm,bright(optics[1]),0,0,.462,.076,.044,8)
			fang(forearm,[0,.005,.089],[s*.136,-.492,.693],.131)
		})
	}
}
function crusher(a){
	const g=a.head
	plate(g,basalt,0,1.395,-.092,1.109,1.105,.831,.264)
	tissue(g,0,1.432,.231,.441,.562,.309)
	for(let i=0;i<3;i++){
		plate(g,iron,0,1.018+i*.201,.296,.71+i*.094,.199,.367,.084)
		fang(g,[0,1.572+i*.17,-.376+i*.268],[0,2.2+i*.17,-.957+i*.302],.214,shells[2])
	}
	for(let i=0;i<5;i++){
		plate(g,steel,0,1.015+i*.164,-.524,.394,.132,.23,.055)
		box(g,tendon,0,1.015+i*.164,-.653,.187,.079,.036)
	}
	mask(g,2,0,1.815,.435,1.226)
	for(const s of sides){
		const phase=s>0?0:PI
		pipe(g,tendon,[[s*.296,.978,-.277],[s*.393,1.377,-.726],[s*.451,1.797,-.686],[s*.822,1.844,-.239]],.074)
		limb(a,s*.33,1.01,-.072,phase,.247,p=>{
			talon(p,s,.99,.107,iron)
			plate(p,shells[2],s*.121,-.578,-.037,.326,.431,.404)
			box(p,black,s*.138,-.869,.086,.389,.238,.574)
		})
		limb(a,s*.643,1.697,0,phase+PI,.246,p=>{
			tissue(p,s*.154,-.432,.084,.289,.514,.308)
			plate(p,shells[2],s*.112,.046,-.038,.749,.655,.948,.183).rotation.z=-s*.23
			hub(p,iron,s*.443,.014,-.051,.319,.167,8)
			hub(p,black,s*.546,.014,-.051,.217,.093,8)
			hub(p,steel,s*.604,.014,-.051,.149,.066,6)
			for(let j=-1;j<=1;j++)box(p,black,s*.142,.152*j+.039,.446,.376,.065,.074).rotation.z=-.261*s
			for(let i=0;i<3;i++){
				const z=.272-i*.299
				if(a.infused)crystal(p,s*.19,.14,z,i===1?.85:.63,-s*.52,0,-.34)
				else fang(p,[s*.263,.264,z],[s*.496,.719,.226-i*.395],.148)
			}
			if(a.infused){
				hub(p,plasma,s*.65,.014,-.051,.13,.046,8)
				pipe(p,plasma,[[s*.32,.13,.39],[s*.48,-.25,.2],[s*.39,-.76,.38],[s*.39,-1,.67]],.038)
				glow(p,0xca54ff,s*.32,.34,0,1.18,.66)
			}
			pipe(p,iron,[[s*.329,0,-.214],[s*.542,-.358,-.135],[s*.315,-.844,.219]],.088)
			joint(p,s*.211,-.73,.139,.26)
			plate(p,black,s*.227,-1.021,.301,.514,.714,.611,.118).rotation.x=-.36
			plate(p,shells[2],s*.216,-.946,.565,.541,.5,.287,.098).rotation.x=-.315
			for(let i=-1;i<=1;i++)fang(p,[s*.195+i*.163,-1.211,.61],[s*.164+i*.198,-1.591,.862],.101)
		})
	}
}
function hound(a){
	const g=a.head
	tissue(g,0,.638,-.07,.347,.271,.714)
	for(let i=0;i<4;i++){
		const z=.351-i*.294,y=.789-i*.049
		plate(g,i%2?iron:shells[3],0,y,z,.764-i*.072,.411,.376,.141).rotation.x=-.24
		if(a.infused)crystal(g,0,y+.065,z,.62-i*.04,0,0,-.48)
		else fang(g,[0,y+.107,z],[0,y+.608-i*.048,z-.314],.142,i%2?steel:marrow)
	}
	mask(g,3,0,.733,.594,.867)
	rod(g,tendon,[0,.598,-.518],[0,.821,-1.09],.091,.068)
	fang(g,[0,.821,-1.09],[0,1.034,-1.339],.095,steel)
	for(const s of sides){
		fang(g,[s*.297,.692,.419],[s*.573,.47,.989],.129)
		for(const j of sides){
			limb(a,s*.287,.668,j*.378,s===j?0:PI,.399,p=>{
				talon(p,s,.651,.22,shells[3])
				fang(p,[s*.12,-.052,-.027],[s*.452,.109,-.479],.139,iron)
			})
		}
	}
}
const variants=[warden,harrier,crusher,hound]

// Embed growths into the existing carapace. Crusher shards ride the
// animated pauldron pivots. Their chest conduit feeds the discharge.
function infuseAlien(a){
	const g=a.head
	if(a.k===2){
		for(const s of sides){
			pipe(g,plasma,[[s*.69,1.8,.22],[s*.47,1.51,.42],[s*.11,1.39,.5]],.047)
			for(let j=0;j<3;j++)box(g,plasma,s*.24,1.04+j*.17,.49,.28,.041,.04)
		}
		disc(g,black,0,1.34,.5,.2,.12,8)
		disc(g,plasmaHot,0,1.34,.57,.138,.052,8)
		glow(g,0xc542ff,0,1.34,.59,1.6,.74)
		return
	}
	const [x,y,z]=[[.48,1.52,-.21],[.42,1.52,-.18],[0,0,0],[.21,.76,-.11]][a.k]
	for(const s of sides)glow(g,0xb342ff,s*x,y+.14,z,1.15,.64)
}
export function alien(parent,k,infused=false){
	const root=group(parent),head=group(root)
	const a={root,head,k,limbs:[],infused:!!infused}
	const r=[2.31,1.978,3.006,2.1][k]
	shadow(root,0,0,r,r*.895,.729)
	variants[k](a)
	if(infused)infuseAlien(a)
	if(k===2){
		const warning=a.warning=group(root)
		warning.visible=false
		// Three alternate discharge paths bridge each shoulder hub to the crest.
		a.arcs=[]
		for(let i=0;i<3;i++){
			const arc=group(warning)
			for(const s of sides){
				const j=(s+i+3)%3
				pipe(arc,plasmaHot,[[1.27*s,1.69,0],[(1.46+.08*j)*s,2.1,.28-j*.26],
					[1.08*s,2.05+.16*j,.12],[s*(.93+.16*j),2.57,-.12],
					[.65*s,2.29,-.24],[.31*s,2.59+.13*j,-.35],[0,2.25,-.35]],.032)
			}
			a.arcs.push(arc)
		}
		a.chargeLight=glow(warning,0xd661ff,0,1.8,.52,2.6,.95)
	}
	a.main=bake(head,true)
	a.main.material=cloneFinish(a.main.material)
	if(infused)a.main.material.emissive.setHex(0x32104d)
	return a
}
export function poseAlien(a,time,moving,flash,charge=0){
	const {head,limbs,k}=a
	const phase=time*[2.7,9,6.4,12.5][k]
	const gait=k===0?1:moving
	for(const l of limbs)l.pivot.rotation.x=Math.sin(phase+l.phase)*l.amplitude*gait
	if(a.warning){
		a.warning.visible=charge>0
		if(charge>0){
			const f=Math.max(0,1-charge/.76)
			a.arcs.forEach((m,i)=>m.visible=i===Math.floor(time*18)%3)
			a.chargeLight.scale.setScalar(2.6+2.3*f+.23*Math.sin(time*47))
		}
	}
	head.position.y=k===0?.066*Math.sin(phase):.041*Math.abs(Math.sin(phase))*gait
	head.rotation.x=flash?-.134:Math.cos(time*2.7)*.019
	a.main.material.emissive.setHex(flash?0xff8d57:(a.infused?0x32104d:0))
	if(charge>0&&a.warning){
		const f=Math.max(0,1-charge/.76)
		a.main.material.emissive.setRGB(.18+.62*f,.016+.14*f,.11+.39*f)
		head.rotation.x+=f*.25
		head.position.y-=f*.18
	}
}
