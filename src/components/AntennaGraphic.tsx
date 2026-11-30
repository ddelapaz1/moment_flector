import React from 'react';
import { AntennaModel } from '../types';
import { CATEGORY_META } from '../data/catalog';

interface AntennaGraphicProps {
  antenna: AntennaModel;
  side: 'right' | 'left';
  isHovered?: boolean;
  isDimmed?: boolean;
  isPreview?: boolean;
}

/**
 * Renders a 2.5D shaded metallic illustration of an ICT antenna mounted at origin (0, 0)
 * where (0, 0) is the center of the mast clamp.
 */
export const AntennaGraphic: React.FC<AntennaGraphicProps> = ({
  antenna,
  side,
  isHovered = false,
  isDimmed = false,
  isPreview = false,
}) => {
  const dir = side === 'right' ? 1 : -1;
  const meta = CATEGORY_META[antenna.category];

  const renderClamp = () => (
    <g>
      {/* Mast collar / mounting clamp wrapping around the cylindrical mast */}
      <rect
        x={-11}
        y={-6}
        width={22}
        height={12}
        rx={3}
        fill="url(#clampMetal)"
        stroke={isHovered ? meta.color : '#475569'}
        strokeWidth={isHovered ? 1.8 : 1}
      />
      <circle cx={dir * 8} cy={-3} r={1.6} fill="#cbd5e1" />
      <circle cx={dir * 8} cy={3} r={1.6} fill="#cbd5e1" />
      {/* U-bolt bar */}
      <line
        x1={-11}
        y1={0}
        x2={11}
        y2={0}
        stroke="#1e293b"
        strokeWidth={1.2}
        opacity={0.7}
      />
    </g>
  );

  const renderBody = () => {
    switch (antenna.visualType) {
      case 'uhf-boss':
        return (
          <g transform={`scale(${dir}, 1)`}>
            {/* Shadow offset for 2.5D depth */}
            <g opacity={0.35} transform="translate(2, 4)">
              <line x1={-28} y1={0} x2={88} y2={0} stroke="#020617" strokeWidth={4} />
            </g>

            {/* Rear mesh reflector (3D tilted dual wing) */}
            <polygon
              points="-24,-22 -14,-16 -14,16 -24,22"
              fill="url(#aluLight)"
              fillOpacity={0.22}
              stroke="#cbd5e1"
              strokeWidth={1.4}
            />
            <line x1={-22} y1={-17} x2={-15} y2={-13} stroke="#e2e8f0" strokeWidth={1.2} />
            <line x1={-22} y1={-9} x2={-15} y2={-6} stroke="#e2e8f0" strokeWidth={1.2} />
            <line x1={-22} y1={0} x2={-15} y2={0} stroke="#e2e8f0" strokeWidth={1.2} />
            <line x1={-22} y1={9} x2={-15} y2={6} stroke="#e2e8f0" strokeWidth={1.2} />
            <line x1={-22} y1={17} x2={-15} y2={13} stroke="#e2e8f0" strokeWidth={1.2} />

            {/* Triple boom DAT BOSS structure (upper, center, lower) */}
            <line x1={-16} y1={0} x2={88} y2={0} stroke="url(#aluTube)" strokeWidth={3.6} strokeLinecap="round" />
            <line x1={8} y1={-3} x2={78} y2={-13} stroke="url(#aluTube)" strokeWidth={2.3} strokeLinecap="round" />
            <line x1={8} y1={3} x2={78} y2={13} stroke="url(#aluTube)" strokeWidth={2.3} strokeLinecap="round" />

            {/* Angled X-directors along the three booms */}
            {[20, 32, 44, 56, 68, 80].map((x, idx) => {
              const spread = 6 + idx * 1.4;
              return (
                <g key={x}>
                  <line
                    x1={x}
                    y1={-spread - 6}
                    x2={x - 3}
                    y2={-spread + 4}
                    stroke="#f8fafc"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x}
                    y1={spread + 6}
                    x2={x - 3}
                    y2={spread - 4}
                    stroke="#cbd5e1"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x + 2}
                    y1={-5}
                    x2={x - 2}
                    y2={5}
                    stroke="#e2e8f0"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Iconic Televes yellow/orange dipole housing box */}
            <rect
              x={-8}
              y={-7}
              width={18}
              height={14}
              rx={3}
              fill={antenna.manufacturer === 'Televés' ? '#f59e0b' : '#0ea5e9'}
              stroke="#0f172a"
              strokeWidth={1.1}
            />
            <rect
              x={-5}
              y={-5}
              width={12}
              height={4}
              rx={1.5}
              fill="#ffffff"
              opacity={0.3}
            />
          </g>
        );

      case 'uhf-yagi':
        return (
          <g transform={`scale(${dir}, 1)`}>
            {/* V-Zenit dual-boom V shape */}
            <polygon
              points="-22,-18 -13,-13 -13,13 -22,18"
              fill="url(#aluLight)"
              fillOpacity={0.2}
              stroke="#cbd5e1"
              strokeWidth={1.3}
            />
            <line x1={-15} y1={0} x2={72} y2={-9} stroke="url(#aluTube)" strokeWidth={2.8} strokeLinecap="round" />
            <line x1={-15} y1={0} x2={72} y2={9} stroke="url(#aluTube)" strokeWidth={2.8} strokeLinecap="round" />

            {[16, 28, 40, 52, 64].map((x, idx) => {
              const yOff = 3 + idx * 1.4;
              return (
                <g key={x}>
                  <line x1={x} y1={-yOff - 5} x2={x - 2} y2={-yOff + 4} stroke="#f1f5f9" strokeWidth={1.5} />
                  <line x1={x} y1={yOff + 5} x2={x - 2} y2={yOff - 4} stroke="#cbd5e1" strokeWidth={1.5} />
                </g>
              );
            })}

            <rect
              x={-6}
              y={-6}
              width={14}
              height={12}
              rx={2.5}
              fill="#f59e0b"
              stroke="#0f172a"
              strokeWidth={1}
            />
          </g>
        );

      case 'dab-yagi':
        return (
          <g transform={`scale(${dir}, 1)`}>
            {/* Horizontal boom for Banda III DAB (vertical elements!) */}
            <line x1={-22} y1={0} x2={68} y2={0} stroke="url(#aluTube)" strokeWidth={3.2} strokeLinecap="round" />

            {/* Vertical reflector rod */}
            <line x1={-18} y1={-26} x2={-18} y2={26} stroke="#e2e8f0" strokeWidth={2.4} strokeLinecap="round" />
            <line x1={-16.5} y1={-26} x2={-16.5} y2={26} stroke="#475569" strokeWidth={0.8} />

            {/* Folded vertical dipole */}
            <rect
              x={14}
              y={-21}
              width={7}
              height={42}
              rx={3.5}
              fill="none"
              stroke="#f8fafc"
              strokeWidth={2}
            />
            <rect x={11} y={-5} width={10} height={10} rx={2} fill="#8b5cf6" stroke="#1e1b4b" strokeWidth={1} />

            {/* Vertical directors */}
            {[36, 52, 65].map((x, i) => {
              const halfH = 19 - i * 2.2;
              return (
                <line
                  key={x}
                  x1={x}
                  y1={-halfH}
                  x2={x}
                  y2={halfH}
                  stroke="#e2e8f0"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        );

      case 'fm-circular':
        return (
          <g transform={`scale(${dir}, 1)`}>
            {/* Offset support arm */}
            <line x1={0} y1={0} x2={22} y2={0} stroke="url(#aluTube)" strokeWidth={3} />
            {/* 2.5D perspective ring (tilted horizontal circular dipole) */}
            <ellipse
              cx={46}
              cy={2}
              rx={28}
              ry={12}
              fill="none"
              stroke="#020617"
              strokeWidth={4.5}
              opacity={0.35}
            />
            <ellipse
              cx={46}
              cy={0}
              rx={28}
              ry={11.5}
              fill="none"
              stroke="url(#fmRing)"
              strokeWidth={3.6}
            />
            {/* Inner specular highlight */}
            <ellipse
              cx={46}
              cy={-0.6}
              rx={27.5}
              ry={10.8}
              fill="none"
              stroke="#ffffff"
              strokeWidth={0.9}
              opacity={0.65}
            />
            {/* Junction box */}
            <rect x={16} y={-5} width={10} height={10} rx={2} fill="#10b981" stroke="#064e3b" strokeWidth={1} />
          </g>
        );

      case 'fm-dipole':
        return (
          <g transform={`scale(${dir}, 1)`}>
            <line x1={0} y1={0} x2={20} y2={0} stroke="url(#aluTube)" strokeWidth={3} />
            {/* 2.5D S-shaped FM dipole */}
            <path
              d="M 24 -14 C 46 -22, 58 -4, 42 0 C 26 4, 38 22, 62 14"
              fill="none"
              stroke="#020617"
              strokeWidth={4.8}
              strokeLinecap="round"
              opacity={0.35}
              transform="translate(1.5, 2.5)"
            />
            <path
              d="M 24 -14 C 46 -22, 58 -4, 42 0 C 26 4, 38 22, 62 14"
              fill="none"
              stroke="url(#fmRing)"
              strokeWidth={3.6}
              strokeLinecap="round"
            />
            <rect x={16} y={-5} width={10} height={10} rx={2} fill="#10b981" stroke="#064e3b" strokeWidth={1} />
          </g>
        );

      case 'sat-60':
      case 'sat-80':
      case 'sat-100': {
        const scale =
          antenna.visualType === 'sat-100'
            ? 1.24
            : antenna.visualType === 'sat-80'
              ? 1.04
              : 0.82;
        return (
          <g transform={`scale(${dir * scale}, ${scale})`}>
            {/* Heavy rear AZ/EL bracket arm */}
            <path
              d="M 6 -5 L 24 -9 L 26 7 L 6 5 Z"
              fill="#64748b"
              stroke="#1e293b"
              strokeWidth={1.1}
            />
            <line x1={22} y1={-12} x2={22} y2={12} stroke="#94a3b8" strokeWidth={2.5} />

            {/* Dish outer shell (2.5D thickness edge) */}
            <ellipse
              cx={30}
              cy={-4}
              rx={15}
              ry={31}
              transform="rotate(-14, 30, -4)"
              fill="#475569"
              stroke="#1e293b"
              strokeWidth={1.2}
            />
            {/* Dish concave inner face with radial 3D lighting */}
            <ellipse
              cx={33.5}
              cy={-4.5}
              rx={14.5}
              ry={30}
              transform="rotate(-14, 33.5, -4.5)"
              fill="url(#satDishFace)"
              stroke="#e2e8f0"
              strokeWidth={1.3}
            />
            {/* Subtle contour ring inside dish */}
            <ellipse
              cx={34}
              cy={-4.5}
              rx={8.5}
              ry={18}
              transform="rotate(-14, 34, -4.5)"
              fill="none"
              stroke="#94a3b8"
              strokeWidth={0.7}
              opacity={0.45}
            />

            {/* Feedarm extending to LNB */}
            <path
              d="M 28 14 L 58 2 L 62 -2"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* LNB collar + head */}
            <g transform="translate(61, -3) rotate(-25)">
              <rect x={-5} y={-4} width={11} height={8} rx={2} fill="#f97316" stroke="#431407" strokeWidth={1} />
              <ellipse cx={-5} cy={0} rx={2.2} ry={3.8} fill="#e2e8f0" />
              <line x1={6} y1={2} x2={9} y2={9} stroke="#0f172a" strokeWidth={1.4} />
            </g>
          </g>
        );
      }
    }
  };

  return (
    <g
      opacity={isPreview ? 0.72 : isDimmed ? 0.35 : 1}
      style={{ transition: 'opacity 180ms ease' }}
    >
      {/* Hover glow aura */}
      {isHovered && (
        <circle
          cx={dir * 28}
          cy={0}
          r={40}
          fill={meta.color}
          opacity={0.14}
          pointerEvents="none"
        />
      )}
      {renderBody()}
      {renderClamp()}
    </g>
  );
};
