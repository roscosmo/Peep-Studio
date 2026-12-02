import type {Point} from './model';

/** Geometry is the visible SVG path, not the polygon of bend handles. */
export type GraphRouteGeometry={id:string;points:Point[];path?:string;arrow?:boolean};
export type GraphJumpObstacle=Point&{width:number;height:number};
export type GraphJump={point:Point;horizontal:boolean;path:string;clearPath:string;crossings:Point[];start:number;end:number};
type Sample=Point&{distance:number};
type Bounds={left:number;right:number;top:number;bottom:number};
type Geometry={route:GraphRouteGeometry;samples:Sample[];length:number;bounds:Bounds};
type Hit={point:Point;distance:number;otherDistance:number;start?:number;end?:number;otherStart?:number;otherEnd?:number};
type JumpOptions={radius?:number;clearance?:number;avoid?:GraphJumpObstacle[]};
type Span={start:number;end:number;hits:Hit[]};
const EPS=1e-6;
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y);
const mix=(a:Point,b:Point,t:number):Point=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
const minus=(a:Point,b:Point):Point=>({x:a.x-b.x,y:a.y-b.y});
const number=(n:number)=>Number(n.toFixed(5));
const coordinate=(p:Point)=>`${number(p.x)} ${number(p.y)}`;
const geometryCache=new WeakMap<GraphRouteGeometry,Geometry>();
// The overlay's own props and the peer registry share points, even when React
// creates a new props wrapper. Keep one current geometry per live point array.
const pointsGeometryCache=new WeakMap<Point[],{path:string|undefined;arrow:boolean|undefined;value:Geometry}>();
const intersectionCache=new WeakMap<Geometry,WeakMap<Geometry,Hit[]>>();
const boundsOverlap=(a:Bounds,b:Bounds)=>a.left<=b.right+EPS&&a.right>=b.left-EPS&&a.top<=b.bottom+EPS&&a.bottom>=b.top-EPS;
const bounds=(a:Point,b:Point):Bounds=>({left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)});

