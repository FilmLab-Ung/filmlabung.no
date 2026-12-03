// Puts a new drawing of the page into the room's frame, changing only what changed (Klipperommet's plan, choice 2): the parts, the
// top and the list of what visitors don't see yet are each compared, as HTML, with the drawing before. One that is the same stays
// the very same element, so a film playing in it plays on and nothing in it restarts; one that changed is swapped for its new copy,
// which starts by itself (custom elements: README, "The parts' scripts"). The page's colour and heading style are the course
// page's own attributes, and change in place.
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

  // Make the children of live the children of next, keeping each one that is the same. The course page itself is kept, and done
  // the same way one level down.
  function match(live: Element, next: Element) {
    const old = children(live);
    let k = 0;
    for (const node of children(next)) {
      const course = node.matches('.course'), id = course ? '' : key(node);
      const i = old.findIndex((el, j) => j >= k && (course ? el.matches('.course') : keys.get(el) === id));
      if (i >= 0) {
        old.slice(k, i).forEach(el => el.remove());   // gone from the page, or changed and already put in its place
        k = i + 1;
        if (course) { attributes(old[i], node); match(old[i], node); }
        continue;
      }
      const copy = live.ownerDocument.importNode(node, true);
      for (const s of copy.querySelectorAll('script')) s.remove();
      keys.set(copy, id);
      live.insertBefore(copy, old[k] ?? null);
    }
    old.slice(k).forEach(el => el.remove());
  }

  return {
    // A new drawing of the same page
    update(next: Document) {
      const head = new Set([...live.head.children].map(el => el.outerHTML));
      for (const el of next.head.querySelectorAll(':scope > link, :scope > style')) if (!head.has(el.outerHTML)) live.head.append(live.importNode(el, true));
      live.title = next.title;
      match(live.body.querySelector('main')!, next.body.querySelector('main')!);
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

function attributes(el: Element, from: Element) {
  for (const { name } of [...el.attributes]) if (!from.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of from.attributes) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}
