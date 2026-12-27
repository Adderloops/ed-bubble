const fs=require('fs'),path=require('path');
const root=process.argv[2];const bad=[];
function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory()){if(f.name!=='node_modules')walk(p)}else if(p.endsWith('.js')){const s=fs.readFileSync(p,'utf8');for(const m of s.matchAll(/require\(\s*['"](\.[^'"]*)['"]\s*\)/g)){try{require.resolve(path.resolve(path.dirname(p),m[1]))}catch(e){bad.push(p+' -> '+m[1])}}}}}
walk(root);console.log(bad.length?bad.join('\n'):'requires OK');process.exit(bad.length?1:0)
