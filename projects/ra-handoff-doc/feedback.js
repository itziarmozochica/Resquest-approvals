/* Release feedback (versions.html): the comments left in the prototype (Feedback button of its "View as" dock)
   for each release, listed at the end of that release. The checkbox marks a comment as done; "on …" opens the
   prototype on that screen and points at the element. Stored in a Google Sheet through feedback/apps-script.gs
   (URL in feedback-config.js). With no URL configured, comments stay in the browser that wrote them. */
(function () {
  const ENDPOINT = (window.RA_FEEDBACK_ENDPOINT || '').trim();
  const LOCAL_KEY = 'ra-handoff-feedback';
  const releases = [...document.querySelectorAll('section.panel[id^="r"]')];
  if (!releases.length) return;

  const style = document.createElement('style');
  style.textContent = `
  .fb{margin:20px 0 0;border:1px solid var(--line);border-radius:8px;background:#fff;padding:16px 18px}
  .fb h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;font:700 15px/1.3 var(--font)}
  .fb h3 .n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:64px;background:#EEF0F1;font:600 12px/1 var(--font);color:var(--ink)}
  .fb .src{margin-left:auto;font:500 12px/1.3 var(--font);color:var(--sub)}
  .fb ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .fb li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;align-items:start;padding:10px 12px;border:1px solid var(--line-2);border-radius:8px}
  .fb li.done .fb-text{color:var(--mute);text-decoration:line-through}
  .fb input[type=checkbox]{width:16px;height:16px;margin:2px 0 0;accent-color:var(--action);cursor:pointer}
  .fb-text{font-size:14px;line-height:1.45;color:#27414B;white-space:pre-wrap;overflow-wrap:anywhere}
  .fb-meta{grid-column:2;font:500 12px/1.4 var(--font);color:var(--sub);overflow-wrap:anywhere}
  .fb-meta a{color:var(--action)}
  .fb-page{color:var(--mute)}
  .fb-empty{margin:0;font-size:14px;color:var(--sub)}`;
  document.head.appendChild(style);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtDate = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  // ---- Storage: Google Sheet web app, or this browser. ----
  const local = {
    all() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; } },
    save(items) { localStorage.setItem(LOCAL_KEY, JSON.stringify(items)); },
  };
  async function listAll() {
    if (!ENDPOINT) return local.all();
    const res = await fetch(ENDPOINT, { method: 'GET' });
    const data = await res.json();
    return data.items || [];
  }
  async function toggle(id, done) {
    if (!ENDPOINT) {
      const items = local.all();
      items.forEach((it) => { if (it.id === id) it.done = done; });
      local.save(items);
      return;
    }
    // text/plain avoids the CORS preflight Apps Script cannot answer.
    const res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'toggle', id, done }) });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
  }

  // ---- Link to the prototype screen the comment was left on, pointing at the element. ----
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const PROTO_BASE = LOCAL ? 'http://localhost:6400' : new URL('../../prototype', location.href).href.replace(/\/$/, '');
  function screenUrl(it) {
    const url = new URL(PROTO_BASE + it.page, location.href);
    url.searchParams.set('ofeat', 'project_management_fz');
    if (it.selector) url.searchParams.set('fb', it.selector);
    return url.href;
  }

  // ---- Feedback list at the end of each release. ----
  const blocks = new Map();
  releases.forEach((section) => {
    const block = document.createElement('div');
    block.className = 'fb';
    block.innerHTML = '<h3>Feedback <span class="n">…</span><span class="src"></span></h3><div class="fb-body"><p class="fb-empty">Loading…</p></div>';
    section.appendChild(block);
    blocks.set(section.id, block);
  });

  async function refresh() {
    let items;
    try {
      items = await listAll();
    } catch {
      blocks.forEach((block) => { block.querySelector('.fb-body').innerHTML = '<p class="fb-empty">Feedback could not be loaded. Reload the page to try again.</p>'; });
      return;
    }
    releases.forEach((section) => render(section, items.filter((it) => it.release === section.id)));
  }

  function render(section, items) {
    const block = blocks.get(section.id);
    const open = items.filter((it) => !it.done).length;
    const n = block.querySelector('.n');
    n.textContent = items.length ? open + '/' + items.length : '0';
    n.title = open + ' open of ' + items.length;
    block.querySelector('.src').textContent = ENDPOINT ? '' : 'Saved in this browser only';
    const body = block.querySelector('.fb-body');
    if (!items.length) {
      body.innerHTML = '<p class="fb-empty">No feedback yet. In the prototype, use <b>Feedback</b> in the “View as” dock and click any part of a screen.</p>';
      return;
    }
    items.sort((a, b) => (a.done - b.done) || String(a.created).localeCompare(String(b.created)));
    body.innerHTML = '<ul>' + items.map((it) =>
      '<li class="' + (it.done ? 'done' : '') + '" data-id="' + esc(it.id) + '">' +
        '<input type="checkbox" aria-label="Done"' + (it.done ? ' checked' : '') + '>' +
        '<div class="fb-text">' + esc(it.comment) + '</div>' +
        '<div class="fb-meta">' + esc(it.author || 'Anonymous') + ' · ' + fmtDate(it.created) +
          (it.page
            ? ' · on <a href="' + esc(screenUrl(it)) + '" target="_blank" rel="noopener">' + esc(it.label || 'this screen') + '</a>' +
              ' <span class="fb-page">' + esc(it.page.split('?')[0]) + '</span>'
            : '') +
        '</div>' +
      '</li>').join('') + '</ul>';
    body.querySelectorAll('input[type=checkbox]').forEach((box) => {
      box.addEventListener('change', async () => {
        const li = box.closest('li');
        li.classList.toggle('done', box.checked);
        box.disabled = true;
        try {
          await toggle(li.dataset.id, box.checked);
          await refresh();
        } catch {
          box.checked = !box.checked;
          li.classList.toggle('done', box.checked);
          box.disabled = false;
        }
      });
    });
  }

  refresh();
})();
