import {InkPicker} from './TextFields';

export function ArtworkPaint({white,changeWhite,filled,changeFilled}:{white:boolean;changeWhite:(value:boolean)=>void;filled?:boolean;changeFilled?:(value:boolean)=>void}){
 return <div className="artwork-paint">
  {filled!==undefined&&changeFilled&&<label className="check-field"><input type="checkbox" aria-label="Filled" checked={filled} onChange={event=>changeFilled(event.currentTarget.checked)}/>Filled</label>}
  <InkPicker white={white} change={changeWhite}/>
 </div>;
}
