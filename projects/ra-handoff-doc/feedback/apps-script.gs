/**
 * Feedback store for the Requests & Approval prototype. Comments are left in the prototype (Feedback in the
 * "View as" dock) and listed per release on the handoff's Versions page.
 *
 * The spreadsheet gets one tab per release ("Release 4", "Release 5"…), one row per comment:
 *   Date · Person · Where (screen + element, links to the prototype) · Image (capture of what was pointed at) ·
 *   Comment · Done (checkbox; tick it here or on the handoff) · then technical columns the handoff needs.
 * Captures are saved in a Drive folder "R&A prototype feedback" and placed over the Image cell.
 *
 * First iteration picks ("First iteration" in the dock, release 'first-iteration') go to their own tab,
 * "First iteration", with one more column, "Ships in" (First iteration / Later), and their captures to the Drive
 * folder "R&A first iteration". The handoff lists them on its First iteration page.
 *
 * Setup, once:
 *  1. Open the spreadsheet → Extensions → Apps Script. Paste this file as Code.gs and save.
 *  2. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone. Authorise when asked.
 *  3. Send the Web app URL (ends in /exec): it goes in the handoff's feedback-config.js and in
 *     DESIGN_FEEDBACK_ENDPOINT of the prototype's design-feedback.service.ts.
 * After editing this file later: Deploy → Manage deployments → edit → Version: New version (the URL stays).
 */
const SPREADSHEET_ID = '1WW4jP3-bi_ADltdxz8KAKhdHA9YPmR3KFfXF2wn0bLE';
const FOLDER_NAME = 'R&A prototype feedback';
const SCOPE_RELEASE = 'first-iteration';
const SCOPE_TAB = 'First iteration';
const SCOPE_FOLDER_NAME = 'R&A first iteration';
/** First iteration tab only: visible column after the hidden technical ones. */
const COL_DECISION = 12;
const DECISIONS = { first: 'First iteration', later: 'Later' };
const HEADERS = ['Date', 'Person', 'Where', 'Image', 'Comment', 'Done', 'id', 'release', 'page', 'selector', 'element'];
const COL = { date: 1, person: 2, where: 3, image: 4, comment: 5, done: 6, id: 7, release: 8, page: 9, selector: 10, element: 11 };
const IMAGE_ROW_HEIGHT = 120;
const IMAGE_COL_WIDTH = 240;

function book_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/** "r4" → "Release 4"; 'first-iteration' → "First iteration". */
function tabName_(release) {
  if (release === SCOPE_RELEASE) return SCOPE_TAB;
  const n = String(release || '').replace(/^r/i, '');
  return n ? 'Release ' + n : 'No release';
}

function sheetFor_(release) {
  const book = book_();
  const name = tabName_(release);
  let sh = book.getSheetByName(name);
  if (!sh) {
    sh = book.insertSheet(name, 0);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#EEF0F1');
    sh.setFrozenRows(1);
    sh.setColumnWidth(COL.date, 130);
    sh.setColumnWidth(COL.person, 140);
    sh.setColumnWidth(COL.where, 260);
    sh.setColumnWidth(COL.image, IMAGE_COL_WIDTH);
    sh.setColumnWidth(COL.comment, 360);
    sh.setColumnWidth(COL.done, 60);
    sh.hideColumns(COL.id, HEADERS.length - COL.id + 1);
    if (name === SCOPE_TAB) {
      sh.getRange(1, COL_DECISION).setValue('Ships in').setFontWeight('bold').setBackground('#EEF0F1');
      sh.setColumnWidth(COL_DECISION, 130);
    }
  }
  return sh;
}

function releaseSheets_() {
  return book_().getSheets().filter(sh => /^Release \d+$/.test(sh.getName()) || sh.getName() === SCOPE_TAB);
}

function folder_(name) {
  const found = DriveApp.getFoldersByName(name);
  return found.hasNext() ? found.next() : DriveApp.createFolder(name);
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function rowsOf_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, COL_DECISION).getValues();
  return values
    .filter(r => r[COL.id - 1])
    .map(r => ({
      id: String(r[COL.id - 1]),
      created: r[COL.date - 1] instanceof Date ? r[COL.date - 1].toISOString() : String(r[COL.date - 1]),
      author: String(r[COL.person - 1]),
      comment: String(r[COL.comment - 1]),
      done: r[COL.done - 1] === true,
      release: String(r[COL.release - 1]),
      page: String(r[COL.page - 1]),
      selector: String(r[COL.selector - 1]),
      label: String(r[COL.element - 1]),
      decision: r[COL_DECISION - 1] === DECISIONS.later ? 'later' : r[COL_DECISION - 1] ? 'first' : '',
    }));
}

