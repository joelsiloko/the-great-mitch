function doPost(e) {
  const token = e.postData.contents;
  if (!/^[a-f0-9]{64}$/.test(token)) return ContentService.createTextOutput('invalid');
  const url = 'https://YOUR-WORKER.workers.dev/mail';
  function post(action) {
    return UrlFetchApp.fetch(url, {method:'post',contentType:'application/json',payload:JSON.stringify({token,action})}).getContentText();
  }
  const event = JSON.parse(post('claim'));
  if (!event.subject) return ContentService.createTextOutput('unavailable');
  const message = {to:'YOUR_INBOX@example.com',subject:event.subject,body:event.body,name:'The Great Mitch'};
  if (event.replyTo) message.replyTo = event.replyTo;
  MailApp.sendEmail(message);
  post('sent');
  return ContentService.createTextOutput('sent');
}
