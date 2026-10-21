/**
 * Autonoma Solutions - contact form backend.
 *
 * SETUP (5 min, all in your own Google account):
 *  1. Create a Google Sheet. Row 1 headers:
 *     Timestamp | First | Last | Email | Phone | Company | Website | Interests | Message | Page
 *  2. In that Sheet: Extensions > Apps Script. Paste this file over Code.gs.
 *  3. Deploy > New deployment > Web app.
 *       Execute as:      Me
 *       Who has access:  Anyone
 *     Authorize when prompted, then copy the /exec URL.
 *  4. In react-app/.env:  VITE_FORM_ENDPOINT=https://script.google.com/.../exec
 *     Restart `npm run dev`. Vite only reads .env at startup.
 *
 * After ANY edit here: Deploy > Manage deployments > edit > Version: New version.
 * Saving alone does not update the live /exec URL.
 */

var OWNER_EMAIL = 'contact@autonomasolutions.uk';
var COMPANY = 'Autonoma Solutions';

function doPost(e, skipMail) {
  var f = e.parameter;
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([
    new Date(), f.first, f.last, f.email, f.phone,
    f.company, f.website, f.interests, f.msg, f.page
  ]);

  // ponytail: the sheet row IS the lead. Mail is a courtesy - never fail the
  // response over it, or a landed row still shows the visitor an error.
  if (!skipMail) {
    try { acknowledge(f); } catch (err) { console.error(err); }
    try { notifyOwner(f); } catch (err) { console.error(err); }
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Professional acknowledgement to the person who filled the form. */
function acknowledge(f) {
  console.log('acknowledge -> [' + f.email + ']');
  if (!f.email) { console.error('submission carried no email - nothing sent'); return; }
  GmailApp.sendEmail(f.email,
    'We have received your proposal request - ' + COMPANY,
    [
      'Dear ' + (f.first || 'there') + ',',
      '',
      'Thank you for your interest in ' + COMPANY + '.',
      '',
      'We have received your proposal request and our team is reviewing it now.',
      'We will get back to you as soon as possible with the next steps.',
      '',
      'If anything is urgent in the meantime, simply reply to this email.',
      '',
      'Kind regards,',
      '',
      'Omar Arafa',
      COMPANY,
      OWNER_EMAIL,
      '124 City Road, London, UK'
    ].join('\n'),
    { replyTo: OWNER_EMAIL, name: COMPANY });
  console.log('acknowledgement sent');
}

/** Internal copy so a new lead lands in the inbox, not only in the sheet. */
function notifyOwner(f) {
  GmailApp.sendEmail(OWNER_EMAIL,
    'New proposal request - ' + f.company + ' (' + f.first + ' ' + f.last + ')',
    [
      'Name:      ' + f.first + ' ' + f.last,
      'Company:   ' + f.company,
      'Email:     ' + f.email,
      'Phone:     ' + f.phone,
      'Website:   ' + f.website,
      'Interests: ' + f.interests,
      'From page: ' + f.page,
      '',
      f.msg
    ].join('\n'),
    { replyTo: f.email || OWNER_EMAIL });
}

/**
 * Run once from the editor to authorize and check the Sheet write.
 * Sends no mail - skipMail is a local argument, so dummy data never reaches an
 * inbox and no web request can suppress the real notifications.
 */
function testDoPost() {
  doPost({ parameter: {
    first: 'Test', last: 'Lead', email: '', phone: '000',
    company: 'Acme Logistics', website: 'acme.test',
    interests: 'Fleet Integration', msg: 'Self-check row.', page: 'local'
  }}, true);
}
