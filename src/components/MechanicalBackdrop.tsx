import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useParallax } from '../lib/useParallax';

/**
 * Isometric drafting grid behind the dark sections, on the logo's own axes (30°,
 * 150°, vertical). It is revealed by a hexagon that grows from the mark's outline
 * on stage to past the viewport corners as the intro hands off.
 */

const COS30 = Math.cos(Math.PI / 6);

// ── Grid and registration marks ────────────────────────────────────────────

const U = 56; // isometric edge length (px)
const TILE_W = 2 * U * COS30;

/** 30° / 150° / vertical lattice with a node exactly on the viewport centre. */
function IsoGrid() {
  return (
    <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_72%_78%_at_50%_50%,#000_55%,transparent_100%)]">
      <svg className="absolute left-1/2 top-1/2 h-px w-px overflow-visible">
        <defs>
          <pattern id="pz-iso" width={TILE_W} height={U} patternUnits="userSpaceOnUse">
            <path d={`M0 0V${U}M${TILE_W / 2} 0V${U}`} fill="none" stroke="rgba(46,49,146,0.22)" />
            <path d={`M0 0L${TILE_W} ${U}M0 ${U}L${TILE_W} 0`} fill="none" stroke="rgba(0,174,239,0.12)" />
          </pattern>
        </defs>
        <rect x={-TILE_W * 24} y={-U * 30} width={TILE_W * 48} height={U * 60} fill="url(#pz-iso)" />
      </svg>
      {/* Energy ripple: a masked band slides across while the lines inside it are
          counter-moved, so the grid stays put and only compositing changes. */}
      <div className="pz-ripple absolute inset-[-10%]">
        <div className="pz-ripple-grid absolute inset-0">
          <svg className="absolute left-1/2 top-1/2 h-px w-px overflow-visible">
            <defs>
              <pattern id="pz-iso-lit" width={TILE_W} height={U} patternUnits="userSpaceOnUse">
                <path d={`M0 0L${TILE_W} ${U}M0 ${U}L${TILE_W} 0`} fill="none" stroke="rgb(0,174,239)" />
              </pattern>
            </defs>
            <rect x={-TILE_W * 24} y={-U * 30} width={TILE_W * 48} height={U * 60} fill="url(#pz-iso-lit)" />
          </svg>
        </div>
      </div>
    </div>
  );
}

// ── Backdrop ───────────────────────────────────────────────────────────────

/** Pointy-top hexagon of circumradius `r` about the viewport centre, as polygon points. */
const hexPoints = (r: string) =>
  [[0, -1], [COS30, -0.5], [COS30, 0.5], [0, 1], [-COS30, 0.5], [-COS30, -0.5], [0, -1]]
    .map(([x, y]) => `calc(50% + ${r} * ${n4(x)}) calc(50% + ${r} * ${n4(y)})`)
    .join(',');
function n4(v: number) {
  return Math.round(v * 10000) / 10000;
}
const HEX_CLIP = `polygon(${hexPoints('var(--pz-hex)')})`;
const HEX_EDGE = `polygon(evenodd,${hexPoints('var(--pz-hex)')},${hexPoints('(var(--pz-hex) - 1.5px)')})`;

export function MechanicalBackdrop({ show, className }: { show: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const { x, y } = useParallax(-3); // against the plant, for depth

  return (
    // -z-10 inside the page's isolated stack: behind all content, above the base.
    <div aria-hidden="true" className={cn('pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#070A10]', className)}>
      <div
        data-slot="mechanical"
        className="pz-hex-reveal absolute inset-0"
        data-show={show || undefined}
      >
        <div className="absolute inset-0" style={{ clipPath: HEX_CLIP }}>
          {/* Mirrored in Arabic, so the open side stays behind the text */}
          {/* Its own GPU layer: as the clip grows only the clip mask repaints, never the grid. */}
          <motion.div className="absolute inset-0 will-change-transform rtl:-scale-x-100" style={reduce ? undefined : { x, y }}>
            <IsoGrid />
          </motion.div>
        </div>

        {/* The mark's outline, travelling with the edge of the reveal */}
        <div className="pz-hex-edge absolute inset-0 bg-signal" style={{ clipPath: HEX_EDGE }} />

        {/* Feathered vignette behind the hero copy; mirrored in Arabic */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_42%_at_18%_32%,rgba(11,13,16,0.88)_0%,rgba(11,13,16,0.55)_55%,transparent_100%)] max-md:bg-[radial-gradient(ellipse_120%_46%_at_30%_30%,rgba(11,13,16,0.9)_0%,rgba(11,13,16,0.6)_60%,transparent_100%)] rtl:-scale-x-100" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(11_13_16/0.85),transparent_14%,transparent_86%,rgb(11_13_16/0.8))]" />
      </div>
    </div>
  );
}
