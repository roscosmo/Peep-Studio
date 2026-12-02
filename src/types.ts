export type ValidationIssue = {
  scene_id?: string;
  state_id?: string;
  render_model_ref?: string;
  code: string;
  path: string;
  message: string;
};

export type V2AudioExportCapability = {
  supported: boolean;
  capability: string;
  action_kinds: string[];
  action_contexts: string[];
  compiled_format: string;
  sample_rate_hz: number;
  channels: number;
  block_samples: number;
  maximum_assets: number;
  maximum_cues: number;
  voice_limit: number;
  cue_volume: boolean;
  cue_priority: boolean;
  residency: string;
  shared_package_limit_bytes: number;
  survives_local_state_change: boolean;
  survives_same_package_scene_replacement: boolean;
  package_suspend: string;
  package_resume: string;
  package_exit_or_replacement: string;
  unsupported: string[];
};

export type ProjectSummary = {
  project_id: string;
  project_name: string;
  package_id: string;
  target_profile: string;
  entry_scene: string;
  scene_count: number;
  asset_frame_count: number;
  animation_count: number;
  audio_asset_count: number;
  audio_cue_count: number;
};

export type CanonicalCapabilities = {
  world_properties?: import("./worldAuthoring").WorldCapability;
  facing?: import("./worldAuthoring").AuthoringCapability;
  destinations?: import("./worldAuthoring").AuthoringCapability;
  interactions?: import("./worldAuthoring").AuthoringCapability;
  camera?: import("./worldAuthoring").AuthoringCapability;
  event_addressing?: { instance_send?: { host_editing?: boolean }; recipient_fields?: string[] };
  collision_queries?: { host_editing: boolean; commands: string[]; guard_kind: string; comparisons: string[] };
  object_inversion?: ObjectInversionCapability;
  scene_inversion?: { host_editing: boolean; modes: string[]; property: string };
  object_clips?: { host_editing: boolean; action_kinds: string[]; end_policies: string[]; maximum_steps: number; target_kind: string };
  local_time_conditions?: { host_editing: boolean; predicate_kinds: string[]; reconciliation_field: string; commands: string[] };
};
export type ObjectInversionCapability = {
  status: string; property: string; modes: string[]; object_kinds: string[]; state_overrides: boolean;
};
export type ObjectClippingCapability = { status: string; coordinate_min: number; coordinate_max: number };

export type SceneCapabilities = CanonicalCapabilities & {
  menu_component?: import("./menuComponent").MenuComponentCapability;
  world_properties?: import("./worldAuthoring").WorldCapability | null;
  instance_behaviors?: import("./worldAuthoring").AuthoringCapability | null;
  object_effects?: ObjectEffectsCapability;
  calendar_schedules?: MachineCalendarCapability;
  relative_timers?: MachineRelativeTimersCapability;
  retain_state?: MachineLifetimeCapability | null;
  scene_activated?: MachineLifetimeCapability | null;
  machine_scene_replacement?: MachineSceneReplacementCapability | null;
  flowcharts?: FlowchartCapability | null;
  timer_source_layout?: TimerSourceLayoutCapability | null;
  presentation_selectors?: PresentationSelectorCapability | null;
  entry_graph?: EntryGraphCapability | null;
  scene_machines?: SceneMachinesCapability | null;
  scoped_variables?: ScopedVariablesCapability | null;
  audio_export?: V2AudioExportCapability | null;
  local_graph_commands?: string[];
  scene_connection_commands?: boolean;
  connection_commands?: string[];
  scene_entry_modes?: string[];
  scene_exit_action_kinds?: string[];
  multi_scene_export?: boolean;
  route_destination_kinds?: string[];
  timer_handler_layout?: TimerHandlerLayoutCapability;
  object_display_names?: boolean;
  runtime_text?: boolean;
  runtime_text_profile?: RuntimeTextProfile | null;
  schema_version: number;
  execution_model: string;
  host_editing: boolean;
  host_preview: boolean;
  egg_export: boolean;
  export_ready?: boolean;
  export_profile_id?: string | null;
  export_readiness_scope?: string;
  supported_commands: string[] | null;
  legacy_command_catalog: boolean;
};

export type TextToken = { kind: "literal"; text: string } | { kind: "variable"; variable_scope: "scene" | "package"; variable_ref: string };
export type BoundTextCapability = {
  host_editing: boolean; runtime: boolean; export: boolean;
  text_forms: string[]; token_kinds: string[]; scopes: string[];
  maximum_tokens: number; maximum_resolved_bytes: number;
};
export type VariableComparisonCapability = {
  scopes: string[]; operators: Record<"bool" | "int32", string[]>;
  explicit_scope_required: boolean; literal_type: string;
};
export type SceneObject = Omit<RenderElement, "element_id" | "x" | "y" | "visible" | "visual_ref" | "text"> & {
  text?: string | TextToken[];
  object_id: string;
  display_name?: string;
  defaults: { x: number; y: number; visible: boolean; visual_ref?: string; inverted?: boolean };
  animation_ref?: string;
};

