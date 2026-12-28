// Persisted custom HUD control positions (x,y are fractions of the viewport, element centre).
const KEY='junkmech.layout.v1'

export function loadLayout(){
	try{
		const data=JSON.parse(localStorage.getItem(KEY)||'{}')
		if(data&&typeof data==='object')return data
	}catch{}
	return {}
}
export function saveLayout(layout){
	try{localStorage.setItem(KEY,JSON.stringify(layout))}catch{}
}
export function clearLayout(){
	try{localStorage.removeItem(KEY)}catch{}
}
export function setLayoutPos(id,x,y){
	const layout=loadLayout()
	layout[id]={x:Math.min(1,Math.max(0,x)),y:Math.min(1,Math.max(0,y))}
	saveLayout(layout)
}
export function isMoved(id){
	return !!loadLayout()[id]
}
export function placeControl(el,x,y){
	const left=(x*100).toFixed(3)+'%',top=(y*100).toFixed(3)+'%'
	el.style.position='fixed'
	if(el.dataset.layout==='minimap'){
		// The clock needs another 20px below the circle. CSS recalculates
		// the bounds after rotation without rewriting the user's saved centre.
		const half='var(--map-half)'
		el.style.left=`clamp(calc(var(--safe-l) + ${half}),${left},calc(100% - var(--safe-r) - ${half}))`
		el.style.top=`clamp(calc(var(--safe-t) + ${half} + 10px),${top},calc(100% - var(--safe-b) - ${half} - 10px))`
	}else{
		el.style.left=left
		el.style.top=top
	}
	el.style.right='auto'
	el.style.bottom='auto'
	el.style.transform='translate(-50%,-50%)'
	el.style.margin='0'
}
export function applyLayout(root=document){
	if(typeof root?.querySelectorAll!=='function')return
	const layout=loadLayout()
	root.querySelectorAll('[data-layout]').forEach(el=>{
		const pos=layout[el.dataset.layout]
		if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){
			placeControl(el,pos.x,pos.y)
		}else{
			for(const k of ['position','left','top','right','bottom','transform','margin'])el.style.removeProperty(k)
		}
	})
}
