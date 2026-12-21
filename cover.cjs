const {chromium}=require("playwright"),fs=require("node:fs");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try {
 const p=await b.newPage({viewport:{width:1200,height:1500}});
 await p.setContent(`<!doctype html><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{min-height:1500px;margin:0;color:white;background:radial-gradient(circle at 90% 15%,#174b50,transparent 46%),#0e2032;font:26px Segoe UI,Arial;padding:65px 72px}
 header,footer,.row{display:flex;justify-content:space-between;align-items:center}
 header{font-size:23px;letter-spacing:3.5px;font-weight:600;color:#89e9cd}
 header b{letter-spacing:0;font-size:26px;color:white}
 h1{font-size:74px;letter-spacing:-3px;line-height:1.04;margin:48px 0 25px}
 h1 span{color:#77e6c6}p{color:#c1d5e0;font-size:28px;line-height:1.4;margin:0}
 figure{height:556px;margin:43px 0 38px;border-radius:20px;overflow:hidden;border:2px solid #ffffff44;box-shadow:0 15px 50px #061625}
 img{width:100%;display:block}
 .row div{width:32%;border-left:2px solid #486378;padding-left:22px;font-size:24px;color:#c3d6e0}.row b{font-size:53px;display:block;color:white;margin-bottom:4px}.row div:first-child b{color:#77e6c6}
 footer{margin-top:65px;border-top:1px solid #466073;padding-top:26px;color:#b5cbd6;font-size:21px;line-height:1.45}
 </style><header>RETAIL INTELLIGENCE <b>Kaveh Kazemi</b></header>
 <h1>Lower inventory cost.<br><span>What happened to service?</span></h1>
 <p>I tested a weekly ordering policy across 67 stores. Holding costs fell by €431.40, while shortage costs rose by €76.</p>
 <figure><img src="data:image/png;base64,${fs.readFileSync('docs/overview.png').toString('base64')}"></figure>
 <div class="row"><div><b>8.2%</b>lower total cost</div><div><b>€355.40</b>net cost reduction</div><div><b>−0.72 pp</b>change in fill rate</div></div>
 <footer>Six-week VN2 simulation vs official benchmark · Historical sales as demand<br>Source · Nicolas Vandeput, SupChains (2025) · CC BY 4.0 · github.com/SupChains/VN2</footer>`);
 await p.screenshot({path:'docs/LinkedIn.png'});
 }finally{await b.close()}
})();

