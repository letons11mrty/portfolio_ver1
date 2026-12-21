// The working folder and build both run as static files, including over file://.
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {loadEnv} from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const env = loadEnv('production',root,'VITE_');
const html = await readFile(resolve(root,'index.html'),'utf8');
const files = new Set(['index.html', ...Array.from(html.matchAll(/(?:href|src|poster|data-poster|data-old|data-new)="\.\/((?:src|media)\/[^"]+)"/g), match => match[1])]);
for (const file of files) {
  const out = resolve(root,'dist',file);
  await mkdir(dirname(out), {recursive:true});
  await cp(resolve(root,file),out);
}
// Bonくんのページ（bon/ すきま暮らし）。絵や書体はJSやCSSからも読むので、フォルダごと写す
await cp(resolve(root,'bon'),resolve(root,'dist/bon'),{recursive:true});
// bon/ の外（../media/）にあるファイルも、ページが読む分だけ写す
const bonHtml = await readFile(resolve(root,'bon/index.html'),'utf8');
const bonFiles = new Set(Array.from(bonHtml.matchAll(/(?:href|src)="\.\.\/((?:media|src)\/[^"#?]+)"/g), match => match[1]));
for (const file of bonFiles) {
  const out = resolve(root,'dist',file);
  await mkdir(dirname(out), {recursive:true});
  await cp(resolve(root,file),out);
}
if (env.VITE_HACOLIO_DEMO_URL !== undefined || env.VITE_TURNSTILE_SITE_KEY !== undefined) {
  const config = {origin:env.VITE_HACOLIO_DEMO_URL,sitekey:env.VITE_TURNSTILE_SITE_KEY};
  await writeFile(resolve(root,'dist/src/demo-config.js'),'window.portfolioDemo = '+JSON.stringify(config)+';\n');
}
console.log('Created dist/index.html with '+files.size+' local files, and dist/bon/ (+'+bonFiles.size+' shared files).');
