import { readdirSync } from 'node:fs';
const root = new URL('..', import.meta.url), js = (d) => readdirSync(new URL(d, root)).filter((f) => /\.m?js$/.test(f)).map((f) => d + f);
export const sources = () => ['index.html', 'style.css', 'bac.css', 'themes.css', 'salon.css', 'skins.css', ...js('js/'), ...js('js/bac/'), ...js('js/banque/'), ...js('js/imposteur/'), ...js('js/salon/'), ...js('vendor/'), 'tools/compat.mjs', 'tools/compat-runtime.js'].sort();
