import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { browser } from './blog-browser.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html','.png':'image/png','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.xml':'application/xml','.webp':'image/webp','.avif':'image/avif'};
const server=http.createServer((req,res)=>{
 let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(name==='/apps'||name.startsWith('/apps/'))name='/index.html';
 let file=path.resolve(root,'.'+name);
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=process.env.BLOG_TEST_URL || `http://127.0.0.1:${server.address().port}`;
const instance=await browser();const errors=[];
try{
 const page=await instance.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/blog/');assert.equal(await page.locator('h1').innerText(),'Library (1)');assert.equal(await page.locator('.file-table th.date-col').innerText(),'Date published');assert.equal(await page.locator('.file-table td.date-col').innerText(),'Unpublished');assert.deepEqual(await page.locator('.file-table .subject-tag').allTextContents(),['AI','Workflows','Automation']);
 const shellStyles = () => {
   const styles = selector => { const el=document.querySelector(selector), css=getComputedStyle(el);return [el.getBoundingClientRect().height,css.backgroundImage,css.fontSize]; };
   return { title:styles('.title-bar'), toolbar:styles('.tab-toolbar'), menu:styles('.menu-bar'), tab:styles('.tab-button'), sidebar:document.querySelector('.sidebar').getBoundingClientRect().width, menuText:document.querySelector('.menu-bar').textContent.trim().replace(/\s+/g,' '), label:styles('.search-label'), warning:styles('.warning'), actions:styles('.actions-row'), cell:styles('thead th'), status:styles('.status-bar'), tabs:[...document.querySelectorAll('.tab-button')].map(el=>Math.round(el.getBoundingClientRect().x)) };
 };
 const libraryShell = await page.evaluate(shellStyles);
 await page.locator('[data-file-details]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#file-details h3').innerText(),'Follow the flow.');assert.equal(await page.locator('[data-file-details]').getAttribute('aria-pressed'),'true');
 await page.locator('.file-row').click();await page.waitForURL('**/blog/reader-preview/');
 assert.equal(await page.locator('meta[property="og:type"]').getAttribute('content'),'article');
 assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex, follow');
 assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),'https://vibesonvibesonvibes.com/blog/assets/reader-preview-og.png');
 assert.equal(await page.locator('.article-origin a').count(),0);assert(await page.locator('.article-origin .x-pending').isVisible());
 assert(await page.locator('#flow-notes').isVisible());assert(!(await page.locator('#flow-training').isVisible()));
 await page.locator('[data-flow="publishing"]').click();await page.locator('[data-step="publishing-3"]').click();assert(await page.locator('#step-publishing-3').isVisible());assert((await page.locator('#step-publishing-3').innerText()).includes('approve'));
 await page.locator('#flow-reset').click();assert(!(await page.locator('#step-publishing-3').isVisible()));await page.locator('#flow-next').focus();await page.keyboard.press('Enter');assert(await page.locator('#step-publishing-0').isVisible());
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.testCopied=text}}));
 await page.locator('.share-panel summary').click();await page.locator('[data-share-source="x"]').click();const shared=new URL(await page.evaluate(()=>window.testCopied));assert.equal(shared.searchParams.get('utm_source'),'x');assert.equal(shared.searchParams.get('utm_medium'),'social');assert.equal(shared.hash,'#try-it');
 await page.locator('[data-share-source="linkedin"]').click();assert.equal(new URL(await page.evaluate(()=>window.testCopied)).searchParams.get('utm_source'),'linkedin');
 await page.locator('[data-copy-link]').click();assert.equal(await page.evaluate(()=>window.testCopied),'https://vibesonvibesonvibes.com/blog/reader-preview/');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));await page.locator('[data-copy-section]').click();assert(await page.locator('#copy-fallback').isVisible());assert((await page.locator('#copy-url').inputValue()).endsWith('#try-it'));
 await page.goto(base+'/blog/');await page.screenshot({path:path.join(os.tmpdir(),'vibe-blog-library.png'),fullPage:true});
 await page.goto(base+'/blog/reader-preview/');await page.locator('[data-step="notes-3"]').click();await page.screenshot({path:path.join(os.tmpdir(),'vibe-blog-reader.png'),fullPage:true});
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});for(const route of ['/blog/','/blog/reader-preview/']){await page.goto(base+route);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Horizontal overflow at ${width}: ${route}`);}}
 const mobile=await instance.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base+'/blog/');await mobile.locator('[data-file-details]').tap();assert(await mobile.locator('#file-details h3').isVisible());assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await mobile.screenshot({path:path.join(os.tmpdir(),'vibe-blog-mobile-library.png'),fullPage:true});const requests=[];mobile.on('request',r=>requests.push(r.url()));await mobile.goto(base+'/blog/reader-preview/#try-it');await mobile.locator('[data-flow="attention"]').tap();await mobile.locator('[data-step="attention-2"]').tap();assert(await mobile.locator('#step-attention-2').isVisible());assert(requests.every(url=>url.startsWith(base)||url.startsWith('data:')),'Unexpected external requests');await mobile.screenshot({path:path.join(os.tmpdir(),'vibe-blog-mobile.png'),fullPage:true});
 const noJS=await instance.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await noJS.goto(base+'/blog/reader-preview/');assert.equal(await noJS.locator('.flow-panel:visible').count(),4);assert.equal(await noJS.locator('.step-description:visible').count(),20);assert(await noJS.locator('#human-decision').isVisible());
 await page.goto(pathToFileURL(path.join(root,'blog/reader-preview/index.html')).href);await page.locator('[data-flow="training"]').click();assert(await page.locator('#flow-training').isVisible());
 await page.locator('.reader-end a').first().click();await page.waitForURL('**/blog/index.html');await page.locator('.file-row').click();await page.waitForURL('**/blog/reader-preview/index.html');
 await page.goto(pathToFileURL(path.join(root,'index.html')).href+'#app/search');await page.locator('#music-play').waitFor();assert.equal(await page.locator('#explore-blog').getAttribute('href'),'blog/index.html');await page.locator('a.tab-button[href="blog/index.html"]').click();await page.waitForURL('**/blog/index.html');
 await page.goto(base+'/apps/');assert.deepEqual(await page.evaluate(shellStyles),libraryShell,'Main app and blog shell must match');assert.equal(await page.getByRole('button',{name:'Launch',exact:true}).count(),0);assert.equal(await page.locator('#explore-blog').getAttribute('href'),'blog/');await page.waitForTimeout(1200);await page.screenshot({path:path.join(os.tmpdir(),'vibe-app-navigation.png')});await page.locator('#explore-blog').click();await page.waitForURL('**/blog/');await page.goto(base+'/apps/');await page.locator('a.tab-button[href="blog/"]').click();await page.waitForURL('**/blog/');
 for(const slug of ['library','reader-preview']){const png=fs.readFileSync(path.join(root,`blog/assets/${slug}-og.png`));assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);const response=await page.request.get(base+`/blog/assets/${slug}-og.png`);assert.equal(response.status(),200);assert(response.headers()['content-type'].includes('image/png'));}
 assert(!(await (await page.request.get(base+'/sitemap.xml')).text()).includes('/blog/reader-preview/'));
 assert(!(await (await page.request.get(base+'/blog/feed.xml')).text()).includes('<item>'));

 // Match the user's split-pane width, not only full desktop and phone sizes.
 await page.setViewportSize({width:690,height:854});
 const geometry = () => {
   const box = selector => { const r=document.querySelector(selector).getBoundingClientRect(); return {y:Math.round(r.y),height:Math.round(r.height)}; };
   return {strip:box('.search-tabbar'),warning:box('.warning'),table:box('thead'),row:box('tbody tr'),actions:box('.actions-row'),lower:box('.file-details-panel, .downloads-panel'),tabs:[...document.querySelectorAll('.tab-button')].map(el=>Math.round(el.getBoundingClientRect().x))};
 };
 await page.goto(base+'/blog/');const compactBlog=await page.evaluate(geometry);
 await page.locator('#library-filter-toggle').click();assert(await page.locator('.archive-sidebar').isVisible());
 await page.locator('[data-file-filter="published"]').click();assert(await page.locator('#empty-files').isVisible());assert(!(await page.locator('[data-open-selected]').isVisible()));
 await page.locator('#library-filter-toggle').click();await page.locator('[data-file-filter="all"]').click();assert(await page.locator('[data-open-selected]').isVisible());
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.testCopied=text}}));
 await page.locator('[data-copy-selected]').click();assert.equal(await page.evaluate(()=>window.testCopied),'https://vibesonvibesonvibes.com/blog/reader-preview/');
 const downloadEvent=page.waitForEvent('download');await page.locator('[data-save-selected]').click();const download=await downloadEvent;assert.equal(download.suggestedFilename(),'reader-preview.html');assert(fs.readFileSync(await download.path(),'utf8').includes('Follow the flow.'));
 await page.screenshot({path:path.join(os.tmpdir(),'vibe-blog-compact.png'),fullPage:true});
 await page.goto(base+'/apps/');await page.waitForTimeout(1200);const compactApp=await page.evaluate(geometry);await page.screenshot({path:path.join(os.tmpdir(),'vibe-app-compact.png'),fullPage:true});
 assert.deepEqual(compactBlog,compactApp,'Split-pane library proportions must match the app');


 // Hard invariant: catalogue ratings drive both visible stars and development bars.
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(base+'/apps/');
 const assertReadiness = async () => {
   const values = await page.evaluate(() => {
     const projects = apps.filter(app => app.type !== 'skill');
     return {
       count:document.querySelectorAll('#downloads-body tr').length,
       rows:projects.map(app => {
         const index=apps.indexOf(app);
         const stars=document.querySelector(`#results-body tr[data-index="${index}"] .quality-cell`);
         const row=document.querySelector(`#downloads-body tr[data-index="${index}"]`);
         const bar=row?.querySelector('[role="progressbar"]');
         const fill=row?.querySelector('.progress-fill');
         return {name:app.name,score:app.quality,
           stars:stars ? [...stars.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').split('★').length-1 : null,
           emptyStars:stars?.querySelectorAll('.star-empty').length,
           bottomName:row?.cells[0].textContent,status:row?.cells[2].textContent,
           label:fill?.textContent,width:fill?.style.width,value:bar?.getAttribute('aria-valuenow')};
       })
     };
   });
   assert.equal(values.count,values.rows.length,'Every non-skill project needs a derived readiness bar');
   for(const row of values.rows){
     assert.equal(row.bottomName,row.name);assert.equal(row.stars,row.score,`${row.name}: star rating`);
     assert.equal(row.emptyStars,5-row.score);assert.equal(row.label,`${row.score}/5`,`${row.name}: progress label`);
     assert.equal(row.status,`Readiness ${row.score}/5`);assert.equal(row.width,`${row.score*20}%`,`${row.name}: progress width`);
     assert.equal(row.value,String(row.score));
   }
 };
 await assertReadiness();
 const originalScore=await page.evaluate(()=>apps[0].quality);
 try {
   for(const score of [0,1,2,3,4,5]){
     await page.evaluate(score=>{apps[0].quality=score;renderResults();renderDownloads();},score);
     await assertReadiness();
   }
 } finally {
   await page.evaluate(score=>{apps[0].quality=score;renderResults();renderDownloads();},originalScore);
 }
 assert.deepEqual(errors,[]);
 // Exercise publishing with a fixture outside the project; never publish test content.
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'vibe-blog-build-'));
 try{fs.cpSync(path.join(root,'blog-src'),path.join(temp,'blog-src'),{recursive:true});fs.mkdirSync(path.join(temp,'scripts'));fs.cpSync(path.join(root,'css'),path.join(temp,'css'),{recursive:true});fs.mkdirSync(path.join(temp,'images/ui'),{recursive:true});fs.copyFileSync(path.join(root,'images/ui/blog-file.svg'),path.join(temp,'images/ui/blog-file.svg'));fs.copyFileSync(path.join(root,'images/aku-aku.png'),path.join(temp,'images/aku-aku.png'));fs.copyFileSync(path.join(root,'scripts/build-blog.mjs'),path.join(temp,'scripts/build-blog.mjs'));fs.copyFileSync(path.join(root,'sitemap.xml'),path.join(temp,'sitemap.xml'));fs.copyFileSync(path.join(root,'index.html'),path.join(temp,'index.html'));const fixture={slug:'test-post',status:'published',title:'Test & title',description:'Static fixture',category:'Test',tags:['AI & tools','Research'],date:'2026-10-13',body:'test-post.html',xArticleUrl:'https://x.com/i/article/123456789',sections:[{id:'text',title:'Text'}]};fs.writeFileSync(path.join(temp,'blog-src/articles/test-post.json'),JSON.stringify(fixture));fs.writeFileSync(path.join(temp,'blog-src/articles/test-post.html'),'<h2 id="text">Text</h2><p>Complete fixture text.</p>');execFileSync(process.execPath,[path.join(temp,'scripts/build-blog.mjs')]);assert(fs.readFileSync(path.join(temp,'blog/index.html'),'utf8').includes('Test &amp; title'));assert(fs.readFileSync(path.join(temp,'blog/feed.xml'),'utf8').includes('<item>'));assert(fs.readFileSync(path.join(temp,'sitemap.xml'),'utf8').includes('/blog/test-post/'));const output=fs.readFileSync(path.join(temp,'blog/test-post/index.html'),'utf8');assert(output.includes('Complete fixture text.'));assert(output.includes('AI &amp; tools'));assert(output.includes('class="article-tags"'));assert(output.includes('application/ld+json'));assert(!output.includes('noindex'));assert(output.includes('href="https://x.com/i/article/123456789"'));assert(output.indexOf('Read on X')<output.indexOf('class="article-body"'));assert(!output.includes('Not published on X yet.'));await noJS.goto(pathToFileURL(path.join(temp,'blog/test-post/index.html')).href);assert.equal(await noJS.locator('.article-origin a').getAttribute('href'),fixture.xArticleUrl);assert(await noJS.locator('.article-origin a').isVisible());await page.goto(pathToFileURL(path.join(temp,'blog/index.html')).href);assert.equal(await page.locator('[data-file="test-post"] .date-col time').innerText(),'13 Oct 2026');assert.deepEqual(await page.locator('[data-file="test-post"] .subject-tag').allTextContents(),['AI & tools','Research']);await page.locator('[data-file-details="reader-preview"]').click();assert.equal(await page.locator('#file-details h3').innerText(),'Follow the flow.');await page.locator('[data-file-details="test-post"]').click();assert.equal(await page.locator('#file-details h3').innerText(),'Test & title');assert.equal(await page.locator('[data-open-selected]').getAttribute('href'),await page.locator('#file-details a').getAttribute('href'));await page.locator('[data-open-selected]').click();await page.waitForURL('**/blog/test-post/index.html');await page.goBack();await page.locator('[data-file-details="test-post"]').click();assert((await page.locator('#file-details a').getAttribute('href')).endsWith('/blog/test-post/index.html'));execFileSync(process.execPath,[path.join(temp,'scripts/build-blog.mjs')]);assert.equal(output,fs.readFileSync(path.join(temp,'blog/test-post/index.html'),'utf8'));}finally{fs.rmSync(temp,{recursive:true,force:true});}
 console.log('Blog checks passed: responsive layouts, touch/keyboard workflow, static/offline reading, clipboard fallback + UTM links, source metadata + PNGs, disabled tracking, project navigation, shared readiness stars/bars, RSS/sitemap and article publishing fixture.');
}finally{await instance.close();await new Promise(resolve=>server.close(resolve));}
