import {readFileSync, writeFileSync} from 'node:fs'

const target = process.argv[2]
const usage = 'Run npm run set-api -- https://script.google.com/macros/s/DEPLOYMENT_ID/exec or supply your Worker https://.../pledge URL.'
if (!target) throw Error(usage)
const url = new URL(target)
const google = url.hostname === 'script.google.com'
if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.port ||
    (google ? !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) : url.pathname !== '/pledge')) throw Error(usage)

const file = new URL('../index.html',import.meta.url)
const html = readFileSync(file,'utf8')
const line = /^const api = pages \? .* : '\/pledge'$/m
if (!line.test(html)) throw Error('Could not find the API setting. No changes made.')
const api = 'const api = pages ? ' + JSON.stringify(url.href) + " : '/pledge'"
writeFileSync(file,html.replace(line,()=>api))
console.log('Updated index.html. Review git diff before pushing to main.')
