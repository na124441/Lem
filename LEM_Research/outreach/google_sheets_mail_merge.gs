/**
 * LEM Gmail Mail Merge (for nayantsri19@gmail.com)
 * 1. Import LEM_Research/output/mail_merge_ready.csv into a Google Sheet.
 * 2. Open Extensions -> Apps Script, paste this code, and save.
 * 3. Run sendLemBatch() (sends up to 25 PENDING rows per run to respect Gmail limits).
 */
function sendLemBatch() {
  const MAX_PER_RUN = 25;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idxTo = headers.indexOf('to_email');
  const idxSubj = headers.indexOf('subject');
  const idxBody = headers.indexOf('body');
  const idxStatus = headers.indexOf('status');

  let sentCount = 0;
  for (let i = 1; i < data.length && sentCount < MAX_PER_RUN; i++) {
    const status = String(data[i][idxStatus] || '').trim();
    const to = String(data[i][idxTo] || '').trim();
    const subject = String(data[i][idxSubj] || '').trim();
    const body = String(data[i][idxBody] || '').trim();

    if (status === 'PENDING' && to && to.includes('@')) {
      GmailApp.sendEmail(to, subject, body, { name: 'Nayant — Local Engineering Marketplace (LEM)' });
      sheet.getRange(i + 1, idxStatus + 1).setValue('SENT ' + new Date().toISOString().slice(0, 10));
      sentCount++;
      Utilities.sleep(1500);
    }
  }
  Logger.log('Sent ' + sentCount + ' emails.');
}
