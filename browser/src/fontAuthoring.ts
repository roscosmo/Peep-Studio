import glyphs from './systemFont.json';
export const SYSTEM_FONT= glyphs.font_id;
export function systemTextPath(text:string,scale:number,width:number,alignment='left'){
 return text.split('\n').map((line,row)=>{const offset=alignment==='center'?Math.floor((width-line.length*8*scale)/2):alignment==='right'?width-line.length*8*scale:0;return [...line].map((c,col)=>(glyphs.rows[c.charCodeAt(0)-32]??glyphs.rows[31]).map((bits,y)=>Array.from({length:8},(_,x)=>bits&(128>>x)?`M${offset+(col*8+x)*scale} ${(row*8+y)*scale}h${scale}v${scale}h-${scale}z`:'').join('')).join('')).join('');}).join('');
}
export type FontAsset={id:string;name:string;path:string;format:'ttf'|'otf'};
export type TextSpec={text:string;fontId:string;size:number;alignment:'left'|'center'|'right'};
export type BakedText=TextSpec&{assetId:string};
const faces=new Map<string,Promise<FontFace>>();
export async function loadFont(font:FontAsset,read:(path:string)=>Promise<string>){
 const key=font.path;let job=faces.get(key);
 if(!job){job=(async()=>{const bytes=Uint8Array.from(atob(await read(font.path)),c=>c.charCodeAt(0));const face=await new FontFace(`studio_${font.id}`,bytes).load();document.fonts.add(face);return face;})();faces.set(key,job);job.catch(()=>faces.delete(key));}
 return (await job).family;
}
export function retainFonts(paths:Set<string>){for(const [key,job] of faces)if(!paths.has(key)){faces.delete(key);void job.then(face=>document.fonts.delete(face)).catch(()=>{});}}
export function releaseFonts(){for(const job of faces.values())void job.then(face=>document.fonts.delete(face)).catch(()=>{});faces.clear();}
export async function rasterizeText(spec:TextSpec,font:FontAsset,read:(path:string)=>Promise<string>,box?:{width:number;height:number}){
 if(!spec.text.trim())throw Error('Enter some text first.');
 if(!Number.isInteger(spec.size)||spec.size<1||spec.size>144)throw Error('Font size must be between 1 and 144 pixels.');
 const family=await loadFont(font,read),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
 ctx.font=`${spec.size}px "${family}"`;
 const lines=spec.text.replace(/\r/g,'').split('\n'),metrics=lines.map(l=>ctx.measureText(l||' '));
 const left=Math.ceil(Math.max(0,...metrics.map(m=>m.actualBoundingBoxLeft))),ascent=Math.ceil(Math.max(spec.size,...metrics.map(m=>m.actualBoundingBoxAscent))),descent=Math.ceil(Math.max(1,...metrics.map(m=>m.actualBoundingBoxDescent)));
 const lineHeight=ascent+descent+1,width=Math.max(box?.width??1,Math.ceil(left+Math.max(1,...metrics.map(m=>Math.max(m.width,m.actualBoundingBoxRight))))),height=Math.max(box?.height??1,lineHeight*lines.length);
 if(width>168||height>144)throw Error('This text is too large for the 168 × 144 canvas. Use a smaller font size or shorter lines.');
 canvas.width=width;canvas.height=height;ctx.font=`${spec.size}px "${family}"`;ctx.fillStyle='#000';ctx.textBaseline='alphabetic';
 lines.forEach((line,i)=>{const advance=metrics[i].width,x=spec.alignment==='center'?(width-advance)/2:spec.alignment==='right'?width-advance:left;ctx.fillText(line,x,ascent+i*lineHeight);});
 const image=ctx.getImageData(0,0,width,height);for(let i=0;i<image.data.length;i+=4){image.data[i]=image.data[i+1]=image.data[i+2]=0;image.data[i+3]=image.data[i+3]>=96?255:0;}ctx.putImageData(image,0,0);
 return {width,height,data_base64:canvas.toDataURL('image/png').split(',')[1]};
}

export function readBakedTexts(value:unknown):Record<string,BakedText>|undefined {
 if(value===undefined)return;
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid text source metadata.');
 return Object.fromEntries(Object.entries(value).map(([key,v])=>{const s=v as BakedText;if(!/^[a-z][a-z0-9_.-]{0,63}:[a-z][a-z0-9_.-]{0,63}$/.test(key)||!s||typeof s.text!=='string'||s.text.length>256||typeof s.fontId!=='string'||!/^font_[a-f0-9]+$/.test(s.fontId)||!/^text_[a-f0-9]+$/.test(s.assetId)||!Number.isInteger(s.size)||s.size<1||s.size>144||!['left','center','right'].includes(s.alignment))throw Error('Invalid text source metadata.');return [key,{text:s.text,fontId:s.fontId,size:s.size,alignment:s.alignment,assetId:s.assetId}];}));
}
