import {Peer} from 'peerjs'

const PIN_PREFIX='junkmech-pin-'
const PEER_COLORS=[0x63fff0,0x7aff7a,0xff9b54,0xff82e6]
const PeerClass=()=>globalThis.MockPeer||Peer
// Dynamic Cloudflare Realtime TURN/TURNS credentials fetched via our Worker (1 TB/month free, UDP/TCP/TLS on 80/443/3478/5349).
// Cached in memory for 1 hour; falls back to public STUN if the Worker is unreachable.
const TURN_WORKER_URL='https://junkmech.mute-recipe-079d.workers.dev/'
const STUN_FALLBACK=[
	{urls:['stun:stun.cloudflare.com:3478','stun:stun.cloudflare.com:443']},
	{urls:'stun:stun.l.google.com:19302'},
]
let cachedIce=null,cachedIceAt=0
async function loadIceServers(){
	if(globalThis.MockPeer||typeof fetch!=='function')return STUN_FALLBACK
	if(cachedIce&&Date.now()-cachedIceAt<3600_000)return cachedIce
	try{
		const ctrl=typeof AbortController==='function'?new AbortController():null
		const timer=ctrl?setTimeout(()=>ctrl.abort(),4000):null
		const res=await fetch(TURN_WORKER_URL,{signal:ctrl?.signal})
		if(timer)clearTimeout(timer)
		if(res.ok){
			const data=await res.json()
			if(Array.isArray(data?.iceServers)&&data.iceServers.length){
				cachedIce=[...data.iceServers,{urls:'stun:stun.l.google.com:19302'}]
				cachedIceAt=Date.now()
				return cachedIce
			}
		}
	}catch{}
	return STUN_FALLBACK
}
const peerOptions=(iceServers=STUN_FALLBACK)=>({config:{iceServers,iceCandidatePoolSize:2,sdpSemantics:'unified-plan'}})
const JOIN_ATTEMPT_MS=18000, JOIN_ATTEMPTS=3

function randomPin(){
	return String(1000+Math.floor(Math.random()*9000))
}

function makeSessionId(){
	return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)
}

