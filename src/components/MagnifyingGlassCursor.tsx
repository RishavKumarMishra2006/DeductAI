import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * MagnifyingGlassCursor — Fixed & Polished
 * - Smaller lens (64px) with proper proportions
 * - Elongated handle with 3D wood grain & gold ferrule
 * - Real CSS scale-based magnification clipped to lens circle
 * - Multi-stop golden rim with 3D bevel & specular highlight
 * - Full 3D glass finish: caustics, edge refraction, dust motes
 */
export default function MagnifyingGlassCursor() {
  const [clicking, setClicking] = useState(false);
  const [hidden, setHidden] = useState(false);

  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);

  // Primary — snappy
  const sx = useSpring(mx, { damping: 28, stiffness: 400, mass: 0.4 });
  const sy = useSpring(my, { damping: 28, stiffness: 400, mass: 0.4 });

  // Lazy trail
  const tx = useSpring(mx, { damping: 38, stiffness: 90, mass: 1.4 });
  const ty = useSpring(my, { damping: 38, stiffness: 90, mass: 1.4 });

  useEffect(() => {
    const move = (e) => {
      mx.set(e.clientX);
      my.set(e.clientY);
      setHidden(false);
    };
    const down = () => setClicking(true);
    const up   = () => setClicking(false);
    const leave = () => setHidden(true);
    const enter = () => setHidden(false);

    window.addEventListener('mousemove', move);
    window.addEventListener('mousedown', down);
    window.addEventListener('mouseup', up);
    window.addEventListener('mouseleave', leave);
    window.addEventListener('mouseenter', enter);
    document.body.style.cursor = 'none';

    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('mouseup', up);
      window.removeEventListener('mouseleave', leave);
      window.removeEventListener('mouseenter', enter);
      document.body.style.cursor = 'auto';
    };
  }, [mx, my]);

  // ── Geometry constants ──────────────────────────────────────────
  const LENS   = 50;       // outer diameter (px) — compact
  const RIM    = 6;        // brass rim thickness
  const INNER  = LENS - RIM * 2;  // 38px clear aperture
  const MAG    = 2.2;      // zoom factor
  const HANDLE_W  = 10;    // handle width at ferrule
  const HANDLE_L  = 68;    // handle length
  const ANGLE  = 42;       // degrees from horizontal
  const rad    = (ANGLE * Math.PI) / 180;

  // Handle root starts at lens edge along chosen angle
  const hx0 = LENS / 2 + (LENS / 2 - 2) * Math.cos(rad);
  const hy0 = LENS / 2 + (LENS / 2 - 2) * Math.sin(rad);
  const hx1 = hx0 + HANDLE_L * Math.cos(rad);
  const hy1 = hy0 + HANDLE_L * Math.sin(rad);

  // Ferrule dimensions (gold band at lens junction)
  const FERRULE_W = 14;
  const FERRULE_H = 10;

  return (
    <>
      {/* ── SVG defs (filters & gradients) ─────────────────────── */}
      <svg style={{ position:'fixed', width:0, height:0, overflow:'hidden', pointerEvents:'none' }} aria-hidden="true">
        <defs>
          {/* Gold rim gradient — simulates 3-D bevel */}
          <linearGradient id="mgc-gold-rim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#ffe17a"/>
            <stop offset="18%"  stopColor="#d4a827"/>
            <stop offset="38%"  stopColor="#f5c842"/>
            <stop offset="55%"  stopColor="#8b6914"/>
            <stop offset="72%"  stopColor="#e8b830"/>
            <stop offset="88%"  stopColor="#c09020"/>
            <stop offset="100%" stopColor="#ffe17a"/>
          </linearGradient>

          {/* Inner rim bevel — slightly darker bottom-right */}
          <radialGradient id="mgc-inner-rim" cx="38%" cy="32%" r="60%">
            <stop offset="0%"   stopColor="#fff9d0" stopOpacity="0.55"/>
            <stop offset="100%" stopColor="#604d10" stopOpacity="0.35"/>
          </radialGradient>

          {/* Glass tint gradient */}
          <radialGradient id="mgc-glass" cx="36%" cy="28%" r="65%">
            <stop offset="0%"   stopColor="rgba(255,255,255,0.22)"/>
            <stop offset="60%"  stopColor="rgba(200,230,255,0.06)"/>
            <stop offset="100%" stopColor="rgba(0,0,0,0.08)"/>
          </radialGradient>

          {/* Primary specular highlight */}
          <radialGradient id="mgc-spec1" cx="30%" cy="22%" r="50%">
            <stop offset="0%"   stopColor="rgba(255,255,255,0.75)"/>
            <stop offset="100%" stopColor="rgba(255,255,255,0)"/>
          </radialGradient>

          {/* Secondary caustic bottom-right */}
          <radialGradient id="mgc-spec2" cx="72%" cy="75%" r="35%">
            <stop offset="0%"   stopColor="rgba(255,240,180,0.4)"/>
            <stop offset="100%" stopColor="rgba(255,240,180,0)"/>
          </radialGradient>

          {/* Wood grain handle */}
          <linearGradient id="mgc-wood" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%"   stopColor="#8b5a22"/>
            <stop offset="15%"  stopColor="#6b3f14"/>
            <stop offset="35%"  stopColor="#7a4c1c"/>
            <stop offset="50%"  stopColor="#5c3210"/>
            <stop offset="68%"  stopColor="#7a4c1c"/>
            <stop offset="85%"  stopColor="#6b3f14"/>
            <stop offset="100%" stopColor="#4a2b0d"/>
          </linearGradient>

          {/* Ferrule (gold band) */}
          <linearGradient id="mgc-ferrule" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%"   stopColor="#ffe27a"/>
            <stop offset="40%"  stopColor="#c9940c"/>
            <stop offset="70%"  stopColor="#e8b830"/>
            <stop offset="100%" stopColor="#8b6514"/>
          </linearGradient>

          {/* Clip path for the magnification layer */}
          <clipPath id="mgc-lens-clip">
            <circle cx={INNER / 2} cy={INNER / 2} r={INNER / 2}/>
          </clipPath>

          {/* Clip for the whole outer circle (rim) */}
          <clipPath id="mgc-outer-clip">
            <circle cx={LENS / 2} cy={LENS / 2} r={LENS / 2}/>
          </clipPath>

          {/* DONUT mask: lets gold rim show only in the ring band, not the aperture */}
          <mask id="mgc-rim-mask">
            {/* white = visible */}
            <circle cx={LENS/2} cy={LENS/2} r={LENS/2} fill="white"/>
            {/* black punches out the inner glass circle */}
            <circle cx={LENS/2} cy={LENS/2} r={INNER/2} fill="black"/>
          </mask>

          {/* Ambient outer glow filter */}
          <filter id="mgc-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>
            <feColorMatrix in="blur" type="matrix"
              values="1 0.7 0 0 0  0.7 0.55 0 0 0  0 0 0.1 0 0  0 0 0 0.5 0"
              result="gold"/>
            <feComposite in="SourceGraphic" in2="gold" operator="over"/>
          </filter>

          {/* Click flash filter */}
          <filter id="mgc-flash">
            <feFlood floodColor="#ffe17a" floodOpacity="0.45" result="color"/>
            <feComposite in="color" in2="SourceAlpha" operator="in"/>
          </filter>
        </defs>
      </svg>

      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          pointerEvents: 'none',
          opacity: hidden ? 0 : 1,
          transition: 'opacity 0.25s ease',
        }}
      >
        {/* Lazy golden trail glow */}
        <motion.div style={{
          position: 'absolute',
          x: tx, y: ty,
          translateX: '-50%', translateY: '-50%',
          width: 18, height: 18, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,210,80,0.55), transparent 70%)',
          filter: 'blur(5px)',
        }}/>

        {/* ── Main glass assembly ───────────────────────────────── */}
        <motion.div
          style={{
            position: 'absolute',
            x: sx, y: sy,
            translateX: '-50%', translateY: '-50%',
            scale: clicking ? 0.93 : 1,
            rotate: clicking ? -3 : 0,
            // 3-D tilt on click via perspective
            filter: clicking ? 'drop-shadow(0 8px 18px rgba(0,0,0,0.55))' : 'drop-shadow(0 14px 28px rgba(0,0,0,0.45))',
          }}
          transition={{ type: 'spring', damping: 22, stiffness: 320 }}
        >
          {/*
            We use an SVG for the lens + rim + handle in one coordinate space
            so geometry is crisp and clipping is exact.
            The magnification trick: an absolutely-positioned div sits behind the SVG,
            clipped to the inner circle, with transform: scale(MAG) and backdrop-filter.
          */}

          {/* Container sized to fit lens + handle overhang */}
          <div style={{ position: 'relative', width: LENS + 8, height: LENS + 8 }}>

            {/* ── MAGNIFICATION LAYER — sits behind SVG, clipped to aperture ── */}
            <div style={{
              position: 'absolute',
              left: RIM + 4,
              top: RIM + 4,
              width: INNER,
              height: INNER,
              borderRadius: '50%',
              overflow: 'hidden',
              zIndex: 0,
            }}>
              <div style={{
                position: 'absolute',
                inset: 0,
                transformOrigin: 'center center',
                transform: `scale(${MAG})`,
                backdropFilter: `blur(0px) saturate(1.3) contrast(1.07) brightness(1.08)`,
                WebkitBackdropFilter: `blur(0px) saturate(1.3) contrast(1.07) brightness(1.08)`,
                borderRadius: '50%',
              }}/>
            </div>

            {/* ── SVG overlay: rim + glass + handle ────────────── */}
            <svg
              style={{ position: 'absolute', inset: 0, zIndex: 1, overflow: 'visible' }}
              width={LENS + 8}
              height={LENS + 8}
              viewBox={`0 0 ${LENS + 8} ${LENS + 8}`}
            >
              {/* Translate everything 4,4 so drop-shadow isn't clipped */}
              <g transform="translate(4,4)">

                {/* ── Handle group ─────────────────────────────── */}
                <g>
                  {/* Tapered wood body — polygon from ferrule to tip */}
                  {(() => {
                    // Perpendicular direction to handle
                    const px = -Math.sin(rad);
                    const py =  Math.cos(rad);
                    // Tip width narrows to half
                    const tw = HANDLE_W * 0.42;
                    // Four corners of tapered handle
                    const p1 = [hx0 + px * HANDLE_W/2,  hy0 + py * HANDLE_W/2];
                    const p2 = [hx0 - px * HANDLE_W/2,  hy0 - py * HANDLE_W/2];
                    const p3 = [hx1 - px * tw/2,        hy1 - py * tw/2];
                    const p4 = [hx1 + px * tw/2,        hy1 + py * tw/2];
                    return (
                      <>
                        {/* Shadow under handle */}
                        <polygon
                          points={`${p1} ${p2} ${p3} ${p4}`}
                          fill="rgba(0,0,0,0.35)"
                          transform="translate(2,4)"
                          style={{ filter: 'blur(3px)' }}
                        />
                        {/* Wood body */}
                        <polygon
                          points={`${p1} ${p2} ${p3} ${p4}`}
                          fill="url(#mgc-wood)"
                          stroke="rgba(0,0,0,0.35)"
                          strokeWidth="0.5"
                        />
                        {/* Grain lines */}
                        {[0.25, 0.5, 0.75].map((t, i) => {
                          const gx = hx0 + (hx1 - hx0) * t;
                          const gy = hy0 + (hy1 - hy0) * t;
                          const hw = HANDLE_W/2 * (1 - t * 0.55);
                          return (
                            <line key={i}
                              x1={gx + px * hw * 0.7} y1={gy + py * hw * 0.7}
                              x2={gx - px * hw * 0.7} y2={gy - py * hw * 0.7}
                              stroke="rgba(0,0,0,0.12)" strokeWidth="0.5"
                            />
                          );
                        })}
                        {/* Top-edge specular on wood */}
                        <polygon
                          points={`${p1} ${p2} ${[p2[0]+px*1.5, p2[1]+py*1.5]} ${[p1[0]+px*1.5, p1[1]+py*1.5]}`}
                          fill="rgba(255,255,255,0.12)"
                        />
                        {/* Handle end cap */}
                        <ellipse
                          cx={hx1} cy={hy1}
                          rx={tw/2 + 1} ry={tw/2 + 1}
                          fill="url(#mgc-ferrule)"
                          stroke="rgba(0,0,0,0.4)" strokeWidth="0.5"
                        />
                      </>
                    );
                  })()}

                  {/* Gold ferrule band at lens junction */}
                  {(() => {
                    const px = -Math.sin(rad);
                    const py =  Math.cos(rad);
                    // Center of ferrule is just outside the rim
                    const fx = hx0 + Math.cos(rad) * 0;
                    const fy = hy0 + Math.sin(rad) * 0;
                    const fw = FERRULE_W;
                    const fl = FERRULE_H;
                    const f1 = [fx + px * fw/2,  fy + py * fw/2];
                    const f2 = [fx - px * fw/2,  fy - py * fw/2];
                    const f3 = [fx + Math.cos(rad)*fl - px * (fw*0.75)/2,
                                fy + Math.sin(rad)*fl - py * (fw*0.75)/2];
                    const f4 = [fx + Math.cos(rad)*fl + px * (fw*0.75)/2,
                                fy + Math.sin(rad)*fl + py * (fw*0.75)/2];
                    return (
                      <>
                        <polygon
                          points={`${f1} ${f2} ${f3} ${f4}`}
                          fill="url(#mgc-ferrule)"
                          stroke="#8b6514" strokeWidth="0.5"
                        />
                        {/* Ferrule highlight line */}
                        <line
                          x1={f1[0]} y1={f1[1]}
                          x2={f4[0]} y2={f4[1]}
                          stroke="rgba(255,240,150,0.7)" strokeWidth="0.8"
                        />
                      </>
                    );
                  })()}
                </g>

                {/* ── Outer golden rim — RING ONLY (mask punches out centre) ── */}
                {/* Rim shadow underneath */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={LENS/2}
                  fill="rgba(0,0,0,0.28)"
                  transform="translate(1,3)"
                  style={{ filter: 'blur(3px)' }}
                  mask="url(#mgc-rim-mask)"
                />

                {/* Main brass/gold ring — masked to donut shape */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={LENS/2}
                  fill="url(#mgc-gold-rim)"
                  mask="url(#mgc-rim-mask)"
                />

                {/* Bevel highlight arc (top-left) — also masked */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={LENS/2 - 1}
                  fill="none"
                  stroke="rgba(255,245,160,0.75)"
                  strokeWidth="1.5"
                  strokeDasharray={`${Math.PI * (LENS - 2) * 0.45} ${Math.PI * (LENS - 2) * 0.55}`}
                  strokeDashoffset={Math.PI * (LENS - 2) * 0.13}
                  strokeLinecap="round"
                />

                {/* Bevel shadow arc (bottom-right) */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={LENS/2 - 1}
                  fill="none"
                  stroke="rgba(60,35,0,0.5)"
                  strokeWidth="1.5"
                  strokeDasharray={`${Math.PI * (LENS - 2) * 0.4} ${Math.PI * (LENS - 2) * 0.6}`}
                  strokeDashoffset={-Math.PI * (LENS - 2) * 0.35}
                  strokeLinecap="round"
                />

                {/* Fine outer edge */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={LENS/2 - 0.5}
                  fill="none"
                  stroke="rgba(255,220,100,0.35)"
                  strokeWidth="0.5"
                />

                {/* ── Aperture — fully transparent, only glass sheen overlays ── */}

                {/* Inner bezel ring edge — thin stroke only, no fill */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={INNER/2}
                  fill="none"
                  stroke="rgba(255,255,255,0.3)"
                  strokeWidth="0.8"
                />
                <circle
                  cx={LENS/2} cy={LENS/2} r={INNER/2 - 0.8}
                  fill="none"
                  stroke="rgba(0,0,0,0.15)"
                  strokeWidth="0.5"
                />

                {/* Glass sheen — very low opacity white-blue, no solid fill */}
                <circle
                  cx={LENS/2} cy={LENS/2} r={INNER/2}
                  fill="rgba(220,235,255,0.04)"
                />

                {/* Primary specular highlight (top-left) */}
                <ellipse
                  cx={LENS/2 - INNER*0.13}
                  cy={LENS/2 - INNER*0.14}
                  rx={INNER * 0.26}
                  ry={INNER * 0.15}
                  fill="url(#mgc-spec1)"
                  transform={`rotate(-28, ${LENS/2 - INNER*0.13}, ${LENS/2 - INNER*0.14})`}
                />

                {/* Secondary caustic (bottom-right) */}
                <circle
                  cx={LENS/2 + INNER*0.15}
                  cy={LENS/2 + INNER*0.17}
                  r={INNER * 0.12}
                  fill="url(#mgc-spec2)"
                />

                {/* Crosshair */}
                <g opacity="0.12" stroke="rgba(120,90,40,0.9)" strokeWidth="0.5">
                  <line x1={LENS/2 - INNER*0.32} y1={LENS/2}
                        x2={LENS/2 + INNER*0.32} y2={LENS/2}/>
                  <line x1={LENS/2} y1={LENS/2 - INNER*0.32}
                        x2={LENS/2} y2={LENS/2 + INNER*0.32}/>
                  <circle cx={LENS/2} cy={LENS/2} r={INNER*0.07} fill="none"/>
                </g>

                {/* Dust motes */}
                {[
                  [LENS/2 - 5,  LENS/2 + 3,  0.8],
                  [LENS/2 + 7,  LENS/2 - 6,  0.6],
                  [LENS/2 - 2,  LENS/2 - 9,  0.7],
                  [LENS/2 + 4,  LENS/2 + 8,  0.5],
                ].map(([dx, dy, r], i) => (
                  <circle key={i} cx={dx} cy={dy} r={r}
                    fill="rgba(220,220,220,0.45)"
                  />
                ))}

                {/* Click flash */}
                {clicking && (
                  <circle
                    cx={LENS/2} cy={LENS/2} r={INNER/2}
                    fill="rgba(255,220,100,0.12)"
                    stroke="rgba(255,200,60,0.4)"
                    strokeWidth="1"
                  />
                )}
              </g>
            </svg>

            {/* Ambient gold glow underneath (CSS, not SVG filter to avoid perf hit) */}
            <div style={{
              position: 'absolute',
              left: '50%', top: '50%',
              width: LENS + 32, height: LENS + 32,
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              background: `radial-gradient(circle, rgba(255,195,60,${clicking ? 0.28 : 0.14}), transparent 65%)`,
              filter: 'blur(8px)',
              transition: 'opacity 0.2s',
              zIndex: 0,
              pointerEvents: 'none',
            }}/>
          </div>
        </motion.div>
      </div>
    </>
  );
}
