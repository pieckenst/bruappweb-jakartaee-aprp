const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve("src/main/webapp"),mode=process.env.ENYO_MODE||"source";
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost"),p=path.resolve(root,"."+u.pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}
 let body=fs.readFileSync(p);if(p.endsWith("showcase.html")&&mode==="build")body=body.toString().replace("debug=true","build=true");res.setHeader("Content-Type",p.endsWith(".js")?"application/javascript":p.endsWith(".css")?"text/css":p.endsWith(".html")?"text/html; charset=utf-8":"application/octet-stream");res.end(body);});
(async()=>{let browser;try{await new Promise(r=>server.listen(0,"127.0.0.1",r));browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"}),errors=[];page.on("pageerror",e=>errors.push(String(e.stack||e)));await page.goto("http://127.0.0.1:"+server.address().port+"/showcase.html");const sw=page.getByRole("switch");await sw.waitFor();assert.equal(await page.evaluate(()=>!!enyo.isBuild),mode==="build");
 await sw.focus();await page.keyboard.press("Space");assert.equal(await sw.getAttribute("aria-checked"),"true");
 await page.getByRole("button",{name:"+ 10%"}).click();assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuenow"),"48");
 const wheel=page.getByRole("listbox");await wheel.focus();await page.keyboard.press("ArrowDown");assert.equal(await page.getByRole("option",{name:"Апрель"}).getAttribute("aria-selected"),"true");
 const menu=page.getByRole("button",{name:"Команды",exact:true});await menu.click();await page.getByRole("dialog",{name:"Команды"}).waitFor();await page.keyboard.press("Escape");assert.equal(await menu.getAttribute("aria-expanded"),"false");assert(await menu.evaluate(n=>document.activeElement===n));
 await page.getByRole("button",{name:"Показать действия"}).click();await page.getByRole("button",{name:"Архив"}).click();
 await page.getByRole("button",{name:"Сменить тему"}).click();assert.equal(await page.locator("html").getAttribute("data-bru-theme"),"dark");
 await page.setViewportSize({width:1920,height:1080});await page.getByRole("button",{name:"Широкая компоновка"}).click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);console.log("Luna showcase smoke passed in "+mode);
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
