import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import app from '../worker/index.js'

const db = new DatabaseSync(':memory:')
db.exec(readFileSync('worker/migrations/0001_usd.sql', 'utf8'))
const DB = {
  prepare(sql) {
    return { bind: (...args) => ({ first: () => db.prepare(sql).get(...args), run: () => ({ meta: db.prepare(sql).run(...args) }) }) }
  }
}
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + req.headers.host)
  if (req.method === 'GET') { res.writeHead(200, {'content-type':'text/html;charset=utf-8'}); res.end(readFileSync('index.html')); return }
  const options = { method: req.method, headers: req.headers }
  if (req.method === 'POST') {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    options.body = Buffer.concat(chunks)
  }
  const response = await app.fetch(new Request(url, options), { DB }, {waitUntil: task => task.catch(console.error)})
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(await response.text())
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
