import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'

const source = file => readFileSync(file, 'utf8')
const result = await build({
	entryPoints: ['src/game.js'], bundle: true, write: false, minify: true,
	format: 'iife', target: 'es2020', loader: { '.mp3':'dataurl', '.svg':'text' }
})
const html = source('src/shell.html')
	.replace('/*STYLE*/', () => source('src/game.css'))
	.replace('/*CODE*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
	.replace('<!--LICENSE-->', () => '<!--\n' + source('node_modules/three/LICENSE') + '\n-->')
writeFileSync('index.html', html)
console.log('Built standalone index.html', Math.round(html.length/1024)+' KiB')
