// Klipperommet (README, "A word clicked"): on a page without parts (Om oss), the field each word comes from, said only in the room's
// drawing: its place from the top of the content file, after a slash ("/team.0.name"), as a course page's own fields say theirs
// (deler.ts, siden). On every page made when the site is built these give nothing. Held to the form by checks/felt.spec.ts.
// Spread on the element that shows the words: <p {...f('mission')}>
// What a page shows of another of the room's pages (the contact details in every footer, the supporters' logos on Om oss) says which one
// instead (data-side), and a click there opens it: side, the room's name for that page; here, true on that page itself.
export const feltet = (locals: App.Locals, side = '', here = true) => (...place: (string | number)[]): { 'data-felt'?: string; 'data-side'?: string } =>
  !locals.felt ? {} : here ? { 'data-felt': `/${place.join('.')}` } : { 'data-side': side };
