import { Component, type ReactNode } from "react";

export class WorkspaceErrorBoundary extends Component<{ children: ReactNode; resetKey?: unknown }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidUpdate(previous: Readonly<{ children: ReactNode; resetKey?: unknown }>) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return <section role="alert" className="workspace-render-error"><h3>This view could not be displayed</h3>
      <p>Your project has not been changed. You can switch workspace or reopen the project.</p>
      <button onClick={() => this.setState({ error: null })}>Reopen this view</button>
      <details><summary>Error details</summary><pre>{this.state.error.message}</pre></details>
    </section>;
  }
}
