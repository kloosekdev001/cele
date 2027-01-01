// Z katalogu repozytorium: node tests/p0.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {spawnSync} = require('node:child_process')

const ids = (path,pattern) => [...fs.readFileSync(path,'utf8').matchAll(pattern)].map(row=>row[1]).sort()
const requirements = ids('docs/wymagania.md',/^(?:\*\*|### )([CWTZ]\d+)\./gm)
assert.equal(new Set(requirements).size,27)
assert.deepEqual(ids('docs/odbior-0.9.md',/^\| ([CWTZ]\d+) \|/gm),requirements)
console.log('W raporcie uwzględniono wszystkie 27 wymagań P0.')

const variants = ['mobile','tasks','planner','projects','links','large','guide','share','theme','updates','acceptance','language','feedback','notebook','organize','layout','flow','batch','order']
const runs = [[],...variants.flatMap(name=>[['--'+name],['--'+name,'--webkit']])]
for (const options of runs) {
  console.log('node tests/cele.cjs', ...options)
  const result = spawnSync(process.execPath,['tests/cele.cjs',...options],{stdio:'inherit'})
  if (result.error) throw result.error
  if (result.status!==0) process.exit(result.status || 1)
}
console.log('Zakończono wszystkie zestawy testów technicznych ('+runs.length+'). Próby z uczestnikami i na urządzeniach wymagają osobnego sprawdzenia.')
