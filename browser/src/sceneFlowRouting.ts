// Adapted from desktop src/sceneFlowRouting.ts; shared browser geometry only.
import {
  buildOrthogonalTransitionRoute,
  buildStateTransitionRoute,
  type StateGraphEntrySide,
  type StateGraphExitSide,
  type StateTransitionRoute,
} from "./desktopTransitionRouting";
import type { Point as EditorNodePosition } from "./model";
import type { EditorRouteRail } from "./desktopTransitionRouting";

export type SceneFlowRouteRequest = {
  id: string;
  sourceNode: string;
  targetNode: string;
  source: EditorNodePosition;
  target: EditorNodePosition;
  sourceSide: StateGraphExitSide;
  targetSide: StateGraphEntrySide;
  rails?: EditorRouteRail[];
};

export type SceneFlowObstacle = EditorNodePosition & {
  id: string;
  width: number;
  height: number;
};

export type SceneFlowCrossing = EditorNodePosition & {
  orientation: "horizontal" | "vertical";
};

export type PlannedSceneFlowRoute = {
  route: StateTransitionRoute;
  crossings: SceneFlowCrossing[];
};

type Segment = {
  routeId: string;
  orientation: "horizontal" | "vertical";
  fixed: number;
  min: number;
  max: number;
};

function segmentsForRoute(routeId: string, route: StateTransitionRoute): Segment[] {
  const segments: Segment[] = [];
  for (let index = 1; index < route.points.length; index += 1) {
    const start = route.points[index - 1];
    const end = route.points[index];
    if (start.y === end.y && start.x !== end.x) {
      segments.push({
        routeId,
        orientation: "horizontal",
        fixed: start.y,
        min: Math.min(start.x, end.x),
        max: Math.max(start.x, end.x),
      });
    } else if (start.x === end.x && start.y !== end.y) {
      segments.push({
        routeId,
        orientation: "vertical",
        fixed: start.x,
        min: Math.min(start.y, end.y),
        max: Math.max(start.y, end.y),
      });
    }
  }
  return segments;
}

function intervalOverlap(leftMin: number, leftMax: number, rightMin: number, rightMax: number): number {
  return Math.max(0, Math.min(leftMax, rightMax) - Math.max(leftMin, rightMin));
}

function segmentsCross(left: Segment, right: Segment, margin = 0): EditorNodePosition | null {
  if (left.orientation === right.orientation) {
    return null;
  }
  const horizontal = left.orientation === "horizontal" ? left : right;
  const vertical = left.orientation === "vertical" ? left : right;
  if (
    vertical.fixed <= horizontal.min + margin
    || vertical.fixed >= horizontal.max - margin
    || horizontal.fixed <= vertical.min + margin
    || horizontal.fixed >= vertical.max - margin
  ) {
    return null;
  }
  return { x: vertical.fixed, y: horizontal.fixed };
}

function routeShapeScore(route: StateTransitionRoute): number {
  const length = route.points.slice(1).reduce((total, point, index) => {
    const previous = route.points[index];
    return total + Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y);
  }, 0);
  const direct = Math.abs(route.points.at(-1)!.x - route.points[0].x)
    + Math.abs(route.points.at(-1)!.y - route.points[0].y);
  return Math.max(0, route.points.length - 2) * 12 + length * 0.015 + (length - direct) * 0.18;
}

function uniqueRounded(values: number[]): number[] {
  return [...new Set(values.map(Math.round))];
}

function boundedLaneValues(values: number[], minimum: number, maximum: number): number[] {
  return uniqueRounded(values.map((value) => Math.max(minimum, Math.min(maximum, value))));
}

function obstacleScore(
  segments: Segment[],
  obstacles: SceneFlowObstacle[],
  sourceNode: string,
  targetNode: string,
): number {
  let score = 0;
  obstacles.forEach((obstacle) => {
    const left = obstacle.x - 18;
    const right = obstacle.x + obstacle.width + 18;
    const top = obstacle.y - 18;
    const bottom = obstacle.y + obstacle.height + 18;
    segments.forEach((segment,index) => {
      if(obstacle.id===sourceNode&&index===0||obstacle.id===targetNode&&index===segments.length-1){
        // Endpoint clearance may overlap its own frame, but never its contents.
        const horizontal=segment.orientation==='horizontal';
        const bodyOverlap=intervalOverlap(segment.min,segment.max,horizontal?obstacle.x+2:obstacle.y+2,horizontal?obstacle.x+obstacle.width-2:obstacle.y+obstacle.height-2);
        const bodyCross=bodyOverlap>0&&(horizontal?segment.fixed>obstacle.y+2&&segment.fixed<obstacle.y+obstacle.height-2:segment.fixed>obstacle.x+2&&segment.fixed<obstacle.x+obstacle.width-2);
        if(!bodyCross)return;
      }
      const overlap = segment.orientation === "horizontal"
        ? intervalOverlap(segment.min, segment.max, left, right)
        : intervalOverlap(segment.min, segment.max, top, bottom);
      const crosses = segment.orientation === "horizontal"
        ? segment.fixed >= top && segment.fixed <= bottom && overlap > 0
        : segment.fixed >= left && segment.fixed <= right && overlap > 0;
      if (crosses) {
        score += 25000 + overlap * 30;
      }
    });
  });
  return score;
}

