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
for (const name of ['setup','keys','overview','desktop']) {
  await build({
    entryPoints:[resolve(root,'source',name+'.js')],
    outfile:resolve(root,name,name+'.js'),
    format:'esm',target:'chrome120',minify:true,legalComments:'eof',bundle:true,
    nodePaths:[resolve(process.cwd(),'node_modules')]
  })
}
