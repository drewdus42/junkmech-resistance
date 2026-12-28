import http from 'node:http'
import { readFile, watch } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const dev = process.argv.includes('--dev')
const arg = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name)+1] : undefined
const host = process.argv.includes('--host') ? arg('--host') || '0.0.0.0' : process.env.HOST || '127.0.0.1'
let port = Number(arg('--port') || process.env.PORT || (dev ? 5173 : 4173))
const path = fileURLToPath(new URL('../',import.meta.url))
let stamp = 0
function rebuild(){
	const result=spawnSync(process.execPath,['tools/build.mjs'],{cwd:path,stdio:'inherit',windowsHide:true})
	if(result.status===0) stamp=Date.now()
	else console.warn('Build failed. Keeping the previous game until the next change.')
}
if(dev)rebuild()
const server=http.createServer(async (req,res) => {
	const route=req.url.split('?')[0]
	if(dev && route==='/version')return res.writeHead(200,{'Cache-Control':'no-store'}).end(String(stamp))
	if(!['/','/index.html'].includes(route))return res.writeHead(404).end()
	try{
		let page=await readFile(new URL('../index.html',import.meta.url),'utf8')
		if(dev)page=page.replace('</body>',`<script>setInterval(async()=>{try{const r=await fetch('/version');if(r.ok&&Number(await r.text())!==${stamp})location.reload()}catch{}},1200)</script></body>`)
		res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(page)
	}catch{res.writeHead(500).end('Build the game with npm run build.')}
})
server.on('error',e=>{
	if(e.code==='EADDRINUSE')server.listen(++port,host)
	else throw e
})
server.on('listening',()=>{
	console.log('\n  JunkMech Resistance   http://'+(host==='0.0.0.0'?'localhost':host)+':'+port+'/\n')
	if(dev)console.log('  Watching src. Press Ctrl+C to stop.\n')
})
server.listen(port,host)
if(dev){
	let timer
	for await (const event of watch(new URL('../src/', import.meta.url))){
		if(!event.filename || event.filename.startsWith('.')) continue
		clearTimeout(timer)
		timer=setTimeout(rebuild,140)
	}
}