export type RuntimeTextProfile = {
  supported: boolean;
  scene_schema_versions: number[];
  object_kind: "text";
  font_ids: string[];
  character_set: string;
  maximum_length: number;
  glyph_cell: { width: number; height: number };
  scale: { minimum: number; maximum: number; integer_only: boolean };
  alignment: Array<"left" | "center" | "right">;
  vertical_alignment: "top";
  bounds: {
    width: { minimum: number; maximum: number };
    height: { minimum: number; maximum: number };
  };
  overflow: "reject";
  line_breaks: "explicit_newline";
  automatic_wrapping: boolean;
  automatic_shrinking: boolean;
  ink: string;
  background: string;
  baked_assets: boolean;
  commands: string[];
  set_text_fields: string[];
  override_properties: string[];
  runtime_action_kinds: string[];
  dynamic_content: boolean;
  content_overrides: boolean;
  layer_and_z_order: string;
  device_exact_admission_required: boolean;
};

export type SceneDocument = {
  world?: { version: number; map: import("./sceneMapAttachment").SceneMapBinding | null; entities: unknown[]; [key: string]: unknown };
  pickups?: Array<{ pickup_id: string; object_ref: string; collector_ref: string; item_ref: string; quantity: number }>;
  menu_component?: import("./menuComponent").MenuComponent;
  schema_version?: number;
  objects?: SceneObject[];
  scene_id: string;
  display_name: string;
  scene_type: string;
  entry_state?: string;
  variables?: StateVariable[];
  input_actions?: InputAction[];
  event_bindings?: EventBinding[];
  event_handlers?: EventHandler[];
  scene_exits?: SceneExitRecord[];
  states?: StateRecord[];
  routes?: StateRoute[];
  render_models?: RenderModel[];
  waiting_visuals?: WaitingVisual[];
  reactive_wait_default?: ReactiveWaitPolicy;
  interaction_policy?: InteractionPolicy;
  joystick_policy?: "four_way" | "eight_way";
  entry_graph?: EntryGraph;
  machine_logic?: SceneMachineLogic;
};

export type PresentationPredicate =
  | (StateGuard & { variable_scope: "scene" | "package" })
  | { machine_ref: string; state_ref: string }
  | { all: PresentationPredicate[] }
  | { any: PresentationPredicate[] }
  | { not: PresentationPredicate };
export type PresentationRule = { when?: PresentationPredicate; animation_ref?: string; visual_ref?: string };
export type PresentationSelector = { selector_id: string; object_ref: string; rules: PresentationRule[] };
export type PresentationSelectorCapability = {
  conditions?: string[];
  variable_comparison?: VariableComparisonCapability;
  runtime?: boolean;
  export?: boolean;
  host_editing: boolean; commands: string[];
  maximum_selectors: number; maximum_rules: number;
  maximum_predicate_depth: number; maximum_boolean_children: number;
  maximum_clip_steps: number; maximum_clip_frames: number;
};

export type MachineLifetimeCapability = {
  host_editing: boolean; host_preview: boolean; runtime: boolean; export: boolean;
};
export type MachineSceneReplacementCapability = {
  runtime: boolean; export: boolean; maximum_scenes: number; triggers: string[];
  action_kinds: string[]; maximum_actions: number;
};

export type MachineExportProfile = {
  bound_text?: BoundTextCapability;
  selector_variable_comparison?: VariableComparisonCapability;
  object_clips?: boolean;
  object_inversion?: ObjectInversionCapability;
  scene_inversion?: boolean;
  local_time_conditions?: boolean;
  time_reconciliation?: boolean;
  random_delay_timers?: boolean;
  object_effects?: boolean;
  object_effect_kinds?: string[];
  relative_timer_modes?: string[];
  retain_state?: boolean;
  scene_activated?: boolean;
  profile_id: string;
  profile_revision: number;
  container_version: number;
  execution_model: string;
  status: string;
  maximum_scenes: number;
  timer_modes: string[];
  interaction_modes: string[];
  calendar_schedules: boolean;
  scene_replacement: boolean;
  mixed_execution_models: boolean;
  authored_shell_exit: boolean;
  system_shell_pause_resume: boolean;
  resident_audio: boolean;
  shipping_build: boolean;
  action_kinds: string[];
};

