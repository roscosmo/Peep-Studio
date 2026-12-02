export function WorkspaceEmpty({ projectOpen, sceneCount, workspace, onOpenProject, onScenes }: {
  projectOpen: boolean;
  sceneCount: number;
  workspace: string;
  onOpenProject: () => void;
  onScenes?: () => void;
}) {
  return <div className="graph-empty workspace-empty" role="status">
    <strong>{!projectOpen ? "No project open" : sceneCount === 0 ? "No Scenes yet" : "No Scene selected"}</strong>
    <span>{!projectOpen ? "Open a project to begin authoring."
      : sceneCount === 0 ? `${workspace} belongs to a Scene. Create one in Scenes when you need it. Maps and other assets can be authored independently.`
      : `Select a Scene to edit its ${workspace.toLowerCase()}.`}</span>
    {!projectOpen ? <button onClick={onOpenProject}>Open project</button>
      : onScenes && <button onClick={onScenes}>Go to Scenes</button>}
  </div>;
}
