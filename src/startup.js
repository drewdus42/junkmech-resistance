// Both imports are bundled in index.html. Paint the splash before starting
// Three.js, then let the browser present each world-generation milestone.
const splash=document.getElementById('load')
const stage=document.getElementById('loadStage')
const bar=document.getElementById('loadBar')
const percent=document.getElementById('loadPercent')
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve))

function progress(value,label){
	stage.textContent=label
	percent.textContent=value+'%'
	bar.setAttribute('aria-valuenow',String(value))
	bar.style.setProperty('--loaded',value+'%')
}

async function start(){
	await nextPaint()
	await nextPaint()
	const {prepareWorld}=await import('./view.js')
	for(const [value,label] of prepareWorld()){
		progress(value,label)
		await nextPaint()
	}
	progress(94,'Preparing first frame')
	await nextPaint()
	await import('./game.js')
	progress(100,'Ready')
	window.ready=true
	splash.classList.add('complete')
	splash.addEventListener('animationend',()=>splash.remove(),{once:true})
}
start().catch(error=>{
	console.error('Game startup failed',error)
	splash.classList.add('failed')
	stage.textContent=/webgl/i.test(error.message)?'Enable WebGL 2 and hardware acceleration to play.':'Unable to start. Reload the game to try again.'
})