export type ObjectEffectsCapability = {
  host_editing: boolean; runtime: boolean; export: boolean; kinds: string[];
  maximum_duration_ms: number; maximum_step_ms: number; maximum_amplitude: number;
  maximum_device_targets: number;
};
export type MachineCalendarCapability = {
  host_editing: boolean; runtime: boolean; export: boolean; modes: string[];
  maximum_combined_timers: number;
  day_offset: { minimum: number; maximum: number };
};
export type MachineRelativeTimersCapability = {
  random_delay?: { host_editing: boolean; minimum_ms: number; maximum_ms: number; mode: string; minimum_field: string; maximum_field: string };
  host_editing: boolean; modes: string[]; maximum_combined_timers: number;
  periodic?: { runtime: boolean; export: boolean };
};
export type SceneMachinesCapability = CanonicalCapabilities & {
  execution_scopes?: { host_editing: boolean; commands: string[]; lifecycle_actions?: string[]; lifecycle_action_placement?: string; preview_adapter?: { version: number; host_preview: boolean }; export: boolean };
  map_scene?: import("./worldAuthoring").AuthoringCapability;
  world_properties?: import("./worldAuthoring").WorldCapability;
  instance_behaviors?: import("./worldAuthoring").AuthoringCapability;
  object_effects?: ObjectEffectsCapability;
  calendar_schedules?: MachineCalendarCapability;
  relative_timers?: MachineRelativeTimersCapability;
  retain_state?: MachineLifetimeCapability;
  scene_activated?: MachineLifetimeCapability;
  scene_replacement?: MachineSceneReplacementCapability;
  flowcharts?: FlowchartCapability;
  export_profile?: MachineExportProfile;
  presentation_selectors?: PresentationSelectorCapability;
  model: "scene_machines_v1";
  host_editing: boolean;
  host_preview: boolean;
  runtime: boolean;
  export: boolean;
  commands: string[];
  maximum_machines: number;
  maximum_inputs?: number;
  maximum_events: number;
  maximum_routes: number;
  maximum_outcomes: number;
  machine_layout: boolean;
  route_layout: boolean;
  action_kinds: string[];
  remainder: "no_change";
};

export type SceneMachineDeclaration = {
  scene_writes?: string[];
  effect_writes?: string[];
  retain_state?: boolean;
  machine_id: string;
  display_name: string;
  states: string[];
  entry_state: string;
  variable_writes: Array<{ scope: "scene" | "package"; variable_ref: string }>;
  object_writes: Array<{ object_ref: string; properties: string[] }>;
};

export type SceneMachineOutcome = {
  weight: number;
  actions: StateAction[];
  target_state?: string;
};

export type SceneMachineRoute = {
  route_id: string;
  machine_ref: string | null;
  event_ref: string;
  from_states: string[];
  guards?: StateGuard[];
  response?: import("./eventResponse").EventResponse;
  actions?: StateAction[];
  outcomes?: SceneMachineOutcome[];
  target_state?: string;
  target_scene?: string;
  scene_exit_ref?: string;
};

export type FlowchartPredicate =
  | { time_available: true }
  | { time_of_day_range: { start_seconds: number; end_seconds: number } }
  | { machine_ref: string; state_ref: string }
  | StateGuard
  | { all: FlowchartPredicate[] }
  | { any: FlowchartPredicate[] }
  | { not: FlowchartPredicate };
export type FlowchartNode =
  | { node_id: string; kind: "actions"; actions: StateAction[]; next: string }
  | { node_id: string; kind: "decision"; branches: Array<{ when: FlowchartPredicate; next: string; world_guards?: Array<Record<string, unknown>> }>; default: string }
  | { node_id: string; kind: "return" };
export type CallableFlowchart = {
  flowchart_id: string; display_name: string; root: string; nodes: FlowchartNode[];
  variable_writes: SceneMachineDeclaration["variable_writes"];
  object_writes: SceneMachineDeclaration["object_writes"];
  layout?: Record<string, { x: number; y: number }>;
};
export type FlowchartCapability = {
  host_editing: boolean; host_preview: boolean; runtime: boolean; export: boolean;
  commands: string[]; action_kinds: string[]; node_kinds: string[];
  maximum_flowcharts: number; maximum_total_nodes: number;
  maximum_actions_per_node: number; maximum_branches_per_node: number;
  maximum_predicate_tokens: number; maximum_predicate_depth: number;
};

export type ScopeAddress = { machine_ref: string; event_ref: string };
export type ScopeMembers = { machines: string[]; instances: string[]; objects: string[] };
export type ExecutionScopes = { version: 1; gameplay: ScopeMembers; menu: ScopeMembers & {
  entry_receiver?: ScopeAddress; confirm_receiver?: ScopeAddress; input_receivers: Record<string, ScopeAddress>;
} };
export type SceneMachineLogic = {
  destinations?: Array<{ destination_id: string; entity_ref: string; cell: { kind: string; direction?: string; facing_ref?: string; x?: number; y?: number }; include_actors: boolean }>;
  interactables?: Array<{ instance_ref: string; input_event_ref: string; approach_sides: string[]; enabled_when?: { reference_ref: string; equals: boolean } }>;
  execution_scopes?: ExecutionScopes;
  map_scene?: Record<string, unknown>;
  world_references?: Array<Record<string, unknown>>;
  collision_queries?: Array<{ query_id: string; entity_ref: string; direction: string; include_actors: boolean }>;
  world_positions?: import("./worldAuthoring").WorldPositionBinding[];
  instance_behaviors?: { version: number; behaviors: Array<Record<string, unknown>>; instances: Array<Record<string, unknown>>; bridges: Array<Record<string, unknown>>; outgoing?: Array<{ instance_ref: string; event_ref: string; machine_ref: string; target_event_ref: string }> };
  time_reconcile?: { machine_ref: string; event_ref: string };
  scene_activated?: { machine_ref: string; event_ref: string };
  flowcharts?: CallableFlowchart[];
  presentation_selectors?: PresentationSelector[];
  model: "scene_machines_v1";
  seed: number;
  machines: SceneMachineDeclaration[];
  events: Array<{ event_id: string; display_name: string }>;
  input_receivers: Record<string, string>;
  timer_receivers: Record<string, string | null>;
  routes: SceneMachineRoute[];
  layout?: Record<string, { x: number; y: number }>;
};

