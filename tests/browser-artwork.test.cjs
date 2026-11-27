const test=require("node:test"),assert=require("node:assert/strict");
const {parsePalette,convertArtwork,defaultConversion,defaultPatterns,patternsForScale,validateConversion}=require("../dist-test/browser-model/artworkConversion.js");
const {emptyLayout,readLayout,EditHistory}=require("../dist-test/browser-model/layout.js");
const {saveArchive,openArchive}=require("../dist-test/browser-model/projectArchive.js");
const bytes=s=>new TextEncoder().encode(s).buffer;
test("palette formats and explicit mappings override RGB luminance",()=>{
 const palette=parsePalette(bytes("#ff0000\n#0000ff"),"colours.hex");
 assert.deepEqual(palette,[[255,0,0],[0,0,255]]);
 assert.deepEqual(parsePalette(bytes("JASC-PAL\n0100\n2\n255 0 0\n0 0 255"),"x.pal"),palette);
 assert.deepEqual(parsePalette(bytes("GIMP Palette\n255 0 0 red\n0 0 255 blue"),"x.gpl"),palette);
 const raw=new Uint8ClampedArray([255,0,0,255,0,0,255,255]);
 const r=convertArtwork(raw,2,1,{...defaultConversion(),method:"threshold",palette,tones:[4,0]});
 assert.deepEqual([...r.data],[255,255,255,255,0,0,0,255]);assert.deepEqual(r.outOfPalette,[]);
});
test("out-of-palette colours identified and transparency retained by every method",()=>{
 const raw=new Uint8ClampedArray([50,70,90,255,255,0,0,0]);
 for(const method of ["threshold","atkinson","floyd","jarvis","bayer4","bayer8"]){const r=convertArtwork(raw,2,1,{...defaultConversion(),method,scale:2,palette:[[0,0,0]],tones:[0]});assert.deepEqual(r.outOfPalette,["32465a"]);assert.equal(r.width,4);assert.equal(r.height,2);assert.equal(r.data[11],0);assert.equal(r.data[27],0);}
});
test("reject oversized output and malformed palette before allocation",()=>{
 assert.throws(()=>convertArtwork(new Uint8ClampedArray(4),1,1,{...defaultConversion(),scale:NaN}));
 assert.throws(()=>parsePalette(bytes("JASC-PAL\n0100\n2\n0 0 0"),"x.pal"));
 assert.throws(()=>parsePalette(new ArrayBuffer(10),"x.aseprite"));
});
test("Aseprite palette chunks retain exact RGB values",()=>{
 const b=new ArrayBuffer(180),v=new DataView(b);v.setUint32(0,180,true);v.setUint16(4,0xa5e0,true);v.setUint16(6,1,true);v.setUint32(128,52,true);v.setUint16(132,0xf1fa,true);v.setUint16(134,1,true);v.setUint32(144,36,true);v.setUint16(148,0x2019,true);v.setUint32(150,1,true);v.setUint32(158,0,true);v.setUint8(172,12);v.setUint8(173,34);v.setUint8(174,56);v.setUint8(175,255);
 assert.deepEqual(parsePalette(b,"sprite.aseprite"),[[12,34,56]]);
});
test("original artwork and settings roundtrip independently of backend source with undo",async()=>{
 const layout=emptyLayout(),next=structuredClone(layout);next.artworkSources={sprite:{source_base64:"iVBORw0KGgo"+"A".repeat(1100000),settings:defaultConversion(),slice:{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0}}};
 assert.deepEqual(readLayout(next),next);
 const history=new EditHistory();history.record("backend",next);assert.deepEqual(history.peek("undo").before,layout);assert.deepEqual(history.peek("undo").after,next);
 const empty=new Uint8Array(22);new DataView(empty.buffer).setUint32(0,0x06054b50,true);
 const reopened=await openArchive(saveArchive(empty,next));assert.deepEqual(reopened.layout,next);
});

