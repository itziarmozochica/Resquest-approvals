// DESIGN SHORTCUT, NOT PART OF THE TASK
// Prototype feedback: point at any part of any screen, leave a comment. Comments are grouped by release and listed,
// with a done checkbox, on the handoff's Versions page. Stored in a Google Sheet through the handoff's
// feedback/apps-script.gs; with no endpoint they stay in this browser (localStorage, read by the handoff on the same site).
// Same tool, "Iteration" mode: point at a part of a screen, pick the production iteration it ships in (1st, 2nd or
// 3rd) and say why. Saved in its own Google Sheet through the handoff's iteration/apps-script.gs (one tab per
// iteration, captures in the Drive folder "R&A iterations") and listed on the handoff's Iteration page.
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

/** Release the current build belongs to: bump it with each new release of the handoff (versions.html #rN). */
export const DESIGN_FEEDBACK_RELEASE = 'r7';
/** Web app URL of the handoff's feedback/apps-script.gs (ends in /exec). Same value as the handoff's feedback-config.js. */
export const DESIGN_FEEDBACK_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx0z2fgwM6LLFSyPnpvX_rNACO-s_tpN4dnRx60AYeHFn8r2IOOeJA3XLpJriprGquw/exec';

/** Web app URL of the handoff's iteration/apps-script.gs (ends in /exec). Same value as RA_ITERATION_ENDPOINT. */
export const DESIGN_ITERATION_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzsrRuXyffzP2Bd17rYKesQJOzaiP43GI3R5a7GuLkplnJGeT7XXJbggZZMtZCXbchlXQ/exec';

/** feedback: a comment for the current release. iteration: the production iteration a part of a screen ships in. */
export type DesignFeedbackKind = 'feedback' | 'iteration';
export type DesignIteration = 1 | 2 | 3;
const ITERATION_LABELS: Record<DesignIteration, string> = { 1: '1st iteration', 2: '2nd iteration', 3: '3rd iteration' };

const LOCAL_KEY = 'ra-handoff-feedback';
const ITERATION_LOCAL_KEY = 'ra-handoff-iteration';
const AUTHOR_KEY = 'ra-handoff-feedback-author';
const IGNORE = '[data-design-feedback-ui]';

const CSS = `
.dfb-picking, .dfb-picking * { cursor: crosshair !important; }
.dfb-hover { outline: 2px solid #0079ca !important; outline-offset: 2px; background-color: rgba(0, 121, 202, 0.06) !important; }
.dfb-flash { outline: 3px solid #f5a623 !important; outline-offset: 3px; }
.dfb-hint { position: fixed; left: 50%; top: 16px; transform: translateX(-50%); z-index: 1001; padding: 10px 16px; border-radius: 999px;
  background: #031419; color: #fff; font: 500 13px/1.3 Montserrat, system-ui, sans-serif; box-shadow: 0 4px 16px rgba(3, 20, 25, 0.25); }
.dfb-pop { position: absolute; z-index: 1001; width: min(360px, calc(100vw - 24px)); padding: 14px; box-sizing: border-box; border: 1px solid #ccd2d8;
  border-radius: 8px; background: #fff; box-shadow: 0 8px 24px rgba(3, 20, 25, 0.18); display: grid; gap: 10px;
  font: 400 14px/1.4 Montserrat, system-ui, sans-serif; color: #031419; }
.dfb-pop .dfb-on { font-size: 12px; color: #536b75; overflow-wrap: anywhere; }
.dfb-pop textarea, .dfb-pop input { width: 100%; box-sizing: border-box; border: 1px solid #ccd2d8; border-radius: 8px; padding: 8px 10px; font: inherit; color: inherit; }
.dfb-pop textarea { min-height: 90px; resize: vertical; }
.dfb-pop .dfb-row { display: flex; justify-content: flex-end; gap: 8px; }
.dfb-pop button { height: 32px; padding: 0 14px; border-radius: 999px; border: 1px solid #ccd2d8; background: #fff; font: 600 13px/1 inherit; font-family: inherit; color: #031419; cursor: pointer; }
.dfb-pop button.dfb-primary { border-color: #0079ca; background: #0079ca; color: #fff; }
.dfb-pop button:disabled { opacity: 0.5; cursor: default; }
.dfb-pop .dfb-title { margin: 0; font-weight: 700; font-size: 14px; }
.dfb-pop label { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: #536b75; }
.dfb-pop select { width: 100%; height: 36px; box-sizing: border-box; border: 1px solid #ccd2d8; border-radius: 8px; padding: 0 10px;
  background: #fff; font: 400 14px/1 Montserrat, system-ui, sans-serif; color: #031419; }
.dfb-pop .dfb-err { margin: 0; font-size: 12.5px; color: #b6003c; }
.dfb-toast { position: fixed; left: 50%; top: 16px; transform: translateX(-50%); z-index: 1001; padding: 10px 16px; border-radius: 999px;
  background: #0b7a3e; color: #fff; font: 500 13px/1.3 Montserrat, system-ui, sans-serif; }
`;