export type EntryGraphNode =
  | { node_id: string; kind: "actions"; actions: StateAction[]; next: string }
  | { node_id: string; kind: "decision"; branches: Array<{ guards: StateGuard[]; next: string }>; default: string }
  | { node_id: string; kind: "state"; state_ref: string };
export type EntryGraph = {
  root: string;
  nodes: EntryGraphNode[];
  layout?: Record<string, { x: number; y: number }>;
};
export type EntryGraphCapability = {
  host_editing: boolean; host_preview: boolean; runtime: boolean; export: boolean;
  requires_variable_model: "scoped_v1"; node_kinds: Array<"actions" | "decision" | "state">;
  action_kinds: Array<"set_variable" | "play_sfx">; branch_policy: string;
  maximum_nodes: number; maximum_actions_per_node: number; maximum_branches_per_decision: number;
  maximum_guards_per_branch: number; maximum_actions_per_entry: number; commands: string[];
  cycles: boolean; waits: boolean; state_entry_actions: boolean;
};

export type SceneExitRecord = {
  scene_exit_id: string;
  display_name: string;
  target_scene: string;
};

export type StateVariable = {
  variable_scope?: "scene" | "package";
  variable_id: string;
  value_type: "int32" | "bool";
  initial: number | boolean;
  minimum?: number;
  maximum?: number;
};

export type ScopedVariablesCapability = {
  model: "scoped_v1";
  host_editing: boolean;
  host_preview: boolean;
  runtime: boolean;
  export: boolean;
  entry_graphs: boolean;
  scopes: Array<"scene" | "package">;
  value_types: Array<"int32" | "bool">;
  operations: Array<"assign" | "add" | "reset">;
  arithmetic: "clamp";
  maximum_combined_variables_per_scene: number;
  commands: string[];
};

export type InputAction = {
  action_id: string;
  logical_source: string;
  event_kind?: "press" | "release" | "hold" | "repeat";
};

export type StateRecord = {
  state_id: string;
  display_name: string;
  waiting_visual_ref?: string;
  object_overrides?: Array<{ object_ref: string; x?: number; y?: number; visible?: boolean; visual_ref?: string; inverted?: boolean }>;
  render_model_ref?: string;
  placement_overrides?: StatePlacementOverride[];
};

export type StatePlacementOverride = {
  element_ref: string;
  x?: number;
  y?: number;
  visible?: boolean;
  visual_ref?: string;
};

export type StateGuard = {
  variable_scope?: "scene" | "package";
  variable_ref: string;
  operator: string;
  value: number | boolean;
};

export type StateAction = {
  property_ref?: string;
  source_ref?: string;
  reference_ref?: string;
  direction?: string;
  destination_ref?: string;
  entity_ref?: string;
  facing_ref?: string;
  instance_ref?: string;
  hide_world?: boolean;
  menu_ref?: string;
  disposition?: "confirm" | "cancel";
  mode?: string;
  end_policy?: string;
  effect?: string;
  duration_ms?: number;
  step_ms?: number;
  amplitude?: number;
  completion?: { machine_ref: string; event_ref: string };
  flowchart_ref?: string;
  animation_ref?: string;
  visual_ref?: string;
  timer_ref?: string;
  object_ref?: string;
  dx?: number;
  dy?: number;
  kind: string;
  variable_ref?: string;
  variable_scope?: "scene" | "package";
  operation?: string;
  value?: number | boolean;
  cue_ref?: string;
  element_ref?: string;
  visible?: boolean;
  x?: number;
  y?: number;
  frame_ref?: string;
  waiting_visual_ref?: string;
  waiting_element_ref?: string;
  timeline_policy?: string;
  machine_ref?: string;
  event_ref?: string;
};

export type StateRoute = {
  route_id: string;
  action_ref?: string;
  event_ref?: string;
  from_states: string[];
  guards: StateGuard[];
  actions: StateAction[];
  target_state?: string;
  target_scene?: string;
  scene_exit_ref?: string;
};

export type EventBinding = {
  binding_id: string;
  event_type: string;
  configuration: { delay_ms?: number; start_policy?: string; [key: string]: unknown };
};
export type EventHandler = {
  scene_exit_ref?: string;
  handler_id: string;
  event_ref: string;
  guards: StateGuard[];
  actions: StateAction[];
  target_state?: string;
  target_scene?: string;
};

export type RenderElement = {
  inverted?: boolean;
  element_id: string;
  kind: string;
  visual_ref?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z_order: number;
  focus_role?: string;
  layer?: "BACKGROUND" | "SCENE" | "UI";
  visible?: boolean;
  line_direction?: "down_right" | "up_right";
  text?: string;
  font_id?: string;
  scale?: number;
  alignment?: "left" | "center" | "right";
};

export type RenderModel = {
  visual_id: string;
  focus_index: number;
  elements: RenderElement[];
};

