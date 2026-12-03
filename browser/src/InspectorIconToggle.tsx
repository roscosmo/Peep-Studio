type Props={label:string;checked:boolean;onIcon:string;offIcon:string;onChange:(checked:boolean)=>void;disabled?:boolean;disabledReason?:string;onText?:string;offText?:string};

/** A labelled, keyboard-accessible property switch using the Studio icon set. */
export function InspectorIconToggle({label,checked,onIcon,offIcon,onChange,disabled,disabledReason,onText='On',offText='Off'}:Props){
 const state=checked?onText:offText;
 return <button type="button" className="inspector-icon-toggle" aria-label={label} aria-pressed={checked} disabled={disabled} title={disabledReason??`${label}: ${state}`} onClick={()=>onChange(!checked)}>
  <img src={`${import.meta.env.BASE_URL}tool-icons/${checked?onIcon:offIcon}.png`} alt=""/><span>{label}</span><small>{disabled?(checked?'In use':'Unavailable'):state}</small>
 </button>;
}
