const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
let app, alerts = [], requests = [], responses = [];
const elements = {};
for (const id of ['lab6-app','lab6-find-button','lab6-add-button','lab6-filter-button','lab6-model-search','lab6-search-result','lab6-new-model','lab6-new-price','lab6-car-list','lab6-filter-result','lab6-max-price']) {
    elements[id] = {value:'',innerHTML:'',textContent:'',disabled:false,getAttribute:()=>'/bruappweb/'};
}
const sandbox = {
    enyo:{kind: spec => {app = spec;}}, document:{getElementById: id=>elements[id]},
    window:{alert: message=>alerts.push(message)}, URLSearchParams,
    fetch: async (url, opts) => {requests.push({url,opts}); return responses.shift();}
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/main/webapp/lab6.js'),'utf8'),sandbox);
const reply = (status, data) => ({ok:status<400,status,json:async()=>data});
(async()=>{
    elements['lab6-model-search'].value='KIA';
    responses.push(reply(200,{id:3,model:'KIA',price:15000}));
    await app.findPrice();
    assert.equal(requests[0].url,'/bruappweb/lab6/search.htm?model=KIA');
    assert.match(elements['lab6-search-result'].innerHTML,/KIA/);
    responses.push(reply(404,{error:'Не найден'}));
    await app.findPrice();
    assert.equal(elements['lab6-search-result'].textContent,'Не найден');
    elements['lab6-new-model'].value='<script>Тест</script>';
    elements['lab6-new-price'].value='12000';
    responses.push(reply(201,{cars:[{id:5,model:'<script>Тест</script>',price:12000}]}));
    await app.addCar();
    assert.equal(requests[2].opts.method,'POST');
    assert.equal(requests[2].opts.body.get('model'),'<script>Тест</script>');
    assert.match(elements['lab6-car-list'].innerHTML,/&lt;script&gt;/);
    assert.equal(elements['lab6-new-model'].value,'');
    elements['lab6-max-price'].value='20000';
    responses.push(reply(200,[{id:3,model:'KIA',price:15000}]));
    await app.filterCars();
    assert.equal(requests[3].url,'/bruappweb/lab6/filter.htm?maxPrice=20000');
    assert.match(elements['lab6-filter-result'].innerHTML,/KIA/);
    elements['lab6-max-price'].value='';
    await app.filterCars();
    assert.equal(requests.length,4);
    assert.equal(alerts.length,2);
    assert.equal(app.lab6Busy,false);
    console.log('PASS: request URLs, search, 404, POST, HTML escaping, filter, validation, busy state');
})().catch(err=>{console.error(err); process.exitCode=1;});
