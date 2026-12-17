import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import app from '../worker/index.js'
const database = new DatabaseSync(':memory:')
database.exec(readFileSync('worker/migrations/0001_usd.sql', 'utf8'))
const DB = {prepare: sql => ({bind: (...args) => ({
  run: () => ({meta: database.prepare(sql).run(...args)}),
  first: () => database.prepare(sql).get(...args)
})})}
const url = 'https://example.org'
const origin = 'https://joelsiloko.github.io'
const html = readFileSync('index.html','utf8')
new Function(html.split('<script>')[1].split('</script>')[0])
assert.ok(html.indexOf('id="amount"')<html.indexOf('id="first"'))
const tasks = [], messages = []
const env = {DB, MAIL_URL:'https://example.org/test'}
const post = (path,data) => app.fetch(new Request(url+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}),env,{waitUntil:task=>tasks.push(task)})
globalThis.fetch = async (url,{body:token})=>{
  const r = await post('/mail',{action:'claim',token})
  messages.push(await r.json())
  assert.equal((await post('/mail',{action:'claim',token})).status,403)
  await post('/mail',{action:'sent',token})
  return new Response('sent')
}
const id=crypto.randomUUID()
const amount={stage:'amount',id,cents:600000}
const details={stage:'details',id,first:'Deployment',last:'Test',email:'demo@example.org'}
assert.equal((await post('/pledge',details)).status,409)
assert.equal((await post('/pledge',{...amount,cents:0})).status,400)
for(const event of [amount,amount,details,details]) {
  const result=await post('/pledge',event)
  assert.equal(result.status,200)
  assert.equal(result.headers.get('access-control-allow-origin'),origin)
  await Promise.all(tasks)
}
assert.equal(messages.length,2)
assert.match(messages[0].subject,/\$6,000/)
assert.equal(messages[1].replyTo,details.email)
assert.equal(database.prepare("SELECT count(*) n FROM usd_events WHERE delivery='sent'").get().n,2)
console.log('Two stages, validation, replay prevention, email contents and delivery checks passed')
