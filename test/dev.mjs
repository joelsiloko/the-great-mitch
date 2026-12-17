import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

// Exercise the same Apps Script handler locally without sending real emails.
const records = new Map([['INBOX','owner@example.org']])
const app = vm.createContext({
  ContentService: {MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>text})},
  LockService: {getScriptLock:()=>({tryLock:()=>true,hasLock:()=>true,releaseLock(){}})},
  PropertiesService: {getScriptProperties:()=>({getProperty:key=>records.get(key),setProperty:(key,value)=>records.set(key,value)})},
  MailApp: {sendEmail:message=>console.log('Simulated email',message.subject)}
})
vm.runInContext(readFileSync('backend/Code.gs','utf8'),app)
const port = Number(process.env.PORT || 3000)
createServer(async (req,res)=>{
  if (req.method === 'GET') {
    res.writeHead(200,{'content-type':'text/html;charset=utf-8'})
    return res.end(readFileSync('index.html'))
  }
  if (req.method !== 'POST' || req.url !== '/pledge' || req.headers.origin !== 'http://'+req.headers.host) {
    res.writeHead(403)
    return res.end()
  }
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const contents = Buffer.concat(chunks).toString()
  res.writeHead(200,{'content-type':'application/json'})
  res.end(app.doPost({postData:{contents}}))
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
