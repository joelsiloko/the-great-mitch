const html = "The Great Mitch pledge API"
const github = 'https://joelsiloko.github.io'
const headers = {
  'Access-Control-Allow-Origin': github,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  Vary: 'Origin'
}
const reply = (data, status = 200) => Response.json(data, { status, headers })
const fail = status => reply({ saved: false }, status)
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('')
const hash = async token => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
const dollars = cents => (cents/100).toLocaleString('en-US', {
  style:'currency', currency:'USD', minimumFractionDigits:cents%100 ? 2 : 0
})

function notification(row) {
  const amount = dollars(row.cents)
  const reference = row.pledge_id.slice(0,8)
  const complete = row.stage === 'details'
  const subject = complete
    ? '[Test] Donor details for ' + amount + ' — The Great Mitch'
    : '[Test] Someone wants to donate ' + amount + ' — The Great Mitch'
  const lines = complete
    ? ['First name: ' + row.first_name, 'Last name: ' + row.last_name,
       'Email: ' + row.email, 'Amount: ' + amount + ' USD', '', 'Reply to this message to thank the donor.']
    : ['A new pledge request for ' + amount + ' USD just came in.',
       'The donor has not submitted their contact details yet.']
  lines.push('', 'Reference: ' + reference, 'Test pledge only. No payment was taken.')
  return {subject, body:lines.join('\n'), replyTo:row.email || undefined}
}

// Only the server and Apps Script receive a random, five-minute claim token.
// A pledge ID alone never grants access to contact data.
async function mail(db, {token, action}) {
  if(typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return fail(403)
  const digest = await hash(token)
  if(action === 'claim') {
    const row = await db.prepare(`UPDATE usd_events SET delivery='sending'
      WHERE token_hash=? AND delivery='pending' AND created_at>=datetime('now','-5 minutes')
      RETURNING *`).bind(digest).first()
    return row ? reply(notification(row)) : fail(403)
  }
  if(action !== 'sent') return fail(400)
  await db.prepare("UPDATE usd_events SET delivery='sent',token_hash=NULL WHERE token_hash=? AND delivery='sending'").bind(digest).run()
  return reply({ok:true})
}

async function dispatch(env, token, digest) {
  let status = 'missing configuration'
  if(env.MAIL_URL) {
    for(let attempt=0; attempt<2; attempt++) {
      try {
        const response = await fetch(env.MAIL_URL, {
          method:'POST', body:token, headers:{'Content-Type':'text/plain'},
          signal:AbortSignal.timeout(11000)
        })
        status = 'HTTP ' + response.status
        if(response.ok && (await response.text()).trim()==='sent') return
        if(response.status<500 && response.status!==429) break
        const seconds = Number(response.headers.get('Retry-After') || 2)
        if(!Number.isFinite(seconds) || seconds>5) break
        if(!attempt) await new Promise(resolve=>setTimeout(resolve,Math.max(1,seconds)*1000))
      } catch {status='network or timeout'}
    }
  }
  // Never replay a claimed email if its acknowledgement was lost.
  await env.DB.prepare("UPDATE usd_events SET delivery=? WHERE token_hash=? AND delivery='pending'").bind(status,digest).run()
}

export default {
  async fetch(req,env,ctx) {
    const url = new URL(req.url)
    const origin = req.headers.get('origin')
    if(req.method==='GET' && ['/','/details','/amount','/thanks'].includes(url.pathname))
      return new Response(html,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'same-origin'}})
    if(req.method==='OPTIONS' && url.pathname==='/pledge' && origin===github)
      return new Response(null,{status:204,headers})
    if(req.method!=='POST' || !['/pledge','/mail'].includes(url.pathname)) return fail(404)
    if(!req.headers.get('content-type')?.startsWith('application/json') || Number(req.headers.get('content-length'))>2048) return fail(400)
    const data = await req.json().catch(()=>null)
    if(!data) return fail(400)
    const db = env.DB
    if(url.pathname==='/mail') return mail(db,data)
    if(origin!==url.origin && origin!==github) return fail(403)
    const {id,stage,cents,first,last,email} = data
    if(typeof id!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return fail(400)
    const token = hex(crypto.getRandomValues(new Uint8Array(32)))
    const digest = await hash(token)
    let result
    if(stage==='amount') {
      if(!Number.isSafeInteger(cents) || cents<1 || cents>99999999999) return fail(400)
      result = await db.prepare("INSERT OR IGNORE INTO usd_events(pledge_id,stage,cents,token_hash) VALUES(?,'amount',?,?)").bind(id,cents,digest).run()
    } else if(stage==='details') {
      const clean = x => typeof x==='string' && x.trim() && x.length<=70 && !/[<>\x00-\x1f]/.test(x)
      if(!clean(first)||!clean(last)||typeof email!=='string'||email.length>254||!/^[-a-zA-Z0-9_+.]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) return fail(400)
      result = await db.prepare(`INSERT OR IGNORE INTO usd_events(pledge_id,stage,cents,first_name,last_name,email,token_hash)
        SELECT pledge_id,'details',cents,?,?,?,? FROM usd_events WHERE pledge_id=? AND stage='amount'`)
        .bind(first.trim(),last.trim(),email,digest,id).run()
    } else return fail(400)
    if(result.meta.changes) ctx.waitUntil(dispatch(env,token,digest))
    else {
      const row = await db.prepare('SELECT * FROM usd_events WHERE pledge_id=? AND stage=?').bind(id,stage).first()
      if(!row || (stage==='amount' ? row.cents!==cents : row.email!==email || row.first_name!==first.trim() || row.last_name!==last.trim())) return fail(409)
    }
    return reply({saved:true})
  }
}
