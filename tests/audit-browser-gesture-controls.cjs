const {rowRoutes,cardHeight,outputPoint,routeControl}=require('../dist-test/gesture-controls/model.cjs');
const gestures=['press','short_press','hold','release','repeat'],sources=['BUTTON_A','BUTTON_B','BUTTON_L','BUTTON_R'];
const route=(source,event)=>({id:source+':'+event,source,event});
const point=(r,rs)=>outputPoint(r.id,rs,{x:0,y:0,width:300,height:cardHeight(rs)});
let comparisons=0,moved=0,cards=0;const examples=[];
for(const source of sources)for(let mask=1;mask<32;mask++){
 const routes=gestures.filter((_,i)=>mask&(1<<i)).map(g=>route(source,g));
 cards+=rowRoutes(routes).length;
 for(const gesture of gestures){if(routes.some(r=>r.event===gesture))continue;
  const next=[...routes,route(source,gesture)];
  for(const existing of routes){comparisons++;if(JSON.stringify(point(existing,routes))!==JSON.stringify(point(existing,next))){moved++;if(examples.length<4)examples.push({source,existing:existing.event,added:gesture,before:point(existing,routes),after:point(existing,next)});}}
 }
}
let crossMoved=0,crossComparisons=0;
for(const first of sources)for(const second of sources.filter(s=>s!==first))for(const g of gestures)for(const h of gestures){
 const routes=[route(first,'press'),...(g==='press'?[]:[route(first,g)])],next=[...routes,route(second,'press'),...(h==='press'?[]:[route(second,h)])];
 for(const r of routes){crossComparisons++;if(JSON.stringify(point(r,routes))!==JSON.stringify(point(r,next)))crossMoved++;}
}
console.log(JSON.stringify({sameButton:{comparisons,moved},crossButton:{comparisons:crossComparisons,moved:crossMoved},cards,examples},null,2));
