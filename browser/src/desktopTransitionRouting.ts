// Routing and section editing ported from desktop src/stateGraph.ts.
import type {Point} from "./model";
import type {Side} from "./stateConnections";
type StateTransitionRoutePoint=Point;
export type StateGraphExitSide=Side;
export type StateGraphEntrySide=Side;
export type EditorRouteRail={axis:"x"|"y";value:number};
export type StateTransitionRoute={path:string;points:Point[];controlPoints:Point[];rails:EditorRouteRail[]};
type RouteEndpointBounds={x:number;y:number;width:number;height:number};
export type StateTransitionEndpointBounds={source?:RouteEndpointBounds;target?:RouteEndpointBounds};
type StateTransitionRouteSection={controlSegmentIndex:number;orientation:"horizontal"|"vertical";start:Point;end:Point;center:Point;length:number};
const STATE_CARD_ROUTE_CLEARANCE=72;
const STATE_CARD_ROUTE_LANE_STEP=36;
function defaultStateLane(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  sourceSide: StateGraphExitSide,
): number {
  if (sourceSide === "top" || sourceSide === "bottom") {
    const naturallySeparated = sourceSide === "top"
      ? sourceY > targetY
      : sourceY < targetY;
    if (naturallySeparated) {
      return sourceY + (targetY - sourceY) / 2;
    }
    return sourceSide === "top"
      ? Math.min(sourceY, targetY) - STATE_CARD_ROUTE_CLEARANCE
      : Math.max(sourceY, targetY) + STATE_CARD_ROUTE_CLEARANCE;
  }
  const naturallySeparated = sourceSide === "right"
    ? sourceX < targetX
    : sourceX > targetX;
  if (naturallySeparated) {
    return sourceX + (targetX - sourceX) / 2;
  }
  return sourceSide === "left"
    ? Math.min(sourceX, targetX) - STATE_CARD_ROUTE_CLEARANCE
    : Math.max(sourceX, targetX) + STATE_CARD_ROUTE_CLEARANCE;
}

function candidateLaneXs(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  sourceSide: StateGraphExitSide,
): number[] {
  const verticalExit = sourceSide === "top" || sourceSide === "bottom";
  const outsideLane = verticalExit
    ? sourceSide === "top"
      ? Math.min(sourceY, targetY) - STATE_CARD_ROUTE_CLEARANCE
      : Math.max(sourceY, targetY) + STATE_CARD_ROUTE_CLEARANCE
    : sourceSide === "left"
      ? Math.min(sourceX, targetX) - STATE_CARD_ROUTE_CLEARANCE
      : Math.max(sourceX, targetX) + STATE_CARD_ROUTE_CLEARANCE;
  const lanes = new Set<number>([defaultStateLane(sourceX, sourceY, targetX, targetY, sourceSide)]);
  for (let index = 0; index < 6; index += 1) {
    const negativeDirection = sourceSide === "left" || sourceSide === "top";
    lanes.add(outsideLane + (negativeDirection ? -1 : 1) * index * STATE_CARD_ROUTE_LANE_STEP);
  }
  return [...lanes];
}

function roundedPolylinePath(points: StateTransitionRoutePoint[], radius: number): string {
  if (points.length === 0) {
    return "";
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }
  const commands = [`M ${points[0].x} ${points[0].y}`];
  for (let index = 1; index < points.length - 1; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const next = points[index + 1];
    const previousDistance = Math.hypot(current.x - previous.x, current.y - previous.y);
    const nextDistance = Math.hypot(next.x - current.x, next.y - current.y);
    const cornerRadius = Math.min(radius, previousDistance / 2, nextDistance / 2);

    if (cornerRadius <= 0) {
      commands.push(`L ${current.x} ${current.y}`);
      continue;
    }

    const before = {
      x: current.x - ((current.x - previous.x) / previousDistance) * cornerRadius,
      y: current.y - ((current.y - previous.y) / previousDistance) * cornerRadius,
    };
    const after = {
      x: current.x + ((next.x - current.x) / nextDistance) * cornerRadius,
      y: current.y + ((next.y - current.y) / nextDistance) * cornerRadius,
    };
    commands.push(`L ${before.x} ${before.y}`);
    commands.push(`Q ${current.x} ${current.y} ${after.x} ${after.y}`);
  }
  const last = points[points.length - 1];
  commands.push(`L ${last.x} ${last.y}`);
  return commands.join(" ");
}

