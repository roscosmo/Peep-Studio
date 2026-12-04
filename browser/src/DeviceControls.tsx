import type {ReactNode} from 'react';
import {diagonalInputs} from './inputPolicy';
import './EmulatorDock.css';

/** Shared device geometry for live input and authoring toggles. */
export function DeviceControls({diagonals,input,artwork=false}:{artwork?:boolean;diagonals:boolean;input:(source:string,label:string,className:string)=>ReactNode}){
 return <div className={`device-controls device-input-strip ${artwork?"device-artwork-controls":""}`}>
  <div className={`device-directions ${diagonals?'eight-way':''}`}>
   {diagonals&&diagonalInputs.map(c=>input(c.source,c.label,'direction-'+c.source.slice(4).toLowerCase().replaceAll('_','-')))}
   {input('JOY_UP','↑','direction-up')}{input('JOY_LEFT','←','direction-left')}{input('JOY_RIGHT','→','direction-right')}{input('JOY_DOWN','↓','direction-down')}
  </div>
  <div className="device-buttons">
   {input('BUTTON_L','L','shoulder left')}{input('BUTTON_R','R','shoulder right')}{input('BUTTON_B','B','face')}{input('BUTTON_A','A','face')}
  </div>
 </div>;
}