export type PlacementProperty = "position" | "visible" | "visual_ref" | "inverted";

export type PlacementStateProjection = {
  changes: Record<string, {
    local_properties: Array<PlacementProperty | "x" | "y">;
    animated: boolean;
  }>;
  resolved_elements: RenderElement[];
};

export type PlacementOwnership = {
  scenes: Record<string, {
    render_model_id?: string;
    execution_model?: string;
    derived_read_only?: boolean;
    objects?: SceneObject[];
    state_scoped_element_ids: string[];
    states: Record<string, PlacementStateProjection>;
  }>;
};

export type WaitingVisualElement = {
  element_id: string;
  source_element_ref: string;
  phase_visual_refs: string[];
  step_phase_indices: number[];
};

export type WaitingVisual = {
  waiting_visual_id: string;
  presentation_id: string;
  phase_quantum_ms: number;
  combined_step_count: number;
  settled_step: number;
  cycle_policy: string;
  elements: WaitingVisualElement[];
};

export type ReactiveWaitPolicy = {
  policy_id: string;
  waiting_visual_ref: string;
  hold_fallback_allowed: boolean;
  event_interests: string[];
};

export type InteractionPolicy = {
  policy_id: string;
  mode: "continuous" | "timeout";
  meaningful_activity_actions: string[];
  inactive_route?: "preserve_scene" | "exit_to_shell";
  bounded_deferrals?: never[];
};

export type EditorNodePosition = {
  x: number;
  y: number;
};

export type EditorRouteRail = {
  axis: "x" | "y";
  value: number;
};

export type EditorRouteTokenPositions = {
  condition?: number;
  guards?: number[];
  actions?: number[];
};

export type EditorHandlerLayout = {
  routing_version?: number;
  termination?: EditorNodePosition;
  rails?: EditorRouteRail[];
  target_handle?: "entry-top-left" | "entry-top-right" | "entry-bottom-left" | "entry-bottom-right";
  target_side?: "left" | "right" | "top" | "bottom";
  token_positions?: EditorRouteTokenPositions;
};

export type EditorRouteLayout = {
  sources?: Record<string, {
    routing_version?: number;
    target_handle?: "entry-top-left" | "entry-top-right" | "entry-bottom-left" | "entry-bottom-right";
    target_side?: "left" | "right" | "top" | "bottom";
    rails?: EditorRouteRail[];
    token_positions?: EditorRouteTokenPositions;
    waypoints?: EditorNodePosition[];
  }>;
};

export type EditorSceneFlowReference = EditorNodePosition & {
  target_scene: string;
};

export type ProjectEditorData = {
  scene_flow?: {
    nodes?: Record<string, EditorNodePosition>;
    package_entry?: EditorNodePosition;
    references?: Record<string, EditorSceneFlowReference>;
    exit_references?: Record<string, Record<string, string>>;
    routes?: Record<string, Record<string, {
      routing_version?: number;
      rails?: EditorRouteRail[];
    }>>;
  };
  state_graph?: {
    scenes?: Record<string, {
      entry?: {
        target_handle: "entry-top-left" | "entry-top-right" | "entry-bottom-left" | "entry-bottom-right";
        target_side: "left" | "right" | "top" | "bottom";
      };
      nodes?: Record<string, EditorNodePosition>;
      routes?: Record<string, EditorRouteLayout>;
      handlers?: Record<string, EditorHandlerLayout>;
    }>;
  };
};

export type CompiledAssetFrame = {
  asset_id: string;
  frame_id: string;
  width: number;
  height: number;
  row_stride_bytes: number;
  pivot_x: number;
  pivot_y: number;
  opaque: boolean;
  pixels_base64: string;
  mask_base64: string;
  pixels_sha256: string;
  mask_sha256: string;
};

export type AssetFrameRecord = {
  frame_id: string;
  display_name?: string;
  source_rect?: { x: number; y: number; width: number; height: number };
  pivot_x: number;
  pivot_y: number;
};

export type AssetRecord = {
  asset_id: string;
  display_name?: string;
  tags?: string[];
  asset_type: string;
  source_path?: string;
  source_format: string;
  font_id?: string;
  text?: string;
  scale?: number;
  frames: AssetFrameRecord[];
};

export type AudioAssetRecord = {
  asset_id: string;
  tags?: string[];
  source_path: string;
  source_sample_rate_hz: number;
  source_channels: number;
  sample_rate_hz: number;
  channels: number;
  sample_count: number;
  duration_ms: number;
  decoded_pcm_bytes: number;
  block_samples: number;
  block_count: number;
  adpcm_bytes: number;
  adpcm_sha256: string;
};

export type AudioCueRecord = {
  cue_id: string;
  display_name?: string;
  asset_ref: string;
  priority: number;
  volume: number;
};

export type ProjectSettings = {
  sfx_import?: {
    normalization: "none" | "peak";
    target_peak_dbfs: number;
  };
  runtime_preferences?: {
    inactivity_timeout_ms: number | null;
  };
};

