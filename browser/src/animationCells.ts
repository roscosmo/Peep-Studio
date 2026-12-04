import {type DocumentResult,type SpriteAsset,type Command} from './model';
import {newAnimation} from './animationAuthoring';

export function animationCellGroups(doc:DocumentResult,ids:string[],columns:number,rows:number){
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1)throw Error('Cells per frame must be positive whole numbers.');
 if(!ids.length)throw Error('Select sprite cells first.');
 const asset=doc.document.assets?.find(asset=>asset.frames.some(frame=>frame.frame_id===ids[0]));
 if(!asset||asset.source_format!=='png')throw Error('Select cells from one PNG sprite sheet.');
 const frameById=new Map(asset.frames.map(frame=>[frame.frame_id,frame]));
 const cells=ids.map(id=>frameById.get(id));
 if(cells.some(cell=>!cell?.source_rect))throw Error('Select cells from one PNG sprite sheet.');
 const rects=cells.map(cell=>cell!.source_rect!);
 const width=rects[0].width,height=rects[0].height;
 if(rects.some(rect=>rect.width!==width||rect.height!==height))throw Error('Selected cells must have the same size.');
 const left=Math.min(...rects.map(rect=>rect.x)),top=Math.min(...rects.map(rect=>rect.y));
 const totalWidth=Math.max(...rects.map(rect=>rect.x+rect.width))-left,totalHeight=Math.max(...rects.map(rect=>rect.y+rect.height))-top;
 const across=totalWidth/width,down=totalHeight/height;
 const byPosition=new Map(cells.map(cell=>[`${cell!.source_rect!.x},${cell!.source_rect!.y}`,cell!]));
 if(!Number.isInteger(across)||!Number.isInteger(down)||across*down!==cells.length||byPosition.size!==cells.length)throw Error('Select a complete rectangle of adjacent cells without gaps.');
 for(let y=0;y<down;y++)for(let x=0;x<across;x++)if(!byPosition.has(`${left+x*width},${top+y*height}`))throw Error('Select a complete rectangle of adjacent cells without gaps.');
 if(across%columns||down%rows)throw Error('The selection must contain complete animation frames; no cells will be discarded.');
 if(width*columns>168||height*rows>144)throw Error('Each animation frame must fit within 168 by 144 pixels.');
 if((across/columns)*(down/rows)>256)throw Error('An animation can contain at most 256 frames.');
 const groups=[];
 for(let y=0;y<down;y+=rows)for(let x=0;x<across;x+=columns){
  const source_rect={x:left+x*width,y:top+y*height,width:width*columns,height:height*rows};
  const frames=[];for(let dy=0;dy<rows;dy++)for(let dx=0;dx<columns;dx++)frames.push(byPosition.get(`${source_rect.x+dx*width},${source_rect.y+dy*height}`)!);
  groups.push({source_rect,frames});
 }
 return {asset,groups};
}

export function groupedAnimationCommands(doc:DocumentResult,ids:string[],columns:number,rows:number){
 const {asset,groups}=animationCellGroups(doc,ids,columns,rows);
 const id=`animation_frames_${crypto.randomUUID().replaceAll('-','')}`;
 const generated:SpriteAsset={...asset,asset_id:id,display_name:`${asset.display_name??asset.asset_id} animation frames`.slice(0,96),frames:groups.map((group,i)=>({frame_id:`${id}.frame_${i+1}`,source_rect:group.source_rect,pivot_x:0,pivot_y:0}))};
 const clip=newAnimation(doc,generated.frames.map(frame=>frame.frame_id));
 return {asset:generated,sourceAssetId:asset.asset_id,clip,commands:[{kind:'asset.upsert',asset:generated},{kind:'animation.upsert',animation:clip}] as Command[]};
}
