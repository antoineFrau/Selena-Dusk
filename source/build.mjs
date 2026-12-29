import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
const root=resolve(dirname(fileURLToPath(import.meta.url)), '..')
const {build}=createRequire(resolve(process.cwd(),'package.json'))('esbuild')
const html=readFileSync(resolve(root,'overview/overview.html'),'utf8')
const dial=html.match(/<button id="timepiece"[\s\S]*?<\/button>/)?.[0]
if(!dial) throw new Error('Dusk clock markup missing')
writeFileSync(resolve(root,'desktop/desktop.html'),dial+'\n')
const rail=html.match(/<aside id="rail"[\s\S]*?<\/aside>/)[0]
  .replace('data-do="close" title="Return to desktop (Esc)"','data-do="overview" title="Show overview (Win)"')
  .replace('data-icon="board" data-do="keyboard" title="Search keyboard"','data-icon="pin" data-do="pin" title="Pin sidebar"')
const styles=readFileSync(resolve(root,'overview/overview.css'),'utf8').split('#find,#cards,#keyboard')[0]
writeFileSync(resolve(root,'sidebar/sidebar.html'),rail+'\n')
writeFileSync(resolve(root,'sidebar/sidebar.css'),styles+'body{background:transparent}\n#rail [aria-pressed=true]{color:#a1cefa;background:#27384a}\n')
for (const name of ['setup','keys','overview','desktop','sidebar']) {
  await build({
    entryPoints:[resolve(root,'source',name+'.js')],
    outfile:resolve(root,name,name+'.js'),
    format:'esm',target:'chrome120',minify:true,legalComments:'eof',bundle:true,
    nodePaths:[resolve(process.cwd(),'node_modules')]
  })
}