interface FeedbackItem {
  action: 'add';
  release: string;
  page: string;
  /** Full prototype URL of the screen, pointing at the element (?fb=), linked from the sheet. */
  pageUrl: string;
  selector: string;
  label: string;
  author: string;
  comment: string;
  /** PNG data URL of what was pointed at (only sent to the sheet, too big for localStorage). */
  image?: string;
  /** Iteration picks only: production iteration the part ships in. */
  iteration?: DesignIteration;
}

@Injectable({ providedIn: 'root' })
export class DesignFeedbackService {
  readonly #router = inject(Router);
  #picking = false;
  #hovered: HTMLElement | null = null;
  #hint: HTMLElement | null = null;
  #pop: HTMLElement | null = null;
  #popTarget: HTMLElement | null = null;
  #kind: DesignFeedbackKind = 'feedback';

  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        this.stop();
        this.#closePop();
      }
    });
    this.#highlightFromUrl();
  }

  get picking(): boolean {
    return this.#picking;
  }

  /** Mode of the current (or last) pick. */
  get kind(): DesignFeedbackKind {
    return this.#kind;
  }

  toggle(kind: DesignFeedbackKind = 'feedback'): void {
    const sameMode = this.#picking && this.#kind === kind;
    this.stop();
    if (!sameMode) {
      this.start(kind);
    }
  }

  start(kind: DesignFeedbackKind = 'feedback'): void {
    this.#closePop();
    this.#kind = kind;
    this.#picking = true;
    document.body.classList.add('dfb-picking');
    this.#hint = document.createElement('div');
    this.#hint.className = 'dfb-hint';
    this.#hint.setAttribute('data-design-feedback-ui', '');
    this.#hint.textContent =
      kind === 'iteration'
        ? 'Click the part of the screen to assign to an iteration · Esc to cancel'
        : 'Click the part of the screen you want to comment on · Esc to cancel';
    document.body.appendChild(this.#hint);
    document.addEventListener('mouseover', this.#onOver, true);
    document.addEventListener('click', this.#onPick, true);
  }

  stop(): void {
    if (!this.#picking) {
      return;
    }
    this.#picking = false;
    this.#hovered?.classList.remove('dfb-hover');
    this.#hovered = null;
    document.body.classList.remove('dfb-picking');
    this.#hint?.remove();
    this.#hint = null;
    document.removeEventListener('mouseover', this.#onOver, true);
    document.removeEventListener('click', this.#onPick, true);
  }

  readonly #onOver = (event: MouseEvent): void => {
    const target = event.target as HTMLElement;
    if (target.closest(IGNORE)) {
      return;
    }
    this.#hovered?.classList.remove('dfb-hover');
    this.#hovered = target;
    target.classList.add('dfb-hover');
  };

  readonly #onPick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement;
    if (target.closest(IGNORE)) {
      // The dock's own Feedback button: let it toggle the mode off.
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.stop();
    this.#openPop(target);
  };

  #openPop(el: HTMLElement): void {
    this.#closePop();
    el.classList.add('dfb-hover');
    this.#popTarget = el;
    const label = labelOf(el);
    const isIteration = this.#kind === 'iteration';
    const pop = document.createElement('div');
    pop.className = 'dfb-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', isIteration ? 'Assign to an iteration' : 'Leave feedback');
    pop.setAttribute('data-design-feedback-ui', '');
    pop.innerHTML = `
      ${isIteration ? '<p class="dfb-title">Iteration</p>' : ''}
      <div class="dfb-on"></div>
      ${
        isIteration
          ? `<label>Ships in<select data-iteration>
        <option value="1" selected>1st iteration</option>
        <option value="2">2nd iteration</option>
        <option value="3">3rd iteration</option>
      </select></label>`
          : ''
      }
      <textarea placeholder="${isIteration ? 'Why does it ship in this iteration?' : 'What should change?'}" aria-label="Comment"></textarea>
      <input type="text" placeholder="Your name" aria-label="Your name">
      <p class="dfb-err" hidden></p>
      <div class="dfb-row"><button type="button" data-cancel>Cancel</button><button type="button" class="dfb-primary" data-save disabled>Save</button></div>`;
    (pop.querySelector('.dfb-on') as HTMLElement).textContent = `On: ${label}`;
    document.body.appendChild(pop);
    this.#pop = pop;

    const rect = el.getBoundingClientRect();
    const left = Math.min(window.scrollX + rect.left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 12);
    const below = rect.bottom + 8 + pop.offsetHeight < window.innerHeight;
    pop.style.left = `${Math.max(12, left)}px`;
    pop.style.top = `${window.scrollY + (below ? rect.bottom + 8 : Math.max(12, rect.top - pop.offsetHeight - 8))}px`;

    const text = pop.querySelector('textarea') as HTMLTextAreaElement;
    const name = pop.querySelector('input') as HTMLInputElement;
    const save = pop.querySelector('[data-save]') as HTMLButtonElement;
    const err = pop.querySelector('.dfb-err') as HTMLElement;
    name.value = localStorage.getItem(AUTHOR_KEY) ?? '';
    const iterationSelect = pop.querySelector<HTMLSelectElement>('[data-iteration]');
    text.focus();
    text.addEventListener('input', () => (save.disabled = !text.value.trim()));
    (pop.querySelector('[data-cancel]') as HTMLElement).addEventListener('click', () => this.#closePop());
    save.addEventListener('click', async () => {
      save.disabled = true;
      save.textContent = 'Saving…';
      err.hidden = true;
      localStorage.setItem(AUTHOR_KEY, name.value.trim());
      try {
        const page = this.#router.url.split('#')[0];
        const selector = pathOf(el);
        // Capture before closing: the element keeps its blue outline, so the image shows what was pointed at.
        pop.style.visibility = 'hidden';
        const image = (isIteration ? DESIGN_ITERATION_ENDPOINT : DESIGN_FEEDBACK_ENDPOINT) ? await captureOf(el) : undefined;
        const iteration = Number(iterationSelect?.value ?? 1) as DesignIteration;
        pop.style.visibility = '';
        await this.#save({
          action: 'add',
          release: isIteration ? 'iteration' : DESIGN_FEEDBACK_RELEASE,
          iteration: isIteration ? iteration : undefined,
          page,
          pageUrl: screenUrl(page, selector),
          image,
          selector,
          label,
          author: name.value.trim(),
          comment: text.value.trim(),
        });
        this.#closePop();
        this.#toast(isIteration ? `Saved to ${ITERATION_LABELS[iteration]}` : 'Feedback saved');
      } catch {
        err.textContent = 'Not saved. Check your connection and try again.';
        err.hidden = false;
        save.textContent = 'Save';
        save.disabled = false;
      }
    });
  }

  #closePop(): void {
    this.#popTarget?.classList.remove('dfb-hover');
    this.#popTarget = null;
    this.#pop?.remove();
    this.#pop = null;
  }

  async #save(item: FeedbackItem): Promise<void> {
    const iteration = item.iteration !== undefined;
    const endpoint = iteration ? DESIGN_ITERATION_ENDPOINT : DESIGN_FEEDBACK_ENDPOINT;
    const localKey = iteration ? ITERATION_LOCAL_KEY : LOCAL_KEY;
    if (!endpoint) {
      const items = JSON.parse(localStorage.getItem(localKey) ?? '[]') as unknown[];
      const { image: _image, ...rest } = item;
      items.push({ ...rest, id: String(Date.now()), created: new Date().toISOString(), done: false });
      localStorage.setItem(localKey, JSON.stringify(items));
      return;
    }
    // text/plain avoids the CORS preflight that Apps Script cannot answer.
    const response = await fetch(endpoint, { method: 'POST', body: JSON.stringify(item) });
    const data = (await response.json()) as { error?: string };
    if (data.error) {
      throw new Error(data.error);
    }
  }

  #toast(message: string): void {
    const toast = document.createElement('div');
    toast.className = 'dfb-toast';
    toast.setAttribute('data-design-feedback-ui', '');
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }

  /** Opened from the handoff's feedback list (?fb=<selector>): point at the element the comment is about. */
  #highlightFromUrl(): void {
    const selector = new URLSearchParams(window.location.search).get('fb');
    if (!selector) {
      return;
    }
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      let el: Element | null = null;
      try {
        el = document.querySelector(selector);
      } catch {
        clearInterval(timer);
        return;
      }
      if (el || tries > 40) {
        clearInterval(timer);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('dfb-flash');
          setTimeout(() => el?.classList.remove('dfb-flash'), 3000);
        }
      }
    }, 250);
  }
}