/** Curves are flattened with a subpixel error bound, including rounded corners. */
function flatten(path:string,points:Point[]):Point[]{
 const tokens=path.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g)??[];
 const result:Point[]=[];let index=0,command='',at:Point={x:0,y:0},home=at,lastControl:Point|undefined,lastCommand='';
 const add=(p:Point)=>{if(!result.length||distance(result.at(-1)!,p)>EPS)result.push(p);at=p;};
 const read=()=>Number(tokens[index++]);
 const point=(relative:boolean):Point=>{const p={x:read(),y:read()};return relative?{x:p.x+at.x,y:p.y+at.y}:p;};
 const lineDistance=(p:Point,a:Point,b:Point)=>{const v=minus(b,a),length=Math.hypot(v.x,v.y);return length?Math.abs(cross(minus(p,a),v))/length:distance(p,a);};
 const quadratic=(a:Point,c:Point,b:Point,depth=0):void=>{
  if(depth>=12||lineDistance(c,a,b)<.08){add(b);return;}
  const ac=mix(a,c,.5),cb=mix(c,b,.5),middle=mix(ac,cb,.5);quadratic(a,ac,middle,depth+1);quadratic(middle,cb,b,depth+1);
 };
 const cubic=(a:Point,c:Point,d:Point,b:Point,depth=0):void=>{
  if(depth>=12||Math.max(lineDistance(c,a,b),lineDistance(d,a,b))<.08){add(b);return;}
  const ac=mix(a,c,.5),cd=mix(c,d,.5),db=mix(d,b,.5),left=mix(ac,cd,.5),right=mix(cd,db,.5),middle=mix(left,right,.5);cubic(a,ac,left,middle,depth+1);cubic(middle,right,db,b,depth+1);
 };
 try{
  while(index<tokens.length){
   if(/^[a-zA-Z]$/.test(tokens[index]))command=tokens[index++];
   const relative=command===command.toLowerCase(),kind=command.toUpperCase();
   const available=tokens.slice(index).findIndex(t=>/^[a-zA-Z]$/.test(t)),count=available<0?tokens.length-index:available;
   if(kind==='Z'){add(home);command='';lastControl=undefined;lastCommand=kind;continue;}
   const required=({M:2,L:2,H:1,V:1,Q:4,T:2,C:6,S:4,A:7} as Record<string,number>)[kind];
   if(!required||count<required)throw new Error('Incomplete path');
   const before=at;
   if(kind==='M'){add(point(relative));home=at;command=relative?'l':'L';}
   else if(kind==='L')add(point(relative));
   else if(kind==='H')add({x:read()+(relative?at.x:0),y:at.y});
   else if(kind==='V')add({x:at.x,y:read()+(relative?at.y:0)});
   else if(kind==='Q'){const c=point(relative),b=point(relative);quadratic(before,c,b);lastControl=c;}
   else if(kind==='T'){const c=lastControl&&['Q','T'].includes(lastCommand)?{x:2*at.x-lastControl.x,y:2*at.y-lastControl.y}:at,b=point(relative);quadratic(before,c,b);lastControl=c;}
   else if(kind==='C'){const c=point(relative),d=point(relative),b=point(relative);cubic(before,c,d,b);lastControl=d;}
   else if(kind==='S'){const c=lastControl&&['C','S'].includes(lastCommand)?{x:2*at.x-lastControl.x,y:2*at.y-lastControl.y}:at,d=point(relative),b=point(relative);cubic(before,c,d,b);lastControl=d;}
   else if(kind==='A'){
    let rx=Math.abs(read()),ry=Math.abs(read());const angle=read()*Math.PI/180,large=read(),sweep=read(),b=point(relative),cos=Math.cos(angle),sin=Math.sin(angle);
    if(!rx||!ry||distance(before,b)<EPS)add(b);
    else{
     const dx=(before.x-b.x)/2,dy=(before.y-b.y)/2,x=cos*dx+sin*dy,y=-sin*dx+cos*dy,factor=x*x/(rx*rx)+y*y/(ry*ry);
     if(factor>1){rx*=Math.sqrt(factor);ry*=Math.sqrt(factor);}
     const coefficient=(large===sweep?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*y*y-ry*ry*x*x)/(rx*rx*y*y+ry*ry*x*x))),cx=coefficient*rx*y/ry,cy=-coefficient*ry*x/rx;
     const center={x:cos*cx-sin*cy+(before.x+b.x)/2,y:sin*cx+cos*cy+(before.y+b.y)/2},start=Math.atan2((y-cy)/ry,(x-cx)/rx);
     let delta=Math.atan2((-y-cy)/ry,(-x-cx)/rx)-start;if(!sweep&&delta>0)delta-=Math.PI*2;if(sweep&&delta<0)delta+=Math.PI*2;
     const steps=Math.max(2,Math.ceil(Math.abs(delta)*Math.sqrt(Math.max(rx,ry)/.16)));
     for(let step=1;step<=steps;step++){const theta=start+delta*step/steps;add({x:center.x+cos*rx*Math.cos(theta)-sin*ry*Math.sin(theta),y:center.y+sin*rx*Math.cos(theta)+cos*ry*Math.sin(theta)});}
    }
   }
   if(!['Q','T','C','S'].includes(kind))lastControl=undefined;lastCommand=kind;
  }
  if(result.length>1&&result.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return result;
 }catch{/* Point-only consumers remain supported; invalid text never changes source geometry. */}
 return points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>({...p}));
}
function geometry(route:GraphRouteGeometry):Geometry{
 const cached=geometryCache.get(route);if(cached)return cached;
 const shared=pointsGeometryCache.get(route.points);if(shared&&shared.path===route.path&&shared.arrow===route.arrow){geometryCache.set(route,shared.value);return shared.value;}
 let length=0;const samples=flatten(route.path??'',route.points).map((p,i,all)=>{if(i)length+=distance(all[i-1],p);return {...p,distance:length};}),value={route,samples,length,bounds:{left:Math.min(...samples.map(p=>p.x)),right:Math.max(...samples.map(p=>p.x)),top:Math.min(...samples.map(p=>p.y)),bottom:Math.max(...samples.map(p=>p.y))}};
 geometryCache.set(route,value);pointsGeometryCache.set(route.points,{path:route.path,arrow:route.arrow,value});return value;
}
function at(g:Geometry,s:number):Point{
 const value=Math.max(0,Math.min(g.length,s));
 for(let i=1;i<g.samples.length;i++){const a=g.samples[i-1],b=g.samples[i];if(b.distance>=value)return mix(a,b,(value-a.distance)/(b.distance-a.distance||1));}
 return g.samples.at(-1)??{x:0,y:0};
}
function tangent(g:Geometry,s:number):Point{const v=minus(at(g,s+.2),at(g,s-.2)),length=Math.hypot(v.x,v.y)||1;return {x:v.x/length,y:v.y/length};}
function endpoint(g:Geometry,s:number){return s<EPS||g.length-s<EPS;}
function reserve(g:Geometry,radius:number){return {start:Math.min(2,radius/4),end:g.route.arrow===false?Math.min(2,radius/4):radius*1.5};}
function room(g:Geometry,s:number,radius:number){const r=reserve(g,radius);return Math.min(s-r.start,g.length-r.end-s);}
function intersections(a:Geometry,b:Geometry,self=false):Hit[]{
 let pairs=intersectionCache.get(a);if(!pairs){pairs=new WeakMap();intersectionCache.set(a,pairs);}const cached=pairs.get(b);if(cached)return cached;
 if(!boundsOverlap(a.bounds,b.bounds)){pairs.set(b,[]);return [];}
 const hits:Hit[]=[];
 const sharedIntervals:{start:number;end:number}[]=[],sharedEndpoint=!self&&[a.samples[0],a.samples.at(-1)!].some(x=>[b.samples[0],b.samples.at(-1)!].some(y=>x&&y&&distance(x,y)<EPS));
 const add=(hit:Hit)=>{
  if(endpoint(a,hit.distance)||endpoint(b,hit.otherDistance))return;
  if(hits.some(h=>Math.abs(h.distance-hit.distance)<.2&&Math.abs(h.otherDistance-hit.otherDistance)<.2))return;
  hits.push(hit);
 };
 for(let i=1;i<a.samples.length;i++)for(let j=self?i+2:1;j<b.samples.length;j++){
  const p=a.samples[i-1],q=a.samples[i],r=b.samples[j-1],s=b.samples[j];if(!boundsOverlap(bounds(p,q),bounds(r,s)))continue;
  const v=minus(q,p),w=minus(s,r),denominator=cross(v,w),offset=minus(r,p);
  if(Math.abs(denominator)>EPS){
   const t=cross(offset,w)/denominator,u=cross(offset,v)/denominator;if(t<-EPS||t>1+EPS||u<-EPS||u>1+EPS)continue;
   const along=p.distance+(q.distance-p.distance)*t,other=r.distance+(s.distance-r.distance)*u;
   if(Math.abs(cross(tangent(a,along),tangent(b,other)))<.015){const t=tangent(b,other),before=cross(t,minus(at(a,along-.2),mix(p,q,(along-p.distance)/(q.distance-p.distance)))),after=cross(t,minus(at(a,along+.2),mix(p,q,(along-p.distance)/(q.distance-p.distance))));if(before*after>=-EPS*EPS)continue;}
   add({point:mix(p,q,t),distance:along,otherDistance:other});
  }else if(Math.abs(cross(offset,v))<EPS){
   const length=q.distance-p.distance;if(length<EPS)continue;
   const t0=(offset.x*v.x+offset.y*v.y)/(length*length),t1=t0+(w.x*v.x+w.y*v.y)/(length*length),lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));if(hi-lo<EPS)continue;
   const start=p.distance+lo*length,end=p.distance+hi*length,middle=(start+end)/2,hit=at(a,middle),other=r.distance+distance(r,hit);
   // A shared lead or tail meets at a real socket/join, rather than a crossing.
   if(sharedEndpoint){sharedIntervals.push({start,end});continue;}
   const otherStart=r.distance+distance(r,at(a,start)),otherEnd=r.distance+distance(r,at(a,end));
   add({point:hit,distance:middle,otherDistance:other,start,end,otherStart:Math.min(otherStart,otherEnd),otherEnd:Math.max(otherStart,otherEnd)});
  }
 }
 const result=hits.filter(h=>!sharedIntervals.some(interval=>h.distance>=interval.start-EPS&&h.distance<=interval.end+EPS));pairs.set(b,result);
 if(!self){let reverse=intersectionCache.get(b);if(!reverse){reverse=new WeakMap();intersectionCache.set(b,reverse);}reverse.set(a,result.map(h=>({...h,distance:h.otherDistance,otherDistance:h.distance,start:h.otherStart,end:h.otherEnd,otherStart:h.start,otherEnd:h.end})));}
 return result;
}
function slice(g:Geometry,start:number,end:number):Point[]{return [at(g,start),...g.samples.filter(p=>p.distance>start&&p.distance<end),at(g,end)];}
function polyline(points:Point[]){return points.map((p,i)=>(i?'L':'M')+coordinate(p)).join(' ');}
function obstructed(points:Point[],avoid:GraphJumpObstacle[],clearance:number){
 return points.some((p,i)=>avoid.some(r=>{
  const b=points[Math.max(0,i-1)],dx=p.x-b.x,dy=p.y-b.y,box={left:r.x-clearance,right:r.x+r.width+clearance,top:r.y-clearance,bottom:r.y+r.height+clearance};
  if(!boundsOverlap(bounds(p,b),box))return false;
  let lo=0,hi=1;for(const [origin,delta,min,max]of [[b.x,dx,box.left,box.right],[b.y,dy,box.top,box.bottom]]){if(Math.abs(delta)<EPS){if(origin<min||origin>max)return false;}else{const x=(min-origin)/delta,y=(max-origin)/delta;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>hi)return false;}}return true;
 }));
}
function singleSpan(g:Geometry,hit:Hit,radius:number):Span{
 const limits=reserve(g,radius),size=Math.min(radius,room(g,hit.distance,radius));
 return {start:Math.max(limits.start,(hit.start??hit.distance)-size),end:Math.min(g.length-limits.end,(hit.end??hit.distance)+size),hits:[hit]};
}
function paintSpan(g:Geometry,original:Span,radius:number,clearance:number,avoid:GraphJumpObstacle[]):GraphJump|undefined{
 for(const factor of [1,.75,.5,.25]){
  const first=Math.min(...original.hits.map(h=>h.start??h.distance)),last=Math.max(...original.hits.map(h=>h.end??h.distance)),span={...original,start:first-(first-original.start)*factor,end:last+(original.end-last)*factor};
  const center=(span.start+span.end)/2,p=at(g,center),a=at(g,span.start),b=at(g,span.end),v=minus(b,a),length=Math.hypot(v.x,v.y),horizontal=Math.abs(v.x)>=Math.abs(v.y),height=Math.min(radius,(span.end-span.start)/2),angle=Math.atan2(v.y,v.x)*180/Math.PI;
  let normal={x:v.y/(length||1),y:-v.x/(length||1)};if(horizontal?normal.y>0:normal.x<0)normal={x:-normal.x,y:-normal.y};
  const bridge=(reverse=false)=>{
   const n=reverse?{x:-normal.x,y:-normal.y}:normal,sweep=cross(v,n)<0?1:0;
   return `M${coordinate(a)} A${number(length/2)} ${number(height)} ${number(angle)} 0 ${sweep} ${coordinate(b)}`;
  };
  let path=bridge();const line=slice(g,span.start,span.end);
  if(avoid.length){if(obstructed(line,avoid,clearance))continue;if(obstructed(flatten(path,[]),avoid,clearance)){const alternative=bridge(true);if(obstructed(flatten(alternative,[]),avoid,clearance))continue;path=alternative;}}
  return {point:p,horizontal,path,clearPath:polyline(line),crossings:span.hits.map(h=>h.point),start:span.start,end:span.end};
 }
 // A crossing hidden by a face/label stays hidden; never repaint that face.
}
function eligible(g:Geometry,hit:Hit,radius:number,clearance:number,avoid:GraphJumpObstacle[]){
 if(room(g,hit.distance,radius)<=.25)return false;
 const local=hit.start!==undefined?avoid:avoid.filter(r=>r.x<=hit.point.x+radius*2+clearance&&r.x+r.width>=hit.point.x-radius*2-clearance&&r.y<=hit.point.y+radius*2+clearance&&r.y+r.height>=hit.point.y-radius*2-clearance);
 return !local.length||!!paintSpan(g,singleSpan(g,hit,radius),radius,clearance,local);
}