function compactRoutePoints(points: StateTransitionRoutePoint[]): StateTransitionRoutePoint[] {
  const compacted: StateTransitionRoutePoint[] = [];
  points.forEach((point) => {
    const previous = compacted[compacted.length - 1];
    if (previous?.x === point.x && previous.y === point.y) {
      return;
    }
    compacted.push({ ...point });
    while (compacted.length >= 3) {
      const start = compacted[compacted.length - 3];
      const middle = compacted[compacted.length - 2];
      const end = compacted[compacted.length - 1];
      if (!((start.x === middle.x && middle.x === end.x) || (start.y === middle.y && middle.y === end.y))) {
        break;
      }
      compacted.splice(compacted.length - 2, 1);
    }
  });
  return compacted;
}

function routeIntersection(
  firstStart: StateTransitionRoutePoint,
  firstEnd: StateTransitionRoutePoint,
  secondStart: StateTransitionRoutePoint,
  secondEnd: StateTransitionRoutePoint,
): StateTransitionRoutePoint | null {
  const firstHorizontal = firstStart.y === firstEnd.y;
  const secondHorizontal = secondStart.y === secondEnd.y;
  if (firstHorizontal === secondHorizontal) {
    return null;
  }
  const horizontalStart = firstHorizontal ? firstStart : secondStart;
  const horizontalEnd = firstHorizontal ? firstEnd : secondEnd;
  const verticalStart = firstHorizontal ? secondStart : firstStart;
  const verticalEnd = firstHorizontal ? secondEnd : firstEnd;
  const x = verticalStart.x;
  const y = horizontalStart.y;
  const onHorizontal = x >= Math.min(horizontalStart.x, horizontalEnd.x)
    && x <= Math.max(horizontalStart.x, horizontalEnd.x);
  const onVertical = y >= Math.min(verticalStart.y, verticalEnd.y)
    && y <= Math.max(verticalStart.y, verticalEnd.y);
  return onHorizontal && onVertical ? { x, y } : null;
}

function simplifyRoutePoints(points: StateTransitionRoutePoint[]): StateTransitionRoutePoint[] {
  let simplified = compactRoutePoints(points);
  let changed = true;
  while (changed) {
    changed = false;
    for (let first = 0; first < simplified.length - 1 && !changed; first += 1) {
      for (let second = first + 2; second < simplified.length - 1; second += 1) {
        const intersection = routeIntersection(
          simplified[first],
          simplified[first + 1],
          simplified[second],
          simplified[second + 1],
        );
        if (intersection === null) {
          continue;
        }
        simplified = compactRoutePoints([
          ...simplified.slice(0, first + 1),
          intersection,
          ...simplified.slice(second + 1),
        ]);
        changed = true;
        break;
      }
    }
  }
  return simplified;
}

function canonicalRails(rails: EditorRouteRail[], roundValues = true): EditorRouteRail[] {
  const result: EditorRouteRail[] = [];
  rails.forEach((rail) => {
    const rounded: EditorRouteRail = { axis: rail.axis, value: roundValues ? Math.round(rail.value) : rail.value };
    if (result[result.length - 1]?.axis === rounded.axis) {
      result[result.length - 1] = rounded;
    } else {
      result.push(rounded);
    }
  });
  return result;
}

export function routeRailsFromPoints(
  points: StateTransitionRoutePoint[],
  targetSide: StateGraphEntrySide,
  preserveSections = false,
): EditorRouteRail[] {
  const simplified = preserveSections ? compactRoutePoints(points) : simplifyRoutePoints(points);
  const target = simplified[simplified.length - 1];
  const targetAxis = targetSide === "left" || targetSide === "right" ? "x" : "y";
  const rails: EditorRouteRail[] = [];
  for (let index = 1; index < simplified.length - 1; index += 1) {
    const previous = simplified[index - 1];
    const point = simplified[index];
    const next = simplified[index + 1];
    const finalSegmentUsesTargetAxis = targetAxis === "x"
      ? point.y === target.y && next.y === target.y
      : point.x === target.x && next.x === target.x;
    if (index === simplified.length - 2 && finalSegmentUsesTargetAxis) {
      continue;
    }
    if (point.x !== previous.x) {
      rails.push({ axis: "x", value: point.x });
    } else if (point.y !== previous.y) {
      rails.push({ axis: "y", value: point.y });
    }
  }
  return canonicalRails(rails, !preserveSections);
}

