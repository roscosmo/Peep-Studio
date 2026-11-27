import type {Point} from './model';
/** Stable jump ownership follows connection identity, never selection order. */
export function graphCrossings(id:string,points:Point[],peers:{id:string;points:Point[]}[]):{point:Point;horizontal:boolean}[]{
 const hits:{point:Point;horizontal:boolean}[]=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],horizontal=a.y===b.y;
  for(const peer of peers){if(peer.id>=id)continue;
   for(let j=0;j<peer.points.length-1;j++){
    const c=peer.points[j],d=peer.points[j+1];if(horizontal===(c.y===d.y))continue;
    const h=horizontal?[a,b]:[c,d],v=horizontal?[c,d]:[a,b];
    const point={x:v[0].x,y:h[0].y};
    if(point.x<=Math.min(h[0].x,h[1].x)+18||point.x>=Math.max(h[0].x,h[1].x)-18||point.y<=Math.min(v[0].y,v[1].y)+18||point.y>=Math.max(v[0].y,v[1].y)-18)continue;
    if(hits.every(hit=>Math.hypot(hit.point.x-point.x,hit.point.y-point.y)>20))hits.push({point,horizontal});
   }
  }
 }return hits;
}
export function jumpPath(p:Point,horizontal:boolean,radius=8){return horizontal?`M${p.x-radius} ${p.y} A${radius} ${radius} 0 0 1 ${p.x+radius} ${p.y}`:`M${p.x} ${p.y-radius} A${radius} ${radius} 0 0 1 ${p.x} ${p.y+radius}`;}