function placedRouteScore(candidate: Segment[], placed: Segment[]): number {
  let score = 0;
  candidate.forEach((segment) => {
    placed.forEach((other) => {
      if (segment.orientation === other.orientation) {
        const overlap = intervalOverlap(segment.min, segment.max, other.min, other.max);
        const separation = Math.abs(segment.fixed - other.fixed);
        if (overlap > 0 && separation < 20) {
          score += overlap * (20 - separation) * 1.5;
        }
      } else if (segmentsCross(segment, other, 10) !== null) {
        score += 90;
      }
    });
  });
  return score;
}

function automaticCandidates(
  request: SceneFlowRouteRequest,
  obstacles: SceneFlowObstacle[],
): StateTransitionRoute[] {
  const { source, target } = request;
  const direction={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}};
  const from=direction[request.sourceSide],to=direction[request.targetSide];
  const a={x:source.x+from.x*48,y:source.y+from.y*48},b={x:target.x+to.x*48,y:target.y+to.y*48};
  const candidates:StateTransitionRoute[]=[buildStateTransitionRoute({sourceX:source.x,sourceY:source.y,targetX:target.x,targetY:target.y,sourceSide:request.sourceSide,targetSide:request.targetSide})];
  // Simplifying an automatic candidate can erase an outward lead. Never choose
  // that shorter route if it makes a socket face backwards into its own node.
  const validCandidates=()=>candidates.filter(candidate=>{
    const ps=candidate.controlPoints,first=ps[1],last=ps.at(-2);if(!first||!last)return false;
    const forward=(p:EditorNodePosition,start:EditorNodePosition,v:EditorNodePosition)=>{const dx=p.x-start.x,dy=p.y-start.y;return dx*v.x+dy*v.y>.01&&Math.abs(dx*v.y-dy*v.x)<.01;};
    return forward(first,source,from)&&forward(last,target,to);
  });
  const add=(points:EditorNodePosition[])=>candidates.push(buildOrthogonalTransitionRoute([source,a,...points,b,target],request.targetSide));
  add([{x:a.x,y:b.y}]);add([{x:b.x,y:a.y}]);
  for(const x of uniqueRounded([a.x,b.x,...obstacles.flatMap(o=>[o.x-42,o.x+o.width+42])]))add([{x,y:a.y},{x,y:b.y}]);
  for(const y of uniqueRounded([a.y,b.y,...obstacles.flatMap(o=>[o.y-42,o.y+o.height+42])]))add([{x:a.x,y},{x:b.x,y}]);
  if (request.sourceSide !== "right" || request.targetSide !== "left") {
    return validCandidates();
  }

  const forwardGap = target.x - source.x;
  const spanLeft = Math.min(source.x, target.x);
  const spanRight = Math.max(source.x, target.x);
  const spanTop = Math.min(source.y, target.y);
  const spanBottom = Math.max(source.y, target.y);
  const routeObstacles = obstacles.filter((obstacle) => (
    obstacle.x + obstacle.width >= spanLeft - 96
    && obstacle.x <= spanRight + 96
    && obstacle.y + obstacle.height >= spanTop - 220
    && obstacle.y <= spanBottom + 220
  ));
  if (forwardGap >= 64) {
    const minimumLane = source.x + 24;
    const maximumLane = target.x - 24;
    const laneValues = [
      source.x + forwardGap * 0.25,
      source.x + forwardGap * 0.5,
      source.x + forwardGap * 0.75,
      source.x + 52,
      target.x - 52,
      ...routeObstacles.flatMap((obstacle) => [
        obstacle.x - 38,
        obstacle.x + obstacle.width + 38,
        obstacle.x + obstacle.width / 2,
      ]),
    ];
    boundedLaneValues(laneValues, minimumLane, maximumLane).forEach((laneX) => {
      candidates.push(buildOrthogonalTransitionRoute([
        source,
        { x: laneX, y: source.y },
        { x: laneX, y: target.y },
        target,
      ], request.targetSide));
    });
  }

  const allTop = Math.min(source.y, target.y, ...obstacles.map((obstacle) => obstacle.y));
  const allBottom = Math.max(source.y, target.y, ...obstacles.map((obstacle) => obstacle.y + obstacle.height));
  const verticalBands = routeObstacles
    .map((obstacle) => ({ min: obstacle.y - 28, max: obstacle.y + obstacle.height + 28 }))
    .sort((left, right) => left.min - right.min);
  const gapBridgeValues: number[] = [];
  for (let index = 1; index < verticalBands.length; index += 1) {
    const previous = verticalBands[index - 1];
    const next = verticalBands[index];
    const gap = next.min - previous.max;
    if (gap >= 36) {
      gapBridgeValues.push(previous.max + gap / 2);
    }
  }
  const bridgeValues = [
    allTop - 54,
    allBottom + 54,
    Math.min(source.y, target.y) - 54,
    Math.max(source.y, target.y) + 54,
    source.y + (target.y - source.y) / 2,
    source.y - 72,
    source.y + 72,
    target.y - 72,
    target.y + 72,
    ...routeObstacles.flatMap((obstacle) => [
      obstacle.y - 42,
      obstacle.y + obstacle.height + 42,
    ]),
    ...gapBridgeValues,
  ];
  uniqueRounded(bridgeValues).forEach((bridgeY) => {
    candidates.push(buildOrthogonalTransitionRoute([
      source,
      { x: source.x + 48, y: source.y },
      { x: source.x + 48, y: bridgeY },
      { x: target.x - 48, y: bridgeY },
      { x: target.x - 48, y: target.y },
      target,
    ], request.targetSide));
  });

  return validCandidates();
}