export function buildOrthogonalTransitionRoute(
  points: StateTransitionRoutePoint[],
  targetSide: StateGraphEntrySide,
  preserveSections = false,
): StateTransitionRoute {
  const controlPoints = preserveSections ? compactRoutePoints(points) : simplifyRoutePoints(points);
  return {
    path: roundedPolylinePath(controlPoints, 14),
    points: controlPoints,
    controlPoints,
    rails: routeRailsFromPoints(controlPoints, targetSide, preserveSections),
  };
}

function manualEndpointDeparture(
  points: StateTransitionRoutePoint[],
  side: StateGraphExitSide,
  clearance: number,
  bounds?: RouteEndpointBounds,
): StateTransitionRoutePoint[] {
  if (points.length < 2) return points;
  const start = points[0], next = points[1];
  const axis = side === "left" || side === "right" ? "x" : "y";
  const cross = axis === "x" ? "y" : "x";
  const direction = side === "left" || side === "top" ? -1 : 1;
  const aligned = next[cross] === start[cross];
  if (aligned && (next[axis] - start[axis]) * direction > 0) return points;

  // Keep the authored rail where it was dragged. A short outward lead and a
  // perpendicular dogleg repair the socket direction without clamping that rail.
  const lead = { ...start, [axis]: start[axis] + direction * clearance };
  if (bounds) {
    const edge = axis === "x"
      ? direction < 0 ? bounds.x : bounds.x + bounds.width
      : direction < 0 ? bounds.y : bounds.y + bounds.height;
    lead[axis] = direction < 0
      ? Math.min(lead[axis], edge - clearance)
      : Math.max(lead[axis], edge + clearance);
  }
  const continuation = aligned ? points[2] : next;
  const crossDirection = continuation && continuation[cross] !== start[cross]
    ? continuation[cross] < start[cross] ? 1 : -1
    : -1;
  let crossValue = start[cross] + crossDirection * 24;
  if (bounds) {
    const edge = cross === "x"
      ? crossDirection < 0 ? bounds.x : bounds.x + bounds.width
      : crossDirection < 0 ? bounds.y : bounds.y + bounds.height;
    crossValue = crossDirection < 0
      ? Math.min(crossValue, edge - 24)
      : Math.max(crossValue, edge + 24);
  }
  return compactRoutePoints([
    start,
    lead,
    { ...lead, [cross]: crossValue },
    { ...next, [cross]: crossValue },
    ...points.slice(aligned ? 2 : 1),
  ]);
}

function preservedManualRoutePoints(
  source: StateTransitionRoutePoint,
  target: StateTransitionRoutePoint,
  sourceSide: StateGraphExitSide,
  targetSide: StateGraphEntrySide,
  rails: EditorRouteRail[],
  bounds?: StateTransitionEndpointBounds,
): StateTransitionRoutePoint[] {
  const points = [{ ...source }];
  canonicalRails(rails, false).forEach((rail) => {
    const current = points[points.length - 1];
    points.push(rail.axis === "x"
      ? { x: rail.value, y: current.y }
      : { x: current.x, y: rail.value });
  });
  const current = points[points.length - 1];
  const targetHorizontal = targetSide === "left" || targetSide === "right";
  points.push(targetHorizontal ? { x: current.x, y: target.y } : { x: target.x, y: current.y });
  points.push({ ...target });
  let result = manualEndpointDeparture(compactRoutePoints(points), sourceSide, 24, bounds?.source);
  result = manualEndpointDeparture(result.slice().reverse(), targetSide, 48, bounds?.target).reverse();
  // A two-point route may need both endpoint leads; repairing its arrival can
  // expose a perpendicular departure that must retain its own outward lead.
  return manualEndpointDeparture(result, sourceSide, 24, bounds?.source);
}

