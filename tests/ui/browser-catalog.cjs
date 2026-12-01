/* Catalogue interactions + actual screenshots. Screenshots are evidence,
not a claim of pixel equivalence to a reference OS. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve('src/main/webapp'),mode=process.env.ENYO_MODE||'source',output=path.resolve('ui-visuals',mode);
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}let data=fs.readFileSync(p);if(p.endsWith('showcase.html')&&mode==='build')data=data.toString().replace('debug=true','build=true');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(p)]||'application/octet-stream');res.end(data);});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>{errors.push(String(e.stack||e));console.error(e.stack||e);});await page.goto('http://127.0.0.1:'+server.address().port+'/showcase.html');
 const nav=page.getByRole('region',{name:'Каталог Enyo'});await nav.waitFor();assert.equal(await nav.locator('.luna-catalog-filters button').count(),11);assert(await page.locator('[data-catalog]').count()>=20);
 await nav.getByRole('button',{name:'Контролы',exact:true}).click();
 assert(await page.locator('[data-catalog=controls]:visible').count()>=2);assert.equal(await page.locator('[data-catalog=motion]:visible').count(),0);
 await nav.getByRole('button',{name:'Все',exact:true}).click();
 await nav.getByLabel('Фильтр каталога').fill('SlidingPane');assert(await page.locator('[data-catalog]:visible').count()>0);await nav.getByLabel('Фильтр каталога').fill('');
 const settings=nav.getByLabel('Отрисовка',{exact:true});await settings.selectOption('original');assert.equal(await page.locator('html').getAttribute('data-luna-rendering'),'original');assert(!(await page.locator('html').evaluate(n=>n.classList.contains('luna-enhanced'))));
 await settings.selectOption('vector');assert.equal(await page.locator('html').getAttribute('data-luna-rendering'),'vector');
 const materials=await page.evaluate(()=>{const h=document.createElement('div');document.body.appendChild(h);const c=new enyo.CheckBox({checked:true});c.renderInto(h);c.removeClass('enyo-fit');const n=c.hasNode(),vector=getComputedStyle(n,'::after').opacity==='1';c.setChecked(false);const unchecked=getComputedStyle(n,'::after').opacity==='0';c.destroy();h.remove();return {vector,unchecked};});assert.deepEqual(materials,{vector:true,unchecked:true});
 await settings.selectOption('enhanced');
 await page.getByRole('button',{name:'Контекстное окно',exact:true}).click();await page.getByRole('dialog',{name:'Контекстное окно'}).waitFor();await page.getByRole('button',{name:'Первое действие',exact:true}).click();await page.getByText('Декоратор: one',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Контекстное окно',exact:true}).getAttribute('aria-expanded'),'false');
 await page.getByRole('button',{name:'Сменить Flexbox',exact:true}).click();await page.getByText('Flexbox: modern',{exact:true}).waitFor();await page.getByRole('button',{name:'Сменить Flexbox',exact:true}).click();
 await page.getByRole('button',{name:'Выделить все компоненты',exact:true}).click();await page.getByText('Секционный выбор: 5',{exact:true}).waitFor();await page.getByRole('button',{name:'Снять выделение компонентов',exact:true}).click();await page.getByText('Секционный выбор: 0',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Сменить составные части',exact:true}).click();await page.getByText('Состояние B',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Уничтожить в движении',exact:true}).click();await page.getByText('Контрол уничтожен во время перехода',{exact:true}).waitFor();
 // Browser-derived measurements corresponding to the research's structural principles.
 const result=await page.evaluate(()=>{const root=document.documentElement,s=getComputedStyle(root),card=document.querySelector('[data-catalog=controls]'),radio=document.querySelector('.enyo-radiogroup'),empty=document.querySelector('.luna-empty-symbol .luna-icon');return {cardRadius:parseFloat(getComputedStyle(card).borderRadius),section:parseFloat(s.getPropertyValue('--luna-section-height')),row:parseFloat(s.getPropertyValue('--luna-row-height')),segmentRadius:parseFloat(getComputedStyle(radio).borderRadius),emptyGlyph:empty.getBoundingClientRect().width};});
 assert.equal(result.cardRadius,10);assert.equal(result.section,30);assert.equal(result.row,60);assert.equal(result.segmentRadius,6);assert(result.emptyGlyph>=44);
 fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(result,null,2));
 for(const device of [{name:'phone',width:390,height:844,dpr:3},{name:'tablet',width:820,height:1180,dpr:2},{name:'desktop',width:1440,height:900,dpr:1},{name:'tv',width:1920,height:1080,dpr:1.5}]){
  const shot=await browser.newPage({viewport:{width:device.width,height:device.height},deviceScaleFactor:device.dpr,reducedMotion:'reduce'});shot.on('pageerror',e=>errors.push(String(e.stack||e)));await shot.goto('http://127.0.0.1:'+server.address().port+'/showcase.html');await shot.getByRole('region',{name:'Каталог Enyo'}).waitFor();
  for(const theme of ['light','dark']){await shot.evaluate(({theme,device})=>{document.documentElement.dataset.bruTheme=theme;document.documentElement.dataset.bruLayout=device==='tv'?'tv':'auto';},{theme,device:device.name});
   assert(await shot.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+device.name+' '+theme);
   await shot.screenshot({path:path.join(output,device.name+'-'+theme+'.png'),fullPage:true,animations:'disabled'});
  }await shot.close();
 }
 assert.deepEqual(errors,[]);await page.close();console.log('Live catalogue interactions and eight layout/theme screenshot captures passed:',mode);
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
