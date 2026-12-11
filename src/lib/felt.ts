// Klipperommet (README, "A word clicked"): on a page without parts (Om oss), the field each word comes from, said only in the room's
// drawing: its place from the top of the content file, after a slash ("/team.0.name"), as a course page's own fields say theirs
// (deler.ts, siden). On every page made when the site is built these give nothing. Held to the form by checks/felt.spec.ts.
// Spread on the element that shows the words: <p {...f('mission')}>
export const feltet = (locals: App.Locals) => (...place: (string | number)[]): { 'data-felt'?: string } => locals.felt ? { 'data-felt': `/${place.join('.')}` } : {};
