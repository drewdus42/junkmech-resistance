// Original game sound design. Run with node tools/soundbank.mjs.
// Render to short mono buffers offline so Android has no per-sample DSP work.
// The runtime arranges these layers with the simulation clock and spatializes them.
import {writeFileSync} from 'node:fs'
const rate=24000, tau=Math.PI*2, bank={rate,clips:{}}
let seed=70219
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const rand=(a,b)=>a+(b-a)*rnd(),white=()=>rnd()*2-1
const clamp=x=>Math.max(0,Math.min(x,1))
const frames=t=>Math.round(rate*t)
const lp=f=>1-Math.exp(-tau*f/rate)
const variants=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
let out
function layer(start,duration,fn){
	const first=frames(start),n=frames(duration)
	for(let i=0;i<n&&first+i<out.length;i++){
		const y=fn(i/rate,i/n,i)
		if(first+i>=0)out[first+i]+=y
	}
}
// Excite overlapping, damped material resonances with a finite impulse.
// Unlike pitched oscillators, the modes have independent lifetimes and phases.
function mode(start,hz,decay,gain,excite=.0013){
	const r=Math.exp(-1/(rate*decay)),c=2*r*Math.cos(tau*hz/rate)
	const a=2*Math.sin(tau*hz/rate)*gain/Math.sqrt(rate*excite)
	let x=0,y=0
	layer(start,decay*6+excite,t=>{
		const z=c*x-r*r*y+(t<excite?a*white():0)
		y=x;x=z
		return z
	})
}
function ring(at,f,decay,gain,material='iron'){
	const ratios=material==='wood'?[1,1.93,2.91,4.58,5.2]:material==='glass'?[1,1.41,2.77,3.92]:[1,1.47,2.54,3.87,5.08,7.13,9.69]
	ratios.forEach((m,i)=>{
		const hz=m*f*rand(.965,1.034)
		if(hz<9400)mode(at+rand(0,.0009),hz,decay*rand(.7,1.25)/(1+.21*i),gain/(1+.25*i))
	})
}
// Turbulence between two corners of the spectrum, with separate body and release.
function air(at,lo,hi,life,vol,rise=.0008,hold=0,rough=.2){
	const a=lp(lo),b=lp(hi)
	let low=0,high=0,lfo=0,lfo2=0
	layer(at,hold+life*6+rise,t=>{
		high+=b*(white()-high);low+=a*(high-low)
		lfo+=.022*(white()-lfo);lfo2+=.005*(white()-lfo2)
		const env=clamp(t/rise)*Math.exp(-Math.max(0,t-rise-hold)/life)
		return (high-low)*vol*env*Math.max(.08,1+rough*(lfo*6+lfo2*12))
	})
}
function grit(at,span,n,v,base=1550){
	variants(n,()=>{
		const x=rnd(),time=at+span*x*x
		air(time,base*.41,base*rand(.91,2.9),rand(.001,.007),v*rand(.17,1)*(1-x*.8),.00019)
	})
}
function slam(t,g=1,scale=1){
	air(t,46,310*scale,.036,g*3)
	air(t,180,970*scale,.019,g*1.18)
	air(t,1080,6800,.005,g*.48,.00013)
	mode(t,96*scale,.033,.22*g,.014)
}
function latch(t,g=1,scale=1){
	air(t,450,7700,.004,g*.67,.00015)
	air(t,140,1500,.013,g)
	ring(t,530*scale,.018,g*.19)
	ring(t+.002,1420*scale,.031,g*.053)
}
function arc(t,d,g){
	air(t,330,5000,.018,g*.54,.0003)
	variants(19,()=>{
		const x=rnd(),at=t+d*x*x
		air(at,600,rand(1700,8600),.0037,g*rand(.32,1.34)*(1-.69*x),.0001)
		mode(at,rand(970,3600),.0045,g*.09)
	})
	// A ragged mains arc, periodically extinguishing and restriking.
	let low=0
	layer(t,d*1.45,(s,u)=>{
		const v=white()*(.14+Math.abs(Math.sin(tau*(58*s+.11*Math.sin(72*s))))**6)
		low+=.49*(v-low)
		return low*g*1.18*(1-u)**2
	})
}
function space(amount){
	const dry=out.slice()
	for(const [d,g] of [[.023,.24],[.042,-.18],[.067,.149],[.093,.126],[.131,-.09],[.171,.084],[.236,.041],[.294,-.04]]){
		let v=0
		const a=lp(3900/(1+d*9))
		for(let i=frames(d*rand(.92,1.08)),j=0;i<out.length;i++,j++){
			v+=a*(dry[j]-v)
			out[i]+=v*g*amount
		}
	}
	// Diffuse returns from distant facades. Incommensurate paths lose treble
	// on each bounce. Bake them into the mono tail to avoid a live convolver.
	const offsets=[773,1031,1291,1493,1831,2143,2609,3001]
	for(const d of offsets){
		let v=0
		const line=new Float32Array(d)
		const feed=Math.exp(-d/(rate*.195)),a=lp(2400-d*.49)
		for(let i=0;i<dry.length;i++){
			const j=i%d
			v+=a*(line[j]-v)
			line[j]=dry[i]+feed*v
			out[i]+=v*.093*amount
		}
	}
}
function render(name,seconds,build,{loop=false,echo=0,drive=1.7}={}){
	const size=frames(seconds),over=loop?frames(.22):0
	out=new Float32Array(size+over)
	build()
	if(echo)space(echo)
	let dc=0,peak=0
	for(let i=0;i<out.length;i++){
		dc+=.008*(out[i]-dc)
		out[i]-=dc
		if(i<over){
			const a=i/over*Math.PI*.5
			out[i]=out[i]*Math.sin(a)+out[size+i]*Math.cos(a)
		}
		if(i<size)peak=Math.max(peak,Math.abs(out[i]))
	}
	if(!Number.isFinite(peak)||peak<1e-7)throw Error('Invalid '+name)
	// Log companding preserves quiet decays without a decoder dependency.
	const bytes=Buffer.alloc(size)
	for(let i=0;i<size;i++){
		const fade=loop?1:clamp(i/5)*clamp((size-1-i)/Math.min(size*.22,890))
		const v=fade*Math.tanh(drive*out[i]/peak)/Math.tanh(drive)
		bytes[i]=128+Math.round(Math.sign(v)*127*Math.log1p(255*Math.abs(v))/Math.log(256))
	}
	bank.clips[name]=bytes.toString('base64')
}

