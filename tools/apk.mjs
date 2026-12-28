import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const androidDir = join(root, 'android')
const assetsDir = join(androidDir, 'app', 'src', 'main', 'assets')
const keystoreDir = join(androidDir, 'keystore')
const keystorePath = join(keystoreDir, 'junkmech-release.jks')

const localTools = 'C:\\Users\\davis\\OneDrive\\Desktop\\Edex Launcher\\.tools'
const jdkHome = process.env.JAVA_HOME || join(localTools, 'jdk-21.0.13+9')
const sdkHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(localTools, 'android-sdk')

const env = {
	...process.env,
	JAVA_HOME: jdkHome,
	ANDROID_HOME: sdkHome,
	ANDROID_SDK_ROOT: sdkHome,
	PATH: `${join(jdkHome, 'bin')};${process.env.PATH || ''}`,
}

function run(cmd, args, cwd = root) {
	const isBat = process.platform === 'win32' && /\.(bat|cmd)$/i.test(cmd)
	const bin = isBat ? 'cmd.exe' : cmd
	const fullArgs = isBat ? ['/d', '/s', '/c', cmd, ...args] : args
	const res = spawnSync(bin, fullArgs, { cwd, env, stdio: 'inherit', shell: false })
	if (res.status !== 0) process.exit(res.status || 1)
}

// 1. Rebuild standalone index.html
run(process.execPath, ['tools/build.mjs'])

// 2. Copy standalone index.html into Android WebView assets
mkdirSync(assetsDir, { recursive: true })
copyFileSync(join(root, 'index.html'), join(assetsDir, 'index.html'))

// 3. Ensure release signing keystore exists
if (!existsSync(keystorePath)) {
	mkdirSync(keystoreDir, { recursive: true })
	const keytool = join(jdkHome, 'bin', process.platform === 'win32' ? 'keytool.exe' : 'keytool')
	run(keytool, [
		'-genkeypair', '-v',
		'-keystore', keystorePath,
		'-alias', 'junkmech',
		'-keyalg', 'RSA',
		'-keysize', '2048',
		'-validity', '10000',
		'-storepass', 'junkmech2026',
		'-keypass', 'junkmech2026',
		'-dname', 'CN=JunkMech Resistance, O=JunkMech, C=US',
	])
}

// 4. Assemble signed release APK via Gradle wrapper
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'
run(gradlew, ['assembleRelease', '--no-daemon'], androidDir)

// 5. Copy signed APK to project root and parent Android Games collection folder
const builtApk = join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
const projectApk = join(root, 'JunkMech Resistance.apk')
const collectionApk = join(resolve(root, '..'), 'JunkMech Resistance.apk')

copyFileSync(builtApk, projectApk)
copyFileSync(builtApk, collectionApk)

const sizeMb = (statSync(projectApk).size / (1024 * 1024)).toFixed(2)
console.log(`\nPackaged signed APK (${sizeMb} MiB):`)
console.log('  ' + projectApk)
console.log('  ' + collectionApk)
