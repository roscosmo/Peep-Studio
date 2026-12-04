const directions=['RIGHT','DOWN_RIGHT','DOWN','DOWN_LEFT','LEFT','UP_LEFT','UP','UP_RIGHT'];

/** Clip the supplied circular artwork into independently focusable sectors. */
export function joystickSectorClip(source:string,eightWay:boolean){
 const angle=directions.indexOf(source.slice(4))*Math.PI/4,half=eightWay?Math.PI/8:Math.PI/4;
 const points:string[]=[];
 const point=(a:number,r:number)=>`${50+Math.cos(a)*r}% ${50+Math.sin(a)*r}%`;
 for(let i=0;i<=16;i++)points.push(point(angle-half+2*half*i/16,50));
 for(let i=16;i>=0;i--)points.push(point(angle-half+2*half*i/16,8));
 return `polygon(${points.join(',')})`;
}

/** Pointer capture lets a held stick rotate, return to centre, or leave the pad. */
export function joystickDirectionAtPoint(clientX:number,clientY:number,box:{left:number;top:number;width:number;height:number},eightWay:boolean):string|null{
 const x=(clientX-box.left)/box.width-.5,y=(clientY-box.top)/box.height-.5,r=Math.hypot(x,y);
 if(r<.115||r>.5)return null;
 const direction=eightWay?directions[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8]:Math.abs(x)>=Math.abs(y)?(x<0?'LEFT':'RIGHT'):(y<0?'UP':'DOWN');
 return 'JOY_'+direction;
}