export type ProjectDocument = {
  map_assets?: import("./worldAuthoring").MapAsset[];
  animations?: AuthoredClip[];
  project?: {
    authoring_mode?: "incremental_v1";
    inventory?: { version: 1; inventory_id: string; reset_on_restart: boolean; reset_variables: string[];
      items: Array<{ item_id: string; display_name: string; initial_count: number; max_count: number }> };
    editor?: ProjectEditorData;
    settings?: ProjectSettings;
    variable_model?: "scoped_v1";
    package_variables?: StateVariable[];
  };
  scenes?: SceneDocument[];
  assets?: AssetRecord[];
  audio_assets?: AudioAssetRecord[];
  audio_cues?: AudioCueRecord[];
  compiled_asset_frames?: CompiledAssetFrame[];
};

export type AuthoredClip = {
  animation_id: string;
  display_name?: string;
  frame_refs: string[];
  frame_duration_ms: number[];
  loop_policy: string;
};

export type StudioLayoutResult = {
  map_colour_issues?: import("./mapBaseColour").MapColourIssue[];
  execution_issues?: ValidationIssue[];
  world_authoring?: import("./worldAuthoring").WorldInventory | null;
  studio_layout?: import("../electron/studioLayout").StudioLayout;
  studio_layout_revision?: number;
  studio_layout_only?: boolean;
  studio_undo_kind?: "layout" | "backend";
  studio_redo_kind?: "layout" | "backend";
};

export type ProjectLoadResult = StudioLayoutResult & {
  scene_capabilities?: Record<string, SceneCapabilities>;
  build_issues?: ValidationIssue[];
  project_revision: number;
  source_name: string;
  valid: boolean;
  issues: ValidationIssue[];
  document: ProjectDocument | null;
  placement_ownership: PlacementOwnership | null;
  summary: ProjectSummary;
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
  undo_limit: number;
};

export type ProjectCommandResult = StudioLayoutResult & {
  scene_capabilities?: Record<string, SceneCapabilities>;
  build_issues?: ValidationIssue[];
  project_revision: number;
  valid: boolean;
  issues: ValidationIssue[];
  document: ProjectDocument | null;
  placement_ownership: PlacementOwnership | null;
  summary: ProjectSummary;
  applied_commands: Array<Record<string, unknown>>;
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
  undo_limit: number;
};

export type ProjectSaveResult = StudioLayoutResult & {
  scene_capabilities?: Record<string, SceneCapabilities>;
  build_issues?: ValidationIssue[];
  project_revision: number;
  valid: boolean;
  issues: ValidationIssue[];
  document: ProjectDocument | null;
  placement_ownership: PlacementOwnership | null;
  summary: ProjectSummary;
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
  undo_limit: number;
  saved_sources: string[];
};

export type ProjectHistoryResult = StudioLayoutResult & {
  scene_capabilities?: Record<string, SceneCapabilities>;
  build_issues?: ValidationIssue[];
  project_revision: number;
  valid: boolean;
  issues: ValidationIssue[];
  document: ProjectDocument | null;
  placement_ownership: PlacementOwnership | null;
  summary: ProjectSummary;
  dirty: boolean;
  can_undo: boolean;
  can_redo: boolean;
  undo_limit: number;
};

export type Framebuffer = {
  width: number;
  height: number;
  row_stride_bytes: number;
  encoding: string;
  size_bytes: number;
  black_pixel_count: number;
  sha256: string;
  data_base64: string;
};

export type ProjectSceneThumbnailsResult = {
  project_revision: number;
  thumbnails: Array<{
    scene_id: string;
    framebuffer: Framebuffer;
  }>;
};

export type PreviewSnapshot = {
  menu_component?: import("./menuComponent").MenuComponentSnapshot | null;
  scope_input?: { generation: number; scope: string; snapshot_required: boolean; system_preempted?: boolean };
  scope_audio?: import("./scopePreviewConsumer").ScopeSnapshot["scope_audio"];
  scope_menu?: import("./scopePreviewConsumer").ScopeSnapshot["scope_menu"];
  object_effects?: Array<{ object_ref: string; next_ms: number; paused: boolean; awake: boolean; sample?: number[] }>;
  object_clips?: Array<{ object_ref: string; next_ms: number; paused: boolean; awake: boolean }>;
  world?: { camera: { x: number; y: number }; [key: string]: unknown };
  instances?: Array<{ instance_id: string; behavior_id: string; state_id: string; properties: Record<string, number | boolean> }>;
  flowchart_execution?: { trace: Array<{ flowchart_id: string; node_id: string }>; work: number; rejection: string | null };
  objects?: Array<{
    object_id: string;
    underlying: { x: number; y: number };
    effective: { x: number; y: number };
    playback?: { remaining_ms: number } | null;
  }>;
  project_revision: number;
  preview_revision: number;
  scene: {
    scene_id: string;
    state_index: number;
    state_id: string;
    display_name: string;
  };
  timeline: {
    elapsed_ms: number;
    ownership?: "scene_objects";
    presentation_id?: number;
    step_index?: number;
    step_elapsed_ms?: number;
    phase_quantum_ms?: number;
    step_count?: number;
  };
  variables: Record<string, number | boolean>;
  package_variables?: Record<string, number | boolean>;
  scoped_variables?: Array<{ scope: "scene" | "package"; variable_id: string; value: number | boolean }>;
  entry_trace?: string[];
  entry_events?: Array<{ cue_id: string; priority: number; volume: number }>;
  machines?: Array<{ machine_id: string; display_name: string; state_id: string; activation: number; elapsed_ms: number }>;
  machine_execution?: {
    seed: number;
    trace: Array<Record<string, unknown>>;
    rejection: string | null;
  };
  input: {
    logical_source: string;
    action_id: string;
    accepted: boolean;
    route_id: string | null;
    audio_events?: Array<{
      cue_id: string;
      priority: number;
      volume: number;
    }>;
  } | null;
  framebuffer: Framebuffer;
};

