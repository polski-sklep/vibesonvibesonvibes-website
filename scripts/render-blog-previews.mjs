import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser } from './blog-browser.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'blog-src/preview-manifest.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blogIcon = fs.readFileSync(path.join(root, 'images/ui/blog-file.svg'), 'utf8');
const shellCSS = fs.readFileSync(path.join(root, 'css/vibewire-shell.css'), 'utf8');
const instance = await browser();
try {
  const page = await instance.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  for (const item of manifest) {
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${shellCSS}*{box-sizing:border-box}body{margin:0;padding:30px;background:#d4d1c2;font-family:Tahoma,Verdana,Arial,sans-serif;color:#111}.window{height:570px;border:2px solid #747568;background:#ece9d8;box-shadow:3px 3px #969789}.title{height:54px;padding:12px 20px;background:var(--lw-title-gradient);color:#fff;font-size:23px;font-weight:bold;display:flex;align-items:center;gap:12px}.dot{width:27px;height:27px;border-radius:50%;background:radial-gradient(circle at 33% 30%,#e1ff9c,#8abc39 60%,#65951d);border:1px solid #537d1c}.tabs{padding:13px 22px;border-bottom:2px solid #aaa;background:linear-gradient(var(--lw-toolbar-top),var(--lw-toolbar-bot));font-size:19px}.blog-icon{width:18px;height:18px;vertical-align:-2px;margin-right:5px;image-rendering:pixelated}.active{display:inline-block;padding:8px 20px;background:white;border:1px solid #999;font-weight:bold;margin-right:24px}.main{display:grid;grid-template-columns:150px 1fr;height:376px}.side{border-right:1px solid #aaa;background:#f5f3ec;padding:24px 14px;font-size:15px;color:#4c563a}.selected{background:#3169c6;color:white;padding:11px;margin:0 -14px 20px}.file{background:white;padding:34px 40px}.category{color:#56772a;text-transform:uppercase;font-weight:bold;font-size:15px;letter-spacing:2px}.headline{font-size:55px;line-height:1.1;font-weight:bold;letter-spacing:0;margin:18px 0 22px;max-width:825px}.badge{display:inline-block;background:#fff8d0;border:1px solid #d6c25d;padding:10px 15px;font-size:17px}.footer{padding:13px 20px;border-top:2px solid #999;font-size:17px;color:#4a503e;display:flex;justify-content:space-between}</style></head><body><div class="window"><div class="title"><span class="dot"></span>vibesonvibesonvibes.com</div><div class="tabs"><span class="active">${blogIcon} Blog / Library</span>Shared files</div><div class="main"><div class="side"><div class="selected">Shared files</div>Full text<br><br>Interactive<br><br>By Jacob</div><div class="file"><div class="category">${escape(item.category)}</div><h1 class="headline">${escape(item.title)}</h1><span class="badge">${item.preview ? 'Reader preview · Not a published article' : 'Full article + interactive files'}</span></div></div><div class="footer"><span>vibewire · Blog</span><span>${item.preview ? 'PREVIEW' : 'vibesonvibesonvibes.com/blog'}</span></div></div></body></html>`);
    const fits = await page.locator('.headline').evaluate(el => el.getBoundingClientRect().bottom < 450);
    if (!fits) await page.locator('.headline').evaluate(el => el.style.fontSize = '43px');
    if (await page.locator('.headline').evaluate(el => el.getBoundingClientRect().bottom > 453)) throw new Error(`Preview title is too long: ${item.slug}`);
    await page.screenshot({path:path.join(root,`blog/assets/${item.slug}-og.png`),type:'png'});
    console.log(`Rendered 1200×630 preview: ${item.slug}`);
  }
} finally { await instance.close(); }
