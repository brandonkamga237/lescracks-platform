/** Where each tree stands (share of the width), how tall it is, and whether it is near. */
const FAR = [[2, 90], [9, 130], [15, 100], [22, 150], [29, 110], [36, 84], [63, 96], [70, 140], [77, 104], [84, 152], [91, 112], [98, 134]];
const NEAR = [[-3, 330], [8, 250], [93, 270], [104, 350]];
const STARS = [[6, 12], [14, 30], [21, 8], [28, 22], [37, 12], [44, 5], [57, 9], [66, 20], [73, 7], [81, 26], [88, 11], [95, 32], [11, 46], [90, 48], [33, 40], [69, 41]];

function Pine({ snowy }: { snowy?: boolean }) {
  return (
    <svg viewBox="0 0 100 200" className="h-full w-full">
      <path d="M50 0 L66 42 L58 42 L76 84 L66 84 L88 134 L76 134 L98 184 H56 V200 H44 V184 H2 L24 134 H12 L34 84 H24 L42 42 H34 Z" fill="currentColor" />
      {snowy && (
        <g className="fill-yule-frost" opacity="0.5">
          <path d="M50 0 L58 21 Q50 27 42 21 Z" />
          <path d="M24 84 L30 70 Q34 84 44 76 Q42 86 34 84 Z" />
          <path d="M88 134 L80 116 Q74 132 62 124 Q66 136 76 134 Z" />
          <path d="M2 184 L10 166 Q18 182 32 174 Q28 186 18 184 Z" />
        </g>
      )}
    </svg>
  );
}

/** The night around the door: sky, stars, forest and snow. Decorative, hence never read aloud. */
export default function NightBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-gradient-to-b from-yule-night via-yule-dusk to-yule-haze">
      {STARS.map(([x, y], index) => (
        <span key={x} className="absolute rounded-full bg-yule-snow" style={{ left: `${x}%`, top: `${y}%`, width: index % 3 ? 2 : 3, height: index % 3 ? 2 : 3, opacity: index % 2 ? 0.75 : 0.4 }} />
      ))}
      <div className="absolute inset-x-0 bottom-[18%] text-yule-dusk">
        {FAR.map(([x, height]) => <span key={x} className="absolute bottom-0 -translate-x-1/2" style={{ left: `${x}%`, height, width: height / 2 }}><Pine /></span>)}
      </div>
      <svg viewBox="0 0 1440 300" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[24%] w-full">
        <defs>
          <linearGradient id="surprise-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="[stop-color:theme(colors.yule.frost)]" />
            <stop offset="0.35" className="[stop-color:theme(colors.yule.haze)]" />
            <stop offset="1" className="[stop-color:theme(colors.yule.dusk)]" />
          </linearGradient>
        </defs>
        <path d="M0 92 C260 20 480 66 720 66 C960 66 1180 14 1440 84 V300 H0 Z" fill="url(#surprise-snow)" />
      </svg>
      <div className="absolute inset-x-0 bottom-[7%] text-yule-night">
        {NEAR.map(([x, height]) => <span key={x} className="absolute bottom-0 -translate-x-1/2 max-sm:scale-75" style={{ left: `${x}%`, height, width: height / 2, transformOrigin: '50% 100%' }}><Pine snowy /></span>)}
      </div>
    </div>
  );
}