export function planSceneFlowRoutes(
  requests: SceneFlowRouteRequest[],
  obstacles: SceneFlowObstacle[],
): Record<string, PlannedSceneFlowRoute> {
  const plans: Record<string, PlannedSceneFlowRoute> = {};
  const renderOrder = new Map(requests.map((request, index) => [request.id, index]));
  const placedSegments: Segment[] = [];
  const sorted = [...requests].sort((left, right) => {
    const manualDifference = Number((right.rails?.length ?? 0) > 0) - Number((left.rails?.length ?? 0) > 0);
    if (manualDifference !== 0) {
      return manualDifference;
    }
    const leftDistance = Math.abs(left.target.x - left.source.x) + Math.abs(left.target.y - left.source.y);
    const rightDistance = Math.abs(right.target.x - right.source.x) + Math.abs(right.target.y - right.source.y);
    return rightDistance - leftDistance || left.id.localeCompare(right.id);
  });

  sorted.forEach((request) => {
    const candidates = (request.rails?.length ?? 0) > 0
      ? [buildStateTransitionRoute({
          sourceX: request.source.x,
          sourceY: request.source.y,
          targetX: request.target.x,
          targetY: request.target.y,
          sourceSide: request.sourceSide,
          targetSide: request.targetSide,
          rails: request.rails,
        })]
      : automaticCandidates(request, obstacles);
    let best = candidates[0];
    let bestScore = Number.POSITIVE_INFINITY;
    candidates.forEach((candidate, index) => {
      const segments = segmentsForRoute(request.id, candidate);
      const score = obstacleScore(segments, obstacles, request.sourceNode, request.targetNode)
        + placedRouteScore(segments, placedSegments)
        + routeShapeScore(candidate)
        + index * 0.001;
      if (score < bestScore) {
        best = candidate;
        bestScore = score;
      }
    });
    if (best === undefined) {
      return;
    }
    plans[request.id] = { route: best, crossings: [] };
    placedSegments.push(...segmentsForRoute(request.id, best));
  });

  const plannedRequests = sorted.filter((request) => plans[request.id] !== undefined);
  for (let leftIndex = 0; leftIndex < plannedRequests.length; leftIndex += 1) {
    const leftRequest = plannedRequests[leftIndex];
    const leftSegments = segmentsForRoute(leftRequest.id, plans[leftRequest.id].route);
    for (let rightIndex = leftIndex + 1; rightIndex < plannedRequests.length; rightIndex += 1) {
      const rightRequest = plannedRequests[rightIndex];
      if (
        leftRequest.sourceNode === rightRequest.sourceNode
        || leftRequest.targetNode === rightRequest.targetNode
      ) {
        continue;
      }
      const rightSegments = segmentsForRoute(rightRequest.id, plans[rightRequest.id].route);
      leftSegments.forEach((leftSegment) => {
        rightSegments.forEach((rightSegment) => {
          const crossing = segmentsCross(leftSegment, rightSegment, 14);
          if (crossing === null) {
            return;
          }
          const bridgedSegment = (renderOrder.get(leftSegment.routeId) ?? 0) > (renderOrder.get(rightSegment.routeId) ?? 0)
            ? leftSegment
            : rightSegment;
          const targetPlan = plans[bridgedSegment.routeId];
          const key = `${Math.round(crossing.x)}:${Math.round(crossing.y)}`;
          if (!targetPlan.crossings.some((item) => `${Math.round(item.x)}:${Math.round(item.y)}` === key)) {
            targetPlan.crossings.push({ ...crossing, orientation: bridgedSegment.orientation });
          }
        });
      });
    }
  }
  return plans;
}
