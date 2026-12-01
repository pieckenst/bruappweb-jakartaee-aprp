const fs=require('node:fs'),assert=require('node:assert/strict');
const root='src/main/webapp/enyo/framework/';
const dimensions={Heritage:{'images/checkbox.png':[33,112],'images/spinner.png':[32,384],'images/spinner-large.png':[128,1536]},Onyx:{'images/checkbox.png':[32,128],'images-1.5/checkbox.png':[48,192],'images/spinner.png':[32,32],'images/spinner-large.png':[128,128],'images-1.5/spinner.png':[48,48],'images-1.5/spinner-large.png':[192,192]}};
for(const [theme,assets] of Object.entries(dimensions))for(const [name,size] of Object.entries(assets)){const f='palm/themes/'+theme+'/'+name,a=fs.readFileSync(root+'source/'+f),b=fs.readFileSync(root+'build/'+f);assert(a.equals(b),f+' differs in build');assert.equal(a.subarray(1,4).toString(),'PNG');assert.deepEqual([a.readUInt32BE(16),a.readUInt32BE(20)],size,f);}
for(const path of ['source/palm/themes/Onyx/css/Spinner.css','build/enyo-build.css']){const css=fs.readFileSync(root+path,'utf8');assert(css.includes('background-size: 32px 32px;'));assert(css.includes('background-size: 128px 128px;'));}
const h='palm/themes/Heritage/css/Spinner.css',css=fs.readFileSync(root+'source/'+h,'utf8');assert.equal(css,fs.readFileSync(root+'build/'+h,'utf8'));assert(css.includes('steps(12,end)'));
console.log('Nine original theme PNG geometries and source/build parity verified.');
