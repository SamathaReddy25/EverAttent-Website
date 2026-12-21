import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const pub = join(root, 'public');
const read = path => readFileSync(join(pub, path), 'utf8');
const slugs = ['restaurants','apartments','salons','clinics','home-services','automotive','professional-services','retail','hospitality','custom-solutions','about','privacy'];
const expected = ['index.html','404.html',...slugs.map(s => `${s}/index.html`)];
const files = readdirSync(pub, {recursive:true}).filter(f => f.endsWith('.html')).sort();
assert.deepEqual(files, [...expected].sort(), 'Unexpected or missing HTML pages');
const config = JSON.parse(readFileSync(join(root,'wrangler.jsonc'),'utf8'));
assert.equal(config.assets.directory,'./public');
assert.equal(config.assets.not_found_handling,'404-page');
assert.equal(config.assets.html_handling,'auto-trailing-slash');
const anchors = new Map(files.map(f => [f, new Set([...read(f).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))]));
let links = 0;
for (const f of files) {
  const html = read(f);
  assert.match(html, /<link[^>]*href="\/assets\/site\.css"[^>]*rel="stylesheet"/);
  assert.match(html, /<meta[^>]*name="viewport"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  for (const [,raw] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (/^(mailto:|tel:|https?:|data:)/.test(raw)) continue;
    const base = new URL('/'+f,'https://everattent.com');
    const url = new URL(raw,base);
    let path = decodeURIComponent(url.pathname).replace(/^\//,'');
    if (!path || path.endsWith('/')) path += 'index.html';
    const target = resolve(pub,path);
    assert.ok(target.startsWith(pub+'/') && existsSync(target) && statSync(target).isFile(), `${f}: missing ${raw}`);
    if (url.hash && path.endsWith('.html')) assert.ok(anchors.get(path)?.has(decodeURIComponent(url.hash.slice(1))),`${f}: missing fragment ${raw}`);
    links++;
  }
}
for (const path of ['assets/site.css','assets/favicon.svg','assets/logo-dark.png','assets/favicon.ico','assets/gmail-profile.png','_headers','_redirects','robots.txt','sitemap.xml']) assert.ok(existsSync(join(pub,path)),`Missing ${path}`);
assert.match(read('assets/site.css'), /\.hero-grid\{/);
assert.match(read('assets/site.css'), /\.all-industries\{/);
assert.match(read('_headers'), /Content-Security-Policy:/);
assert.match(read('_headers'), /X-Content-Type-Options: nosniff/);
for(const slug of slugs) assert.ok(read('_redirects').includes(`/${slug}.html /${slug}/ 301`),`Missing redirect for ${slug}`);
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual([...urls].sort(), ['https://everattent.com/',...slugs.map(s=>`https://everattent.com/${s}/`)].sort());
assert.ok(read('robots.txt').includes('Sitemap: https://everattent.com/sitemap.xml'));
assert.ok(!readdirSync(pub,{recursive:true}).some(p=>/(^|\/)(\.env|\.git|\.dev\.vars)(\.|\/|$)/.test(p)), 'Sensitive file in public directory');
// Support chat: present on every page, allowed by the CSP, talking only to the configured API.
assert.ok(existsSync(join(pub,'assets/support-chat.js')),'Missing support chat script');
const chatTag = /<script src="\/assets\/support-chat\.js" data-api="(https:\/\/[a-z0-9.-]+)" defer><\/script>/;
const apis = new Set(files.map(f => { const m = read(f).match(chatTag); assert.ok(m, `${f}: support chat script missing`); return m[1]; }));
assert.equal(apis.size, 1, 'All pages must use the same support API');
const csp = read('_headers').match(/Content-Security-Policy: (.*)/)[1];
assert.match(csp, /script-src 'self';/, 'CSP must allow only same-origin scripts');
assert.ok(csp.includes(`connect-src 'self' ${[...apis][0]};`), 'CSP connect-src must allow exactly the support API');
const chat = read('assets/support-chat.js');
assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage|document\.cookie/.test(chat), 'Chat must not use HTML injection, eval, storage or cookies');
// Testimonials: hidden unless every entry carries written consent (never invented quotes).
const home = read('index.html');
const t = home.match(/<section[^>]*id="testimonials"[^>]*>[\s\S]*?<\/section>/);
assert.ok(t, 'Testimonials section missing');
if (!/\shidden(="")?[\s>]/.test(t[0].split('>')[0] + '>')) {
  const quotes = [...t[0].matchAll(/<figure class="testimonial"([^>]*)>/g)];
  assert.ok(quotes.length > 0 && quotes.every(q => /data-consent="written"/.test(q[1])), 'Visible testimonials need data-consent="written" on every quote');
}
assert.ok(read('privacy/index.html').includes('support chat'), 'Privacy page must describe the support chat');
// Demo video: labelled as a demo, with a transcript, small enough for the page.
assert.ok(home.includes('fictional salon') && home.includes('class="transcript"'), 'Demo video needs its demo label and transcript');
assert.ok(statSync(join(pub,'assets/everattent-demo.mp4')).size < 5_000_000, 'Demo video should stay under 5 MB');
console.log(`PASS: ${files.length} HTML pages, ${links} internal links/assets, sitemap, redirects, headers and Wrangler configuration.`);
