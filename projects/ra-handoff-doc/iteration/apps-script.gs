/**
 * Iteration store for the Requests & Approval prototype. In the prototype, "Iteration" in the "View as" dock: click a
 * part of any screen, pick the iteration it ships in (1st, 2nd or 3rd) and say why. Listed on the handoff's
 * Iteration page.
 *
 * The spreadsheet gets one tab per iteration ("Iteration 1", "Iteration 2", "Iteration 3"), one row per part:
 *   Date · Person · Where (screen + part, links to the prototype) · Image (capture of the part) · Why ·
 *   Agreed (checkbox; tick it here or on the handoff) · then technical columns the handoff needs.
 * Captures are saved in a Drive folder "R&A iterations" and placed over the Image cell.
 *
 * Setup, once:
 *  1. Open the Iteration spreadsheet → Extensions → Apps Script. Paste this file as Code.gs and save.
 *  2. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone. Authorise when asked.
 *  3. Send the Web app URL (ends in /exec): it goes in the handoff's feedback-config.js (RA_ITERATION_ENDPOINT)
 *     and in DESIGN_ITERATION_ENDPOINT of the prototype's design-feedback.service.ts.
 * After editing this file later: Deploy → Manage deployments → edit → Version: New version (the URL stays).
 */
const SPREADSHEET_ID = '1f-mj_c5YQM4MQq9bSreEVpl_PNgCXep9rqk8YpgwbNo';
const FOLDER_NAME = 'R&A iterations';
const ITERATIONS = [1, 2, 3];
const HEADERS = ['Date', 'Person', 'Where', 'Image', 'Why', 'Agreed', 'id', 'iteration', 'page', 'selector', 'element'];
const COL = { date: 1, person: 2, where: 3, image: 4, comment: 5, done: 6, id: 7, iteration: 8, page: 9, selector: 10, element: 11 };
const IMAGE_ROW_HEIGHT = 120;
const IMAGE_COL_WIDTH = 240;

function book_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function iterationOf_(value) {
  const n = Number(value);
  return ITERATIONS.indexOf(n) >= 0 ? n : 1;
}

function tabName_(iteration) {
  return 'Iteration ' + iteration;
}

/** Tab of an iteration, created in order (Iteration 1, 2, 3) the first time it is needed. */
function sheetFor_(iteration) {
  const book = book_();
  const name = tabName_(iteration);
  let sh = book.getSheetByName(name);
  if (!sh) {
    sh = book.insertSheet(name, Math.min(iteration - 1, book.getSheets().length));
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#EEF0F1');
    sh.setFrozenRows(1);
    sh.setColumnWidth(COL.date, 130);
    sh.setColumnWidth(COL.person, 140);
    sh.setColumnWidth(COL.where, 260);
    sh.setColumnWidth(COL.image, IMAGE_COL_WIDTH);
    sh.setColumnWidth(COL.comment, 360);
    sh.setColumnWidth(COL.done, 70);
    sh.hideColumns(COL.id, HEADERS.length - COL.id + 1);
  }
  return sh;
}

function iterationSheets_() {
  const book = book_();
  return ITERATIONS.map(n => book.getSheetByName(tabName_(n))).filter(Boolean);
}

function folder_() {
  const found = DriveApp.getFoldersByName(FOLDER_NAME);
  return found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER_NAME);
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function rowsOf_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  return values
    .filter(r => r[COL.id - 1])
    .map(r => ({
      id: String(r[COL.id - 1]),
      created: r[COL.date - 1] instanceof Date ? r[COL.date - 1].toISOString() : String(r[COL.date - 1]),
      author: String(r[COL.person - 1]),
      comment: String(r[COL.comment - 1]),
      done: r[COL.done - 1] === true,
      iteration: iterationOf_(r[COL.iteration - 1]),
      page: String(r[COL.page - 1]),
      selector: String(r[COL.selector - 1]),
      label: String(r[COL.element - 1]),
    }));
}

/** GET → { items: [...], folderUrl } from every iteration tab. */
function doGet() {
  const items = [];
  iterationSheets_().forEach(sh => items.push.apply(items, rowsOf_(sh)));
  const found = DriveApp.getFoldersByName(FOLDER_NAME);
  return json_({ items: items, folderUrl: found.hasNext() ? found.next().getUrl() : '' });
}

/**
 * POST (text/plain JSON):
 *   { action: 'add', iteration (1|2|3), page, pageUrl, selector, label, author, comment, image? (data:image/png;base64,…) }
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
  const iteration = iterationOf_(body.iteration);
  const sh = sheetFor_(iteration);
  const id = Utilities.getUuid();
  const label = String(body.label || '').slice(0, 200);
  const page = String(body.page || '').slice(0, 500);
  const pageUrl = String(body.pageUrl || '');
  const where = label ? label + ' · ' + page.split('?')[0] : page.split('?')[0];

  sh.appendRow([new Date(), String(body.author || '').slice(0, 80), where, '', comment, false, id,
    iteration, page, String(body.selector || '').slice(0, 3000), label]);
  const row = sh.getLastRow();
  sh.getRange(row, COL.date).setNumberFormat('d mmm yyyy, hh:mm');
  sh.getRange(row, COL.done).insertCheckboxes();
  sh.getRange(row, 1, 1, COL.done).setVerticalAlignment('top').setWrap(true);
  if (/^https?:\/\//.test(pageUrl)) {
    sh.getRange(row, COL.where).setRichTextValue(
      SpreadsheetApp.newRichTextValue().setText(where).setLinkUrl(pageUrl).build());
  }

  const match = /^data:image\/(png|jpeg);base64,(.+)$/.exec(String(body.image || ''));
  if (match) {
    const blob = Utilities.newBlob(Utilities.base64Decode(match[2]), 'image/' + match[1], id + '.' + match[1]);
    const file = folder_().createFile(blob);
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
  for (const sh of iterationSheets_()) {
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