function manualRoutePoints(
  source: StateTransitionRoutePoint,
  target: StateTransitionRoutePoint,
  sourceSide: StateGraphExitSide,
  targetSide: StateGraphEntrySide,
  rails: EditorRouteRail[],
): StateTransitionRoutePoint[] {
  const resolvedRails = canonicalRails(rails);
  const sourceAxis = sourceSide === "left" || sourceSide === "right" ? "x" : "y";
  const sourceValue = sourceAxis === "x" ? source.x : source.y;
  const sourceDirection = sourceSide === "left" || sourceSide === "top" ? -1 : 1;
  const firstRail = resolvedRails[0];
  if (firstRail?.axis !== sourceAxis) {
    resolvedRails.unshift({ axis: sourceAxis, value: sourceValue + sourceDirection * 24 });
  } else if ((firstRail.value - sourceValue) * sourceDirection <= 0) {
    firstRail.value = sourceValue + sourceDirection * 24;
  }

  const targetAxis = targetSide === "left" || targetSide === "right" ? "x" : "y";
  const targetValue = targetAxis === "x" ? target.x : target.y;
  const targetDirection = targetSide === "left" || targetSide === "top" ? -1 : 1;
  const requiredApproachValue = targetValue + targetDirection * 48;
  if (sourceAxis === targetAxis && resolvedRails.length === 1) {
    const sharedRail = resolvedRails[0];
    const sourceIsClear = (sharedRail.value - sourceValue) * sourceDirection > 0;
    const targetIsClear = (sharedRail.value - targetValue) * targetDirection > 0;
    if (!sourceIsClear || !targetIsClear) {
      const bridgeAxis = targetAxis === "x" ? "y" : "x";
      const sourceBridgeValue = bridgeAxis === "x" ? source.x : source.y;
      const targetBridgeValue = bridgeAxis === "x" ? target.x : target.y;
      const bridgeValue = sourceBridgeValue === targetBridgeValue
        ? sourceBridgeValue - STATE_CARD_ROUTE_CLEARANCE
        : sourceBridgeValue + (targetBridgeValue - sourceBridgeValue) / 2;
      resolvedRails.push({ axis: bridgeAxis, value: bridgeValue });
      resolvedRails.push({ axis: targetAxis, value: requiredApproachValue });
    }
  }
  let finalTargetRailIndex = -1;
  for (let index = resolvedRails.length - 1; index >= 0; index -= 1) {
    if (resolvedRails[index].axis === targetAxis) {
      finalTargetRailIndex = index;
      break;
    }
  }
  if (finalTargetRailIndex < 0) {
    resolvedRails.push({ axis: targetAxis, value: requiredApproachValue });
  } else {
    const finalTargetRail = resolvedRails[finalTargetRailIndex];
    const approachIsClear = targetDirection < 0
      ? finalTargetRail.value < targetValue
      : finalTargetRail.value > targetValue;
    if (!approachIsClear) {
      finalTargetRail.value = requiredApproachValue;
    }
  }

  const points: StateTransitionRoutePoint[] = [{ ...source }];
  canonicalRails(resolvedRails).forEach((rail) => {
    const current = points[points.length - 1];
    points.push(rail.axis === "x"
      ? { x: rail.value, y: current.y }
      : { x: current.x, y: rail.value });
  });
  const current = points[points.length - 1];
  if (targetAxis === "y" && current.x !== target.x) {
    points.push({ x: target.x, y: current.y });
  } else if (targetAxis === "x" && current.y !== target.y) {
    points.push({ x: current.x, y: target.y });
  }
  points.push({ ...target });
  return simplifyRoutePoints(points);
}

