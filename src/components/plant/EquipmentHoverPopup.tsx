import { forwardRef } from 'react';
import { createPortal } from 'react-dom';
import { EQUIPMENT_REGISTRY, describe, type EquipmentId } from './equipmentData';

/**
 * Identification tooltip. Only its content is React state; the position is written
 * to the element by the parent on mouse move. Portalled so nothing can clip it.
 */
export const EquipmentHoverPopup = forwardRef<HTMLDivElement, { id: EquipmentId | null }>(function EquipmentHoverPopup({ id }, ref) {
  const e = id && EQUIPMENT_REGISTRY[id];
  return createPortal(
    <div
      ref={ref}
      dir="ltr"
      role="tooltip"
      data-equipment-popup=""
      className="pointer-events-none fixed left-0 top-0 z-[60] w-max max-w-[min(360px,calc(100vw-24px))] rounded-[2px] border border-[#00AEEF]/40 bg-[#070C16]/90 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-md"
      style={{ visibility: e ? 'visible' : 'hidden', willChange: 'transform' }}
    >
      {e && (
        <>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#00AEEF]">
            <span className="border border-[#00AEEF]/40 px-1.5 py-px">{e.category}</span>
            {e.tag}
          </p>
          <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-[#F1F5F9]">{describe(e)}</p>
          <p className="mt-1 text-[11px] text-[#8FA6BF]">{e.shortId}</p>
        </>
      )}
    </div>,
    document.body,
  );
});