test("painted patterns and smooth scaling remain deterministic monochrome",()=>{
 const patterns=Array.from({length:5},()=>Array(16).fill(false));patterns[2][0]=true;
 const r=convertArtwork(new Uint8ClampedArray([128,128,128,255]),1,1,{...defaultConversion(),method:"custom",scale:4,patterns});
 assert.equal([...r.data].filter((n,i)=>i%4===0&&n===0).length,1);
 const raw=new Uint8ClampedArray([0,0,0,255,255,255,255,255]);const s={...defaultConversion(),smooth:true,scale:3};
 assert.deepEqual(convertArtwork(raw,2,1,s),convertArtwork(raw,2,1,s));
 assert.ok([...convertArtwork(raw,2,1,s).data].every(n=>n===0||n===255));
});

test("each source pixel becomes exactly one scale-sized pattern at every supported scale",()=>{
 const raw=new Uint8ClampedArray([0,0,0,255,64,64,64,255,128,128,128,255,255,255,255,0]);
 for(let scale=1;scale<=8;scale++){
   const patterns=Array.from({length:5},(_,tone)=>Array.from({length:scale*scale},(_,i)=>i%5===tone));
   const settings={...defaultConversion(),method:"custom",scale,smooth:true,patternsByScale:{[scale]:patterns}};
   const r=convertArtwork(raw,2,2,settings);
   assert.equal(r.width,2*scale);assert.equal(r.height,2*scale);
   for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++)for(let y=0;y<scale;y++)for(let x=0;x<scale;x++){
     const source=sy*2+sx,idx=((sy*scale+y)*r.width+sx*scale+x)*4;
     assert.equal(r.data[idx+3],source===3?0:255);
     if(source!==3)assert.equal(r.data[idx],patterns[source][y*scale+x]?0:255,`scale ${scale}, source ${source}, cell ${x},${y}`);
   }
 }
});
test("odd-grid defaults cover every cell with correct tone proportions",()=>{
 for(let size=1;size<=8;size++){
   const rows=defaultPatterns(size);assert.equal(rows.length,5);
   rows.forEach((row,t)=>{assert.equal(row.length,size*size);assert.equal(row.filter(Boolean).length,Math.round((4-t)*size*size/4));});
 }
 assert.deepEqual(defaultPatterns(NaN),[]);
 assert.throws(()=>validateConversion({...defaultConversion(),patternsByScale:{3:defaultPatterns(2)}}));
});
test("separate grid edits and old 4x4 patterns survive scale changes and archive reopen",async()=>{
 const legacy=defaultPatterns(4);legacy[2][3]=!legacy[2][3];
 const settings={...defaultConversion(),method:"custom",scale:2,patterns:legacy,patternsByScale:{2:defaultPatterns(2),3:defaultPatterns(3)}};
 settings.patternsByScale[2][1][0]=false;settings.patternsByScale[3][2][8]=true;
 assert.deepEqual(patternsForScale({...settings,scale:4}),legacy);
 assert.deepEqual(patternsForScale({...settings,scale:3}),settings.patternsByScale[3]);
 assert.deepEqual(patternsForScale({...settings,scale:2}),settings.patternsByScale[2]);
 const layout=emptyLayout();layout.artworkSources={sprite:{source_base64:"iVBORw0KGgo=",settings,slice:{width:1,height:1,marginX:0,marginY:0,spacingX:0,spacingY:0}}};
 const empty=new Uint8Array(22);new DataView(empty.buffer).setUint32(0,0x06054b50,true);
 const reopened=(await openArchive(saveArchive(empty,layout))).layout.artworkSources.sprite.settings;
 assert.deepEqual(reopened,settings);
 assert.deepEqual(patternsForScale({...reopened,scale:3}),settings.patternsByScale[3]);
});