export function buildStateTransitionRoute({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourceSide,
  targetSide,
  laneX,
  rails,
  preserveManual = false,
  endpointBounds,
}: {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourceSide: StateGraphExitSide;
  targetSide: StateGraphEntrySide;
  laneX?: number;
  rails?: EditorRouteRail[];
  preserveManual?: boolean;
  endpointBounds?: StateTransitionEndpointBounds;
}): StateTransitionRoute {
  const horizontalExit = sourceSide === "left" || sourceSide === "right";
  const resolvedLane = laneX ?? defaultStateLane(sourceX, sourceY, targetX, targetY, sourceSide);
  if (rails !== undefined && rails.length > 0) {
    const controlPoints = (preserveManual ? preservedManualRoutePoints : manualRoutePoints)(
      { x: sourceX, y: sourceY },
      { x: targetX, y: targetY },
      sourceSide,
      targetSide,
      rails,
      endpointBounds,
    );
    return {
      path: roundedPolylinePath(controlPoints, 14),
      points: controlPoints,
      controlPoints,
      rails: routeRailsFromPoints(controlPoints, targetSide, preserveManual),
    };
  }
  const targetHorizontal = targetSide === "left" || targetSide === "right";
  const targetDirection = targetSide === "left" || targetSide === "top" ? -1 : 1;
  const approach = targetHorizontal
    ? { x: targetX + targetDirection * 48, y: targetY }
    : { x: targetX, y: targetY + targetDirection * 48 };
  const sourceDirection = sourceSide === "left" || sourceSide === "top" ? -1 : 1;
  const sourceAxisValue = horizontalExit ? sourceX : sourceY;
  const targetAxisValue = targetHorizontal ? targetX : targetY;
  const sourcePoint = { x: sourceX, y: sourceY };
  const targetPoint = { x: targetX, y: targetY };
  let rawPoints: StateTransitionRoutePoint[];
  if (horizontalExit && !targetHorizontal) {
    const corner = { x: targetX, y: sourceY };
    const leavesSourceCleanly = (corner.x - sourceX) * sourceDirection >= 0;
    const reachesTargetCleanly = (corner.y - targetY) * targetDirection >= 0;
    rawPoints = leavesSourceCleanly && reachesTargetCleanly
      ? [sourcePoint, corner, targetPoint]
      : [
          sourcePoint,
          { x: resolvedLane, y: sourceY },
          { x: resolvedLane, y: approach.y },
          approach,
          targetPoint,
        ];
  } else if (!horizontalExit && targetHorizontal) {
    const corner = { x: sourceX, y: targetY };
    const leavesSourceCleanly = (corner.y - sourceY) * sourceDirection >= 0;
    const reachesTargetCleanly = (corner.x - targetX) * targetDirection >= 0;
    rawPoints = leavesSourceCleanly && reachesTargetCleanly
      ? [sourcePoint, corner, targetPoint]
      : [
          sourcePoint,
          { x: sourceX, y: resolvedLane },
          { x: approach.x, y: resolvedLane },
          approach,
          targetPoint,
        ];
  } else if (horizontalExit) {
    const sameDirectionLane = sourceDirection === targetDirection
      ? sourceDirection < 0
        ? Math.min(sourceX, targetX) - STATE_CARD_ROUTE_CLEARANCE
        : Math.max(sourceX, targetX) + STATE_CARD_ROUTE_CLEARANCE
      : resolvedLane;
    const sharedLaneIsClear = (sameDirectionLane - sourceAxisValue) * sourceDirection >= 0
      && (sameDirectionLane - targetAxisValue) * targetDirection >= 0;
    if (sourceY === targetY
      && (targetX - sourceX) * sourceDirection >= 0
      && (sourceX - targetX) * targetDirection >= 0) {
      rawPoints = [sourcePoint, targetPoint];
    } else if (sharedLaneIsClear) {
      rawPoints = [
        sourcePoint,
        { x: sameDirectionLane, y: sourceY },
        { x: sameDirectionLane, y: targetY },
        targetPoint,
      ];
    } else {
      const sourceLane = (resolvedLane - sourceX) * sourceDirection >= 0
        ? resolvedLane
        : sourceX + sourceDirection * 48;
      const bridgeY = Math.abs(sourceY - targetY) >= 48
        ? sourceY + (targetY - sourceY) / 2
        : Math.min(sourceY, targetY) - STATE_CARD_ROUTE_CLEARANCE;
      rawPoints = [
        sourcePoint,
        { x: sourceLane, y: sourceY },
        { x: sourceLane, y: bridgeY },
        { x: approach.x, y: bridgeY },
        approach,
        targetPoint,
      ];
    }
  } else {
    const sameDirectionLane = sourceDirection === targetDirection
      ? sourceDirection < 0
        ? Math.min(sourceY, targetY) - STATE_CARD_ROUTE_CLEARANCE
        : Math.max(sourceY, targetY) + STATE_CARD_ROUTE_CLEARANCE
      : resolvedLane;
    const sharedLaneIsClear = (sameDirectionLane - sourceAxisValue) * sourceDirection >= 0
      && (sameDirectionLane - targetAxisValue) * targetDirection >= 0;
    if (sourceX === targetX
      && (targetY - sourceY) * sourceDirection >= 0
      && (sourceY - targetY) * targetDirection >= 0) {
      rawPoints = [sourcePoint, targetPoint];
    } else if (sharedLaneIsClear) {
      rawPoints = [
        sourcePoint,
        { x: sourceX, y: sameDirectionLane },
        { x: targetX, y: sameDirectionLane },
        targetPoint,
      ];
    } else {
      const sourceLane = (resolvedLane - sourceY) * sourceDirection >= 0
        ? resolvedLane
        : sourceY + sourceDirection * 48;
      const bridgeX = Math.abs(sourceX - targetX) >= 48
        ? sourceX + (targetX - sourceX) / 2
        : Math.min(sourceX, targetX) - STATE_CARD_ROUTE_CLEARANCE;
      rawPoints = [
        sourcePoint,
        { x: sourceX, y: sourceLane },
        { x: bridgeX, y: sourceLane },
        { x: bridgeX, y: approach.y },
        approach,
        targetPoint,
      ];
    }
  }
  const controlPoints = simplifyRoutePoints(rawPoints);
  return {
    path: roundedPolylinePath(controlPoints, 14),
    points: controlPoints,
    controlPoints,
    rails: routeRailsFromPoints(controlPoints, targetSide),
  };
}

