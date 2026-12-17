// Set INBOX in Project Settings > Script Properties. Never commit the recipient.
function doPost(e) {
  const reply = saved => ContentService.createTextOutput(JSON.stringify({saved}))
    .setMimeType(ContentService.MimeType.JSON)
  const lock = LockService.getScriptLock()
  try {
    const body = e.postData.contents
    if (body.length > 2048) return reply(false)
    const {id, stage, cents, first, last, email, note} = JSON.parse(body)
    if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)) return reply(false)
    if (!lock.tryLock(8000)) return reply(false)
    const db = PropertiesService.getScriptProperties()
    const to = db.getProperty('INBOX')
    if (!to) return reply(false)
    const key = 'pledge.' + id
    const old = db.getProperty(key)
    const record = old ? JSON.parse(old) : {}
    const now = new Date().toISOString()
    if (stage === 'amount') {
      if (!Number.isSafeInteger(cents) || cents < 1 || cents > 99999999999) return reply(false)
      if (old) return reply(record.cents === cents)
      record.cents = cents
      record.started = now
    } else if (stage === 'details' && old) {
      const name = s => typeof s === 'string' && s.trim() && s.length <= 70 && !/[<>\x00-\x1f]/.test(s)
      if (!name(first) || !name(last) || typeof email !== 'string' || email.length > 254 ||
          !/^[-a-zA-Z0-9_+.]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) return reply(false)
      if (record.completed) return reply(record.first === first && record.last === last && record.email === email)
      Object.assign(record, {first, last, email, completed:now})
    } else if (stage === 'message' && record.completed) {
      if (typeof note !== 'string' || !note.trim() || note.length > 280) return reply(false)
      if (record.messageAt) return reply(record.message === note.trim())
      Object.assign(record, {message:note.trim(), messageAt:now})
    } else return reply(false)

    // Persist before contacting MailApp. Duplicate submissions return above.
    const status = stage + 'Mail'
    record[status] = 'pending'
    db.setProperty(key, JSON.stringify(record))
    try {
      const amount = '$' + (record.cents/100).toLocaleString('en-US', {minimumFractionDigits:record.cents%100 ? 2 : 0})
      const message = {to, name:'The Great Mitch'}
      if (stage === 'amount') {
        message.subject = '[Test] Someone wants to donate ' + amount + ' — The Great Mitch'
        message.body = 'A new pledge request for ' + amount + ' USD just came in. Donor details are pending.'
      } else if (stage === 'message') {
        message.subject = '[Test] Message of support for ' + amount + ' — The Great Mitch'
        message.body = [record.first+' '+record.last, record.email, 'Pledge: '+amount+' USD', '', 'Message of support', record.message].join('\n')
        message.replyTo = record.email
      } else {
        message.subject = '[Test] Donor details for ' + amount + ' — The Great Mitch'
        message.body = ['First name: '+first, 'Last name: '+last, 'Email: '+email, 'Amount: '+amount+' USD', '', 'Reply to thank the donor.'].join('\n')
        message.replyTo = email
      }
      message.body += '\n\nReference: ' + id.slice(0,8) + '\nTest pledge only. No payment was taken.'
      MailApp.sendEmail(message)
      record[status] = 'sent'
    } catch (err) {
      record[status] = 'failed'
      console.error('Notification failed for ' + id.slice(0,8))
    }
    db.setProperty(key, JSON.stringify(record))
    return reply(true)
  } catch (err) {
    return reply(false)
  } finally {
    if (lock.hasLock()) lock.releaseLock()
  }
}