export function createCoop(game,{onUpdate=()=>{},onNotify=()=>{},onJoined=()=>{}}={}){
	let peer=null,hostConn=null,joinTimer=null,joinRetryTimer=null
	let joinAttempt=0,sessionGen=0
	const guests=new Map() // peerId -> {conn, callsign, color}
	let nextGuestNum=1
	let sendAccum=0,worldAccum=0,worldIdleAccum=0

	const state={
		role:'none',       // 'none' | 'host' | 'guest'
		status:'idle',     // 'idle' | 'connecting' | 'hosting' | 'connected' | 'error'
		pin:'',
		joinInput:'',
		error:'',
		sessionId:'',
		myId:'host',
		myCallsign:'Player 1',
		myColor:0xffcc48,
		peerCount:0,
		joinAttempt:0,
	}

	function clearJoinTimer(){
		if(joinTimer){clearTimeout(joinTimer);joinTimer=null}
		if(joinRetryTimer){clearTimeout(joinRetryTimer);joinRetryTimer=null}
	}

	function cleanupPeer(){
		sessionGen++
		clearJoinTimer()
		for(const g of guests.values()){
			try{g.conn.close()}catch{}
		}
		guests.clear()
		if(hostConn){
			try{hostConn.close()}catch{}
			hostConn=null
		}
		if(peer){
			try{peer.destroy()}catch{}
			peer=null
		}
		game.peers.clear()
		if(game.waypoints){
			for(const k of [...game.waypoints.keys()])if(k!=='self')game.waypoints.delete(k)
		}
		state.peerCount=0
		// Leave co-op → the local mech returns to its stock chassis paint (see view.js render).
		game.coopTint=null
	}

	function disconnect(silent=false){
		const wasActive=state.role!=='none'
		cleanupPeer()
		state.role='none'
		state.status='idle'
		state.pin=''
		state.error=''
		state.myId='host'
		game.setCoopRole('none',null)
		if(wasActive&&!silent)onNotify('Co-op disconnected')
		onUpdate()
	}

	function sendToAllGuests(packet,exceptId=null){
		for(const [id,g] of guests.entries()){
			if(id===exceptId)continue
			if(g.conn?.open){
				try{g.conn.send(packet)}catch{}
			}
		}
	}

	function sendNetEvent(type,payload){
		if(state.role==='host'){
			if(!guests.size)return
			const extra=type==='flow'||type==='waypoint'?{peerId:'host',color:state.myColor,label:state.myCallsign}:{}
			sendToAllGuests({t:type,...extra,...payload})
		}else if(state.role==='guest'){
			if(hostConn?.open){
				try{hostConn.send({t:type,...payload})}catch{}
			}
		}
	}

	game.setNetSender(sendNetEvent)

	function attachGuestConnection(conn){
		const idx=nextGuestNum++
		const peerId='p'+idx
		const color=PEER_COLORS[(idx-1)%PEER_COLORS.length]
		const callsign='Player '+(idx+1)
		let welcomed=false

		const finishWelcome=()=>{
			if(welcomed)return
			welcomed=true
			guests.set(peerId,{conn,callsign,color})
			state.peerCount=guests.size
			state.status='connected'
			game.resetNetDelta?.()
			try{
				conn.send({
					t:'welcome',
					peerId,
					callsign,
					color,
					sessionId:state.sessionId,
					snapshot:game.exportSharedSnapshot(),
					hostMech:game.exportLocalMech('Player 1',0xffcc48,'host',false),
					otherPeers:[...game.peers.values()],
					waypoints:game.exportWaypoints?.()||[],
				})
			}catch{}
			onNotify(`${callsign} joined Co-op! (PIN ${state.pin})`)
			onUpdate()
		}

		conn.on('open',finishWelcome)
		if(conn.open)finishWelcome()

		conn.on('data',msg=>{
			if(!msg||typeof msg!=='object')return
			if(!welcomed)finishWelcome()
			if(msg.t==='mech'&&msg.m){
				const m={...msg.m,id:peerId,callsign,color}
				game.upsertRemotePeer(peerId,m)
				sendToAllGuests({t:'peerMech',peerId,m},peerId)
			}else if(msg.t==='pShot'&&Array.isArray(msg.shots)){
				game.spawnVisualShots(msg.shots)
				sendToAllGuests({t:'pShot',shots:msg.shots},peerId)
			}else if(msg.t==='missile'&&Array.isArray(msg.list)){
				game.spawnRemoteMissiles(msg.list)
				sendToAllGuests({t:'missile',list:msg.list},peerId)
			}else if(msg.t==='hit'){
				game.applyRemoteHit(msg)
			}else if(msg.t==='scavDone'){
				if(game.applyRemoteScavenge(msg.idx)==='vein')conn.send({t:'vein',idx:msg.idx})
				sendToAllGuests({t:'prop',idx:msg.idx,dead:true,hp:0},peerId)
			}else if(msg.t==='lootTake'){
				game.applyRemoteLootTake(msg.lid)
				sendToAllGuests({t:'lootRem',lid:msg.lid},peerId)
			}else if(msg.t==='rescue'){
				game.coopTryRescue(msg.key,peerId)
			}else if(msg.t==='flow'){
				game.spawnRemoteFlow?.(peerId,msg)
				sendToAllGuests({t:'flow',peerId,kind:msg.kind,from:msg.from,items:msg.items},peerId)
			}else if(msg.t==='waypoint'){
				const wp={...msg,color,label:'MARKER'}
				game.setRemoteWaypoint?.(peerId,wp)
				sendToAllGuests({t:'waypoint',peerId,...wp},peerId)
			}else if(msg.t==='peerSfx'){
				game.playRemoteSfx?.(msg)
				sendToAllGuests({t:'peerSfx',kind:msg.kind,arg:msg.arg,extra:msg.extra,x:msg.x,z:msg.z},peerId)
			}else if(msg.t==='buildPlace'){
				game.applyRemoteBuild?.(msg)
			}else if(msg.t==='buildRemove'){
				game.applyRemoteRemove?.(msg)
			}else if(msg.t==='buildRepair'){
				game.applyRemoteRepair?.(msg)
			}
		})

		const dropGuest=()=>{
			if(!guests.has(peerId)&&!game.peers.has(peerId))return
			guests.delete(peerId)
			game.peers.delete(peerId)
			game.waypoints?.delete(peerId)
			state.peerCount=guests.size
			if(state.role==='host')state.status=guests.size>0?'connected':'hosting'
			sendToAllGuests({t:'peerLeft',peerId})
			onNotify(`${callsign} left Co-op`)
			onUpdate()
		}
		conn.on('close',dropGuest)
		conn.on('error',dropGuest)
	}

	function host(requestedPin='',attempt=0){
		cleanupPeer()
		const pin=/^\d{4}$/.test(String(requestedPin))?String(requestedPin):randomPin()
		state.role='host'
		state.status='connecting'
		state.pin=pin
		state.error=''
		state.myId='host'
		state.myCallsign='Player 1'
		state.myColor=0xffcc48
		// The host's own mech is tinted with the same host colour every guest sees for it.
		game.coopTint=state.myColor
		if(!state.sessionId)state.sessionId=makeSessionId()
		game.prepareHostSession()
		game.setCoopRole('host','host')
		onUpdate()

		const gen=sessionGen
		const bootHost=iceServers=>{
			if(gen!==sessionGen||state.role!=='host')return
			let instance
			try{
				const Cls=PeerClass()
				instance=new Cls(PIN_PREFIX+pin,peerOptions(iceServers))
			}catch(err){
				state.status='error'
				state.error='WebRTC unavailable: '+(err?.message||'check connection')
				onUpdate()
				return
			}
			peer=instance

			// If the signaling socket drops, try to re-register the same room id so guests can still join.
			instance.on('disconnected',()=>{if(peer===instance){try{instance.reconnect()}catch{}}})

			instance.on('open',()=>{
				if(peer!==instance)return
				state.status=guests.size>0?'connected':'hosting'
				state.error=''
				onNotify(`Hosting Co-op · 4-PIN Code: ${pin}`)
				onUpdate()
			})

			instance.on('connection',conn=>{
				if(peer!==instance)return
				attachGuestConnection(conn)
			})

			instance.on('error',err=>{
				if(peer!==instance)return
				if(err?.type==='unavailable-id'&&attempt<6&&!requestedPin){
					host('',attempt+1)
					return
				}
				state.status='error'
				state.error=err?.type==='unavailable-id'
					?'PIN '+pin+' is already in use · Try hosting again'
					:'PeerJS error: '+(err?.type||err?.message||'network unavailable')
				onUpdate()
			})
		}
		if(globalThis.MockPeer)bootHost(STUN_FALLBACK)
		else loadIceServers().then(bootHost)
	}

	function join(pinInput=state.joinInput){
		const pin=String(pinInput||'').replace(/\D/g,'').slice(0,4)
		if(pin.length!==4){
			state.error='Enter a 4-digit PIN code'
			onUpdate()
			return false
		}
		cleanupPeer()
		state.joinInput=pin
		state.pin=pin
		state.role='guest'
		state.status='connecting'
		state.error=''
		state.joinAttempt=0
		joinAttempt=0
		onUpdate()
		startJoinAttempt(pin)
		return true
	}

	function failJoin(pin,attempt,msg){
		clearJoinTimer()
		const instance=peer
		try{instance?.destroy()}catch{}
		if(attempt<JOIN_ATTEMPTS){
			// Retry with a fresh Peer: covers a host whose room is still registering, a dropped signaling socket
			// or a WebRTC handshake that stalled on the first try.
			joinRetryTimer=setTimeout(()=>{
				if(state.role!=='guest'||state.status!=='connecting')return
				startJoinAttempt(pin)
			},900)
			onUpdate()
			return
		}
		cleanupPeer()
		state.role='none'
		state.status='error'
		state.error=msg
		game.setCoopRole('none',null)
		onUpdate()
	}

	function startJoinAttempt(pin){
		clearJoinTimer()
		const attempt=++joinAttempt
		state.joinAttempt=attempt
		const gen=sessionGen
		const bootGuest=iceServers=>{
			if(gen!==sessionGen||state.role!=='guest'||state.status!=='connecting')return
			let instance
			try{
				const Cls=PeerClass()
				instance=new Cls(undefined,peerOptions(iceServers))
			}catch(err){
				state.status='error'
				state.error='WebRTC unavailable: '+(err?.message||'check connection')
				state.role='none'
				onUpdate()
				return
			}
			peer=instance

			joinTimer=setTimeout(()=>{
				if(peer!==instance||state.status!=='connecting')return
				failJoin(pin,attempt,`Could not connect to PIN ${pin} · Check code with host — both players must be online, the host must stay on the Co-op screen, and some networks need a different Wi-Fi/hotspot`)
			},JOIN_ATTEMPT_MS)

			instance.on('disconnected',()=>{if(peer===instance){try{instance.reconnect()}catch{}}})

			instance.on('open',()=>{
				if(peer!==instance||state.status!=='connecting')return
				const conn=instance.connect(PIN_PREFIX+pin,{reliable:true})
				hostConn=conn

				conn.on('data',msg=>{
					if(!msg||typeof msg!=='object')return
					if(msg.t==='welcome'){
						clearJoinTimer()
						state.myId=msg.peerId||'p1'
						state.myCallsign=msg.callsign||'PARTNER'
						state.myColor=msg.color||0x63fff0
						state.sessionId=msg.sessionId||pin
						state.status='connected'
						state.error=''
						game.setCoopRole('guest',state.myId)
						// The guest's own mech uses the exact colour the host assigned (and that every peer sees for them).
						game.coopTint=state.myColor
						game.startGuestSession(state.sessionId,msg.snapshot)
						if(msg.hostMech)game.upsertRemotePeer('host',msg.hostMech)
						if(Array.isArray(msg.otherPeers)){
							for(const op of msg.otherPeers)if(op?.id&&op.id!==state.myId)game.upsertRemotePeer(op.id,op)
						}
						if(Array.isArray(msg.waypoints)){
							for(const wp of msg.waypoints)if(wp?.peerId&&wp.peerId!==state.myId)game.setRemoteWaypoint?.(wp.peerId,wp)
						}
						state.peerCount=game.peers.size
						game.resetNetDelta?.()
						try{
							conn.send({t:'mech',m:game.exportLocalMech(state.myCallsign,state.myColor,state.myId,false)})
						}catch{}
						onNotify(`Connected to PIN ${pin}! Base mech ready.`)
						onUpdate()
						onJoined()
					}else if(msg.t==='world'){
						game.applyWorldPacket(msg,state.myId)
						state.peerCount=game.peers.size
					}else if(msg.t==='peerMech'&&msg.peerId!==state.myId&&msg.m){
						game.upsertRemotePeer(msg.peerId,msg.m)
						state.peerCount=game.peers.size
					}else if(msg.t==='peerLeft'){
						game.peers.delete(msg.peerId)
						game.waypoints?.delete(msg.peerId)
						state.peerCount=game.peers.size
						onUpdate()
					}else if(msg.t==='vein'){
						game.awardVein(msg.idx)
					}else if(msg.t==='prop'){
						game.applyPropPacket(msg)
					}else if(msg.t==='pShot'&&Array.isArray(msg.shots)){
						game.spawnVisualShots(msg.shots)
					}else if(msg.t==='missile'&&Array.isArray(msg.list)){
						game.spawnRemoteMissiles(msg.list)
					}else if(msg.t==='eShot'&&msg.shot){
						game.spawnEnemyShotFromHost(msg.shot)
					}else if(msg.t==='meleeHurt'&&msg.peerId===state.myId){
						game.applyHostMeleeHurt(msg.dmg)
					}else if(msg.t==='lootAdd'&&Array.isArray(msg.items)){
						game.applyLootAdd(msg.items)
					}else if(msg.t==='lootRem'){
						game.applyRemoteLootTake(msg.lid)
					}else if(msg.t==='dialog'&&msg.dialog){
						game.emitSharedDialog(msg.dialog)
					}else if(msg.t==='notice'&&msg.title){
						game.emitSharedNotice(msg.title)
					}else if(msg.t==='flow'){
						game.spawnRemoteFlow?.(msg.peerId||'host',msg)
					}else if(msg.t==='waypoint'){
						game.setRemoteWaypoint?.(msg.peerId||'host',msg)
					}else if(msg.t==='peerSfx'){
						game.playRemoteSfx?.(msg)
					}
				})

				const lostHost=()=>{
					if(hostConn!==conn)return
					if(state.status==='connected'){
						clearJoinTimer()
						cleanupPeer()
						state.role='none'
						state.status='idle'
						game.setCoopRole('none',null)
						onNotify('Host disconnected from Co-op')
						onUpdate()
						return
					}
					// Still connecting: the data channel failed — clean it up and retry until attempts run out.
					if(peer!==instance)return
					try{conn.close()}catch{}
					failJoin(pin,attempt,`Could not connect to PIN ${pin} · The host was found but the direct link failed (try a different Wi-Fi/hotspot or retry)`)
				}
				conn.on('close',lostHost)
				conn.on('error',err=>{
					if(err?.type==='peer-unavailable')failJoin(pin,attempt,`No host found at PIN ${pin} · Make sure the host is still hosting on the Co-op screen`)
					else lostHost()
				})
			})

			instance.on('error',err=>{
				if(peer!==instance||state.status!=='connecting')return
				const type=err?.type||''
				if(type==='peer-unavailable'){
					failJoin(pin,attempt,`No host found at PIN ${pin} · Make sure the host is still hosting on the Co-op screen`)
				}else{
					failJoin(pin,attempt,'Connection failed: '+(type||err?.message||'network error'))
				}
			})
		}
		if(globalThis.MockPeer)bootGuest(STUN_FALLBACK)
		else loadIceServers().then(bootGuest)
	}

	function inputDigit(d){
		if(state.joinInput.length<4&&/^\d$/.test(String(d))){
			state.joinInput+=String(d)
			state.error=''
			onUpdate()
		}
	}

	function backspaceDigit(){
		if(state.joinInput.length>0){
			state.joinInput=state.joinInput.slice(0,-1)
			state.error=''
			onUpdate()
		}
	}

	function clearDigits(){
		state.joinInput=''
		state.error=''
		onUpdate()
	}

	function setPinInput(str){
		state.joinInput=String(str||'').replace(/\D/g,'').slice(0,4)
		state.error=''
		onUpdate()
	}

	function step(dt){
		if(state.role==='host'&&guests.size>0){
			worldAccum+=dt;worldIdleAccum+=dt
			if(worldAccum>=.095){
				worldAccum=0
				const pkt=game.buildWorldPacket()
				const hasChanges=!!(pkt.hostMech||pkt.rescued||pkt.structures||pkt.npcs||pkt.enemies||pkt.ed||pkt.deadIds||pkt.defenses)
				if(hasChanges||worldIdleAccum>=.5){
					worldIdleAccum=0
					sendToAllGuests(pkt)
				}
			}
		}else if(state.role==='guest'&&state.status==='connected'&&hostConn?.open){
			sendAccum+=dt
			if(sendAccum>=.095){
				sendAccum=0
				const m=game.exportLocalMech(state.myCallsign,state.myColor,state.myId,true)
				if(m){
					try{hostConn.send({t:'mech',m})}catch{}
				}
			}
		}
	}

	return {
		state,
		host,
		join,
		disconnect,
		step,
		inputDigit,
		backspaceDigit,
		clearDigits,
		setPinInput,
		isActive:()=>state.role!=='none'&&(state.status==='hosting'||state.status==='connected'||state.status==='connecting'),
		isConnected:()=>state.status==='connected'&&state.peerCount>0,
	}
}