/** GET → { items: [...], scopeFolderUrl } from every release tab and the First iteration tab. */
function doGet() {
  const items = [];
  releaseSheets_().forEach(sh => items.push.apply(items, rowsOf_(sh)));
  const scope = DriveApp.getFoldersByName(SCOPE_FOLDER_NAME);
  return json_({ items: items, scopeFolderUrl: scope.hasNext() ? scope.next().getUrl() : '' });
}

/**
 * POST (text/plain JSON):
 *   { action: 'add', release, page, pageUrl, selector, label, author, comment, image? (data:image/png;base64,…),
 *     decision? ('first' | 'later', First iteration picks only) }
 *   { action: 'toggle', id, done }
 */
function doPost(e) {
  const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (body.action === 'add') return json_(add_(body));
    if (body.action === 'toggle') return json_(toggle_(body));
    return json_({ error: 'unknown_action' });
  } catch (err) {
    return json_({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function add_(body) {
  const comment = String(body.comment || '').trim().slice(0, 4000);
  if (!comment) return { error: 'empty' };
  const sh = sheetFor_(body.release);
  const id = Utilities.getUuid();
  const label = String(body.label || '').slice(0, 200);
  const page = String(body.page || '').slice(0, 500);
  const pageUrl = String(body.pageUrl || '');
  const where = label ? label + ' · ' + page.split('?')[0] : page.split('?')[0];

  sh.appendRow([new Date(), String(body.author || '').slice(0, 80), where, '', comment, false, id,
    String(body.release || '').slice(0, 20), page, String(body.selector || '').slice(0, 3000), label]);
  const row = sh.getLastRow();
  sh.getRange(row, COL.date).setNumberFormat('d mmm yyyy, hh:mm');
  sh.getRange(row, COL.done).insertCheckboxes();
  sh.getRange(row, 1, 1, COL.done).setVerticalAlignment('top').setWrap(true);
  const scope = body.release === SCOPE_RELEASE;
  if (scope) {
    sh.getRange(row, COL_DECISION).setValue(DECISIONS[body.decision] || DECISIONS.first).setVerticalAlignment('top');
  }
  if (/^https?:\/\//.test(pageUrl)) {
    sh.getRange(row, COL.where).setRichTextValue(
      SpreadsheetApp.newRichTextValue().setText(where).setLinkUrl(pageUrl).build());
  }

  const match = /^data:image\/(png|jpeg);base64,(.+)$/.exec(String(body.image || ''));
  if (match) {
    const blob = Utilities.newBlob(Utilities.base64Decode(match[2]), 'image/' + match[1], id + '.' + match[1]);
    const file = folder_(scope ? SCOPE_FOLDER_NAME : FOLDER_NAME).createFile(blob);
    sh.setRowHeight(row, IMAGE_ROW_HEIGHT);
    const image = sh.insertImage(file.getBlob(), COL.image, row, 4, 4);
    const ratio = image.getWidth() / image.getHeight();
    let width = IMAGE_COL_WIDTH - 8;
    let height = width / ratio;
    if (height > IMAGE_ROW_HEIGHT - 8) {
      height = IMAGE_ROW_HEIGHT - 8;
      width = height * ratio;
    }
    image.setWidth(Math.round(width)).setHeight(Math.round(height));
    sh.getRange(row, COL.image).setFormula('=HYPERLINK("' + file.getUrl() + '", "Open capture")').setVerticalAlignment('bottom');
  }
  return { ok: true, id: id };
}

function toggle_(body) {
  const id = String(body.id || '');
  for (const sh of releaseSheets_()) {
    const last = sh.getLastRow();
    if (last < 2) continue;
    const ids = sh.getRange(2, COL.id, last - 1, 1).getValues();
    const index = ids.findIndex(r => String(r[0]) === id);
    if (index >= 0) {
      sh.getRange(index + 2, COL.done).setValue(!!body.done);
      return { ok: true };
    }
  }
  return { error: 'not_found' };
}
