export type Colour = [number, number, number];
export type Conversion = {method: "threshold"|"atkinson"|"floyd"|"jarvis"|"bayer4"|"bayer8"|"custom"; smooth?:boolean; patterns?:boolean[][]; patternsByScale?:Record<string,boolean[][]>; threshold:number; gamma:number; alpha:number; scale:number; palette:Colour[]; tones:number[]; colourTones?:Record<string,number>; nearest:boolean};
export const defaultConversion = ():Conversion => ({method:"atkinson",threshold:128,gamma:1,alpha:1,scale:1,palette:[],tones:[],nearest:false});
export type ArtworkSource = {source_base64:string; settings:Conversion; slice:{width:number;height:number;marginX:number;marginY:number;spacingX:number;spacingY:number}};
export function parsePalette(buffer:ArrayBuffer, name:string):Colour[] {
  let colours:Colour[]=[];
  if(/\.(ase|aseprite)$/i.test(name)) {
    const v=new DataView(buffer), check=(p:number,n:number,end=v.byteLength)=>{if(p<0||p+n>end)throw Error("Truncated Aseprite palette.");};
    const u16=(p:number)=>v.getUint16(p,true),u32=(p:number)=>v.getUint32(p,true);
    check(0,128);if(u16(4)!==0xa5e0)throw Error("Not an Aseprite file.");
    const size=u32(0);check(0,size);let pos=128,modern=false;
    for(let f=0;f<u16(6);f++) {
      check(pos,16,size);const end=pos+u32(pos);if(end>size||end<pos+16||u16(pos+4)!==0xf1fa)throw Error("Invalid Aseprite frame.");
      let at=pos+16;const count=u32(pos+12)||u16(pos+6);
      for(let i=0;i<count;i++) {
        check(at,6,end);const stop=at+u32(at),type=u16(at+4);let cur=at+6;if(stop> end||stop<cur)throw Error("Invalid palette chunk.");
        if(type===0x2019) {
          check(cur,20,stop);const total=u32(cur),first=u32(cur+4),last=u32(cur+8);
          if(total>4096||last<first||last>=total)throw Error("Invalid palette size.");
          if(!modern)colours=[];modern=true;cur+=20;
          for(let j=first;j<=last;j++){check(cur,6,stop);const flags=u16(cur);colours[j]=[v.getUint8(cur+2),v.getUint8(cur+3),v.getUint8(cur+4)];cur+=6;if(flags&1){check(cur,2,stop);const len=u16(cur);cur+=2;check(cur,len,stop);cur+=len;}}
        } else if(!modern&&(type===4||type===17)) {
          check(cur,2,stop);const packets=u16(cur);cur+=2;let index=0;
          for(let j=0;j<packets;j++){check(cur,2,stop);index+=v.getUint8(cur);const n=v.getUint8(cur+1)||256;cur+=2;check(cur,n*3,stop);if(index+n>4096)throw Error("Palette too large.");for(let k=0;k<n;k++){const mul=type===17?255/63:1;colours[index++]=[0,1,2].map(c=>Math.round(v.getUint8(cur+c)*mul)) as Colour;cur+=3;}}
        }at=stop;
      }pos=end;
    }
    colours=colours.filter(Boolean);
  } else {
    const lines=new TextDecoder().decode(buffer).replace(/\r/g,"").split("\n");
    if(lines[0].trim()==="JASC-PAL") {const count=Number(lines[2]);if(!Number.isInteger(count)||count<1||count>4096||lines.length<3+count)throw Error("Invalid JASC palette.");colours=lines.slice(3,3+count).map(l=>l.trim().split(/\s+/).slice(0,3).map(Number) as Colour);}
    else if(lines[0].startsWith("GIMP Palette"))colours=lines.flatMap(l=>{const m=l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)(?:\s|$)/);return m?[m.slice(1,4).map(Number) as Colour]:[];});
    else colours=lines.flatMap(l=>{const m=l.trim().match(/^(?:#|0x)?([\da-fA-F]{6})(?:\s|$)/);return m?[[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)) as Colour]:[];});
  }
  if(!colours.length||colours.length>4096||colours.some(c=>c.length!==3||c.some(n=>!Number.isInteger(n)||n<0||n>255)))throw Error("Invalid or empty palette.");
  return colours;
}
export function defaultPatterns(size:number):boolean[][] {
  if(!Number.isInteger(size)||size<1||size>8)return [];
  // Rank the cropped power-of-two matrix so odd grids have complete tone coverage.
  const matrixSize=2**Math.ceil(Math.log2(size)),matrix=bayer(matrixSize);
  const cells=Array.from({length:size*size},(_,i)=>({i,rank:matrix[Math.floor(i/size)*matrixSize+i%size]}));
  cells.sort((a,b)=>a.rank-b.rank);
  const ranks=new Array<number>(size*size);
  cells.forEach((cell,rank)=>{ranks[cell.i]=rank;});
  return [0,1,2,3,4].map(t=>ranks.map(rank=>rank<Math.round((4-t)*size*size/4)));
}
export function patternsForScale(s:Conversion):boolean[][] {
  if(!Number.isInteger(s.scale)||s.scale<1||s.scale>8)return [];
  // Old recipes always stored a 4x4 pattern, irrespective of output scale.
  return s.patternsByScale?.[s.scale]??(s.scale===4?s.patterns:undefined)??defaultPatterns(s.scale);
}
function validatePatterns(rows:unknown,size:number) {
  if(!Array.isArray(rows)||rows.length!==5||rows.some(row=>!Array.isArray(row)||row.length!==size*size||row.some(v=>typeof v!=="boolean")))throw Error("Invalid painted patterns.");
}
export const luminance=(c:number[])=>.2126*c[0]+.7152*c[1]+.0722*c[2];
// Extra image colours have their own assignments; the imported palette stays intact.
export function extraColourTone(rgb:Colour,s:Conversion):number {
  const hex=rgb.map(n=>n.toString(16).padStart(2,"0")).join("");
  if(s.colourTones?.[hex]!==undefined)return s.colourTones[hex];
  // Preserve the choice made by older recipes until this colour is reassigned.
  if(s.nearest&&s.palette.length){
    let best=Infinity,tone=0;
    s.palette.forEach((c,i)=>{const distance=c.reduce((v,n,j)=>v+(n-rgb[j])**2,0);if(distance<best){best=distance;tone=s.tones[i];}});
    return tone;
  }
  return Math.round(luminance(rgb)/63.75);
}
export function validateConversion(s:Conversion) {
  if(!s||!["threshold","atkinson","floyd","jarvis","bayer4","bayer8","custom"].includes(s.method)||!Number.isInteger(s.scale)||s.scale<1||s.scale>8||!Number.isFinite(s.gamma)||s.gamma<.4||s.gamma>2.2||!Number.isFinite(s.threshold)||s.threshold<0||s.threshold>255||!Number.isInteger(s.alpha)||s.alpha<1||s.alpha>255||!Array.isArray(s.palette)||s.palette.length>4096||s.palette.some(c=>c.length!==3||c.some(n=>!Number.isInteger(n)||n<0||n>255))||!Array.isArray(s.tones)||s.tones.length!==s.palette.length||s.tones.some(n=>!Number.isInteger(n)||n<0||n>4))throw Error("Invalid artwork conversion settings.");
  if(s.colourTones!==undefined){
    if(!s.colourTones||typeof s.colourTones!=="object"||Array.isArray(s.colourTones))throw Error("Invalid colour assignments.");
    for(const [hex,tone] of Object.entries(s.colourTones))if(!/^[0-9a-f]{6}$/.test(hex)||!Number.isInteger(tone)||tone<0||tone>4)throw Error("Invalid colour assignment.");
  }
  if(s.patterns!==undefined)validatePatterns(s.patterns,4);
  if(s.patternsByScale!==undefined){
    if(!s.patternsByScale||typeof s.patternsByScale!=="object"||Array.isArray(s.patternsByScale))throw Error("Invalid pattern sizes.");
    for(const [size,rows] of Object.entries(s.patternsByScale)){
      if(!/^[1-8]$/.test(size))throw Error("Invalid pattern size.");
      validatePatterns(rows,Number(size));
    }
  }
}
const kernels:Record<string,number[][]>={atkinson:[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]],floyd:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]],jarvis:[[1,0,7/48],[2,0,5/48],[-2,1,3/48],[-1,1,5/48],[0,1,7/48],[1,1,5/48],[2,1,3/48],[-2,2,1/48],[-1,2,3/48],[0,2,5/48],[1,2,3/48],[2,2,1/48]]};
function bayer(n:number):number[]{if(n===1)return [0];const prev=bayer(n/2);return Array.from({length:n*n},(_,i)=>{const x=i%n,y=Math.floor(i/n);return 4*prev[(y%(n/2))*(n/2)+x%(n/2)]+[0,2,3,1][Math.floor(y/(n/2))*2+Math.floor(x/(n/2))];});}
export function convertArtwork(raw:Uint8ClampedArray, sw:number, sh:number, s:Conversion) {
  validateConversion(s);
  const width=sw*s.scale,height=sh*s.scale;
  if(!sw||!sh||raw.length!==sw*sh*4||width*height>16*1024*1024)throw Error("Converted sheet must fit within 16 million pixels.");
  const tones=new Float32Array(sw*sh),outOfPalette=new Set<string>(),palette=new Map(s.palette.map((c,i)=>[c.join(","),s.tones[i]*63.75]));
  for(let p=0;p<tones.length;p++){
    const rgb:Colour=[raw[p*4],raw[p*4+1],raw[p*4+2]];
    let tone=palette.get(rgb.join(","));
    if(tone===undefined){
      const hex=rgb.map(n=>n.toString(16).padStart(2,"0")).join("");
      if(s.palette.length){
        if(raw[p*4+3]>=s.alpha)outOfPalette.add(hex);
        tone=extraColourTone(rgb,s)*63.75;
      }else tone=s.colourTones?.[hex]!==undefined?s.colourTones[hex]*63.75:luminance(rgb);
    }
    tones[p]=tone;
  }
  const patterns=patternsForScale(s);
  const data=new Uint8ClampedArray(width*height*4),lum=new Float32Array(width*height),visible=new Uint8Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=y*width+x,q=Math.floor(y/s.scale)*sw+Math.floor(x/s.scale);visible[p]=raw[q*4+3]>=s.alpha?1:0;let tone=tones[q];
    if(s.smooth&&s.method!=="custom"){const fx=(x+.5)/s.scale-.5,fy=(y+.5)/s.scale-.5,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;let sum=0,weight=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const xx=Math.max(0,Math.min(sw-1,x0+i)),yy=Math.max(0,Math.min(sh-1,y0+j)),k=yy*sw+xx,w=(i?tx:1-tx)*(j?ty:1-ty)*raw[k*4+3]/255;sum+=tones[k]*w;weight+=w;}if(weight)tone=sum/weight;}
    lum[p]=s.method==="custom"?tone:255*Math.pow(tone/255,1/s.gamma);}
  const n=s.method==="bayer8"?8:4,matrix=bayer(n);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {const p=y*width+x;if(!visible[p])continue;const threshold=s.method.startsWith("bayer")?s.threshold+((matrix[(y%n)*n+x%n]+.5)/(n*n)-.5)*255:s.threshold;const black=s.method==="custom"?patterns[Math.max(0,Math.min(4,Math.round(lum[p]/63.75)))][(y%s.scale)*s.scale+x%s.scale]:lum[p]<threshold,value=black?0:255;data.set([value,value,value,255],p*4);for(const [dx,dy,weight] of kernels[s.method]??[]){const xx=x+dx,yy=y+dy,q=yy*width+xx;if(xx>=0&&xx<width&&yy<height&&visible[q])lum[q]+=(lum[p]-value)*weight;}}
  return {data,width,height,outOfPalette:[...outOfPalette]};
}
