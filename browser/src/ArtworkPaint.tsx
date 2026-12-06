import {InkPicker} from './TextFields';
import {InspectorIdentity} from './InspectorIdentity';

export function ArtworkPaint({white,changeWhite,filled,changeFilled}:{white:boolean;changeWhite:(value:boolean)=>void;filled?:boolean;changeFilled?:(value:boolean)=>void}){
 return <div className="artwork-paint">
  {filled!==undefined&&changeFilled&&<InspectorIdentity icon={filled?'filled':'unfilled'} kind="Fill"><button type="button" className="artwork-fill-value" aria-label="Filled" aria-pressed={filled} title={filled?'Filled · switch to outline':'Outline · switch to filled'} onClick={()=>changeFilled(!filled)}>{filled?'Filled':'Outline'}</button></InspectorIdentity>}
  <InspectorIdentity icon="base_colour" kind="Colour"><InkPicker white={white} change={changeWhite}/></InspectorIdentity>
 </div>;
}
