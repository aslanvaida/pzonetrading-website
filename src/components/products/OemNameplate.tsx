/**
 * OEM distributor badge: a dark frame and label row over an anodized steel-slate
 * plate. The plate is light enough for the logo's black and red inks to read
 * crisply, but cool and matte rather than white. The logo is a transparent PNG
 * shown exactly as supplied: no filter, shadow, blend mode or recolour.
 */
export function OemNameplate({ src, alt, width, height, label, code, shown, still, className = '' }: {
  src: string;
  alt: string;
  /** Intrinsic pixel size of the logo file, so the layout reserves its exact aspect. */
  width: number;
  height: number;
  /** "AUTHORIZED DISTRIBUTOR" / "موزع معتمد" */
  label: string;
  code: string;
  shown: boolean;
  still?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex max-w-full flex-col overflow-hidden rounded-[3px] border border-[#00AEEF]/30 bg-[#0B1220] shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${className}`}
      style={{ opacity: shown ? 1 : 0, transition: still ? undefined : 'opacity 0.75s ease 0.25s' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-b border-white/[0.07] bg-white/[0.02] px-3.5 py-1.5">
        <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#94A8BF]">
          <span className="h-[5px] w-[5px] shrink-0 bg-[#00AEEF]" aria-hidden="true" />
          {label}
        </span>
        <span className="font-mono text-[9px] text-[#64748B]" dir="ltr">{code}</span>
      </div>
      <div className="relative flex items-center justify-center bg-gradient-to-b from-[#B6C6D8] to-[#98ABC0] px-5 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
        {/* Faint blueprint grid etched into the plate */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,rgba(11,18,32,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(11,18,32,0.045)_1px,transparent_1px)] bg-[size:12px_12px]"
        />
        <img src={src} alt={alt} width={width} height={height} className="relative z-10 block h-8 w-auto object-contain sm:h-9" />
      </div>
    </div>
  );
}
