const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try {
 const p=await b.newPage({viewport:{width:1200,height:630}});
 await p.setContent(`<!doctype html><meta charset="utf-8"><style>
 body{margin:0;padding:60px;background:radial-gradient(circle at 75% 40%,#195359,#102438 70%);color:white;font:26px "Segoe UI",Arial;overflow:hidden}
 strong{color:#74ebc8;font-size:19px;letter-spacing:3px}
 h1{font-size:76px;letter-spacing:-3px;line-height:1.04;margin:65px 0 25px}
 p{line-height:1.45;color:#d4e5ef}b{position:absolute;bottom:60px;font-size:24px}
 img{position:absolute;left:566px;top:82px;width:850px;border-radius:20px;box-shadow:0 12px 50px #08162688}
 </style><strong>INTERACTIVE DEMO</strong><h1>Retail<br>Intelligence</h1><p>Forecast demand. Plan orders.<br>Explore inventory costs across<br>67 stores in a VN2 simulation.</p><b>Kaveh Kazemi</b><img src="data:image/png;base64,${fs.readFileSync('docs/overview.png').toString('base64')}">`);
 await p.screenshot({path:'docs/share.png'});
 }finally{await b.close()}
})();
