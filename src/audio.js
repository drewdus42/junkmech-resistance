// Short, pre-rendered physical sound layers. One AudioContext for the whole game.
import bank from './soundbank.json' with {type:'json'}
import {sin,cos} from './island.js'
import {inRoad} from './ground.js'
import {inYard} from './yard.js'

const muteKey='junkmech.muted'
let ctx,master,muted=false,hidden=false
try{muted=localStorage.getItem(muteKey)==='1'}catch{}
const buffers=new Map(),loops=new Map(),active=new Set(),last=new Map(),choices=new Map()
const clamp=x=>Math.min(1,Math.max(0,x))
const jitter=(amount=.06)=>1+(Math.random()*2-1)*amount
const curve=Float32Array.from({length:256},(_,i)=>{
	const x=(i-128)/127
	return Math.sign(x)*(256**Math.abs(x)-1)/255
})
function buffer(name){
	if(!buffers.has(name)){
		const bytes=atob(bank.clips[name])
		const b=ctx.createBuffer(1,bytes.length,bank.rate)
		const pcm=b.getChannelData(0)
		for(let i=0;i<bytes.length;i++)pcm[i]=curve[bytes.charCodeAt(i)]
		buffers.set(name,b)
	}
	return buffers.get(name)
}
function choose(key,n=4){
	const prev=choices.get(key)
	const index=prev===undefined?Math.floor(Math.random()*n):(prev+1+Math.floor(Math.random()*(n-1)))%n
	choices.set(key,index)
	return key+index
}
export function unlockAudio(){
	if(muted||hidden)return
	if(!ctx){
		const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
		if(!Audio)return
		try{
			ctx=new Audio({latencyHint:'interactive'})
			const compressor=ctx.createDynamicsCompressor()
			compressor.threshold.value=-12
			compressor.knee.value=9
			compressor.ratio.value=6
			compressor.attack.value=.003
			compressor.release.value=.156
			compressor.connect(ctx.destination)
			master=ctx.createGain()
			master.gain.value=.82
			master.connect(compressor)
		}catch{ctx=null;return}
	}
	if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch(()=>{})
}
export function isMuted(){return muted}
function stopAll(){
	if(!ctx)return
	for(const v of [...active,...loops.values()]){
		v.amp.gain.setTargetAtTime(0,ctx.currentTime,.008)
		v.src.stop?.(ctx.currentTime+.043)
	}
	active.clear();loops.clear();last.clear()
}
export function backgroundAudio(value){
	hidden=value
	if(hidden)stopAll()
}
export function toggleSound(){
	muted=!muted
	try{localStorage.setItem(muteKey,muted?'1':'0')}catch{}
	if(muted)stopAll()
	else{unlockAudio();sfx('ui')}
	return !muted
}
function allow(key,interval){
	if(ctx.currentTime-(last.get(key)??-100)<interval)return false
	last.set(key,ctx.currentTime)
	return true
}
function voice(name,level,pitch,pan,delay,loop=false){
	if(!loop&&active.size>=40){
		// Steal a quiet tail before suppressing a fresh weapon report.
		let victim
		for(const v of active)if(!victim||v.level<victim.level)victim=v
		if(victim.level>level)return
		active.delete(victim)
		victim.amp.gain.setTargetAtTime(0,ctx.currentTime,.004)
		victim.src.stop?.(ctx.currentTime+.018)
	}
	const src=ctx.createBufferSource(),amp=ctx.createGain()
	src.buffer=buffer(name)
	src.loop=loop
	src.playbackRate.value=pitch
	amp.gain.value=level
	src.connect(amp)
	if(pan&&ctx.createStereoPanner){
		const stereo=ctx.createStereoPanner()
		stereo.pan.value=Math.max(-.9,Math.min(.9,pan))
		amp.connect(stereo);stereo.connect(master)
	}else amp.connect(master)
	const v={src,amp,level}
	if(!loop)active.add(v)
	src.onended=()=>active.delete(v)
	src.start(ctx.currentTime+delay)
	return v
}
// Sustained sources follow the throttle. Flame pulses only extend a gate, so
// two weapons or a faster feeder never produce a stack of retriggered loops.
function sustain(key,name,level,pitch,pan=0,hold=.09){
	let v=loops.get(key)
	if(!v){
		v=voice(name,0,pitch,pan,0,true)
		loops.set(key,v)
	}
	v.until=ctx.currentTime+hold
	const smooth=name==='diesel'?.13:.045
	if(v.level!==level){
		v.amp.gain.setTargetAtTime(level,ctx.currentTime,smooth)
		v.level=level
	}
	if(v.src.playbackRate.setTargetAtTime)v.src.playbackRate.setTargetAtTime(pitch,ctx.currentTime,smooth)
}
let oldWalk=0,oldHeading=0,wasMoving=false
export function updateAudio(p,playing,dt){
	if(!ctx||hidden||muted)return
	const ready=playing&&!p.onFoot&&!p.dead&&!(p.cinematic>0||p.montage>0)
	if(ready){
		const travel=Math.max(0,p.walk-oldWalk)
		const speed=clamp(travel/Math.max(.001,dt*8))
		const turn=clamp(Math.abs(p.heading-oldHeading)/Math.max(.001,dt*4))
		const drive=p.dash>0?1:speed
		if(p.fuel>.05){
			if(p.legs===4)sustain('hover','fan',.085+.064*drive,.73+drive*.41)
			else sustain('engine','diesel',.036+.097*drive,.79+.51*drive+.041*turn)
		}
		if(p.legs===2&&(drive>.012||turn>.16))sustain('tracks','belt',.064+.095*drive,.64+drive*.54+turn*.085)
		if(wasMoving&&speed<.03&&p.dash<=0&&p.legs!==4&&allow('brake',.66))voice('clutch',.087,jitter()*.88,0,0)
		wasMoving=speed>.16
	}else wasMoving=false
	oldWalk=p.walk;oldHeading=p.heading
	for(const [key,v] of loops){
		if(ready&&ctx.currentTime<v.until)continue
		v.amp.gain.setTargetAtTime(0,ctx.currentTime,.031)
		v.src.stop?.(ctx.currentTime+.155)
		loops.delete(key)
	}
}
export function sfx(kind,arg=0,extra=false,event={},player){
	if(!ctx||muted||hidden||ctx.state==='suspended')return
	const source=event.source
	let pan=0,volume=1,rate=jitter(.048)
	if(source&&player){
		const x=source.x-player.x,z=source.z-player.z,d=Math.hypot(x,z)
		if(d>28)return
		pan=.84*(x*cos-z*sin)/Math.max(3,d)
		volume=(1-clamp((d-17)/11))/(1+.008*d*d)
		rate*=1-.112*clamp(d/24)
	}else if(event.armSide!=null)pan=event.armSide===0?-.27:.27
	const sound=(name,gain,speed=1,delay=0,width=0)=>voice(name,gain*volume,speed*rate,pan+width,delay)
	const tap=(g,s=1,t=0)=>sound(choose('tap'),g,s,t)
	const link=(g,s=1,t=0)=>sound(choose('link'),g,s,t)
	const thud=(g,s=1,t=0)=>sound(choose('weight'),g,s,t)
	const wood=arg==='tree'||arg==='pole'||arg==='wood'
	switch(kind){
		case 'shoot':{
			const id=Number(arg),energy=!!extra
			if(id===3){
				const key='flame'+Number(energy)+(source?'other':event.armSide??1)
				if(!loops.has(key))sound(energy?'arc':'jet',.29,1.31)
				sustain(key,'torch'+Number(energy),.34*volume,energy?1.15:.91,pan,.115)
				break
			}
			if(!allow('shot'+id+(source?'other':event.armSide??1),.044))break
			const name=energy?'arc'+id+'-':['rivet','pipes','slug'][id]
			sound(choose(name,3),[.426,.684,.743][id],energy?.948:.947)
			if(energy)sound('discharge',[.135,.23,.31][id],[1.38,1.03,.86][id])
			break
		}
		case 'step':{
			const hard=player&&(inRoad(player.x,player.z)||inYard(player.x,player.z))
			const leg=Number(arg)
			if(leg===4||!allow('step',leg===2?.048:.062))break
			pan=event.left?-.156:.156
			if(leg===2){link(.089,.74);break}
			if(leg===-1){sound(choose('boot'),.152,hard?1.07:.92);if(!hard)sound(choose('dirt'),.065,.93);break}
			const load=[1,.58,0,.45][leg]
			thud(.19*load,[.79,.99,1,1.13][leg])
			link((hard?.132:.102)*load,leg===0?.77:1.05,.018)
			if(leg===0)sound('clutch',.079,.81,.071)
			else tap(.058,1.08,.036)
			if(!hard)sound(choose('dirt'),.134*load,.789)
			break
		}
		case 'boost':sound('jet',.476,.94);link(.161,.648,.201);if(extra)sound('discharge',.244,1.37);break
		case 'punch':sound('clutch',.232,.742);if(extra){thud(.427,.846,.059);link(.246,.813,.072)}break
		case 'hit':
			if(!allow('hit',.067))break
			if(extra)sound('arc',.184,1.18)
			else if(wood)sound(choose('wood'),.221)
			else if(arg==='enemy'){sound(choose('chip'),.195,.768);link(.093,.91)}
			else link(.187,1.28)
			break
		case 'alert':
			if(allow('alert',1.91))sound(choose('voice'+arg,2),.376,event.elite?.73:.943)
			break
		case 'kill':
			if(allow('kill',.169)){
				sound('voice'+arg+'2',.304,.784)
				sound(choose('chip'),.298,.73)
				link(.173,.69,.119)
			}break
		case 'alienShot':
			if(allow('alienShot',.092)){
				sound('arc',.232,arg===1?1.25:.748)
				sound(choose('chip'),.18,arg===1?1.12:.645)
			}break
		case 'shieldDeflect':if(allow(kind,.11))sound('arc',.245,1.28);break
		case 'hurt':
			if(extra)sound('discharge',.332,1.35)
			else{thud(.381,.824);sound(choose('tear'),.283,1.27)}
			break
		case 'shieldBreak':sound(choose('glass'),.29,.71);sound('discharge',.397,.733);break
		case 'shieldRestart':sound('discharge',.211,1.11);tap(.135,.71,.174);break
		case 'wrecked':sound('blast',.653,.78);sound('fall',.31,.835,.193);break
		case 'collapse':
			if(!allow('collapse',.11))break
			if(arg==='tank')sound('blast',.635)
			else if(wood)sound(choose('wood'),.339,.61)
			else sound(choose('tear'),.333,.688)
			sound('fall',extra?.48:.263,extra?.885:1.376,.031)
			break
		case 'pillar':sound('discharge',.387,.77);sound('fall',.389);break
		case 'core':sound('blast',.728,.829);sound('discharge',.488,.58,.108);sound('fall',.329,.727,.45);break
		case 'wrench':
			if(allow('tools',.14)){
				if(wood)sound(choose('wood'),.237,.925)
				else if(extra)sound(choose('tear'),.117,1.18)
				else sound(choose('tool'),.172,jitter(.155))
			}break
		case 'salvage':sound(choose(wood?'wood':'tear'),.25,.796);link(.197,.981,.229);break
		case 'unload':sound('fall',.224,1.38);link(.198,.71,.187);tap(.146,1.12,.414);break
		case 'scrap':
			if(!allow('pickup',.079))break
			if(wood)sound(choose('wood'),.133,1.36)
			else if(arg==='glass')sound(choose('glass'),.124,.93)
			else tap(.158,arg==='battery'?.66:1.078)
			break
		case 'crystal':sound(choose('glass'),.212,.85);sound('arc',.192,1.32,.036);break
		case 'infuse':sound('discharge',.385,.917);sound(choose('glass'),.154,1.251,.12);link(.243,.81,.387);break
		case 'assemble':case 'repair':sound('weld',.253);link(.191,.726,.206);break
		case 'fit':case 'upgrade':sound('clutch',.177,1.09);link(.214,.914,.091);break
		case 'full':if(allow(kind,.519)){link(.136,.654);link(.094,.66,.097)}break
		case 'refuel':if(allow(kind,.58))sound('fuel',.213);break
		case 'sputter':if(allow(kind,.425)){thud(.169,.674);thud(.099,.787,.088);link(.092,.8,.149)}break
		case 'switch':link(.139,1.27);tap(.12,.871,.064);break
		case 'radio':if(allow(kind,.6))sound('radio',.185);break
		case 'rescue':sound('radio',.167,1.16);link(.111,.83,.153);break
		case 'knock':thud(.283,1.14);sound(choose('dirt'),.132,.853,.055);break
		case 'pistol':if(allow('pistol',.045)){sound(choose('rivet',3),.255,1.42);sound('arc',.07,1.62)}break
		case 'turret':if(allow('turret',.07)){sound(choose('rivet',3),.21,1.14)}break
		case 'hatch':sound('clutch',.215,.84);link(.14,1.07,.055);break
		case 'teleport':sound('discharge',.42,.9);sound('arc',.26,1.32,.05);sound('fall',.18,1.3,.1);break
		case 'missile':
			// Staggered whooshes as each rocket leaves its shoulder pod.
			if(!allow('missile',.7))break
			sound('jet',.36,.8);sound('discharge',.22,.6,.03)
			for(let i=1;i<4;i++){sound('jet',.19,.9+i*.06,i*.1);sound('arc',.09,1.1+i*.05,i*.1)}
			break
		case 'explosion':
			if(!allow('explosion',.065))break
			sound('blast',.62,.86);sound('fall',.34,.72,.03);sound(choose('weight'),.3,.66,.02)
			break
		case 'ui':if(allow('ui',.045))tap(.093,1.642);break
	}
}
