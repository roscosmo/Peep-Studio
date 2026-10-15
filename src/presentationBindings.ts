import type { BoundTextCapability, MachineExportProfile, PresentationPredicate, PresentationSelectorCapability, ProjectDocument, SceneCapabilities, SceneDocument, ServiceHello } from "./types";

export function presentationVariables(document: ProjectDocument, scene: SceneDocument) {
  return [
    ...(scene.variables ?? []).map(variable => ({ ...variable, variable_scope: "scene" as const })),
    ...(document.project?.package_variables ?? []).map(variable => ({ ...variable, variable_scope: "package" as const })),
  ];
}

export function selectorEditingCapability(global: PresentationSelectorCapability | undefined, local: PresentationSelectorCapability): PresentationSelectorCapability {
  const a = global?.variable_comparison, b = local.variable_comparison;
  const supported = global?.host_editing && local.host_editing && global.conditions?.includes("variable_compare") && local.conditions?.includes("variable_compare") && a && b;
  return { ...local, variable_comparison: supported ? { ...b,
    scopes: b.scopes.filter(scope => a.scopes.includes(scope)),
    operators: { bool: b.operators.bool.filter(op => a.operators.bool.includes(op)), int32: b.operators.int32.filter(op => a.operators.int32.includes(op)) },
  } : undefined };
}

export function boundTextEditingCapability(service: ServiceHello | null, local: SceneCapabilities | null | undefined): BoundTextCapability | undefined {
  // Bound-text host support is advertised inside the machine profile, separately from export.
  const a = service?.scene_machines?.export_profile?.bound_text;
  const b = local?.scene_machines?.export_profile?.bound_text;
  if (!service?.scene_machines?.host_editing || !local?.host_editing || !a?.host_editing || !b?.host_editing
    || !a.text_forms.includes("typed_token_array") || !b.text_forms.includes("typed_token_array")) return undefined;
  return { ...b, maximum_tokens: Math.min(a.maximum_tokens, b.maximum_tokens),
    scopes: b.scopes.filter(scope => a.scopes.includes(scope)), token_kinds: b.token_kinds.filter(kind => a.token_kinds.includes(kind)) };
}

export function presentationBindingsExportable(scene: SceneDocument, document: ProjectDocument, profiles: MachineExportProfile[]): boolean {
  const variables = presentationVariables(document, scene);
  const predicate = (value: PresentationPredicate): boolean => {
    if ("variable_ref" in value) {
      const variable = variables.find(v => v.variable_scope === value.variable_scope && v.variable_id === value.variable_ref);
      return !!variable && profiles.every(profile => {
        const cap = profile.selector_variable_comparison;
        return cap?.scopes.includes(value.variable_scope) && cap.operators[variable.value_type]?.includes(value.operator);
      });
    }
    if ("all" in value) return value.all.every(predicate);
    if ("any" in value) return value.any.every(predicate);
    if ("not" in value) return predicate(value.not);
    return "machine_ref" in value;
  };
  return (scene.objects ?? []).every(object => !Array.isArray(object.text) || profiles.every(profile => {
    const cap = profile.bound_text;
    return cap?.export === true && cap.runtime === true && cap.text_forms.includes("typed_token_array")
      && object.text instanceof Array && object.text.every(token => cap.token_kinds.includes(token.kind)
        && (token.kind !== "variable" || cap.scopes.includes(token.variable_scope)));
  })) && (scene.machine_logic?.presentation_selectors ?? []).every(selector => Array.isArray(selector.rules) && selector.rules.every(rule => !rule.when || predicate(rule.when)));
}
