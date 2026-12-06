import type {DiagnosticContext,DiagnosticLink} from './diagnosticContext';
export function DiagnosticLinks({context,open}:{context:DiagnosticContext;open:(link:DiagnosticLink)=>void}){
 return <div className="diagnostic-context">
 {!context.chain.length&&<p>The API did not identify an exact editable location. The original report is available in Technical details.</p>}
 {!!context.chain.length&&<nav aria-label="Affected logic">{context.chain.map((link,i)=><span key={`${i}:${link.id}:${link.nodeId??''}`} >{i>0&&<span aria-hidden="true"> → </span>}<button type="button" onClick={()=>open(link)} title={`Show ${link.label}`}>{link.label}</button></span>)}</nav>}
 {context.subject&&<p>This logic references <button type="button" onClick={()=>open({...context.subject!,property:undefined})}>{context.subject.label}</button> → <button type="button" onClick={()=>open(context.subject!)}>{context.subject.property}</button>.</p>}
 {context.repair&&<button type="button" onClick={()=>open(context.repair!)}>Show {context.repair.label}</button>}
 </div>;
}
