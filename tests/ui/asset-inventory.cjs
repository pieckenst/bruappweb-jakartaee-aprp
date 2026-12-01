/* Enumerate the actual original artwork, not just the spinner subset. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root='src/main/webapp/enyo/framework';
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]);}
const records=[],differences=[],missing=[],slices=[];
const expected={
 'toggle-button':[[64,128],[96,192]],radiobutton:[[40,592],[60,888]],
 'slider-handle':[[40,80],[60,120]],'slider-track':[[10,10],[15,15]],
 'progress-button-cancel':[[32,64],[48,96]],'progress-button':[[52,34],[78,50]],'progress-bar-inner':[[12,12],[18,18]],
 'search-input-cancel':[[20,20],[30,30]],'search-input-search':[[20,20],[30,30]],
 'picker-pill':[[48,48],[72,72]],'menu-arrow':[[14,10],[21,15]],'menuitem-arrow':[[24,48],[36,72]],
 button:[[50,36],[74,54]],'button-down':[[50,36],[74,54]],'button-up':[[50,36],[74,54]],'button-toolbar':[[50,36],[74,54]]
};
for(const theme of ['Heritage','Onyx']){
 const src=path.join(root,'source/palm/themes',theme);
 for(const file of walk(src).filter(f=>f.endsWith('.png'))){
  const name=path.relative(src,file).replaceAll(path.sep,'/'),buf=fs.readFileSync(file),build=path.join(root,'build/palm/themes',theme,name);
  assert.equal(buf.subarray(1,4).toString(),'PNG',file);
  const width=buf.readUInt32BE(16),height=buf.readUInt32BE(20);assert(width>0&&height>0,file);
  const parity=fs.existsSync(build)&&buf.equals(fs.readFileSync(build));if(!parity)differences.push(theme+'/'+name);
  records.push({theme,name,width,height,bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex'),parity});
 }
 for(const file of walk(src).filter(f=>f.endsWith('.css'))){
  const css=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  for(const match of css.matchAll(/url\((?:['"])?(\.\.\/images[^)'"]+)(?:['"])?\)/g)){
   const target=path.resolve(path.dirname(file),match[1]);if(!fs.existsSync(target))missing.push({file:path.relative(src,file),asset:match[1],theme});
  }
 }
}
for(const [name,dimensions] of Object.entries(expected))for(const [i,dir] of ['images','images-1.5'].entries()){
 const a=records.find(r=>r.theme==='Onyx'&&r.name===dir+'/'+name+'.png');assert(a,name);assert.deepEqual([a.width,a.height],dimensions[i],name);assert(a.parity,name);
}
const ratioExceptions=[];for(const a of records.filter(r=>r.theme==='Onyx'&&r.name.startsWith('images/'))){const hi=records.find(r=>r.theme==='Onyx'&&r.name===a.name.replace('images/','images-1.5/'));if(hi&&(hi.width!==1.5*a.width||hi.height!==1.5*a.height))ratioExceptions.push({asset:a.name,normal:[a.width,a.height],hidpi:[hi.width,hi.height]});}
const result={count:records.length,byteParityDifferences:differences,missingCssReferences:missing,ratioExceptions,assets:records};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
assert.deepEqual(differences,[],'Original source/build theme asset mismatch');assert.deepEqual(missing,[],'Active CSS references to missing artwork');
console.log(JSON.stringify({count:records.length,parityDifferences:differences,missingCssReferences:missing,ratioExceptions},null,2));
console.log('32 additional critical Onyx PNG geometries and byte parity verified; complete theme inventory generated.');