// Mechanical receiver, magazine and action. Tails overlap the following shot.
variants(3,i=>{
	render('rivet'+i,.318,()=>{
		latch(0,.57,1.05);air(.001,150,4100,.012,1.55,.00016)
		air(.002,72,680,.026,2.62);mode(.001,148,.021,.21,.007)
		air(.01,960,6300,.026,.38);ring(.004,810,.035,.091)
		latch(.056,.38,.73);latch(.076,.22,.94)
	},{echo:.56,drive:2.42})
	render('pipes'+i,.987,()=>{
		for(const t of [0,.013]){
			air(t,67,7200,.012,1.18,.0001)
			air(t,52,1060,.057,2.23)
			air(t,34,242,.093,3.26,.002)
		}
		air(.044,220,2200,.097,.574,.018)
		ring(.014,318,.067,.13);latch(.168,.48,.6)
		air(.29,450,4000,.035,.39,.003);latch(.36,.79,.65)
	},{echo:1.52,drive:2.75})
	render('slug'+i,1.01,()=>{
		air(0,820,9700,.005,1.8,.00013);air(.002,130,3100,.023,1.9)
		air(.004,35,215,.115,5.42);air(.026,95,840,.108,1.64,.006)
		mode(.004,83,.054,.232,.023)
		air(.079,370,2800,.07,.65,.012)
		air(.228,660,5300,.034,.319,.012)
		latch(.25,.65,.63);latch(.308,.39,.83);latch(.443,.83,.74)
	},{echo:1.75,drive:2.91})
	for(const id of [0,1,2]){
		const d=[.116,.271,.446][id]
		render('arc'+id+'-'+i,.238+d*1.3,()=>{
			arc(0,d,1.2)
			if(id===1)for(const at of [.024,.049])arc(at,d*.56,.84)
			if(id===2){air(0,810,8900,.009,2);arc(.038,.093,1.05)}
			air(.006,56,470,d*.26,3.31)
			air(.009,221,1170,d*.47,1.45,.007)
			// Capacitor discharge through a resonant cavity with a ragged buzz.
			let charge=0
			layer(.008,d*1.3,(s,u)=>{
				charge+=.093*(white()-charge)
				const f=[315,192,132][id]
				const a=tau*f*(s+.0031*Math.sin(87*s)+charge*.00029)
				return (.27*Math.sin(a)+.19*Math.sin(a*2.036)+.13*Math.sin(a*4.51))*
					Math.exp(-u*3.45)*(.77+2.3*charge)
			})
			ring(.003,[484,317,223][id],d*.34,.133)
			latch(d*.69,.43,.79)
		},{echo:.88,drive:2.8})
	}
})
// Continuously burning fuel and plasma have no per-pellet ignition.
for(const ion of [0,1])render('torch'+ion,1.91,()=>{
	air(0,40,341,.1,3.2,.001,2.4,.55)
	air(0,100,1100,.1,1.25,.001,2.4,.32)
	air(0,1000,5750,.1,.347,.001,2.4,.56)
	for(let j=0;j<15;j++){
		if(ion)arc(j*.15,.18,.51)
		else grit(j*.15,.14,9,.45)
	}
},{loop:true,drive:2.53})
render('blast',1.41,()=>{
	air(0,27,310,.226,6);air(0,61,3000,.091,1.88)
	air(.031,51,661,.26,1.75,.025);grit(.055,.65,73,1.349,760)
	variants(11,()=>slam(rand(.113,.79),rand(.16,.49),rand(.52,1.8)))
},{echo:1.03,drive:2.65})

