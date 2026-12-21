const fs=require("node:fs");
let page=fs.readFileSync("shell.html","utf8");
for(const [token,file] of Object.entries({STYLE:'style.css',APP:'app.js',ENGINE:'engine.js',DEMO:'demo.json',AUDIT:'results/audit.json'})){
 page=page.replace('/*'+token+'*/',()=>fs.readFileSync(file,'utf8'));
}
fs.writeFileSync("Retail Intelligence.html",page);
