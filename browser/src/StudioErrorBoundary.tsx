import {Component,type ReactNode,type ErrorInfo} from 'react';
import {checkpointDiagnostics,exportDiagnostics} from './DiagnosticsPanel';
import {diagnostics,recordClientFault} from './diagnostics';
export class StudioErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error,info:ErrorInfo){recordClientFault('RENDER_FAILED',error,info.componentStack??'');diagnostics.count('ui.renderFailures');checkpointDiagnostics('render-failed');}
 render(){return this.state.failed?<main role="alert" style={{padding:32}}><h1>Studio could not draw the editor</h1><p>Export diagnostics before refreshing. Your project has not been saved or closed by this screen.</p><button onClick={exportDiagnostics}>Export diagnostics</button></main>:this.props.children;}
}
