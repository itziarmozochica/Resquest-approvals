/* Iteration page: the parts of the prototype assigned to a production iteration (1st, 2nd, 3rd), left in the
   prototype with "Iteration" in its "View as" dock. Stored in the Iteration spreadsheet through
   iteration/apps-script.gs (URL in feedback-config.js, RA_ITERATION_ENDPOINT); with no URL, in this browser.
   Grouped by screen; the checkbox marks a pick as agreed; the part's name opens the prototype and points at it. */
(function () {
  const ENDPOINT = (window.RA_ITERATION_ENDPOINT || '').trim();
  const LOCAL_KEY = 'ra-handoff-iteration';
  const blocks = [...document.querySelectorAll('.fi[data-iteration]')];
  if (!blocks.length) return;

  const style = document.createElement('style');
  style.textContent = `
  .fi{display:grid;gap:14px}
  .fi-screen{border:1px solid var(--line);border-radius:8px;background:#fff;padding:14px 16px}
  .fi-screen h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;font:700 15px/1.3 var(--font)}
  .fi-screen h3 .n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:64px;background:#EEF0F1;font:600 12px/1 var(--font)}
  .fi-screen h3 a{margin-left:auto;font:500 12px/1.3 var(--font);color:var(--action)}
  .fi ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .fi li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;align-items:start;padding:10px 12px;border:1px solid var(--line-2);border-radius:8px}
  .fi li.done{background:#F4FAF6}
  .fi input[type=checkbox]{width:16px;height:16px;margin:2px 0 0;accent-color:var(--action);cursor:pointer}
  .fi-part{font:600 14px/1.4 var(--font);color:var(--ink);overflow-wrap:anywhere}
  .fi-part a{color:inherit}
  .fi-text{grid-column:2;font-size:14px;line-height:1.45;color:#27414B;white-space:pre-wrap;overflow-wrap:anywhere}
  .fi-meta{grid-column:2;font:500 12px/1.4 var(--font);color:var(--sub)}
  .fi-agreed{color:#0b7a3e}
  .fi-empty{margin:0;border:1px dashed var(--line);border-radius:8px;background:#fff;padding:18px 20px;font-size:14px;color:var(--sub)}`;
  document.head.appendChild(style);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtDate = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const local = {
    all() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; } },
    save(items) { localStorage.setItem(LOCAL_KEY, JSON.stringify(items)); },
  };
  async function load() {
    if (!ENDPOINT) return { items: local.all() };
    const res = await fetch(ENDPOINT, { method: 'GET' });
    return res.json();
  }
  async function toggle(id, done) {
    if (!ENDPOINT) {
      const items = local.all();
      items.forEach((it) => { if (it.id === id) it.done = done; });
      local.save(items);
      return;
    }
    const res = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'toggle', id, done }) });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
  }

  const LOCALHOST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const PROTO_BASE = LOCALHOST ? 'http://localhost:6400' : new URL('../../prototype', location.href).href.replace(/\/$/, '');
  function screenUrl(page, selector) {
    const url = new URL(PROTO_BASE + page, location.href);
    url.searchParams.set('ofeat', 'project_management_fz');
    if (selector) url.searchParams.set('fb', selector);
    return url.href;
  }
  // "/project-management/approvals/new" → "Approvals › New"; ids are dropped.
  function screenName(page) {
    const parts = page.split('?')[0].split('/').filter((p) => p && p !== 'project-management' && !/^[0-9a-f-]{8,}$/i.test(p));
    if (!parts.length) return 'Home';
    return parts.map((p) => p.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase())).join(' › ');
  }

  async function refresh() {
    let data;
    try {
      data = await load();
    } catch {
      blocks.forEach((b) => { b.innerHTML = '<p class="fi-empty">The list could not be loaded. Reload the page to try again.</p>'; });
      return;
    }
    const folder = document.querySelector('.fi-folder');
    if (folder && data.folderUrl) folder.innerHTML = ' (<a href="' + esc(data.folderUrl) + '" target="_blank" rel="noopener">open folder</a>)';
    const items = data.items || [];
    blocks.forEach((block) => render(block, items.filter((it) => String(it.iteration || 1) === block.dataset.iteration)));
  }

  function render(block, items) {
    if (!items.length) {
      block.innerHTML = '<p class="fi-empty">Nothing marked yet. In the prototype, use <b>Iteration</b> in the “View as” dock and click a part of a screen.</p>';
      return;
    }
    const byScreen = new Map();
    items.forEach((it) => {
      const key = (it.page || '').split('?')[0];
      if (!byScreen.has(key)) byScreen.set(key, []);
      byScreen.get(key).push(it);
    });
    block.innerHTML = [...byScreen.entries()].map(([page, list]) => {
      list.sort((a, b) => String(a.created).localeCompare(String(b.created)));
      return '<div class="fi-screen"><h3>' + esc(screenName(page)) + ' <span class="n">' + list.length + '</span>' +
        '<a href="' + esc(screenUrl(page)) + '" target="_blank" rel="noopener">Open screen</a></h3><ul>' +
        list.map((it) =>
          '<li class="' + (it.done ? 'done' : '') + '" data-id="' + esc(it.id) + '">' +
            '<input type="checkbox" aria-label="Agreed with the team"' + (it.done ? ' checked' : '') + '>' +
            '<div class="fi-part"><a href="' + esc(screenUrl(it.page, it.selector)) + '" target="_blank" rel="noopener">' + esc(it.label || 'This screen') + '</a></div>' +
            '<div class="fi-text">' + esc(it.comment) + '</div>' +
            '<div class="fi-meta">' + esc(it.author || 'Anonymous') + ' · ' + fmtDate(it.created) +
              (it.done ? ' · <span class="fi-agreed">Agreed</span>' : '') + '</div>' +
          '</li>').join('') + '</ul></div>';
    }).join('');
    block.querySelectorAll('input[type=checkbox]').forEach((box) => {
      box.addEventListener('change', async () => {
        const li = box.closest('li');
        box.disabled = true;
        try {
          await toggle(li.dataset.id, box.checked);
          await refresh();
        } catch {
          box.checked = !box.checked;
          box.disabled = false;
        }
      });
    });
  }

  refresh();
})();
