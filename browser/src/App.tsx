import { useCallback, useEffect, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import {
  MousePointer2,
  Workflow,
  Square,
  Plus,
  FolderOpen,
  Save,
  Download,
  Undo2,
  Redo2,
  Play,
  Pause,
  Square as StopIcon,
  Trash2,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
  AlertCircle,
  Image,
  Box,
  Diamond,
  GitBranch,
} from "lucide-react";
import { FlowInspector } from "./FlowInspector";
import { definitionFor, removePlacement } from "./flowAuthoring";
import {
  AssetsWorkspace,
  PlacementWorkspace,
  preparePNG,
} from "./VisualWorkspace";
import { ObjectInspector, ActionInspector } from "./VisualInspector";
import {
  spriteAsset,
  placeObject,
  objectProperties,
  addMoveAction,
  removeMoveAction,
  actionChain,
  moveActions,
  moveLabel,
} from "./visualAuthoring";
import { nextId } from "./model";
import {
  authoringFeedback,
  unfinishedConnection,
  issueTarget,
} from "./authoringFeedback";
import { BrowserRuntime, fromBase64, toBase64 } from "./runtime";
import { PreviewHost, type Preview } from "./preview";
import { getBrowserSession } from "./browserSession";
import { operationError } from "./operationErrors";
import {
  canRunProjectOperation,
  projectSessionTransition,
  sessionDocument,
  type ProjectSession,
  type ProjectSessionEvent,
} from "./projectSession";
import { savedProjects, saveProject, type SavedProject } from "./storage";
import { LogicCanvas, type Selection, type Tool } from "./LogicCanvas";
import {
  EditHistory,
  emptyLayout,
  initializeLayout,
  moveItem,
  pruneLayout,
  type Layout,
} from "./layout";
import { openArchive as unpackArchive, saveArchive } from "./projectArchive";
import {
  addTrigger,
  connectRoute,
  disconnectRoute,
  routeDestination,
  isSimpleRoute,
  type Command,
  type DocumentResult,
  type Scene,
} from "./model";

function NameField({
  value,
  change,
}: {
  value: string;
  change: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label>
      Name
      <input
        value={draft}
        maxLength={96}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft.trim() && draft !== value) change(draft.trim());
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}
function Frame({ preview }: { preview: Preview | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const f = preview?.framebuffer;
    if (!f || !canvas.current) return;
    const context = canvas.current.getContext("2d")!;
    canvas.current.width = f.width;
    canvas.current.height = f.height;
    const bytes = fromBase64(f.data_base64),
      pixels = context.createImageData(f.width, f.height);
    for (let y = 0; y < f.height; y++)
      for (let x = 0; x < f.width; x++) {
        const n = (y * f.width + x) * 4,
          black = bytes[y * f.row_stride_bytes + (x >> 3)] & (128 >> x % 8);
        pixels.data[n] =
          pixels.data[n + 1] =
          pixels.data[n + 2] =
            black ? 15 : 245;
        pixels.data[n + 3] = 255;
      }
    context.putImageData(pixels, 0, 0);
  }, [preview]);
  return (
    <canvas
      ref={canvas}
      className="preview-frame"
      aria-label="Device preview"
    />
  );
}
export default function App() {
  const journal = useRef(new EditHistory());
  const [layout, setLayout] = useState<Layout>(emptyLayout);
  function publishLayout() {
    setLayout(journal.current.layout);
    setUnsaved(
      !!current.current?.dirty || nameDirty.current || journal.current.dirty,
    );
  }
  const runtime = useRef<BrowserRuntime | null>(null),
    host = useRef<PreviewHost | null>(null),
    current = useRef<DocumentResult | null>(null),
    queue = useRef(Promise.resolve()),
    pending = useRef(0),
    running = useRef(false),
    nameDirty = useRef(false),
    lastTick = useRef(0);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("Loading browser runtime…");
  const sessionRef = useRef<ProjectSession<DocumentResult>>({ phase: "empty" });
  const sessionGeneration = useRef(0);
  const [projectSession, setProjectSession] = useState(sessionRef.current);
  const doc = sessionDocument(projectSession);
  const editingProject = projectSession.phase === "editing";
  function sessionEvent(event: ProjectSessionEvent<DocumentResult>) {
    sessionRef.current = projectSessionTransition(sessionRef.current, event);
    current.current = sessionDocument(sessionRef.current);
    if (event.type === "loading" || event.type === "lost") {
      sessionGeneration.current++;
      setShowProblems(false);
      setTriggerState(null);
      setFocusConnection(null);
      setTool("select");
      setPlacementTool("select");
      setReplacement(null);
    }
    setProjectSession(sessionRef.current);
  }
  const [sceneId, setSceneId] = useState("main"),
    [root, setRoot] = useState(""),
    [name, setName] = useState("Untitled project"),
    [unsaved, setUnsaved] = useState(false);
  const [selection, setSelection] = useState<Selection>({
      kind: "scene",
      id: "main",
    }),
    [tool, setTool] = useState<Tool>("select"),
    [inspector, setInspector] = useState(true),
    [showProblems, setShowProblems] = useState(false),
    [preview, setPreview] = useState<Preview | null>(null),
    [isRunning, setRunning] = useState(false);
  const [previewStatus, setPreviewStatus] = useState<{
    mode: "idle" | "running" | "paused" | "stopped" | "error";
    reason: string;
  }>({ mode: "idle", reason: "" });
  const [recent, setRecent] = useState<SavedProject[]>([]),
    [replacement, setReplacement] = useState<(() => void) | null>(null);
  const [triggerState, setTriggerState] = useState<string | null>(null),
    [input, setInput] = useState("BUTTON_A"),
    [eventKind, setEventKind] = useState("press");
  const [workspace, setWorkspace] = useState<"logic" | "scene" | "assets">(
    "logic",
  );
  const [placementTool, setPlacementTool] = useState<"select" | "object">(
    "select",
  );
  const [placementFrame, setPlacementFrame] = useState("");
  const [focusConnection, setFocusConnection] = useState<{
    sceneId: string;
    routeId: string;
    flowId?: string;
    token: number;
  } | null>(null);
  const focusSequence = useRef(0);
  function showConnection(sceneId: string, routeId?: string, flowId?: string) {
    setSceneId(sceneId);
    switchWorkspace("logic");
    sessionEvent({ type: "return" });
    setShowProblems(false);
    selected({
      kind: flowId ? "flow" : routeId ? "route" : "scene",
      id: flowId ?? routeId ?? sceneId,
    });
    if (routeId)
      setFocusConnection({
        sceneId,
        routeId,
        flowId,
        token: ++focusSequence.current,
      });
  }
  const file = useRef<HTMLInputElement>(null);
  function switchWorkspace(value: "logic" | "scene" | "assets") {
    sessionEvent({ type: "return" });
    setWorkspace(value);
    setTool("select");
    setPlacementTool("select");
    setTriggerState(null);
  }
  function importSprite(file: File) {
    void perform(async () => {
      if (
        !current.current ||
        current.current.document.project.execution_semantics !==
          "terminal_order_v1"
      )
        return;
      const prepared = await preparePNG(file);
      const assets = current.current.document.assets ?? [];
      const id = nextId(
        "sprite",
        assets.map((a) => a.asset_id),
      );
      const path = "imports/" + crypto.randomUUID() + ".png";
      await runtime.current!.transport("file.write", {
        root,
        path,
        data_base64: prepared.data_base64,
      });
      await stop(
        "Stopped because artwork changed. Run starts the updated version.",
      );
      const asset = spriteAsset(
        id,
        file.name.replace(/\.png$/i, ""),
        path,
        prepared.width,
        prepared.height,
      );
      const result = await runtime.current!.rpc<DocumentResult>(
        "project.apply_commands",
        {
          project_revision: current.current.project_revision,
          commands: [{ kind: "asset.upsert", asset }],
        },
      );
      journal.current.record("backend", journal.current.layout);
      adopt(result);
      publishLayout();
      selected({ kind: "asset", id: asset.frames[0].frame_id });
      setStatus("Sprite imported · not saved");
    });
  }
  function addAction(routeId: string) {
    let nodeId = "";
    edit(
      (s) => {
        const result = addMoveAction(s, routeId);
        nodeId = result.id;
        return result.commands;
      },
      () => selected({ kind: "action", id: routeId, nodeId, index: 0 }),
    );
  }

  function adopt(result: DocumentResult, opened = false) {
    sessionEvent({ type: opened ? "loaded" : "updated", document: result });
    setUnsaved(result.dirty || nameDirty.current || journal.current.dirty);
  }
  const perform = useCallback(
    (work: () => Promise<void>, quiet = false, requiresProject = true) => {
      const generation = sessionGeneration.current;
      if (!quiet) {
        pending.current++;
        setBusy(true);
        setError("");
      }
      const job = queue.current
        .then(() => {
          // An operation queued for a lost/replaced project must never run against
          // a different project, or resurrect the old document in the interface.
          if (
            requiresProject &&
            !canRunProjectOperation(
              sessionRef.current,
              generation,
              sessionGeneration.current,
            )
          )
            return;
          return work();
        })
        .catch(async (cause) => {
          const failure = operationError(cause);
          setError(failure.message);
          setShowProblems(failure.showProblems);
          if (failure.sessionLost || sessionRef.current.phase === "loading") {
            sessionEvent({
              type: "lost",
              reason: failure.backendUnavailable
                ? "The browser backend stopped. Refresh this page, then reopen a saved project. Unsaved backend edits are no longer available."
                : failure.sessionLost
                  ? "The backend no longer has this project loaded. Reopen a saved copy to continue. Unsaved backend edits cannot be recovered from the displayed document."
                  : "The project could not be opened. Studio cannot confirm which project is loaded, so editing is unavailable. Choose a saved project or create a new one.",
            });
            running.current = false;
            setRunning(false);
            setPreview(null);
            if (failure.backendUnavailable) setReady(false);
            setStatus(
              failure.backendUnavailable
                ? "Backend unavailable · refresh and reopen"
                : "No editable project · reopen a saved project",
            );
          }
          if (host.current?.snapshot) {
            running.current = false;
            setRunning(false);
            let reason = cause instanceof Error ? cause.message : String(cause);
            try {
              await host.current.stop();
            } catch (stopError) {
              reason += ` · Could not finish stopping: ${String(stopError)}`;
            }
            setPreviewStatus({
              mode: "error",
              reason: `Preview stopped: ${reason}`,
            });
            setInspector(true);
          }
        })
        .finally(() => {
          if (!quiet) {
            pending.current--;
            setBusy(pending.current > 0);
          }
        });
      queue.current = job;
      return job;
    },
    [],
  );
  useEffect(() => {
    let live = true;
    let failed = false;
    let detachFailure: (() => void) | undefined;
    // Rebinding the interface must not replace its live authoring session.
    const initialize = async () => {
      const session = getBrowserSession();
      runtime.current = session.runtime;
      host.current = session.preview;
      detachFailure = session.runtime.onFailure((cause) => {
        if (!live) return;
        failed = true;
        setReady(false);
        running.current = false;
        setRunning(false);
        setPreview(null);
        sessionEvent({
          type: "lost",
          reason:
            "The browser backend stopped. Refresh this page, then reopen a saved project. Unsaved backend edits are no longer available.",
        });
        setError(cause.message);
        setStatus("Backend unavailable · refresh and reopen");
        void session.preview.stop().catch(() => undefined);
      });
      await session.ready;
    };
    initialize()
      .then(() => {
        if (live && !failed) {
          setReady(true);
          setStatus((previous) =>
            previous === "Loading browser runtime…"
              ? "Backend ready · create or open a project"
              : previous,
          );
        }
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    savedProjects()
      .then(setRecent)
      .catch((e) =>
        setError(
          `Browser storage unavailable: ${e.message}. You can still download projects.`,
        ),
      );
    return () => {
      live = false;
      detachFailure?.();
      // The browser releases the dedicated worker when this page is destroyed.
      // React cleanup also runs during hot reload, so it must not close it.
    };
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved && current.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  async function stop(reason = "Stopped by you.") {
    const hadPreview = !!host.current?.snapshot;
    running.current = false;
    setRunning(false);
    try {
      await host.current?.stop();
    } catch (error) {
      setPreviewStatus({
        mode: "error",
        reason: `Preview stop failed: ${String(error)}`,
      });
      throw error;
    }
    if (hadPreview) {
      setPreviewStatus({ mode: "stopped", reason });
      setStatus(`Preview stopped · ${reason}`);
    }
  }
  useEffect(() => {
    const blur = () => {
      const consumer = host.current;
      if (!running.current || !consumer?.held.size) return;
      // Capture the loss immediately, before a later refocus/new press. Sync in
      // the regular request queue; do not fabricate gameplay release events.
      consumer.held.clear();
      void perform(async () => {
        if (running.current && host.current === consumer)
          setPreview(await consumer.synchronizeInputs());
      }, true);
    };
    const hidden = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [perform]);
  useEffect(() => {
    if (!isRunning) return;
    let cancelled = false,
      timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(
        () => {
          void perform(async () => {
            if (cancelled || !running.current) return;
            const now = performance.now();
            setPreview(await host.current!.advance(now - lastTick.current));
            lastTick.current = now;
            if (!cancelled && running.current) schedule();
          }, true);
        },
        Math.max(
          16,
          (host.current?.snapshot?.next_update_ms ?? 250) -
            (performance.now() - lastTick.current),
        ),
      );
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isRunning, perform]);
  const scene =
    doc?.document.scenes.find((s) => s.scene_id === sceneId) ??
    doc?.document.scenes[0];
  function selected(s: Selection) {
    sessionEvent({ type: "return" });
    setFocusConnection(null);
    setTool("select");
    setPlacementTool("select");
    setSelection(s);
    setTriggerState(null);
    setInspector(true);
  }
  function edit(
    build: (scene: Scene, document: DocumentResult) => Command[],
    after?: () => void,
    layoutChange?: (layout: Layout, result: DocumentResult) => Layout,
  ) {
    void perform(async () => {
      const document = current.current!;
      if (document.document.project.execution_semantics !== "terminal_order_v1")
        throw Error(
          "This first browser editor preserves older projects without editing them.",
        );
      const latest = document.document.scenes.find(
        (s) => s.scene_id === sceneId,
      )!;
      const commands = build(latest, document);
      await stop(
        "Stopped because gameplay logic changed. Run starts the updated version.",
      );
      const result = await runtime.current!.rpc<DocumentResult>(
        "project.apply_commands",
        { project_revision: document.project_revision, commands },
      );
      const nextLayout = pruneLayout(
        layoutChange
          ? layoutChange(journal.current.layout, result)
          : journal.current.layout,
        result,
      );
      if (result.project_revision !== document.project_revision)
        journal.current.record("backend", nextLayout);
      adopt(result);
      publishLayout();
      after?.();
      setStatus("Edited · not saved");
    });
  }
  function move(
    kind: "state" | "machine" | "flow",
    id: string,
    point: { x: number; y: number },
  ) {
    const document = current.current;
    if (!document) return;
    const target = document.document.scenes.find((s) => s.scene_id === sceneId);
    if (!target) return;
    if (
      kind === "machine"
        ? !target.machine_logic.machines.some((m) => m.machine_id === id)
        : kind === "flow"
          ? !target.machine_logic.flowchart_links?.some(
              (l) => l.flowchart_id === id,
            )
          : !target.states.some((s) => s.state_id === id)
    )
      return;
    journal.current.record(
      "layout",
      moveItem(journal.current.layout, document, target, kind, id, point),
    );
    publishLayout();
    setStatus("Layout edited · not saved");
  }
  function replace(action: () => void) {
    if (current.current && unsaved) setReplacement(() => action);
    else action();
  }
  function chooseProject() {
    if (!current.current) return;
    setShowProblems(false);
    sessionEvent({ type: "choose" });
  }
  function newProject() {
    replace(
      () =>
        void perform(
          async () => {
            await stop();
            setPreview(null);
            setPreviewStatus({ mode: "idle", reason: "" });
            const allocated =
              await runtime.current!.transport("project.allocate");
            sessionEvent({ type: "loading", label: "Creating project…" });
            const created = await runtime.current!.rpc<DocumentResult>(
              "project.create",
              {
                path: allocated.root,
                execution_semantics: "terminal_order_v1",
              },
            );
            setFocusConnection(null);
            setRoot(allocated.root);
            setName("Untitled project");
            setPlacementFrame("");
            setPlacementTool("select");
            nameDirty.current = false;
            journal.current.reset(initializeLayout(emptyLayout(), created));
            publishLayout();
            adopt(created, true);
            setUnsaved(true);
            setSceneId(created.document.project.entry_scene);
            setSelection({
              kind: "scene",
              id: created.document.project.entry_scene,
            });
            setTool("select");
            setStatus("New project · not saved");
          },
          false,
          false,
        ),
    );
  }
  async function openArchive(archive: string, label: string) {
    const unpacked = await unpackArchive(fromBase64(archive));
    await stop();
    setPreview(null);
    setPreviewStatus({ mode: "idle", reason: "" });
    const imported = await runtime.current!.transport("project.import", {
      data_base64: toBase64(unpacked.archive),
    });
    sessionEvent({ type: "loading", label: `Opening ${label}…` });
    const loaded = await runtime.current!.rpc<DocumentResult>("project.load", {
      path: imported.root,
    });
    setFocusConnection(null);
    setRoot(imported.root);
    setName(label);
    setPlacementFrame("");
    setPlacementTool("select");
    nameDirty.current = false;
    journal.current.reset(initializeLayout(unpacked.layout, loaded));
    publishLayout();
    adopt(loaded, true);
    setSceneId(loaded.document.project.entry_scene);
    setSelection({ kind: "scene", id: loaded.document.project.entry_scene });
    setTool("select");
    setStatus("Opened saved project");
  }
  function save(download = false) {
    void perform(async () => {
      const saved = await runtime.current!.rpc<DocumentResult>("project.save", {
        project_revision: current.current!.project_revision,
      });
      const exported = await runtime.current!.transport("project.export", {
        root,
      });
      const savedLayout = structuredClone(journal.current.layout);
      const withLayout = saveArchive(
        fromBase64(exported.data_base64),
        savedLayout,
      );
      if (download) {
        const blob = new Blob([new Uint8Array(withLayout)], {
            type: "application/zip",
          }),
          url = URL.createObjectURL(blob),
          a = document.createElement("a");
        a.href = url;
        a.download = `${name.replace(/[<>:"/\\|?*]/g, "_") || "Project"}.peepproj.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        await saveProject({
          id: saved.document.project.project_id,
          name,
          archive: toBase64(withLayout),
          savedAt: Date.now(),
        });
        setRecent(await savedProjects());
      }
      nameDirty.current = false;
      journal.current.markSaved(savedLayout);
      adopt(saved);
      setUnsaved(journal.current.dirty);
      setStatus(download ? "Project downloaded" : "Saved in this browser");
    });
  }
  function history(operation: "undo" | "redo") {
    void perform(async () => {
      const step = journal.current.peek(operation);
      if (!step) return;
      if (step.kind === "backend") {
        await stop(
          `Stopped for ${operation} of a logic edit. Run starts the restored version.`,
        );
        const result = await runtime.current!.rpc<DocumentResult>(
          `project.${operation}`,
          {
            project_revision: current.current!.project_revision,
          },
        );
        journal.current.finish(operation);
        adopt(result);
      } else journal.current.finish(operation);
      publishLayout();
      setStatus(
        operation === "undo" ? "Undone · not saved" : "Redone · not saved",
      );
    });
  }
  function run() {
    setInspector(true);
    const unlock = host.current!.unlock();
    // Attach a rejection handler immediately, while the serialized job waits.
    void unlock.catch(() => undefined);
    void perform(async () => {
      try {
        await unlock;
        const snapshot = host.current!.paused
          ? await host.current!.resume()
          : await host.current!.start(current.current!, scene!.scene_id);
        setPreview(snapshot);
        running.current = true;
        setRunning(true);
        setPreviewStatus({ mode: "running", reason: "Running" });
        lastTick.current = performance.now();
        setStatus("Preview running");
      } catch (error) {
        setPreviewStatus({
          mode: "error",
          reason: `Could not run preview: ${String(error)}`,
        });
        throw error;
      }
    });
  }
  function pausePreview() {
    if (!running.current) return;
    running.current = false;
    setRunning(false);
    void perform(async () => {
      setPreview(await host.current!.pause());
      setPreviewStatus({
        mode: "paused",
        reason: "Paused by you. Resume continues from here.",
      });
      setStatus("Preview paused by you");
    });
  }
  function sendInput(source: string, down: boolean) {
    if (!running.current) return;
    const generation = host.current?.capture(source, down);
    void perform(async () => {
      if (!running.current) return;
      const now = performance.now();
      await host.current!.advance(now - lastTick.current);
      lastTick.current = now;
      setPreview(await host.current!.input(source, down, generation));
    }, true);
  }
  function deleteSelected() {
    if (!scene) return;
    if (selection.kind === "flow")
      edit(
        (s) => removePlacement(s, selection.id),
        () => selected({ kind: "scene", id: scene!.scene_id }),
      );
    else if (selection.kind === "object")
      edit(
        (s) => [
          {
            kind: "object.delete",
            scene_id: s.scene_id,
            object_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "asset")
      edit(
        (s, d) => {
          const asset = d.document.assets?.find((a) =>
            a.frames.some((f) => f.frame_id === selection.id),
          );
          if (!asset) throw Error("Sprite no longer exists.");
          return [{ kind: "asset.delete", asset_id: asset.asset_id }];
        },
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "action")
      edit(
        (s) =>
          removeMoveAction(
            s,
            selection.id,
            selection.nodeId!,
            selection.index ?? 0,
          ),
        () => selected({ kind: "route", id: selection.id }),
      );
    else if (selection.kind === "state")
      edit(
        (s) => [
          {
            kind: "state.delete",
            scene_id: s.scene_id,
            state_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "machine")
      edit(
        (s) => [
          {
            kind: "scene.machine.remove",
            scene_id: s.scene_id,
            machine_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "route")
      edit(
        (s) => [
          {
            kind: "scene.response.remove",
            scene_id: s.scene_id,
            route_id: selection.id,
          },
        ],
        () => selected({ kind: "scene", id: scene.scene_id }),
      );
    else if (selection.kind === "entry")
      edit((s) => [
        {
          kind: "scene.machine.set_entry",
          scene_id: s.scene_id,
          machine_id: selection.id,
          state_id: null,
        },
      ]);
  }
  const machine = scene?.machine_logic?.machines.find(
      (m) => m.machine_id === selection.id,
    ),
    state = scene?.states.find((s) => s.state_id === selection.id),
    route = scene?.machine_logic?.routes.find(
      (r) => r.route_id === selection.id,
    );
  const owner = scene?.machine_logic?.machines.find((m) =>
    selection.kind === "entry"
      ? m.machine_id === selection.id
      : m.states.includes(selection.id),
  );
  const feedback = authoringFeedback(doc);
  const connectionNotice =
    scene && route ? unfinishedConnection(scene, route) : null;
  const feedbackLabel =
    [
      feedback.unfinished.length
        ? `${feedback.unfinished.length} unfinished`
        : "",
      feedback.errors.length
        ? `${feedback.errors.length} error${feedback.errors.length === 1 ? "" : "s"}`
        : "",
    ]
      .filter(Boolean)
      .join(" · ") || "Problems";
  const newModel =
    doc?.document.project.execution_semantics === "terminal_order_v1";
  return (
    <div
      className={`studio ${inspector ? "" : "inspector-closed"} ${editingProject ? "" : "project-screen"}`}
    >
      <header className="app-bar">
        <a className="brand" href="#" onClick={(e) => e.preventDefault()}>
          <span className="brand-mark">p</span>
          <span>
            peep<span className="brand-light"> studio</span>
            <small>Browser · authoring preview</small>
          </span>
        </a>
        <div className="document-title">
          <input
            aria-label="Project name"
            value={
              doc
                ? name
                : projectSession.phase === "lost"
                  ? "Project unavailable"
                  : "No project open"
            }
            disabled={!editingProject || busy}
            onChange={(e) => {
              setName(e.target.value);
              nameDirty.current = true;
              setUnsaved(true);
            }}
          />
          {doc && (
            <span className={unsaved ? "unsaved" : ""}>
              {unsaved ? "Unsaved" : "Saved"}
            </span>
          )}
        </div>
        <div className="file-actions">
          <button onClick={newProject} disabled={!ready || busy}>
            <Plus size={17} />
            New
          </button>
          <button onClick={chooseProject} disabled={!ready || busy}>
            <FolderOpen size={17} />
            Open
          </button>
          <button onClick={() => save()} disabled={!editingProject || busy}>
            <Save size={17} />
            Save
          </button>
          <button onClick={() => save(true)} disabled={!editingProject || busy}>
            <Download size={17} />
            <span className="wide-label">Download</span>
          </button>
        </div>
      </header>
      {editingProject && (
        <aside className="hierarchy">
          <div className="section-title">PROJECT</div>
          {doc ? (
            <>
              <div className="egg-entry">
                Egg entry <ArrowLabel />
                {
                  doc.document.scenes.find(
                    (s) => s.scene_id === doc.document.project.entry_scene,
                  )?.display_name
                }
              </div>
              {doc.document.scenes.map((s) => (
                <div key={s.scene_id}>
                  <button
                    className={`tree-scene ${scene?.scene_id === s.scene_id ? "current" : ""}`}
                    onClick={() => {
                      setSceneId(s.scene_id);
                      selected({ kind: "scene", id: s.scene_id });
                    }}
                  >
                    <ChevronRight size={15} />
                    {s.display_name}
                  </button>
                  {s.scene_id === scene?.scene_id &&
                    (s.machine_logic?.machines ?? []).map((m) => (
                      <div className="tree-machine" key={m.machine_id}>
                        <button
                          className={
                            selection.kind === "machine" &&
                            selection.id === m.machine_id
                              ? "tree-selected"
                              : ""
                          }
                          onClick={() =>
                            selected({ kind: "machine", id: m.machine_id })
                          }
                        >
                          <Workflow size={15} />
                          {m.display_name}
                        </button>
                        {m.states.map((id) => (
                          <button
                            className={`tree-state ${selection.kind === "state" && selection.id === id ? "tree-selected" : ""}`}
                            key={id}
                            onClick={() => selected({ kind: "state", id })}
                          >
                            <Square size={12} />
                            {s.states.find((st) => st.state_id === id)
                              ?.display_name ?? id}
                          </button>
                        ))}
                      </div>
                    ))}
                </div>
              ))}
              {scene && (
                <div className="tree-machine">
                  <small>OBJECTS</small>
                  {(scene.objects ?? []).map((o) => (
                    <button
                      key={o.object_id}
                      className={
                        selection.kind === "object" &&
                        selection.id === o.object_id
                          ? "tree-selected"
                          : ""
                      }
                      onClick={() =>
                        selected({ kind: "object", id: o.object_id })
                      }
                    >
                      <Box size={14} />
                      {o.display_name ?? o.object_id}
                    </button>
                  ))}
                </div>
              )}
              <div className="hierarchy-footer">
                {scene && (
                  <div className="tree-machine">
                    <small>FLOWCHARTS</small>
                    {(scene.machine_logic.flowchart_links ?? []).map((link) => (
                      <button
                        key={link.flowchart_id}
                        className={
                          selection.kind === "flow" &&
                          selection.id === link.flowchart_id
                            ? "tree-selected"
                            : ""
                        }
                        onClick={() =>
                          selected({ kind: "flow", id: link.flowchart_id })
                        }
                      >
                        <GitBranch size={14} />
                        {definitionFor(doc, scene, link.flowchart_id)
                          ?.display_name ?? "Missing flowchart"}
                      </button>
                    ))}
                  </div>
                )}
                Scenes hold objects and logic.
                <br />
                Assets remain independent.
              </div>
            </>
          ) : (
            <p className="muted">Create or open a project.</p>
          )}
        </aside>
      )}
      <main className="workspace">
        {editingProject && (
          <div className="workspace-bar">
            <nav className="workspace-tabs" aria-label="Workspace">
              <button
                className={workspace === "scene" ? "chosen" : ""}
                onClick={() => switchWorkspace("scene")}
              >
                <Box size={16} />
                Scene
              </button>
              <button
                className={workspace === "logic" ? "chosen" : ""}
                onClick={() => switchWorkspace("logic")}
              >
                <Workflow size={16} />
                Logic
              </button>
              <button
                className={workspace === "assets" ? "chosen" : ""}
                onClick={() => switchWorkspace("assets")}
              >
                <Image size={16} />
                Assets
              </button>
            </nav>
            <span>{scene?.display_name ?? "New project"}</span>
            <div className="spacer" />
            <button
              aria-label="Undo"
              title="Undo"
              disabled={!journal.current.canUndo || busy}
              onClick={() => history("undo")}
            >
              <Undo2 size={18} />
            </button>
            <button
              aria-label="Redo"
              title="Redo"
              disabled={!journal.current.canRedo || busy}
              onClick={() => history("redo")}
            >
              <Redo2 size={18} />
            </button>
            <button
              className={
                feedback.errors.length
                  ? "errors-button"
                  : feedback.unfinished.length
                    ? "issues-button"
                    : ""
              }
              onClick={() => setShowProblems(!showProblems)}
              disabled={!doc}
            >
              <AlertCircle size={16} />
              {feedbackLabel}
            </button>
            {isRunning && (
              <button disabled={busy} onClick={pausePreview}>
                <Pause size={16} />
                Pause
              </button>
            )}
            {previewStatus.mode === "paused" && (
              <button
                disabled={busy}
                onClick={() => void perform(() => stop())}
              >
                <StopIcon size={15} />
                Stop
              </button>
            )}
            <button
              className="run-button"
              disabled={!doc || !ready || busy || !newModel}
              onClick={() => (isRunning ? void perform(() => stop()) : run())}
            >
              {isRunning ? <StopIcon size={15} /> : <Play size={16} />}{" "}
              {isRunning
                ? "Stop"
                : previewStatus.mode === "paused"
                  ? "Resume"
                  : "Run"}
            </button>
            <button
              onClick={() => setInspector(!inspector)}
              aria-label="Toggle inspector"
            >
              {inspector ? (
                <PanelRightClose size={18} />
              ) : (
                <PanelRightOpen size={18} />
              )}
            </button>
          </div>
        )}
        {!editingProject ? (
          <div className="open-panel">
            <h2>
              {projectSession.phase === "loading"
                ? projectSession.label
                : projectSession.phase === "lost"
                  ? "Reopen your project"
                  : doc
                    ? "Open another project"
                    : "Create or open a project"}
            </h2>
            {projectSession.phase === "lost" && (
              <p role="alert">{projectSession.reason}</p>
            )}
            {doc && (
              <p>
                <strong>{name}</strong> is still open
                {unsaved ? " with unsaved changes" : ""}. Cancel to return to
                your workspace.
              </p>
            )}
            {doc && (isRunning || previewStatus.mode === "paused") && (
              <div className="project-preview-controls">
                <span>{isRunning ? "Preview running" : "Preview paused"}</span>
                <button
                  disabled={busy}
                  onClick={isRunning ? pausePreview : run}
                >
                  {isRunning ? "Pause" : "Resume"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => void perform(() => stop())}
                >
                  Stop
                </button>
              </div>
            )}
            {projectSession.phase !== "loading" && (
              <>
                <p>
                  Saved projects stay in this browser. Download a copy to keep
                  or move elsewhere.
                </p>
                <button
                  disabled={!ready || busy}
                  onClick={() => file.current?.click()}
                >
                  <FolderOpen size={18} />
                  Open project file
                </button>
                <div className="saved-list">
                  {recent.map((project) => (
                    <button
                      key={project.id}
                      disabled={!ready || busy}
                      onClick={() =>
                        replace(
                          () =>
                            void perform(
                              () => openArchive(project.archive, project.name),
                              false,
                              false,
                            ),
                        )
                      }
                    >
                      <strong>{project.name}</strong>
                      <small>
                        {new Date(project.savedAt).toLocaleString()}
                      </small>
                    </button>
                  ))}
                </div>
                {!recent.length && (
                  <p>No projects have been saved in this browser yet.</p>
                )}
                {doc ? (
                  <button
                    disabled={busy}
                    onClick={() => sessionEvent({ type: "return" })}
                  >
                    Cancel · return to {name}
                  </button>
                ) : (
                  <button disabled={!ready || busy} onClick={newProject}>
                    New project
                  </button>
                )}
              </>
            )}
          </div>
        ) : doc && workspace === "assets" ? (
          <AssetsWorkspace
            doc={doc}
            selected={selection.kind === "asset" ? selection.id : ""}
            select={(id) => selected({ kind: "asset", id })}
            importPNG={importSprite}
            busy={busy || !newModel}
            place={(id) => {
              setPlacementFrame(id);
              setWorkspace("scene");
              selected({ kind: "scene", id: scene?.scene_id ?? "main" });
              setPlacementTool("object");
            }}
          />
        ) : doc && scene && workspace === "scene" ? (
          <PlacementWorkspace
            doc={doc}
            scene={scene}
            selected={selection.kind === "object" ? selection.id : ""}
            select={(id) =>
              selected({
                kind: id ? "object" : "scene",
                id: id || scene.scene_id,
              })
            }
            tool={placementTool}
            setTool={(t) => {
              setPlacementTool(t);
              if (t === "object") setPlacementFrame("");
            }}
            busy={busy || !newModel}
            place={(point) => {
              let id = "";
              edit(
                (s, d) => {
                  const placed = placeObject(
                    s,
                    point,
                    d.document.compiled_asset_frames?.find(
                      (f) => f.frame_id === placementFrame,
                    ),
                  );
                  id = placed.id;
                  return placed.commands;
                },
                () => selected({ kind: "object", id }),
              );
            }}
            move={(id, p) => edit((s) => [objectProperties(s, id, p)])}
          />
        ) : doc && scene?.machine_logic ? (
          <ReactFlowProvider>
            <div className="canvas">
              <nav className="palette" aria-label="Logic tools">
                {selection.kind === "flow" && (
                  <button
                    onClick={() =>
                      selected({ kind: "scene", id: scene.scene_id })
                    }
                  >
                    ← Logic tools
                  </button>
                )}
                {(selection.kind === "flow"
                  ? ([
                      { id: "select", label: "Select", Icon: MousePointer2 },
                      { id: "condition", label: "Condition", Icon: GitBranch },
                    ] as const)
                  : ([
                      { id: "select", label: "Select", Icon: MousePointer2 },
                      { id: "machine", label: "Machine", Icon: Workflow },
                      { id: "state", label: "State", Icon: Square },
                      { id: "action", label: "Action", Icon: Diamond },
                      { id: "flow", label: "Flowchart", Icon: GitBranch },
                    ] as const)
                ).map((item) => (
                  <button
                    key={item.id}
                    className={tool === item.id ? "chosen" : ""}
                    onClick={() => setTool(item.id)}
                    disabled={
                      !newModel ||
                      (item.id === "condition" &&
                        !!definitionFor(doc, scene, selection.id)?.parameters
                          .length)
                    }
                  >
                    <item.Icon size={23} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
              <LogicCanvas
                document={doc}
                scene={scene}
                selection={selection}
                tool={newModel ? tool : "select"}
                key={doc.document.project.project_id + scene.scene_id}
                preview={
                  isRunning || previewStatus.mode === "paused" ? preview : null
                }
                paused={previewStatus.mode === "paused"}
                setTool={setTool}
                select={selected}
                addTrigger={(id) => {
                  selected({ kind: "state", id });
                  setTriggerState(id);
                }}
                apply={edit}
                addAction={addAction}
                layout={layout}
                move={move}
                busy={busy}
                focusConnection={
                  focusConnection?.sceneId === scene.scene_id
                    ? focusConnection
                    : null
                }
              />
            </div>
          </ReactFlowProvider>
        ) : (
          <div className="welcome">
            <h2>No logic canvas for this Scene</h2>
            <p>
              Your project is open. Use Scene or Assets to inspect its content.
            </p>
          </div>
        )}
        {replacement && (
          <div className="inline-confirm">
            <strong>This project has unsaved changes.</strong>
            <span>
              Save or download it before replacing it, or explicitly discard
              them.
            </span>
            <button
              onClick={() => {
                setReplacement(null);
                sessionEvent({ type: "return" });
              }}
            >
              Keep editing
            </button>
            <button
              onClick={() => {
                const action = replacement;
                setReplacement(null);
                action();
              }}
            >
              Discard and continue
            </button>
          </div>
        )}
        {error && (
          <section className="operation-error" role="alert">
            <div>
              <strong>{operationError(error).title}</strong>
              {operationError(error).guidance && (
                <p>{operationError(error).guidance}</p>
              )}
              <p className="operation-error-detail">{error}</p>
            </div>
            <button
              aria-label="Dismiss operation error"
              onClick={() => setError("")}
            >
              Dismiss
            </button>
          </section>
        )}
        {editingProject && showProblems && (
          <section className="problems">
            <header>
              <strong>Project problems</strong>
              <button onClick={() => setShowProblems(false)}>Close</button>
            </header>
            {feedback.unfinished.length > 0 && (
              <div className="unfinished-list">
                <h3>Unfinished connections</h3>
                <p>
                  These are still being authored. You can keep editing and Save.
                  Run will report anything that prevents execution.
                </p>
                {feedback.unfinished.map((item) => (
                  <article
                    key={item.sceneId + ":" + item.routeId + ":" + item.title}
                    className="unfinished-card"
                  >
                    <small>{item.location}</small>
                    <strong>{item.title}</strong>
                    <p>{item.guidance}</p>
                    <button
                      onClick={() =>
                        showConnection(item.sceneId, item.routeId, item.flowId)
                      }
                    >
                      {item.flowId
                        ? "Show flowchart →"
                        : "Show output to connect →"}
                    </button>
                    {!!item.technical.length && (
                      <details>
                        <summary>Technical details</summary>
                        {item.technical.map((i, n) => (
                          <p key={n}>
                            {i.message}
                            <small>
                              {i.code} · {i.path}
                            </small>
                          </p>
                        ))}
                      </details>
                    )}
                  </article>
                ))}
              </div>
            )}
            {feedback.errors.length > 0 && (
              <div className="error-list">
                <h3>Other problems</h3>
                {feedback.errors.map((issue, i) => {
                  const target = doc ? issueTarget(doc, issue) : null;
                  return (
                    <article key={i}>
                      <strong>{issue.message}</strong>
                      <small>
                        {issue.code} · {issue.path}
                      </small>
                      {target && (
                        <button
                          onClick={() =>
                            showConnection(target.sceneId, target.routeId)
                          }
                        >
                          Show affected logic
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
            {!feedback.unfinished.length && !feedback.errors.length && (
              <p>No authoring or execution issues reported.</p>
            )}
            <details>
              <summary>
                Device export diagnostics ({doc?.build_issues?.length ?? 0})
              </summary>
              {doc?.build_issues?.map((issue, i) => (
                <p key={i}>
                  {issue.message}
                  <small>{issue.path}</small>
                </p>
              ))}
            </details>
          </section>
        )}
      </main>
      {editingProject && inspector && (
        <aside className="inspector">
          <div className="section-title">INSPECTOR</div>
          {scene && newModel ? (
            <>
              {selection.kind === "flow" ? (
                <FlowInspector
                  key={selection.id}
                  document={doc}
                  scene={scene}
                  alias={selection.id}
                  busy={busy}
                  edit={edit}
                />
              ) : selection.kind === "object" &&
                scene.objects?.some((o) => o.object_id === selection.id) ? (
                <>
                  <ObjectInspector
                    doc={doc!}
                    object={
                      scene.objects.find((o) => o.object_id === selection.id)!
                    }
                    edit={edit}
                  />
                  {workspace !== "scene" && (
                    <button onClick={() => switchWorkspace("scene")}>
                      Open in Scene
                    </button>
                  )}
                </>
              ) : selection.kind === "asset" ? (
                <>
                  <h2>Sprite</h2>
                  <p>
                    {doc?.document.assets?.find((a) =>
                      a.frames.some((f) => f.frame_id === selection.id),
                    )?.display_name ?? selection.id}
                  </p>
                  <button
                    onClick={() => {
                      setPlacementFrame(selection.id);
                      setWorkspace("scene");
                      setPlacementTool("object");
                    }}
                  >
                    Place in {scene.display_name}
                  </button>
                  <p className="muted">
                    Shared artwork. Deleting a sprite does not delete placed
                    objects or invent replacement artwork.
                  </p>
                </>
              ) : selection.kind === "action" && route ? (
                <ActionInspector
                  scene={scene}
                  route={route}
                  nodeId={selection.nodeId!}
                  index={selection.index ?? 0}
                  edit={edit}
                />
              ) : triggerState ? (
                <>
                  <h2>Add trigger</h2>
                  <p>
                    Choose the input for this State. Then connect its output on
                    the canvas.
                  </p>
                  <label>
                    Input
                    <select
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                    >
                      {[
                        "BUTTON_A",
                        "BUTTON_B",
                        "BUTTON_L",
                        "BUTTON_R",
                        "BUTTON_START",
                        "JOY_UP",
                        "JOY_DOWN",
                        "JOY_LEFT",
                        "JOY_RIGHT",
                      ].map((v) => (
                        <option key={v} value={v}>
                          {v.replace("BUTTON_", "").replace("JOY_", "")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    When
                    <select
                      value={eventKind}
                      onChange={(e) => setEventKind(e.target.value)}
                    >
                      <option value="press">Pressed</option>
                      <option value="release">Released</option>
                    </select>
                  </label>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      edit(
                        (s) => {
                          const result = addTrigger(
                            s,
                            triggerState,
                            input,
                            eventKind,
                          );
                          return result.commands;
                        },
                        () => setTriggerState(null),
                      )
                    }
                  >
                    Add trigger
                  </button>
                  <button onClick={() => setTriggerState(null)}>Cancel</button>
                </>
              ) : selection.kind === "machine" && machine ? (
                <>
                  <h2>Machine</h2>
                  <NameField
                    value={machine.display_name}
                    change={(value) =>
                      edit((s) => [
                        {
                          kind: "scene.machine.set",
                          scene_id: s.scene_id,
                          machine: {
                            ...s.machine_logic.machines.find(
                              (m) => m.machine_id === machine.machine_id,
                            )!,
                            display_name: value,
                          },
                        },
                      ])
                    }
                  />
                  <p>
                    {machine.states.length} States ·{" "}
                    {machine.entry_state
                      ? "Participates when this Scene starts"
                      : "Inactive until an initial State is connected"}
                  </p>
                  <p>
                    Choose State in the palette, then click inside this machine.
                  </p>
                </>
              ) : selection.kind === "state" && state ? (
                <>
                  <h2>State</h2>
                  <NameField
                    value={state.display_name}
                    change={(value) =>
                      edit((s) => [
                        {
                          kind: "state.rename",
                          scene_id: s.scene_id,
                          state_id: state.state_id,
                          display_name: value,
                        },
                      ])
                    }
                  />
                  <label>
                    Machine<span>{owner?.display_name ?? "Unassigned"}</span>
                  </label>
                  <button onClick={() => setTriggerState(state.state_id)}>
                    <Plus size={16} />
                    Add trigger
                  </button>
                </>
              ) : selection.kind === "entry" && owner ? (
                <>
                  <h2>Initial State</h2>
                  <p>
                    This connection starts {owner.display_name}. Disconnecting
                    it makes the machine inactive.
                  </p>
                  <label>
                    Start in
                    <select
                      value={owner.entry_state ?? ""}
                      onChange={(e) =>
                        edit((s) => [
                          {
                            kind: "scene.machine.set_entry",
                            scene_id: s.scene_id,
                            machine_id: owner.machine_id,
                            state_id: e.target.value || null,
                          },
                        ])
                      }
                    >
                      <option value="">Not connected</option>
                      {owner.states.map((id) => (
                        <option key={id} value={id}>
                          {scene.states.find((st) => st.state_id === id)
                            ?.display_name ?? id}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : selection.kind === "route" && route ? (
                <>
                  <h2>Trigger response</h2>
                  {connectionNotice && (
                    <section className="connection-notice">
                      <small>{connectionNotice.location}</small>
                      <strong>{connectionNotice.title}</strong>
                      <p>{connectionNotice.guidance}</p>
                      <button
                        onClick={() =>
                          showConnection(scene.scene_id, route.route_id)
                        }
                      >
                        Show output on canvas
                      </button>
                    </section>
                  )}
                  <p>
                    {scene.input_actions
                      .find((a) => a.action_id === route.event_ref)
                      ?.logical_source.replace("BUTTON_", "") ??
                      route.event_ref}
                  </p>
                  {!isSimpleRoute(route) ? (
                    <p>
                      This response has checks or actions. They are preserved;
                      their editor comes in a later slice.
                    </p>
                  ) : (
                    <label>
                      Destination
                      <select
                        value={
                          routeDestination(route) === undefined
                            ? "unconnected"
                            : (routeDestination(route) ?? "stay")
                        }
                        onChange={(e) =>
                          edit((s) => [
                            e.target.value === "unconnected"
                              ? disconnectRoute(s, route.route_id)
                              : connectRoute(
                                  s,
                                  route.route_id,
                                  e.target.value === "stay"
                                    ? null
                                    : e.target.value,
                                ),
                          ])
                        }
                      >
                        <option value="unconnected">Not connected</option>
                        <option value="stay">Stay in current State</option>
                        {scene.machine_logic.machines
                          .find((m) => m.machine_id === route.machine_ref)
                          ?.states.map((id) => (
                            <option key={id} value={id}>
                              {scene.states.find((st) => st.state_id === id)
                                ?.display_name ?? id}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {actionChain(route) && (
                    <>
                      <button
                        disabled={busy || routeDestination(route) === undefined}
                        onClick={() => addAction(route.route_id)}
                      >
                        <Diamond size={16} />
                        Add action to transition
                      </button>
                      {moveActions(route).map((a, i) => (
                        <button
                          key={a.nodeId + ":" + a.index}
                          className="action-summary"
                          onClick={() =>
                            selected({
                              kind: "action",
                              id: route.route_id,
                              nodeId: a.nodeId,
                              index: a.index,
                            })
                          }
                        >
                          ◇ {i + 1}. {moveLabel(a.action, scene)}
                        </button>
                      ))}
                    </>
                  )}
                  <p>
                    Drag this trigger’s blue output to a State’s input to
                    connect it.
                  </p>
                </>
              ) : (
                <>
                  <h2>{scene.display_name}</h2>
                  <span className="property-badge">Scene</span>
                  <p>
                    {scene.machine_logic.machines.length} machines ·{" "}
                    {scene.states.length} States
                  </p>
                  <p>
                    Select something on the canvas or in the hierarchy to edit
                    it.
                  </p>
                </>
              )}
              {selection.kind !== "scene" && !triggerState && (
                <button
                  className="delete-button"
                  disabled={busy}
                  onClick={deleteSelected}
                >
                  <Trash2 size={15} />
                  {selection.kind === "entry"
                    ? "Disconnect entry"
                    : selection.kind === "flow"
                      ? "Delete placement · disconnect response"
                      : selection.kind === "machine"
                        ? `Delete machine and its ${machine?.states.length ?? 0} States`
                        : `Delete ${selection.kind === "route" ? "trigger" : selection.kind === "asset" ? "sprite" : selection.kind}`}
                </button>
              )}
            </>
          ) : doc ? (
            <p>
              This project uses an older execution model. It is preserved; this
              browser slice edits new terminal-order projects.
            </p>
          ) : (
            <p className="muted">Select something to see its properties.</p>
          )}
          {previewStatus.mode !== "idle" && (
            <section
              className="preview-status"
              data-mode={previewStatus.mode}
              role="status"
            >
              <strong>
                {previewStatus.mode === "error"
                  ? "Preview error"
                  : previewStatus.mode === "paused"
                    ? "Preview paused"
                    : previewStatus.mode === "stopped"
                      ? "Preview stopped"
                      : "Preview running"}
              </strong>
              <p>{previewStatus.reason}</p>
              {isRunning && (
                <button disabled={busy} onClick={pausePreview}>
                  Pause
                </button>
              )}
              {previewStatus.mode === "paused" && (
                <>
                  <button disabled={busy} onClick={run}>
                    Resume
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => void perform(() => stop())}
                  >
                    Stop
                  </button>
                </>
              )}
            </section>
          )}
          {preview && (
            <section className="preview-panel">
              <h3>
                {isRunning
                  ? "Preview"
                  : previewStatus.mode === "paused"
                    ? "Paused preview"
                    : "Last preview frame"}
              </h3>
              <Frame preview={preview} />
              <div className="preview-controls">
                {[
                  "JOY_UP",
                  "JOY_LEFT",
                  "JOY_DOWN",
                  "JOY_RIGHT",
                  "BUTTON_A",
                  "BUTTON_B",
                ].map((source) => (
                  <button
                    key={source}
                    disabled={!isRunning}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      sendInput(source, true);
                    }}
                    onPointerUp={() => sendInput(source, false)}
                    onPointerCancel={() => sendInput(source, false)}
                    onLostPointerCapture={() => {
                      if (host.current?.held.has(source))
                        sendInput(source, false);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === " " || e.key === "Enter") && !e.repeat)
                        sendInput(source, true);
                    }}
                    onKeyUp={(e) => {
                      if (e.key === " " || e.key === "Enter")
                        sendInput(source, false);
                    }}
                  >
                    {(
                      {
                        JOY_UP: "↑",
                        JOY_LEFT: "←",
                        JOY_DOWN: "↓",
                        JOY_RIGHT: "→",
                      } as Record<string, string>
                    )[source] ?? source.replace("BUTTON_", "")}
                  </button>
                ))}
              </div>
              {preview.machines?.map((m) => (
                <p key={m.machine_id}>
                  <strong>
                    {scene?.machine_logic.machines.find(
                      (x) => x.machine_id === m.machine_id,
                    )?.display_name ?? m.machine_id}
                  </strong>
                  <br />
                  {scene?.states.find((x) => x.state_id === m.state_id)
                    ?.display_name ?? m.state_id}
                </p>
              ))}
            </section>
          )}
        </aside>
      )}
      <footer className="statusbar">
        <span className={error ? "error" : ""}>
          {error || (busy ? "Updating…" : status)}
        </span>
        {error && <button onClick={() => setError("")}>Dismiss</button>}
        <span className="spacer" />
        <span>API 140 · Local browser execution</span>
      </footer>
      <input
        type="file"
        ref={file}
        hidden
        accept=".zip"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          if (!picked) return;
          if (picked.size > 64 * 1024 * 1024) {
            setError("Project archive exceeds 64 MiB.");
            return;
          }
          replace(
            () =>
              void perform(
                async () =>
                  openArchive(
                    toBase64(new Uint8Array(await picked.arrayBuffer())),
                    picked.name.replace(/\.peepproj\.zip$|\.zip$/i, ""),
                  ),
                false,
                false,
              ),
          );
        }}
      />
    </div>
  );
}
function ArrowLabel() {
  return <span aria-hidden="true">→</span>;
}
