// Puts a new drawing of the page into the room's frame, changing only what changed (Klipperommet's plan, choice 2): the parts, the
// top and the list of what visitors don't see yet are each compared, as HTML, with the drawing before. One that is the same stays
// the very same element, so a film playing in it plays on and nothing in it restarts; one that changed is swapped for its new copy,
// which starts by itself (custom elements: README, "The parts' scripts"). A part moved is the only one put in anew: the longest run
// of parts that kept their order stays. The page's colour and heading style are the course page's own attributes, and change in
// place.
// Scripts are taken out of the copies: each kind's script runs once per page (a second customElements.define throws). A script the
// page hasn't run yet (the first part of a kind, a look with a script of its own) is added once, and so is a new font.

// A drawing as the room shows it: without the hidden pages' strip ("Forhåndsvisning av kurset"), as the room is a draft anyway
export function prepare(html: string) {
  const page = new DOMParser().parseFromString(html, 'text/html');
  page.querySelector('.course > .strip')?.remove();
  return page;
}

// What a part is compared by: its HTML without its scripts, which are only in the first part of each kind
const key = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  for (const s of copy.querySelectorAll('script')) s.remove();
  return copy.outerHTML;
};
const script = (s: HTMLScriptElement) => s.getAttribute('src') ?? s.textContent ?? '';
const children = (el: Element) => [...el.children].filter(c => c.localName !== 'script');

// live: the frame's page, just loaded from drawn, the drawing it was made from
export function framed(live: Document, drawn: Document) {
  const keys = new WeakMap<Element, string>(), ran = new Set([...drawn.scripts].map(script));
  // What each element came from, read off the drawing: the scripts in the frame have changed the elements themselves since
  const remember = (el: Element, from: Element) => children(el).forEach((c, i) => {
    const source = children(from)[i];
    if (source) c.matches('.course') ? remember(c, source) : keys.set(c, key(source));
  });
  remember(live.body.querySelector('main')!, drawn.body.querySelector('main')!);
  // The header and the footer show some of a page's content too (Kalender's hours, the contact details)
  const round = new Map(['body > header', 'body > footer'].map(sel => [sel, drawn.querySelector(sel)?.outerHTML]));

  // Make the children of live the children of next, keeping the longest run of them, in order, that is the same; the rest go, and
  // a new copy is put in for each of next's that has none. The course page itself is kept, and done the same way one level down.
  // Anything the room put on the page of its own (a hidden part's band) has nothing it came from, so it goes too, until put back.
  function match(live: Element, next: Element) {
    const old = children(live), news = children(next);
    const id = (el: Element, fresh: boolean) => el.matches('.course') ? '.course' : fresh ? key(el) : keys.get(el);
    const kept = same(old.map(el => id(el, false)), news.map(el => id(el, true)));   // old's place → next's place
    const from = new Map([...kept].map(([i, j]) => [j, old[i]]));
    old.forEach((el, i) => { if (!kept.has(i)) el.remove(); });
    // From the end, so each new copy goes in front of the one after it
    let after: Element | null = null;
    for (let j = news.length - 1; j >= 0; j--) {
      const node = news[j], el = from.get(j);
      if (el) {
        after = el;
        if (node.matches('.course')) { attributes(after, node); match(after, node); }
        continue;
      }
      const copy = live.ownerDocument.importNode(node, true);
      for (const s of copy.querySelectorAll('script')) s.remove();
      keys.set(copy, key(node));
      live.insertBefore(copy, after);
      after = copy;
    }
  }

  return {
    // A new drawing of the same page
    update(next: Document) {
      const head = new Set([...live.head.children].map(el => el.outerHTML));
      for (const el of next.head.querySelectorAll(':scope > link, :scope > style')) if (!head.has(el.outerHTML)) live.head.append(live.importNode(el, true));
      live.title = next.title;
      match(live.body.querySelector('main')!, next.body.querySelector('main')!);
      for (const [sel, was] of round) {
        const el = next.querySelector(sel);
        if (!el || el.outerHTML === was) continue;
        round.set(sel, el.outerHTML);
        const copy = live.importNode(el, true);
        for (const s of copy.querySelectorAll('script')) s.remove();
        live.querySelector(sel)?.replaceWith(copy);
      }
      for (const s of next.scripts) {
        if (ran.has(script(s))) continue;
        ran.add(script(s));
        const run = live.createElement('script');
        for (const { name, value } of s.attributes) run.setAttribute(name, value);
        run.textContent = s.textContent;
        live.body.append(run);
      }
    },
  };
}

// The longest run of a's in b's order (a longest common subsequence: a few dozen parts at most): which of a stays, and where in b
function same(a: (string | undefined)[], b: (string | undefined)[]) {
  const n = a.length, m = b.length, run = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    run[i][j] = a[i] !== undefined && a[i] === b[j] ? run[i + 1][j + 1] + 1 : Math.max(run[i + 1][j], run[i][j + 1]);
  const kept = new Map<number, number>();
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] !== undefined && a[i] === b[j]) kept.set(i++, j++);
    else if (run[i + 1][j] >= run[i][j + 1]) i++;
    else j++;
  }
  return kept;
}

function attributes(el: Element, from: Element) {
  for (const { name } of [...el.attributes]) if (!from.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of from.attributes) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}
