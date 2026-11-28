// Krivulja temperature tkiva "led ili Cool Down". Ilustracija, nije mjerenje.
// Podaci (23.11.2026.): Milan prema liječniku i proizvođač (cool-down.ch, „um 7-10 °C”):
// Cool Down snižava temperaturu tkiva s 37 °C za 7 do 10 °C (na oko 30 °C), drži je oko 2 sata,
// a zatim se temperatura još oko 1 sat postupno vraća na tjelesnu.
// Led: graf distributera (Vemax Pharma) pokazuje nagli pad na oko 10 °C; led se skida nakon
// najviše 20 minuta (NHS, Cleveland Clinic; izvori ispod tabele na /kako-djeluje).
// Iste krivulje crtaju se na dva platna: široko za desktop i uže za mobitel.

type Geo = { W: number; H: number; X0: number; X3: number; Ytop: number; Y0: number; axisY: number };

const DESK: Geo = { W: 1200, H: 344, X0: 64, X3: 1176, Ytop: 24, Y0: 304, axisY: 338 };
const MOB: Geo = { W: 360, H: 252, X0: 44, X3: 346, Ytop: 12, Y0: 214, axisY: 240 };
const TOP = 40; // °C na vrhu skale

function paths(g: Geo) {
  const x = (h: number) => g.X0 + (h / 3) * (g.X3 - g.X0);
  const y = (c: number) => g.Y0 - (c / TOP) * (g.Y0 - g.Ytop);
  // Cool Down: 37 °C, pad do oko 29 °C za 10 do 15 minuta, ravno do 2 sata, povratak na 37 °C do 3 sata.
  const cd = [
    `M ${x(0)} ${y(37)}`,
    `C ${x(0.08)} ${y(36.5)}, ${x(0.12)} ${y(29.6)}, ${x(0.22)} ${y(29)}`,
    `C ${x(0.8)} ${y(28.7)}, ${x(1.5)} ${y(28.7)}, ${x(2)} ${y(29)}`,
    `C ${x(2.4)} ${y(29.4)}, ${x(2.7)} ${y(35.5)}, ${x(2.98)} ${y(36.8)}`,
  ].join(" ");
  // Led: nagli pad na oko 10 °C, skida se nakon 20 minuta, koža se zatim zagrijava.
  const ice = [
    `M ${x(0)} ${y(37)}`,
    `C ${x(0.03)} ${y(35)}, ${x(0.06)} ${y(11)}, ${x(0.12)} ${y(10.2)}`,
    `C ${x(0.2)} ${y(9.8)}, ${x(0.28)} ${y(10.2)}, ${x(0.33)} ${y(11)}`,
    `C ${x(0.45)} ${y(14)}, ${x(0.6)} ${y(32)}, ${x(0.9)} ${y(36.5)}`,
    `L ${x(1.1)} ${y(37)}`,
  ].join(" ");
  return { x, y, cd, ice };
}

const TICKS = [37, 30, 20, 10, 0];
const HOURS_DESK = [
  { h: 0, l: "0" },
  { h: 0.5, l: "30 min" },
  { h: 1, l: "1 sat" },
  { h: 2, l: "2 sata" },
  { h: 3, l: "3 sata" },
];
// Na uskom platnu oznaka "30 min" bi se preklopila s "0", pa se ne ispisuje.
const HOURS_MOB = HOURS_DESK.filter((h) => h.h !== 0.5);

function Plot({ g, mobile, compact }: { g: Geo; mobile: boolean; compact: boolean }) {
  const { x, y, cd, ice } = paths(g);
  const hours = mobile ? HOURS_MOB : HOURS_DESK;
  const id = mobile ? "curve-m" : "curve-d";
  return (
    <svg
      className={mobile ? "curve__svg curve__svg--mob" : "curve__svg curve__svg--desk"}
      viewBox={`0 0 ${g.W} ${g.H}`}
      role="img"
      aria-labelledby={`${id}-title ${id}-desc`}
      preserveAspectRatio="xMidYMid meet"
    >
      <title id={`${id}-title`}>Led ili Cool Down: temperatura tkiva kroz vrijeme</title>
      <desc id={`${id}-desc`}>
        Tjelesna temperatura je 37 °C. Led je naglo spušta na oko 10 °C i skida se nakon 20 minuta. Cool Down je
        snižava za 7 do 10 °C, na oko 30 °C, drži je oko 2 sata, a zatim se temperatura još oko sat vremena polako
        vraća na tjelesnu.
      </desc>
      {TICKS.map((t) => (
        <g key={t}>
          <line className="curve__grid" x1={g.X0} x2={g.X3 + 8} y1={y(t)} y2={y(t)} />
          <text className="curve__axis" x={0} y={y(t) + 4}>
            {t} °C
          </text>
        </g>
      ))}
      {hours.map((h) => (
        <text
          key={h.l}
          className="curve__axis"
          x={x(h.h)}
          y={g.axisY}
          textAnchor={h.h === 0 ? "start" : h.h === 3 ? "end" : "middle"}
        >
          {h.l}
        </text>
      ))}
      <rect className="curve__band" x={x(0.22)} y={y(30)} width={x(2) - x(0.22)} height={y(27) - y(30)} />
      <path className="curve__ice" d={ice} />
      <path className="curve__cd" d={cd} pathLength={1} />
      {!compact && !mobile && (
        <>
          <text className="curve__label curve__label--ice" x={x(0.52)} y={y(12)}>
            Led: naglo na oko 10 °C, skida se nakon 20 minuta
          </text>
          <text className="curve__label curve__label--cd" x={x(2.9)} y={y(29) + 44} textAnchor="end">
            Cool Down: oko 30 °C kroz 2 sata, zatim polako natrag na 37 °C
          </text>
        </>
      )}
    </svg>
  );
}

export function TempCurve({ animate = true, compact = false }: { animate?: boolean; compact?: boolean }) {
  return (
    <figure className={`curve${animate ? " curve--animate" : ""}`}>
      <Plot g={DESK} mobile={false} compact={compact} />
      <Plot g={MOB} mobile compact={compact} />
      <ul className="curve__legend" aria-hidden="true">
        <li>
          <i className="curve__key curve__key--cd" />
          <span>
            Cool Down: <span className="nowrap">7 do 10 °C</span> niže, na oko 30 °C,{" "}
            <span className="nowrap">2 do 3 sata</span>
          </span>
        </li>
        <li>
          <i className="curve__key curve__key--ice" />
          Led: naglo na oko 10 °C, najviše 20 minuta
        </li>
      </ul>
      <figcaption className="note">
        Temperatura tkiva, polazište 37 °C. Ilustracija, nije mjerenje.
      </figcaption>
    </figure>
  );
}
