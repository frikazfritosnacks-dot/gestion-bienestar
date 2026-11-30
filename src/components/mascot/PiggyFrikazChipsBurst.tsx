import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChipSvg, ChipVariant } from '../ui/ChipGraphics';

interface PiggyFrikazChipsBurstProps {
  /** Incrementa cada vez que el usuario presiona o toca el marranito */
  burstId: number;
  /** Escala visual según el tamaño del marranito en pantalla */
  scale?: 'sm' | 'md' | 'hero';
}

interface ChipPlacement {
  id: string;
  variant: ChipVariant;
  xPx: number;
  yPx: number;
  sizePx: number;
  rotDeg: number;
  delayMs: number;
}

const CHIP_RING_LAYOUT: Array<{
  variant: ChipVariant;
  angleDeg: number;
  radiusRatio: number;
  sizeBase: number;
  rotDeg: number;
}> = [
  { variant: 'ondulada', angleDeg: -145, radiusRatio: 1.0, sizeBase: 38, rotDeg: -18 },
  { variant: 'lisa', angleDeg: -110, radiusRatio: 1.08, sizeBase: 36, rotDeg: 14 },
  { variant: 'redonda', angleDeg: -70, radiusRatio: 1.08, sizeBase: 36, rotDeg: -12 },
  { variant: 'chip', angleDeg: -35, radiusRatio: 1.0, sizeBase: 38, rotDeg: 20 },
  { variant: 'lisa', angleDeg: 175, radiusRatio: 0.96, sizeBase: 34, rotDeg: -24 },
  { variant: 'ondulada', angleDeg: 5, radiusRatio: 0.96, sizeBase: 35, rotDeg: 22 },
  { variant: 'redonda', angleDeg: 145, radiusRatio: 0.94, sizeBase: 33, rotDeg: -14 },
  { variant: 'chip', angleDeg: 35, radiusRatio: 0.94, sizeBase: 34, rotDeg: 16 },
  { variant: 'ondulada', angleDeg: -90, radiusRatio: 1.24, sizeBase: 34, rotDeg: 8 },
  { variant: 'redonda', angleDeg: -165, radiusRatio: 1.15, sizeBase: 30, rotDeg: -28 },
];

const VISIBLE_DURATION_MS = 2850;

function buildChipPlacements(burstId: number, scale: 'sm' | 'md' | 'hero'): ChipPlacement[] {
  const radiusScale = scale === 'hero' ? 148 : scale === 'md' ? 86 : 66;
  const sizeScale = scale === 'hero' ? 1.22 : scale === 'md' ? 0.92 : 0.76;

  return CHIP_RING_LAYOUT.map((slot, idx) => {
    const angleJitter = (((burstId * 19 + idx * 11) % 13) - 6) * (Math.PI / 180);
    const rad = (slot.angleDeg * Math.PI) / 180 + angleJitter;
    const dist = radiusScale * slot.radiusRatio;
    const xPx = Math.round(Math.cos(rad) * dist);
    const yPx = Math.round(Math.sin(rad) * dist * 0.86);
    const variantOrder: ChipVariant[] = ['ondulada', 'lisa', 'redonda', 'chip'];
    const variant = variantOrder[(idx + burstId) % variantOrder.length];

    return {
      id: `piggy-chip-${burstId}-${idx}`,
      variant,
      xPx,
      yPx,
      sizePx: Math.round(slot.sizeBase * sizeScale),
      rotDeg: slot.rotDeg + (((burstId * 7 + idx * 5) % 16) - 8),
      delayMs: (idx % 5) * 35,
    };
  });
}

/**
 * Muestra las papas de Frikaz alrededor del marranito cuando el usuario lo presiona o toca.
 * Permanece visible durante casi 3 segundos con animación de entrada, flotación suave y desvanecimiento,
 * y limpia automáticamente su estado para permitir repeticiones ilimitadas sin acumular nodos.
 */
export function PiggyFrikazChipsBurst({
  burstId,
  scale = 'md',
}: PiggyFrikazChipsBurstProps) {
  const [activeBurst, setActiveBurst] = useState<{
    id: number;
    chips: ChipPlacement[];
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (burstId <= 0) return;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setActiveBurst({
      id: burstId,
      chips: buildChipPlacements(burstId, scale),
    });

    timerRef.current = window.setTimeout(() => {
      setActiveBurst(null);
      timerRef.current = null;
    }, VISIBLE_DURATION_MS);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [burstId, scale]);

  if (!activeBurst) return null;

  return (
    <div
      key={activeBurst.id}
      data-piggy-chips-container="true"
      data-burst-id={activeBurst.id}
      className="pointer-events-none absolute left-1/2 top-[44%] z-30 h-0 w-0 select-none"
      aria-hidden="true"
    >
      {/* Halo dorado breve alrededor del personaje */}
      <div
        className="frikaz-piggy-chips-halo absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FACC15]/30 blur-xl"
        style={{
          width: scale === 'hero' ? '260px' : scale === 'md' ? '150px' : '110px',
          height: scale === 'hero' ? '260px' : scale === 'md' ? '150px' : '110px',
        }}
      />

      {activeBurst.chips.map((chip) => (
        <div
          key={chip.id}
          data-piggy-chip-item="true"
          className="frikaz-piggy-chip-item absolute left-0 top-0"
          style={
            {
              width: `${chip.sizePx}px`,
              height: `${chip.sizePx}px`,
              marginLeft: `${-chip.sizePx / 2}px`,
              marginTop: `${-chip.sizePx / 2}px`,
              animationDelay: `${chip.delayMs}ms`,
              '--chip-x': `${chip.xPx}px`,
              '--chip-y': `${chip.yPx}px`,
              '--chip-rot': `${chip.rotDeg}deg`,
            } as CSSProperties
          }
        >
          <ChipSvg variant={chip.variant} className="h-full w-full drop-shadow-md" />
        </div>
      ))}
    </div>
  );
}