export function stateTransitionRouteSections(
  controlPoints: StateTransitionRoutePoint[],
): StateTransitionRouteSection[] {
  const sections: StateTransitionRouteSection[] = [];
  for (let index = 0; index < controlPoints.length - 1; index += 1) {
    const start = controlPoints[index];
    const end = controlPoints[index + 1];
    const horizontal = start.y === end.y && start.x !== end.x;
    const vertical = start.x === end.x && start.y !== end.y;
    if (!horizontal && !vertical) {
      continue;
    }
    sections.push({
      controlSegmentIndex: index,
      orientation: horizontal ? "horizontal" : "vertical",
      start,
      end,
      center: {
        x: start.x + (end.x - start.x) / 2,
        y: start.y + (end.y - start.y) / 2,
      },
      length: Math.abs(horizontal ? end.x - start.x : end.y - start.y),
    });
  }
  return sections;
}

export function moveStateTransitionRouteSection(
  controlPoints: StateTransitionRoutePoint[],
  controlSegmentIndex: number,
  position: StateTransitionRoutePoint,
  sourceSide: StateGraphExitSide,
  targetSide: StateGraphEntrySide,
  maximumRails = 8,
  preserveSections = false,
): EditorRouteRail[] | null {
  if (controlSegmentIndex < 0 || controlSegmentIndex >= controlPoints.length - 1) {
    return null;
  }
  const next = controlPoints.map((point) => ({ ...point }));
  const start = next[controlSegmentIndex];
  const end = next[controlSegmentIndex + 1];
  const lastSegmentIndex = controlPoints.length - 2;
  if (controlSegmentIndex === 0) {
    const horizontal = start.y === end.y;
    const distance = Math.abs(horizontal ? end.x - start.x : end.y - start.y);
    const departure = Math.min(24, Math.max(10, distance / 3));
    const direction = horizontal
      ? sourceSide === "left" ? -1 : 1
      : sourceSide === "top" ? -1 : 1;
    const firstCorner = horizontal
      ? { x: start.x + direction * departure, y: start.y }
      : { x: start.x, y: start.y + direction * departure };
    const secondCorner = horizontal
      ? { x: firstCorner.x, y: position.y }
      : { x: position.x, y: firstCorner.y };
    const movedEnd = horizontal ? { x: end.x, y: position.y } : { x: position.x, y: end.y };
    next.splice(1, 1, firstCorner, secondCorner, movedEnd);
  } else if (controlSegmentIndex === lastSegmentIndex) {
    const horizontal = start.y === end.y;
    const distance = Math.abs(horizontal ? end.x - start.x : end.y - start.y);
    const arrival = Math.min(40, Math.max(28, distance / 3));
    const direction = targetSide === "left" || targetSide === "top" ? -1 : 1;
    const movedStart = horizontal ? { x: start.x, y: position.y } : { x: position.x, y: start.y };
    const firstCorner = horizontal
      ? { x: end.x + direction * arrival, y: position.y }
      : { x: position.x, y: end.y + direction * arrival };
    const secondCorner = horizontal
      ? { x: firstCorner.x, y: end.y }
      : { x: end.x, y: firstCorner.y };
    next.splice(controlSegmentIndex, 1, movedStart, firstCorner, secondCorner);
  } else if (start.y === end.y && start.x !== end.x) {
    next[controlSegmentIndex].y = position.y;
    next[controlSegmentIndex + 1].y = position.y;
  } else if (start.x === end.x && start.y !== end.y) {
    next[controlSegmentIndex].x = position.x;
    next[controlSegmentIndex + 1].x = position.x;
  } else {
    return null;
  }
  const rails = routeRailsFromPoints(next, targetSide, preserveSections);
  return rails.length <= maximumRails ? rails : null;
}