/** Stable identity owns a crossing; nearby crossings share one readable detour. */
export function graphJumps(route:GraphRouteGeometry,peers:GraphRouteGeometry[],options:JumpOptions={}):GraphJump[]{
 const radius=options.radius??8,clearance=options.clearance??2,avoid=options.avoid??[],g=geometry(route);if(g.samples.length<2)return [];
 const owned:Hit[]=[];
 for(const peer of peers){
  if(peer.id===route.id)continue;const other=geometry(peer);
  for(const hit of intersections(g,other)){
   const own=eligible(g,hit,radius,clearance,avoid),reversed={...hit,distance:hit.otherDistance,otherDistance:hit.distance,start:hit.otherStart,end:hit.otherEnd};
   if(own&&(route.id>peer.id||!eligible(other,reversed,radius,clearance,avoid)))owned.push(hit);
  }
 }
 // A later traversal is the stable owner of a manually authored self-crossing.
 for(const hit of intersections(g,g,true)){const later={...hit,distance:hit.otherDistance,otherDistance:hit.distance,start:hit.otherStart,end:hit.otherEnd};if(eligible(g,later,radius,clearance,avoid))owned.push(later);else if(eligible(g,hit,radius,clearance,avoid))owned.push(hit);}
 const spans:Span[]=[];
 for(const hit of owned.sort((a,b)=>a.distance-b.distance)){
  const span=singleSpan(g,hit,radius),last=spans.at(-1);
  if(last&&span.start<=last.end+clearance&&!obstructed(slice(g,last.start,span.end),avoid,clearance)){last.end=Math.max(last.end,span.end);last.hits.push(hit);}else spans.push(span);
 }
 return spans.flatMap(original=>{
  const combined=paintSpan(g,original,radius,clearance,avoid);if(combined)return [combined];
  return original.hits.flatMap(hit=>{const single=paintSpan(g,singleSpan(g,hit,radius),radius,clearance,avoid);return single?[single]:[];});
 });
}

/** Backward-compatible point summary for point-only consumers. */
export function graphCrossings(id:string,points:Point[],peers:GraphRouteGeometry[]):{point:Point;horizontal:boolean}[]{
 return graphJumps({id,points,arrow:false},peers.map(p=>({...p,arrow:false}))).map(({point,horizontal})=>({point,horizontal}));
}
export function jumpPath(p:Point,horizontal:boolean,radius=8){return horizontal?`M${p.x-radius} ${p.y} A${radius} ${radius} 0 0 1 ${p.x+radius} ${p.y}`:`M${p.x} ${p.y-radius} A${radius} ${radius} 0 0 1 ${p.x} ${p.y+radius}`;}