export type SceneBasePreviewSnapshot = {
  project_revision: number;
  preview_revision: number;
  placement: {
    kind: "scene_base";
    scene_id: string;
    display_name: string;
  };
  framebuffer: Framebuffer;
};

export type PlacementPreviewSnapshot = PreviewSnapshot | SceneBasePreviewSnapshot;

export type PackageBuildResult = {
  project_revision: number;
  package: {
    container_version?: number;
    export_profile_id?: string | null;
    package_id: string;
    target_profile: string;
    entry_scene: string;
    scene_count: number;
    asset_frame_count: number;
    animation_count: number;
    audio_asset_count: number;
    audio_cue_count: number;
    chunk_count: number;
    size_bytes: number;
    sha256: string;
    blob_base64: string;
  };
  compatibility_report: Record<string, unknown>;
};

export type PeepOSTriggerCapability = {
  kind: string;
  label: string;
  detail: string;
  support: "available" | "contract_only";
  requires: string[];
};

export type AnimationDisplayNamesCapability = {
  supported: boolean;
  commands: string[];
  minimum_length: number;
  maximum_length: number;
  optional: boolean;
  runtime_encoded: boolean;
  update_mode: string;
  omission_clears: boolean;
};

export type TimerSourceLayoutCapability = {
  supported: boolean;
  editor_only: boolean;
  runtime_encoded: boolean;
  commands: string[];
  event_types: string[];
  node_id_format: string;
  delete_with_binding: boolean;
};

export type TimerHandlerLayoutCapability = {
  supported: boolean;
  editor_only: boolean;
  routing_version: number;
  commands: string[];
  addressing: string[];
  storage: string;
  termination_position: boolean;
  rail_max: number;
  guard_token_max: number;
  action_token_max: number;
  coordinate_min: number;
  coordinate_max: number;
  token_positions: string[];
  condition_and_guards_mutually_exclusive: boolean;
  token_fraction_min: number;
  token_fraction_max: number;
  local_target_socket: boolean;
  update_mode: string;
  clear_with_null: boolean;
};