/** Prototype URL of a screen that points at an element when opened (see #highlightFromUrl). */
function screenUrl(page: string, selector: string): string {
  const url = new URL(page.replace(/^\//, ''), document.baseURI);
  url.searchParams.set('ofeat', 'project_management_fz');
  url.searchParams.set('fb', selector);
  return url.href;
}

/**
 * PNG of what was pointed at. Small elements (a word, an icon) are shot with their surroundings, up to a block of
 * at least ~240×120, so the image says where on the screen they are. Never wider than 800px. Undefined if it fails.
 */
async function captureOf(el: HTMLElement): Promise<string | undefined> {
  let target: HTMLElement = el;
  for (let i = 0; i < 4 && target.parentElement && target.parentElement !== document.body; i++) {
    const rect = target.getBoundingClientRect();
    if (rect.width >= 240 && rect.height >= 120) {
      break;
    }
    target = target.parentElement;
  }
  try {
    const { domToPng } = await import('modern-screenshot');
    const width = target.getBoundingClientRect().width || 1;
    return await domToPng(target, { scale: Math.min(1, 800 / width), backgroundColor: '#ffffff' });
  } catch {
    return undefined;
  }
}

/** CSS path from <body>, tag:nth-of-type steps, so the handoff can point back at the element. */
function pathOf(el: HTMLElement): string {
  const parts: string[] = [];
  for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) {
    let index = 1;
    for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
      if (sib.tagName === node.tagName) {
        index++;
      }
    }
    parts.unshift(`${node.tagName.toLowerCase()}:nth-of-type(${index})`);
  }
  return ['body', ...parts].join(' > ');
}

function labelOf(el: HTMLElement): string {
  if (el instanceof HTMLImageElement) {
    return `Image: ${el.alt || el.src.split('/').pop()}`;
  }
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const aria = el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? '';
  const value = text || aria;
  return value.length > 90 ? `${value.slice(0, 87)}…` : value || el.tagName.toLowerCase();
}