// Short components shared by many interactions. Select the combination in play,
// where surface, cargo, limb load and the timing of contact are known.
variants(4,i=>{
	render('weight'+i,.334,()=>{
		slam(0,1,rand(.69,.94))
		air(.014,35,172,.064,3.22);slam(.029,.27,.82)
		mode(.018,115,.044,.27,.015)
		mode(.009,rand(112,157),.033,.161,.014)
	},{echo:.46,drive:2.23})
	render('link'+i,.196,()=>{
		ring(0,rand(219,277),.026,.35)
		latch(.004,.74,.74)
		latch(rand(.021,.041),.38,1.03)
		air(.018,110,770,.028,.74)
	},{drive:1.55})
	render('dirt'+i,.24,()=>{
		grit(0,.127,31,.69,999)
		air(0,130,1124,.036,1.72,.002,.009,.75)
		air(.024,711,4610,.041,.52,.013,.012,.48)
	},{drive:2.26})
	render('boot'+i,.236,()=>{
		air(.001,54,332,.031,3.12,.006)
		air(.047,82,463,.027,1.385)
		air(.022,451,2900,.037,.209,.013,.021,.78)
		grit(.023,.14,19,.265,1110)
	},{drive:2.2})
	render('tap'+i,.193,()=>{
		const pitch=rand(.89,1.36)
		latch(0,.63,pitch)
		ring(.003,918*pitch,.038,.127)
		latch(rand(.018,.042),.377,pitch*.81)
	})
	render('chip'+i,.231,()=>{
		air(0,114,1702,.021,1.633,.0003);grit(0,.117,29,.82,1700)
		ring(.009,149,.017,.3,'wood');air(.009,92,410,.039,1.4)
	})
	render('wood'+i,.316,()=>{
		air(0,161,1730,.012,1.2)
		ring(0,228,.015,.26,'wood')
		for(let j=0;j<9;j++){
			const t=rand(.006,.118)
			air(t,180,rand(1700,4900),.006,.54)
			ring(t,rand(212,848),.006,.151,'wood')
		}
		grit(.011,.238,35,.294)
	})
	render('glass'+i,.384,()=>{
		air(0,1220,6700,.013,.42)
		variants(9,()=>ring(.187*rnd()**2,rand(1630,4550),rand(.009,.048),rand(.032,.133),'glass'))
		grit(.017,.251,23,.191,1950)
	})
	render('tear'+i,.412,()=>{
		air(0,290,2210,.056,.41,.026,.074,.96)
		variants(19,()=>{
			const t=rand(0,.131)
			ring(t,rand(233,701),.013,.106)
			air(t,547,2931,.004,.268)
		})
		latch(.139,.679,.561);ring(.141,214,.035,.161)
	})
	render('tool'+i,.29,()=>{
		const span=rand(.091,.188)
		air(0,372,2100,.025,.18,.012,span*.8)
		for(let j=0;j<=6+i;j++){
			const t=span*(j/(6+i))**1.32
			air(t,810,5800,.002,.43,.0002)
			mode(t,rand(1360,1490),.005,.166)
			mode(t,rand(412,469),.009,.091)
		}
		latch(span+.008,.42,.964)
	},{echo:.29})
})
// Loop crossfades occur before encoding. Firing order drifts slightly under load.
render('diesel',2.467,()=>{
	for(let i=0,t=0;t<2.74;i++,t+=rand(.0219,.0228)){
		const g=[1,.63,.86,.54][i%4]*rand(.88,1.12)
		layer(t,.052,s=>g*(Math.sin(587*s)+.37*Math.sin(1350*s)+.21*Math.sin(2124*s))*Math.exp(-s*132))
		air(t,34,320,.012,1.16*g,.0006)
		mode(t,rand(78,91),.014,.101*g,.002)
		air(t+.003,105,772,.009,.43*g)
		air(t+.012,791,2830,.004,.092*g)
	}
	air(0,56,496,.2,.92,.001,3)
},{loop:true,drive:2.61})
render('belt',1.954,()=>{
	air(0,81,629,.2,1.67,.001,2.5,.7)
	for(let t=0;t<2.24;t+=rand(.043,.057)){
		const g=rand(.32,.94)
		latch(t,g,.57);ring(t+.002,rand(315,387),.031,g*.19)
		grit(t,.05,8,.34,1100)
	}
},{loop:true,drive:2})
render('fan',2.1,()=>{
	let phase=0,v=0
	layer(0,2.4,t=>{
		phase+=tau*(45+Math.sin(t*5)*2)/rate
		v+=.16*(white()-v)
		return v*(.56+.24*Math.sin(phase)+.11*Math.sin(phase*3))+.049*Math.sin(phase*2)
	})
	air(0,96,2900,.1,.127,.01,2.5,.49)
},{loop:true})
render('clutch',.382,()=>{
	air(0,80,740,.04,.92,.013,.069,.64)
	air(.013,750,5200,.063,.323,.023,.033)
	ring(.074,434,.022,.058)
	latch(.127,.51,.668)
})
render('jet',.597,()=>{
	air(0,61,813,.061,3.1,.017,.133,.48)
	air(.019,961,6950,.083,.661,.033,.079)
	air(.101,38,295,.094,3,.021,.052)
	grit(.12,.175,31,.376)
},{echo:.48,drive:2.32})
render('arc',.303,()=>{arc(0,.159,1);air(.018,140,760,.042,1.28)})
render('weld',.414,()=>{for(const t of [0,.079,.104,.19])arc(t,.107,rand(.56,1));grit(.109,.234,21,.438)})
render('discharge',.792,()=>{
	arc(0,.224,.83);arc(.14,.26,.38)
	air(.013,67,391,.117,3.23,.037,.082)
	air(.041,322,1984,.126,.46,.064)
	ring(.057,474,.077,.084,'glass')
},{echo:.84})
render('fall',1.015,()=>{
	for(let j=0;j<43;j++){
		const t=.58*rnd()**1.45
		slam(t,(1-t)*rand(.13,.67),rand(.5,2.21))
	}
	grit(.134,.73,108,1.071)
	air(.017,61,612,.209,2.18)
},{echo:.82})
render('fuel',.764,()=>{
	air(0,260,1940,.049,.277,.019,.43,.55)
	for(let j=0;j<43;j++){
		const t=rand(0,.485)
		mode(t,rand(122,618),.011,rand(.09,.296),.003)
		air(t,180,1240,.013,.482)
	}
	latch(.533,.58,.757)
})
render('radio',.398,()=>{
	air(0,900,3110,.019,.65,.003,.012)
	air(.045,760,2120,.049,.28,.01,.152,.99)
	air(.23,1100,3880,.019,.56)
	latch(.238,.217,1.55)
})

