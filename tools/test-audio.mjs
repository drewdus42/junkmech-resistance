// Run the shipped audio dispatcher against a recording Web Audio graph.
// Optionally write a short, dry audition mix with --listen (ffmpeg required).
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {build} from 'esbuild'
import {runInThisContext} from 'node:vm'
import bank from '../src/soundbank.json' with {type:'json'}
let context
const events=[],store=new Map()
const noop=()=>{}
const param=()=>({value:1,setTargetAtTime(value){this.value=value;if(value)this.audition=value}})
class AudioGraph{
	constructor(){this.currentTime=0;this.state='running';context=this}
	createDynamicsCompressor(){return {ratio:{},threshold:{},knee:{},attack:{},release:{},connect:noop}}
	createGain(){return {gain:param(),connect(output){this.output=output}}}
	createStereoPanner(){return {pan:{},connect:noop}}
	createBuffer(c,n,rate){
		assert.equal(rate,bank.rate)
		const data=new Float32Array(n)
		return {data,getChannelData:()=>data}
	}
	createBufferSource(){
		return {playbackRate:param(),connect(node){this.output=node},
			start(t){
				assert(this.buffer.data.some(x=>x!==0))
				assert(this.buffer.data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
				this.at=t
				events.push(this)
			},stop(t){this.until=t}}
	}
}
const mock2d=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,key)=>o[key]??noop})
Object.assign(globalThis,{AudioContext:AudioGraph,
	document:{createElement:()=>({getContext:()=>mock2d})},
	localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})
const b=await build({entryPoints:['src/audio.js'],bundle:true,write:false,format:'iife',globalName:'gameAudio'})
runInThisContext(b.outputFiles[0].text)
const {sfx,unlockAudio,toggleSound,backgroundAudio,updateAudio}=globalThis.gameAudio
const p={legs:0,walk:0,x:0,z:0,heading:0,fuel:100,onFoot:true}
unlockAudio()
const time=t=>context.currentTime=t
const play=(kind,arg,extra,config={})=>sfx(kind,arg,extra,config,p)
const here=(x,z)=>({source:{x,z}})
const step=(t,leg,left)=>{time(t);play('step',leg,false,{left})}
step(.1,-1,true);step(.45,-1,false)
for(let j=0;j<4;j++){time(.85+.27*j);play('wrench','car',j%2)}
time(1.97);play('salvage','car')
p.onFoot=false
const count=events.length
time(2.449);play('alienShot',1,false,here(38,0))
assert.equal(count,events.length,'offscreen shot')
for(let i=0;i<8;i++){
	time(2.51+i*.329)
	p.walk+=.09;updateAudio(p,true,1/60)
	step(context.currentTime,0,i%2)
	if(i===3){
		time(3.66);play('alert',3,false,here(-4,1))
		assert(events.at(-1).output.output.pan.value<0)
	}
}
time(4.99);play('boost')
for(let i=0;i<9;i++){
	time(5.47+i*.164)
	play('shoot',0,false,{armSide:0})
	if(i%4===0)play('shoot',1,false,{armSide:1})
	time(context.currentTime+.055);play('hit','enemy',false,here(1,4))
}
time(6.96);play('kill',2,false,here(2,-2))
time(7.63);play('shoot',2,false)
time(8.49);play('shoot',2,true)
time(9.34);updateAudio(p,false,.02)
assert(events.filter(v=>v.loop).every(v=>v.until<10),'engine stopped on pause')
if(process.argv.includes('--listen')){
	const pcm=new Float32Array(bank.rate*10)
	for(const v of events){
		const start=Math.floor(v.at*bank.rate)
		for(let i=start;i<pcm.length;i++){
			const j=Math.floor((i-start)*v.playbackRate.value)
			if(!v.loop&&j>=v.buffer.data.length||i/bank.rate>v.until)break
			pcm[i]+=.82*(v.output.gain.audition??v.output.gain.value)*v.buffer.data[j%v.buffer.data.length]
		}
	}
	const peak=pcm.reduce((x,y)=>Math.max(x,Math.abs(y)),0)
	console.log('Pre-compressor peak',peak,'RMS',Math.sqrt(pcm.reduce((s,v)=>s+v*v,0)/pcm.length))
	const run=spawnSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar',String(bank.rate),'-ac','1','-i','pipe:0','-c:a','pcm_s16le','listen.wav'],{input:Buffer.from(pcm.buffer)})
	assert.equal(run.status,0)
}
// Exercise loop reuse, release gates, every voice, mute persistence and backgrounding.
time(11);p.legs=2;p.walk+=.1;updateAudio(p,true,1/60)
assert.equal(events.filter(v=>v.loop&&!v.until).length,2)
const start=events.length
for(let i=0;i<10;i++){
	time(11+.075*i)
	play('shoot',3,false,{armSide:1})
	p.walk+=.1;updateAudio(p,true,1/60)
}
assert.equal(events.slice(start).filter(v=>v.loop).length,1)
time(12);updateAudio(p,true,1/60)
assert(events.slice(start).find(v=>v.loop).until)
toggleSound();assert.equal(store.get('junkmech.muted'),'1')
assert(events.filter(v=>v.loop).every(v=>v.until))
const muted=events.length
play('core');updateAudio(p,true,.02)
assert.equal(events.length,muted)
toggleSound();assert.equal(store.get('junkmech.muted'),'0')
p.legs=4;updateAudio(p,true,.02);backgroundAudio(true)
assert(events.filter(v=>v.loop).every(v=>v.until))
backgroundAudio(false)
for(const [i,k] of ['hurt','salvage','scrap','wrench','collapse','kill','alert','alienShot','shieldDeflect','shieldRestart','shieldBreak','punch','knock','rescue','refuel','sputter','fit','infuse','unload','switch','full','upgrade','repair','crystal','pillar','core','radio','wrecked','assemble','boost','shoot','step'].entries()){
	for(const extra of [true,false])for(const arg of [0,1,2,3]){
		context.currentTime+=3
		for(const v of events)v.onended?.()
		const n=events.length
		play(k,arg,extra)
		assert(events.length>n,'missing sound '+[k,arg,extra])
		updateAudio(p,false,.016)
	}
}
console.log('PASS  Game audio, directional cues, weapon modes, sustained sources, pause, mute and backgrounding')
