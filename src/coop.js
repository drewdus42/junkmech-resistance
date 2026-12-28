import {Peer} from 'peerjs'

const PIN_PREFIX='junkmech-pin-'
const PEER_COLORS=[0x63fff0,0x7aff7a,0xff9b54,0xff82e6]
const PeerClass=()=>globalThis.MockPeer||Peer

function randomPin(){
	return String(1000+Math.floor(Math.random()*9000))
}

function makeSessionId(){
	return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)
}

export function createCoop(game,{onUpdate=()=>{},onNotify=()=>{},onJoined=()=>{}}={}){
	let peer=null,hostConn=null,joinTimer=null
	const guests=new Map() // peerId -> {conn, callsign, color}
	let nextGuestNum=1
	let sendAccum=0,worldAccum=0

	const state={
		role:'none',       // 'none' | 'host' | 'guest'
		status:'idle',     // 'idle' | 'connecting' | 'hosting' | 'connected' | 'error'
		pin:'',
		joinInput:'',
		error:'',
		sessionId:'',
		myId:'host',
		myCallsign:'HOST',
		myColor:0xffcc48,
		peerCount:0,
	}

	function clearJoinTimer(){
		if(joinTimer){clearTimeout(joinTimer);joinTimer=null}
	}

	function cleanupPeer(){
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
		state.peerCount=0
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
			sendToAllGuests({t:type,...payload})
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
		const callsign='PARTNER'+(idx>1?' '+idx:'')
		let welcomed=false

		const finishWelcome=()=>{
			if(welcomed)return
			welcomed=true
			guests.set(peerId,{conn,callsign,color})
			state.peerCount=guests.size
			state.status='connected'
			try{
				conn.send({
					t:'welcome',
					peerId,
					callsign,
					color,
					sessionId:state.sessionId,
					snapshot:game.exportSharedSnapshot(),
					hostMech:game.exportLocalMech('HOST',0xffcc48,'host'),
					otherPeers:[...game.peers.values()],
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
			}else if(msg.t==='hit'){
				game.applyRemoteHit(msg)
			}else if(msg.t==='scavDone'){
				game.applyRemoteScavenge(msg.idx)
				sendToAllGuests({t:'prop',idx:msg.idx,dead:true,hp:0},peerId)
			}else if(msg.t==='lootTake'){
				game.applyRemoteLootTake(msg.lid)
				sendToAllGuests({t:'lootRem',lid:msg.lid},peerId)
			}else if(msg.t==='rescue'){
				game.coopTryRescue(msg.key,peerId)
			}
		})

		const dropGuest=()=>{
			if(!guests.has(peerId)&&!game.peers.has(peerId))return
			guests.delete(peerId)
			game.peers.delete(peerId)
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
		state.myCallsign='HOST'
		state.myColor=0xffcc48
		if(!state.sessionId)state.sessionId=makeSessionId()
		game.prepareHostSession()
		game.setCoopRole('host','host')
		onUpdate()

		let instance
		try{
			const Cls=PeerClass()
			instance=new Cls(PIN_PREFIX+pin)
		}catch(err){
			state.status='error'
			state.error='WebRTC unavailable: '+(err?.message||'check connection')
			onUpdate()
			return
		}
		peer=instance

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
		onUpdate()

		let instance
		try{
			const Cls=PeerClass()
			instance=new Cls()
		}catch(err){
			state.status='error'
			state.error='WebRTC unavailable: '+(err?.message||'check connection')
			onUpdate()
			return false
		}
		peer=instance

		clearJoinTimer()
		joinTimer=setTimeout(()=>{
			if(peer===instance&&state.status==='connecting'){
				state.status='error'
				state.error=`Could not connect to PIN ${pin} · Check code with host`
				cleanupPeer()
				state.role='none'
				game.setCoopRole('none',null)
				onUpdate()
			}
		},12000)

		instance.on('open',()=>{
			if(peer!==instance)return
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
					game.startGuestSession(state.sessionId,msg.snapshot)
					if(msg.hostMech)game.upsertRemotePeer('host',msg.hostMech)
					if(Array.isArray(msg.otherPeers)){
						for(const op of msg.otherPeers)if(op?.id&&op.id!==state.myId)game.upsertRemotePeer(op.id,op)
					}
					state.peerCount=game.peers.size
					try{
						conn.send({t:'mech',m:game.exportLocalMech(state.myCallsign,state.myColor,state.myId)})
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
					state.peerCount=game.peers.size
					onUpdate()
				}else if(msg.t==='prop'){
					game.applyPropPacket(msg)
				}else if(msg.t==='pShot'&&Array.isArray(msg.shots)){
					game.spawnVisualShots(msg.shots)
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
				}
			})

			const lostHost=()=>{
				if(hostConn!==conn)return
				clearJoinTimer()
				const wasConnected=state.status==='connected'
				cleanupPeer()
				state.role='none'
				state.status=wasConnected?'idle':'error'
				if(!wasConnected)state.error=`Host closed or PIN ${pin} unreachable`
				game.setCoopRole('none',null)
				if(wasConnected)onNotify('Host disconnected from Co-op')
				onUpdate()
			}
			conn.on('close',lostHost)
			conn.on('error',lostHost)
		})

		instance.on('error',err=>{
			if(peer!==instance)return
			clearJoinTimer()
			cleanupPeer()
			state.role='none'
			state.status='error'
			state.error=err?.type==='peer-unavailable'
				?`No host found at PIN ${pin}`
				:'Connection failed: '+(err?.type||err?.message||'network error')
			game.setCoopRole('none',null)
			onUpdate()
		})
		return true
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
			worldAccum+=dt
			if(worldAccum>=.052){
				worldAccum=0
				const pkt=game.buildWorldPacket()
				sendToAllGuests(pkt)
			}
		}else if(state.role==='guest'&&state.status==='connected'&&hostConn?.open){
			sendAccum+=dt
			if(sendAccum>=.048){
				sendAccum=0
				try{
					hostConn.send({t:'mech',m:game.exportLocalMech(state.myCallsign,state.myColor,state.myId)})
				}catch{}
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