// Aperiodic larynx driven through three moving vocal-tract resonances.
// Glottal pulses split and break into air as each creature loses pressure.
const throats=[
	[64,520,1570,3190,.789,1.17],
	[204,939,2124,3962,.588,1.43],
	[41,221,784,1240,1.053,.78],
	[91,462,1334,2632,.529,1.25]
]
throats.forEach(([hz,a,b,c,dur,ratio],k)=>variants(3,j=>{
	const life=dur*rand(.89,1.07)*(j===2?.78:1)
	render('voice'+k+j,life+.176,()=>{
		const tract=[a,b,c].map((freq,n)=>{
			let v=0,w=0
			const r=Math.exp(-Math.PI*[85,144,210][n]/rate)
			return (signal,mouth)=>{
				const angle=tau*freq*mouth/rate
				const y=signal*(1-r)*Math.sin(angle)+2*r*Math.cos(angle)*v-r*r*w
				w=v;v=y
				return y*[1,.71,.36][n]
			}
		})
		let cycle=.993,pressure=0,flutter=0,roughness=0,sub=1,glottis=0
		layer(0,life,(t,u)=>{
			flutter+=.018*(white()-flutter)
			roughness+=.002*(white()-roughness)
			const jaw=Math.exp(-u*4)
			const stress=.82+.22*Math.sin(t*(67+k*13))+roughness*2.08
			const mouth=.85+jaw*.254+flutter*.166+Math.sin(t*23)*.049
			cycle+=hz/rate*(.84+jaw*.57+flutter*.62-u*(j===2?.45:.15))*stress
			if(cycle>=1){
				cycle-=1
				sub=sub>.85?rand(.24,.789):rand(.86,1.11)
				pressure=rand(.62,1.38)*sub
			}
			glottis+=.393*(white()-glottis)
			const signal=pressure*(Math.exp(-cycle*14)-.23*Math.exp(-cycle*3))+
				(.33+1.31*Math.exp(-cycle*6))*(glottis+.35*white())
			const value=tract[0](signal,mouth)+tract[1](signal,mouth)+tract[2](signal,mouth)
			return Math.tanh(value*19)*stress*clamp(t/.014)*clamp((1-u)*2.43)*(.603+.397*jaw)
		})
		air(0,290,3250,.071,.28,.033,life*.44,.83)
		for(let i=0;i<6;i++)ring(rand(.017,.19),317*ratio,.019,.072)
		if(k===0||k===1)arc(.064,.297,.35)
		if(k===2)air(.06,55,316,.148,1.93)
		for(let t=.03;t<life*.83;t+=rand(.016,.038)*(1+t)){
			air(t,218,2350,.009,.658*(1-t/life),.001,.002)
			mode(t,rand(104,211)*ratio,.011,.217,.003)
		}
		if(k===0||k===3){
			// The hovering unit chatters through its grille; the hound snaps twice.
			for(let i=0;i<out.length;i++){
				const t=i/rate
				out[i]*=k===0?.12+.88*Math.max(0,Math.cos(t*48+t*t*29))**.65:
					.09+.91*(Math.exp(-t*19)+Math.exp(-Math.abs(t-life*.47)*25))
			}
			if(k===3)latch(life*.45,.419,.552)
		}
	},{echo:.5,drive:1.47})
}))
writeFileSync(new URL('../src/soundbank.json',import.meta.url),JSON.stringify(bank))
console.log('Rendered',Object.keys(bank.clips).length,'game sounds at',rate,'Hz')
