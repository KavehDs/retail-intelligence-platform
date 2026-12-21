const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try {
  const p=await b.newPage({viewport:{width:1440,height:1000}});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())});
  await p.goto(pathToFileURL('Retail Intelligence.html').href);
  const go=i=>p.click('nav [data-tab="'+i+'"]');
  const save=name=>p.screenshot({path:'docs/'+name+'.png',fullPage:true});
  await save('overview');
  const download=async sel=>{
   const [file]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);
   return fs.readFileSync(await file.path());
  };
  assert.equal((await download('#export')).toString().trim().split('\n').length,600);
  await p.click('[data-item]');await p.click('#close');await go(1);
  await p.click('#next');await p.click('#prev');await p.fill('#search','99999999');
  assert.equal(await p.locator('#rows tbody tr').count(),0);
  await p.fill('#search','');await p.selectOption('#store',{index:1});
  assert.ok((await download('#subset')).length>300);
  await go(2);await save('scenarios');await p.fill('#cap','900');
  await p.click('#settings .primary');
  assert.equal(await p.evaluate(()=>plan.reduce((s,r)=>s+r.q,0)),900);
  await go(3);await save('replay');await p.click('#data');
  const buffer=await download('#template');
  const upload=buffer=>p.setInputFiles('#file',{name:'data.csv',mimeType:'text/csv',buffer});
  await upload(Buffer.from('bad'));await p.waitForSelector('#error:not(:empty)');
  await upload(buffer);await p.waitForSelector('dialog',{state:'hidden'});
  assert.equal(await p.evaluate(()=>plan.length),12);
  await p.click('#data');await p.click('#restore');
  for(const width of [390,820,1024,1280]){
    await p.setViewportSize({width,height:900});
    for(let i=0;i<4;i++){
     await go(i);
     if(width===390&&i===0)await save('mobile');
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+width+' '+i);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Offline navigation, CSV, controls, item review, downloads and four viewport checks passed.');
 }finally{await b.close()}
})();