test("out-of-palette colours accept independent tone assignments and retain their origin",async()=>{
 const raw=new Uint8ClampedArray([0,0,0,255,8,27,32,255,8,27,32,255,10,20,30,0]);
 const settings={...defaultConversion(),method:"threshold",palette:[[0,0,0]],tones:[0],colourTones:{"081b20":4}};
 const result=convertArtwork(raw,4,1,settings);
 assert.deepEqual(result.outOfPalette,["081b20"]);
 assert.deepEqual([...result.data],[0,0,0,255,255,255,255,255,255,255,255,255,0,0,0,0]);
 assert.deepEqual(settings.palette,[[0,0,0]]);
 const layout=emptyLayout();layout.artworkSources={sprite:{source_base64:"iVBORw0KGgo=",settings,slice:{width:4,height:1,marginX:0,marginY:0,spacingX:0,spacingY:0}}};
 const empty=new Uint8Array(22);new DataView(empty.buffer).setUint32(0,0x06054b50,true);
 const reopened=(await openArchive(saveArchive(empty,layout))).layout.artworkSources.sprite.settings;
 assert.deepEqual(convertArtwork(raw,4,1,reopened),result);
 assert.throws(()=>validateConversion({...settings,colourTones:{"081b20":5}}));
});
test("explicit extra-colour assignments override legacy nearest-colour recipes",()=>{
 const raw=new Uint8ClampedArray([8,27,32,255]);
 const settings={...defaultConversion(),method:"threshold",palette:[[0,0,0]],tones:[4],nearest:true};
 assert.equal(convertArtwork(raw,1,1,settings).data[0],255);
 assert.equal(convertArtwork(raw,1,1,{...settings,colourTones:{"081b20":0}}).data[0],0);
});

test("history isolates mutable artwork settings while preserving image versions through undo and reopen",async()=>{
 const {cloneLayout}=require('../dist-test/browser-model/layout.js');
 const initial=emptyLayout();initial.artworkSources={sprite:{source_base64:'iVBORw0KGgo'+'A'.repeat(1024),settings:{...defaultConversion(),palette:[[1,2,3]],tones:[0]},slice:{width:16,height:16,marginX:0,marginY:0,spacingX:0,spacingY:0}}};
 const h=new EditHistory();h.reset(initial);const changed=cloneLayout(h.layout);changed.artworkSources.sprite.settings.threshold=200;changed.artworkSources.sprite.settings.palette[0][0]=100;h.record('backend',changed);changed.artworkSources.sprite.settings.threshold=1;
 assert.equal(h.layout.artworkSources.sprite.settings.threshold,200);assert.equal(initial.artworkSources.sprite.settings.threshold,128);h.finish('undo');assert.equal(h.layout.artworkSources.sprite.settings.threshold,128);assert.deepEqual(h.layout.artworkSources.sprite.settings.palette,[[1,2,3]]);h.finish('redo');assert.equal(h.layout.artworkSources.sprite.settings.threshold,200);h.layout.artworkSources.sprite.settings.threshold=42;assert.equal(h.peek('undo').after.artworkSources.sprite.settings.threshold,200);h.finish('undo');
 const pixels=cloneLayout(h.layout);pixels.artworkSources.sprite.source_base64+='A';h.markSaved();h.record('layout',pixels);assert.equal(h.dirty,true);h.markSaved();assert.equal(h.dirty,false);h.finish('undo');assert.equal(h.dirty,true);assert.equal(h.layout.artworkSources.sprite.source_base64,initial.artworkSources.sprite.source_base64);h.finish('redo');assert.equal(h.dirty,false);
 const removed=cloneLayout(h.layout);delete removed.artworkSources.sprite;h.record('backend',removed);h.finish('undo');assert.equal(h.layout.artworkSources.sprite.source_base64,pixels.artworkSources.sprite.source_base64);h.finish('redo');assert.equal(h.layout.artworkSources.sprite,undefined);h.finish('undo');const branch=cloneLayout(h.layout);branch.artworkSources.sprite.settings.gamma=1.5;h.record('backend',branch);assert.equal(h.canRedo,false);
 const zip=new Uint8Array(22);new DataView(zip.buffer).setUint32(0,0x06054b50,true);const reopened=await openArchive(saveArchive(zip,h.layout));assert.deepEqual(reopened.layout,h.layout);
});
