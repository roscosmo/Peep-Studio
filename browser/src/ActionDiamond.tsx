import {TransitionActionIcon} from './TransitionActionIcon';
/** Shared fixed SVG face for attached and staged action diamonds. */
export function ActionDiamond({kind}:{kind:string}){return <><svg className="action-diamond-face" viewBox="-8 -8 46 46" aria-hidden="true"><rect className="action-diamond-selection" x="-4" y="-4" width="38" height="38" rx="7" transform="rotate(45 15 15)"/><rect className="action-diamond-body" x="1" y="1" width="28" height="28" rx="4" transform="rotate(45 15 15)"/></svg><span className="wire-action-symbol"><TransitionActionIcon kind={kind}/></span></>;}