export type ServiceHello = {
  authoring_foundation?: { commands: string[]; create_value: string; persistence: string; native_map_update?: import("./MapAssetProperties").MapUpdateCapability; [key: string]: unknown };
  inventory?: { host_editing: boolean; commands: Record<string, string[]> };
  asset_library?: { maximum_frames_per_asset: number; package_selection: "authored_references"; preserves_unused_source: boolean };
  menu_component?: import("./menuComponent").MenuComponentCapability;
  tiled_import?: import("./worldAuthoring").TiledCapability;
  timer_source_layout?: TimerSourceLayoutCapability;
  entry_graph?: EntryGraphCapability;
  scene_machines?: SceneMachinesCapability;
  scoped_variables?: ScopedVariablesCapability;
  project_settings?: {
    read_operation: string;
    edit_command: string;
    replacement: string;
    persisted: boolean;
    undo_redo: boolean;
    runtime_encoded: boolean;
    sfx_import: {
      status: string;
      import_applied: boolean;
      normalization: Array<"none" | "peak">;
      target_peak_dbfs: { minimum: number; maximum: number; integer: boolean };
    };
    runtime_preferences: {
      status: string;
      firmware_enforced: boolean;
      inactivity_timeout_ms: { minimum: number; maximum: number; nullable: boolean; integer: boolean };
    };
  };
  asset_metadata?: {
    animation_display_names?: AnimationDisplayNamesCapability;
    tags?: {
      supported: boolean;
      commands: string[];
      maximum_count: number;
      maximum_length: number;
      case_sensitive: boolean;
      runtime_encoded: boolean;
    };
  };
  package_export?: {
    map_profile?: { profile_id: string; profile_revision: number; status: string; export: boolean; execution_model: string;
      container_version: number; build_operation: string; readiness_operation: string; readiness_field: string };
    admission_diagnostics?: { report_operation: string; machine_failed_export_analysis: boolean };
    machine_profile?: MachineExportProfile;
    operation: string;
    container_versions: number[];
    v2_profile?: {
      profile_id: string;
      profile_revision?: number;
      audio?: boolean;
      audio_profile?: V2AudioExportCapability;
      runtime_text?: RuntimeTextProfile;
    };
  };
  target_profiles?: { available: Array<{ profile_id: string; profile_hash?: string; profile_version?: number; state_scene_events?: {
    sources: Array<{ event_type: string; status: string; configuration_schema: {
      delay_ms?: { minimum: number; maximum: number };
    } }>;
  } }> };
  scene_creation?: {
    project_operation: string; scene_command: string; entry_scene_command: string;
    version_parameter: string; supported_versions: number[]; default_version: number;
  };
  scene_object_authoring?: {
    object_clipping?: ObjectClippingCapability;
    object_inversion?: ObjectInversionCapability;
    display_names?: {
      supported: boolean;
      command: string;
      maximum_length: number;
      fallback: string;
      runtime_encoded: boolean;
    };
    audio_export?: V2AudioExportCapability;
    runtime_text?: RuntimeTextProfile;
    clip_loop_policies?: string[];
    local_graph_commands?: string[];
    scene_connection_commands?: boolean;
    connection_commands?: string[];
    scene_entry_modes?: string[];
    scene_exit_action_kinds?: string[];
    multi_scene_export?: boolean;
    route_destination_kinds?: string[];
    state_management_commands?: string[];
    status: string;
    schema_version: number;
    execution_model: string;
    egg_export: boolean;
    firmware_available: boolean;
    export_requires_project_readiness?: boolean;
    commands: string[];
    graph_construction_commands: boolean;
  };
  service: string;
  service_api_version: number;
  protocol_version: number;
  operations: string[];
  state_scene_presentation: {
    record_format: string;
    load_compatible_formats: string[];
    package_layers: string[];
    system_layers: string[];
    element_kinds: string[];
    visibility: boolean;
    z_order: boolean;
    element_commands: string[];
    state_override_commands: string[];
    asset_commands: string[];
    general_frame_animation: {
      state_placeable: boolean;
      purpose: string;
      commands: string[];
    };
    waiting_animation: {
      sprite_only: boolean;
      phase_count: { minimum: number; maximum: number };
      combined_step_count: { minimum: number; maximum: number };
      element_count_maximum: number;
      quantum_ms: { minimum: number; maximum: number };
      cycle_policies: string[];
      commands: string[];
    };
    logical_inputs: string[];
    logical_input_events: Array<"press" | "release" | "hold" | "repeat">;
    joystick_policies: Array<"four_way" | "eight_way">;
    runtime_text: boolean;
    runtime_text_profile?: RuntimeTextProfile;
    build_time_text: {
      source_format: string;
      font_ids: string[];
      character_set: string;
      glyph_cell: { width: number; height: number };
      scale: { minimum: number; maximum: number; integer_only: boolean };
      ink: string;
      background: string;
      frames_per_asset: number;
      commands: string[];
    };
    element_actions: boolean;
  };
  state_scene_graph: {
    editor_layout_commands?: string[];
    scene_timers?: {
      event_type: string;
      start_policies: string[];
      actions: string[];
      editor_layout?: TimerHandlerLayoutCapability;
    };
    calendar_schedules?: {
      event_type: string;
      scene_schema_versions: number[];
      maximum_per_scene: number;
      ownership: string;
      start_policy: string;
      modes: Array<"daily" | "today_offset" | "next_occurrence">;
      time_of_day_seconds: { minimum: number; maximum: number };
      day_offset: { minimum: number; maximum: number; mode: "today_offset" };
      handler_collection: string;
      handler_target_optional: boolean;
      timer_actions: string[];
      status: string;
      preview_clock?: string;
      editor_layout?: TimerHandlerLayoutCapability;
    };
    command_batch_maximum: number;
    target_scene_actions?: string[];
    scene_commands: string[];
    scene_flow_commands: string[];
    peepos_trigger_commands: string[];
    peepos_trigger_catalog: PeepOSTriggerCapability[];
    limits: {
      states: number;
      render_models: number;
      variables: number;
      input_actions: number;
      scene_exits: number;
      routes: number;
      guards_per_route: number;
      actions_per_route: number;
    };
    state_commands: string[];
    state_placement_commands: string[];
    render_model_commands: string[];
    variable_commands: string[];
    input_action_commands: string[];
    route_commands: string[];
    scene_exit_commands: string[];
    guard_commands: string[];
    action_commands: string[];
    policy_commands: string[];
    generic_delete_policy: string;
  };
  state_scene_audio: {
    host_package_support: boolean;
    target_playback_status: string;
    source_format: string;
    compiled_format: string;
    sample_rate_hz: number;
    channels: number;
    block_samples: number;
    maximum_duration_ms: number | null;
    maximum_assets: number;
    maximum_cues: number;
    maximum_bank_bytes: number;
    voice_limit: number;
    route_action: string;
    asset_commands: string[];
    cue_commands: string[];
    audition_operation: string;
    unsupported: string[];
  };
  project_loaded: boolean;
  project_revision: number | null;
};

export type AudioAuditionResult = {
  project_revision: number;
  cue: {
    cue_id: string;
    asset_id: string;
    priority: number;
    volume: number;
  };
  audio: {
    encoding: string;
    sample_rate_hz: number;
    channels: number;
    sample_count: number;
    duration_ms: number;
    wav_base64: string;
  };
};
