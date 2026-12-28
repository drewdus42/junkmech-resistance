import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'

const source = file => readFileSync(file, 'utf8')
// PromptFont (SIL OFL) is embedded as a data URL so the single-file build works offline and in the Android WebView.
const promptFont = 'data:font/ttf;base64,' + readFileSync('src/promptfont.ttf').toString('base64')
const result = await build({
	entryPoints: ['src/game.js'], bundle: true, write: false, minify: true,
	format: 'iife', target: 'es2020', loader: { '.mp3':'dataurl', '.svg':'text' }
})
const html = source('src/shell.html')
	.replace('/*STYLE*/', () => source('src/game.css').replace('__PROMPTFONT_DATA__', () => promptFont))
	.replace('/*CODE*/', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
	.replace('<!--LICENSE-->', () => '<!--\n' + source('node_modules/three/LICENSE') + '\n-->')
writeFileSync('index.html', html)
console.log('Built standalone index.html', Math.round(html.length/1024)+' KiB')