export function insertStateTransitionRouteSection(
  controlPoints: StateTransitionRoutePoint[],
  segmentIndex: number,
  position: StateTransitionRoutePoint,
  targetSide: StateGraphEntrySide,
  maximumRails = 8,
  preserveSections = false,
): EditorRouteRail[] | null {
  if (segmentIndex < 0 || segmentIndex >= controlPoints.length - 1) {
    return null;
  }
  const start = controlPoints[segmentIndex];
  const end = controlPoints[segmentIndex + 1];
  if (start === undefined || end === undefined) {
    return null;
  }
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 18 || (dx !== 0 && dy !== 0)) {
    return null;
  }
  const unitX = dx / length;
  const unitY = dy / length;
  const halfSpan = Math.min(24, Math.max(6, length / 4));
  const projected = (position.x - start.x) * unitX + (position.y - start.y) * unitY;
  const center = Math.max(halfSpan + 2, Math.min(length - halfSpan - 2, projected));
  const first = {
    x: Math.round(start.x + unitX * (center - halfSpan)),
    y: Math.round(start.y + unitY * (center - halfSpan)),
  };
  const second = {
    x: Math.round(start.x + unitX * (center + halfSpan)),
    y: Math.round(start.y + unitY * (center + halfSpan)),
  };
  const offset = 32;
  const offsetFirst = dx === 0
    ? { x: first.x + offset, y: first.y }
    : { x: first.x, y: first.y + offset };
  const offsetSecond = dx === 0
    ? { x: second.x + offset, y: second.y }
    : { x: second.x, y: second.y + offset };
  const next = controlPoints.map((point) => ({ ...point }));
  next.splice(segmentIndex + 1, 0, first, offsetFirst, offsetSecond, second);
  const rails = routeRailsFromPoints(next, targetSide, preserveSections);
  return rails.length <= maximumRails ? rails : null;
}

export function removeStateTransitionRouteSection(
  controlPoints: StateTransitionRoutePoint[],
  segmentIndex: number,
  targetSide: StateGraphEntrySide,
  maximumRails = 8,
  preserveSections = false,
): EditorRouteRail[] | null {
  if (segmentIndex <= 0 || segmentIndex >= controlPoints.length - 2) {
    return null;
  }
  const before = controlPoints[segmentIndex - 1];
  const after = controlPoints[segmentIndex + 2];
  if (before === undefined || after === undefined) {
    return null;
  }
  const bridge = before.x === after.x || before.y === after.y
    ? []
    : [{ x: after.x, y: before.y }];
  const next = [
    ...controlPoints.slice(0, segmentIndex),
    ...bridge,
    ...controlPoints.slice(segmentIndex + 2),
  ];
  const rails = routeRailsFromPoints(next, targetSide, preserveSections);
  return rails.length <= maximumRails ? rails : null;
}

