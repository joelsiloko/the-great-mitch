import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {randomUUID} from 'node:crypto'

const data = new Map([['INBOX','owner@example.org']])
const mail = []
const app = vm.createContext({
  ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>JSON.parse(text)})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,hasLock:()=>true,releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>data.get(k),setProperty:(k,v)=>data.set(k,v)})},
  MailApp:{sendEmail:m=>mail.push(m)}
})
vm.runInContext(readFileSync(new URL('../backend/Code.gs',import.meta.url),'utf8'),app)
const submit = body => app.doPost({postData:{contents:JSON.stringify(body)}}).saved
const id = randomUUID()
const amount = {id,stage:'amount',cents:600000}
const details = {id,stage:'details',first:'Demo',last:'User',email:'demo@example.org'}
assert.equal(submit(details),false)
assert.equal(submit({...amount,cents:-1}),false)
assert.equal(submit(amount),true)
assert.equal(submit(amount),true)
assert.equal(submit({...details,email:'bad'}),false)
assert.equal(submit({...details,cents:1,to:'other@example.org'}),true)
assert.equal(submit(details),true)
assert.equal(mail.length,2)
assert.ok(mail.every(m=>m.to==='owner@example.org' && m.subject.includes('$6,000')))
assert.equal(mail[1].replyTo,details.email)
assert.equal(JSON.parse(data.get('pledge.'+id)).detailsMail,'sent')
console.log('Both stages, duplicate protection, recipient, validation and Reply-To passed.')
const message = {id,stage:'message',note:'  Thank you for your work!  '}
assert.equal(submit({...message,id:randomUUID()}),false)
assert.equal(submit({...message,note:'   '}),false)
assert.equal(submit({...message,note:'a'.repeat(281)}),false)
assert.equal(submit(message),true)
assert.equal(submit(message),true)
assert.equal(submit({...message,note:'Replacement'}),false)
assert.equal(mail.length,3)
assert.equal(mail[2].replyTo,details.email)
assert.ok(mail[2].body.includes(message.note.trim()))
assert.equal(JSON.parse(data.get('pledge.'+id)).messageMail,'sent')
console.log('Required message, storage and notification passed.')
