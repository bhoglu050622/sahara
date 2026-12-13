"use client";

import { cn } from "@/lib/utils";

function chairPaths() {
  return (
    <>
      <path d="M62 114 C60.5 104 59 93 57.5 84.5 C57 81.5 58.4 80 61 80.3 C63.4 80.6 64.6 82 65 85 C66.4 94 67.6 104 68.6 114" />
      <path d="M58 114.5 H105 C107 114.5 108 115.8 107.4 117.6" />
      <path d="M60.5 97 C72 95 88 95 99 97.6 C103 98.6 104.2 101.5 103.6 105 L102.8 114" />
      <path d="M104 117 L113 152.5" />
      <path d="M62 117 L51 152.5" />
      <path d="M20 153 H152" opacity="0.45" strokeWidth="1.4" />
    </>
  );
}

function figureA_STS(bg: string) {
  return (
    <>
      <path d="M96 74 L84 106" strokeWidth="21" />
      <path d="M97 76 L107 92 L117 104 M85 108 L117 106 M118 108 L115 145 M115 147 L127 147.5" strokeWidth="12.5" />
      <path d="M96 74 L84 106" stroke={bg} strokeWidth="17" />
      <path d="M97 76 L107 92 L117 104 M85 108 L117 106 M118 108 L115 145 M115 147 L127 147.5" stroke={bg} strokeWidth="8.5" />
      <circle cx="101" cy="58" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureB_STS(bg: string) {
  return (
    <>
      <path d="M121 38 L119 80" strokeWidth="21" />
      <path d="M121 40 L124 61 L126 80 M119 82 L120 115 M120 115 L120 145 M120 147 L132 147.5" strokeWidth="12.5" />
      <path d="M121 38 L119 80" stroke={bg} strokeWidth="17" />
      <path d="M121 40 L124 61 L126 80 M119 82 L120 115 M120 115 L120 145 M120 147 L132 147.5" stroke={bg} strokeWidth="8.5" />
      <circle cx="122" cy="22" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureA_LEG(bg: string) {
  return (
    <>
      <path d="M79 66 L78 104" strokeWidth="21" />
      <path d="M80 68 L86 88 L99 101 M79 107 L112 106 M113 107 L113 145 M113 147 L125 147.5" strokeWidth="12.5" />
      <path d="M79 66 L78 104" stroke={bg} strokeWidth="17" />
      <path d="M80 68 L86 88 L99 101 M79 107 L112 106 M113 107 L113 145 M113 147 L125 147.5" stroke={bg} strokeWidth="8.5" />
      <circle cx="80" cy="50" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureB_LEG(bg: string) {
  return (
    <>
      <path d="M79 66 L78 104" strokeWidth="21" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L112 106 M113 107 L113 145 M113 147 L125 147.5 M80 105 L112 104 M113 104 L145 101 M146 101 L148.5 90"
        strokeWidth="12.5"
      />
      <path d="M79 66 L78 104" stroke={bg} strokeWidth="17" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L112 106 M113 107 L113 145 M113 147 L125 147.5 M80 105 L112 104 M113 104 L145 101 M146 101 L148.5 90"
        stroke={bg}
        strokeWidth="8.5"
      />
      <circle cx="80" cy="50" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureA_ANK(bg: string) {
  return (
    <>
      <path d="M79 66 L78 104" strokeWidth="21" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L110 106 M110 107 L110 145 M110 147 L122 147.5 M80 105 L113 104 M114 105 L126 135 M127 137 L139 134"
        strokeWidth="12.5"
      />
      <path d="M79 66 L78 104" stroke={bg} strokeWidth="17" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L110 106 M110 107 L110 145 M110 147 L122 147.5 M80 105 L113 104 M114 105 L126 135 M127 137 L139 134"
        stroke={bg}
        strokeWidth="8.5"
      />
      <circle cx="80" cy="50" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureB_ANK(bg: string) {
  return (
    <>
      <path d="M79 66 L78 104" strokeWidth="21" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L110 106 M110 107 L110 145 M110 147 L122 147.5 M80 105 L113 104 M114 105 L126 135 M127 136 L132 124.5"
        strokeWidth="12.5"
      />
      <path d="M79 66 L78 104" stroke={bg} strokeWidth="17" />
      <path
        d="M80 68 L86 88 L99 101 M79 107 L110 106 M110 107 L110 145 M110 147 L122 147.5 M80 105 L113 104 M114 105 L126 135 M127 136 L132 124.5"
        stroke={bg}
        strokeWidth="8.5"
      />
      <circle cx="80" cy="50" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureA_BAL(bg: string) {
  return (
    <>
      <path d="M35 38 L33 80" strokeWidth="21" />
      <path d="M37 41 L47 58 L59 79 M33 82 L34 115 M34 115 L34 145 M34 147 L46 147.5" strokeWidth="12.5" />
      <path d="M35 38 L33 80" stroke={bg} strokeWidth="17" />
      <path d="M37 41 L47 58 L59 79 M33 82 L34 115 M34 115 L34 145 M34 147 L46 147.5" stroke={bg} strokeWidth="8.5" />
      <circle cx="36" cy="22" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

function figureB_BAL(bg: string) {
  return (
    <>
      <path d="M35 38 L33 80" strokeWidth="21" />
      <path
        d="M37 41 L47 58 L59 79 M33 82 L34 115 M34 115 L34 145 M34 147 L46 147.5 M32 83 L28 112 M28 112 L19 131 M19 133 L28 136"
        strokeWidth="12.5"
      />
      <path d="M35 38 L33 80" stroke={bg} strokeWidth="17" />
      <path
        d="M37 41 L47 58 L59 79 M33 82 L34 115 M34 115 L34 145 M34 147 L46 147.5 M32 83 L28 112 M28 112 L19 131 M19 133 L28 136"
        stroke={bg}
        strokeWidth="8.5"
      />
      <circle cx="36" cy="22" r="9" strokeWidth="2" fill={bg} />
    </>
  );
}

const ARCS: Record<string, React.ReactNode> = {
  sit_to_stand: <path d="M90 98 C95 84 104 77 114.5 75.5" strokeDasharray="0.1 5" strokeWidth="1.8" />,
  leg_raise: <path d="M121 141 A 36 36 0 0 0 147 114" strokeDasharray="0.1 5" strokeWidth="1.8" />,
  ankle_circles: <circle cx="134" cy="132" r="14" strokeDasharray="0.1 5" strokeWidth="1.8" />,
  chair_balance: <path d="M11 149 C10 143 11 139 13.5 135" strokeDasharray="0.1 5" strokeWidth="1.8" />,
};

function PlateSvg({
  exerciseId,
  pose,
  animate,
  plateBg,
  className,
}: {
  exerciseId: string;
  pose: "a" | "b" | "loop" | "guide";
  animate: boolean;
  plateBg: string;
  className?: string;
}) {
  const figures: Record<string, { a: (bg: string) => React.ReactNode; b: (bg: string) => React.ReactNode }> = {
    sit_to_stand: { a: figureA_STS, b: figureB_STS },
    leg_raise: { a: figureA_LEG, b: figureB_LEG },
    ankle_circles: { a: figureA_ANK, b: figureB_ANK },
    chair_balance: { a: figureA_BAL, b: figureB_BAL },
  };
  const fig = figures[exerciseId] ?? figures.sit_to_stand;
  const showA = pose === "a" || pose === "loop" || pose === "guide";
  const showB = pose === "b" || pose === "loop" || pose === "guide";

  return (
    <svg viewBox="0 0 160 160" className={cn("exercise-plate-svg", className)} aria-hidden style={{ ["--plate-bg" as string]: plateBg }}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      >
        {chairPaths()}
      </g>
      {showA && (
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
          className={cn(animate && pose === "loop" && "plate-pose-a")}
        >
          {fig.a(plateBg)}
        </g>
      )}
      {showB && (
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="currentColor"
          className={cn(animate && pose === "loop" && "plate-pose-b", pose === "guide" && "opacity-30")}
        >
          {fig.b(plateBg)}
        </g>
      )}
      {pose !== "b" && ARCS[exerciseId] && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="text-pen [.surface-call_&]:text-dhoop-300" stroke="currentColor">
          {ARCS[exerciseId]}
        </g>
      )}
    </svg>
  );
}

export function ExercisePlate({
  id,
  pose = "a",
  tone = "dark",
  animate = false,
  className,
}: {
  id: string;
  pose?: "a" | "b" | "loop" | "guide";
  tone?: "light" | "dark";
  animate?: boolean;
  className?: string;
}) {
  const resolvedId = ["sit_to_stand", "leg_raise", "ankle_circles", "chair_balance"].includes(id) ? id : "sit_to_stand";
  const plateBg = tone === "dark" ? "#231E18" : "#F6F0E6";
  const loop = pose === "loop" || animate;
  return (
    <div className={cn("w-24 shrink-0", loop && "plate-anim", className)} aria-hidden>
      <PlateSvg
        exerciseId={resolvedId}
        pose={pose}
        animate={loop}
        plateBg={plateBg}
        className={cn("h-24 w-24", tone === "dark" ? "text-neem-300" : "text-ink")}
      />
    </div>
  );
}

/** Map Sahara's english exercise label to plate id. */
export function exercisePlateId(english: string): string {
  const map: Record<string, string> = {
    "Chair sit-to-stand": "sit_to_stand",
    "Seated leg raises": "leg_raise",
    "Ankle circles": "ankle_circles",
    "Standing balance holding a chair": "chair_balance",
  };
  return map[english] ?? "sit_to_stand";
}