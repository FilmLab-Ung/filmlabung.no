// A quote's words as the page shows them: the quote marks are the page's («»), so any the editor typed round them are taken off and
// never doubled. Shared by the page (deler.ts) and Klipperommet's room, which lets her type in a quote on the page as it shows it.
export const unquote = (s: string) => s.trim().replace(/^[«"“”']+|[»"“”']+$/g, '').trim();
