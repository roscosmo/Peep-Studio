// Read-only HTTP audit of the running development server. No browser or project storage access.
import assert from 'node:assert/strict';
const origin='http://localhost:5174';
const pending=[new URL('/src/main.tsx',origin).href],seen=new Map();
while(pending.length){
 const url=pending.shift();if(seen.has(url))continue;
 assert.equal(new URL(url).origin,origin,'Do not follow external module URLs');
 const response=await fetch(url,{headers:{'Sec-Fetch-Dest':'script'}});
 assert.equal(response.status,200,`${url}: HTTP ${response.status}`);
 const type=response.headers.get('content-type')??'';
 assert.match(type,/(javascript|ecmascript)/,`${url}: invalid module MIME ${type}`);
 const body=await response.text();
 assert.ok(body.replace(/\/\/# sourceMappingURL=.*$/gm,'').trim(),`${url}: empty transformed module`);
 seen.set(url,body);
 const imports=/(?:\bimport|\bexport)\s+(?:[^"'();]*?\sfrom\s*)?["']([^"']+)["']/g;
 for(const match of body.matchAll(imports)){
  const specifier=match[1];
  if(specifier.startsWith('/')||specifier.startsWith('.'))pending.push(new URL(specifier,url).href);
 }
}
const component=[...seen].find(([url])=>new URL(url).pathname==='/src/FlowCardView.tsx');
assert.ok(component,'FlowCardView must be reachable from startup');
assert.match(component[1],/export function FlowCardView|export\s*\{[^}]*FlowCardView/);
assert.ok([...seen.keys()].some(url=>url.includes('/.vite-studio/deps/react-dom_client.js')),'React must use the isolated browser cache');
console.log(`PASS: ${seen.size} startup modules return nonempty JavaScript, including React and the FlowCardView export.`);
