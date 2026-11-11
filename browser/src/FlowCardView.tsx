import type { ReactNode } from "react";
import { CanvasSurface } from "./CanvasSurface";

export function FlowCardView({
  label,
  expression,
  hasCheck,
  detailed,
  selected,
  editCheck,
  children,
}: {
  label: string;
  expression: string;
  hasCheck: boolean;
  detailed: boolean;
  selected?: boolean;
  editCheck: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={`flow-card ${selected ? "selected" : ""} ${detailed ? "detailed" : ""}`}
    >
      <CanvasSurface />
      <header>
        <strong title={label}>{label}</strong>
      </header>
      {detailed ? (
        <>
          <svg
            className="flow-structure"
            viewBox="0 0 300 144"
            role="img"
            aria-label={
              hasCheck
                ? "Entry to condition. Match exits right; rejection ends below."
                : "Entry to condition placeholder, then output."
            }
          >
            <path className="flow-entry-path" d="M0 72 H30" />
            <path className="flow-entry-arrow" d="M23 68 L31 72 L23 76 Z" />
            <path className="flow-pass-path" d="M268 72 H294" />
            <path className="flow-pass-arrow" d="M288 68 L296 72 L288 76 Z" />
            {hasCheck && (
              <g className="flow-reject">
                <title>Condition not met</title>
                <path d="M150 96 V118" />
                <path
                  className="flow-reject-arrow"
                  d="M146 111 L150 119 L154 111 Z"
                />
                <path className="flow-stop" d="M142 128 H158" />
              </g>
            )}
          </svg>
          <button
            className="flow-check nodrag nopan"
            onClick={(e) => {
              e.stopPropagation();
              editCheck();
            }}
            title={hasCheck ? expression : "Add condition"}
          >
            <CanvasSurface radius={12} />
            <span>{hasCheck ? expression : "Add condition"}</span>
          </button>
        </>
      ) : (
        <>
          <svg className="flow-structure" viewBox="0 0 220 64" role="img"
            aria-label={hasCheck ? "Condition check" : "Flowchart input to output"}>
            <path className="flow-entry-path" d={hasCheck ? "M0 32 H14" : "M0 32 H214"} />
            <path className="flow-entry-arrow" d={hasCheck ? "M9 29 L15 32 L9 35 Z" : "M208 29 L215 32 L208 35 Z"} />
            {hasCheck && <>
              <path className="flow-pass-path" d="M204 32 H215" />
              <path className="flow-pass-arrow" d="M210 29 L217 32 L210 35 Z" />
            </>}
          </svg>
          {hasCheck && <div className="flow-summary" title={expression}>
            <CanvasSurface radius={8} /><span>{expression}</span>
          </div>}
        </>
      )}
      {children}
    </div>
  );
}
