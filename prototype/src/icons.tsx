// Minimal 24px stroke icon set. One path string per icon keeps the bundle tiny and the style uniform.
const P = {
  back: 'M15 5l-7 7 7 7',
  forward: 'M9 5l7 7-7 7',
  reload: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 4.5v4h-4',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  plus: 'M12 5.5v13M5.5 12h13',
  star: 'M12 4.6l2.3 4.7 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z',
  download: 'M12 4.5v10M7.8 10.8L12 15l4.2-4.2M5.5 19h13',
  dots: 'M12 6h.01M12 12h.01M12 18h.01',
  dotsH: 'M6 12h.01M12 12h.01M18 12h.01',
  sidebar: 'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-11A1.5 1.5 0 0 1 5.5 5zM9.5 5v14',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.4-4.4',
  lock: 'M8 10.5V8.2a4 4 0 0 1 8 0v2.3M6.5 10.5h11v8.5h-11z',
  speaker: 'M5 9.5h3.2L13 6v12l-4.8-3.5H5zM16.2 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4',
  speakerOff: 'M5 9.5h3.2L13 6v12l-4.8-3.5H5zM16.5 9.5l4 5M20.5 9.5l-4 5',
  pin: 'M9 4.5h6l-.9 4.8 2.9 3.2H7l2.9-3.2zM12 12.5V20',
  copy: 'M9 9h10v10H9zM15 9V5H5v10h4',
  sliders: 'M5 8h8M17 8h2M5 16h2M11 16h8M15 6v4M9 14v4',
  chevronDown: 'M7 10l5 5 5-5',
  chevronRight: 'M10 7l5 5-5 5',
  check: 'M5.5 12.5l4.2 4.2 8.8-9.4',
  folder: 'M4 7.5A1.5 1.5 0 0 1 5.5 6h4.2l2 2.5h6.8A1.5 1.5 0 0 1 20 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z',
  bookmark: 'M7 4.5h10v15l-5-3.6-5 3.6z',
  history: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4M12 8.2v4.3l3 1.7',
  focus: 'M9 4.5H5.5V8M15 4.5h3.5V8M9 19.5H5.5V16M15 19.5h3.5V16',
  shield: 'M12 4l7 2.5v5.2c0 4.3-2.9 7.3-7 8.8-4.1-1.5-7-4.5-7-8.8V6.5z',
  zap: 'M13 3.5L5.5 13.5H11l-1 7 7.5-10H12z',
  globe: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c2.4 2.3 3.6 5 3.6 8s-1.2 5.7-3.6 8c-2.4-2.3-3.6-5-3.6-8S9.6 6.3 12 4z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6',
  moon: 'M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z',
  min: 'M6 12h12',
  max: 'M7 7h10v10H7z',
  layers: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4',
  cpu: 'M8 8h8v8H8zM10 4.5V8M14 4.5V8M10 16v3.5M14 16v3.5M4.5 10H8M4.5 14H8M16 10h3.5M16 14h3.5',
  window: 'M4.5 6h15v12h-15zM4.5 10h15',
  play: 'M8.5 5.5v13l10-6.5z',
  eye: 'M3.5 12S6.5 6.5 12 6.5 20.5 12 20.5 12 17.5 17.5 12 17.5 3.5 12 3.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  keyboard: 'M4.5 7h15v10h-15zM8 10.5h.01M12 10.5h.01M16 10.5h.01M8 13.5h8',
  user: 'M12 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM5 19.5c.8-3.2 3.6-5 7-5s6.2 1.8 7 5',
} as const;

export type IconName = keyof typeof P;

export function Icon({ n, size = 18, fill = false, sw = 1.6 }: { n: IconName; size?: number; fill?: boolean; sw?: number }) {
  const dot = n === 'dots' || n === 'dotsH';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={dot ? 2.8 : sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}
