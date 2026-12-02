// Run by .github/workflows/mal.yml when someone presses "Start fra en mal" in a course form (.pages.yml): replaces the parts in
// that form's file with the template's (src/lib/maler.ts, apply, which turns away anything but a template from its fixed list,
// in the form it is made for). Tells the next step which file changed and which template it was. README, "The templates".
// On the Mac, without GitHub: PAYLOAD='{"inputs":{"mal":"kort"},"context":{"name":"kurs"}}' node .github/mal.ts
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { apply } from '../src/lib/maler.ts';

const { file, text, template } = apply(process.env.PAYLOAD ?? '', f => readFileSync(f, 'utf8'));
writeFileSync(file, text);
const out = [`fil=${file}`, `mal=${template.name}`].join('\n') + '\n';
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, out);
console.log(`The parts in ${file} are now the template «${template.name}».`);
