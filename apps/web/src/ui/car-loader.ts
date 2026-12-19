export interface CarLoaderOptions {
  mode?: 'indeterminate' | 'determinate';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  progress?: number;
  surface?: 'alabaster' | 'white' | 'dark';
}

export const CAR_LOADER_STYLES = `
  .df-car-loader {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    user-select: none;
  }
  .df-car-loader svg {
    display: block;
    overflow: visible;
  }
  .df-car-label {
    font-size: 0.78rem;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--text-secondary);
  }
  .df-car-loader.surface-dark .df-car-label {
    color: #93A6AE;
  }

  .df-road-dash {
    animation: roadScroll 0.65s linear infinite;
  }
  .df-car-body-grp {
    animation: suspension 0.55s ease-in-out infinite;
  }
  .df-car-cruise {
    animation: cruiseShift 2.8s ease-in-out infinite;
  }
  .df-wheel-spin {
    transform-box: fill-box;
    transform-origin: center;
    animation: wheelSpin 0.55s linear infinite;
  }
  .df-wind-1 { animation: windFade 0.9s ease-out infinite; }
  .df-wind-2 { animation: windFade 0.9s ease-out 0.28s infinite; }
  .df-wind-3 { animation: windFade 0.9s ease-out 0.56s infinite; }

  @keyframes roadScroll {
    0% { stroke-dashoffset: 0; }
    100% { stroke-dashoffset: -28; }
  }
  @keyframes suspension {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-1.6px); }
  }
  @keyframes wheelSpin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes windFade {
    0% { opacity: 0.85; transform: translateX(0px); }
    100% { opacity: 0; transform: translateX(-16px); }
  }
  @keyframes cruiseShift {
    0%, 100% { transform: translateX(0px); }
    50% { transform: translateX(18px); }
  }
  @keyframes softPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.65; }
  }

  @media (prefers-reduced-motion: reduce) {
    .df-road-dash, .df-car-body-grp, .df-car-cruise, .df-wheel-spin, .df-wind-1, .df-wind-2, .df-wind-3 {
      animation: softPulse 1.8s ease-in-out infinite !important;
    }
  }
`;

export function renderCarLoaderHtml(opts: CarLoaderOptions = {}): string {
  const mode = opts.mode ?? 'indeterminate';
  const size = opts.size ?? 'md';
  const surface = opts.surface ?? 'alabaster';
  const progress = Math.max(0, Math.min(100, Number(opts.progress ?? 0)));
  const widthPx = size === 'sm' ? 150 : size === 'lg' ? 420 : 280;
  const heightPx = Math.round(widthPx * 0.34);

  const bgFill = surface === 'dark' ? '#101B20' : surface === 'white' ? '#FFFFFF' : '#F6F6F3';
  const inkStroke = surface === 'dark' ? '#E6ECEE' : '#14181A';
  const accentStroke = surface === 'dark' ? '#00e1ff' : '#1AB4A2';
  const roadStroke = surface === 'dark' ? '#1F3139' : '#D2D6D1';

  const carOffset = mode === 'determinate' ? Math.round((progress / 100) * 194) : 72;
  const activeRoadWidth = mode === 'determinate' ? Math.max(8, carOffset + 24) : 0;

  return `<div class="df-car-loader surface-${surface}" role="status" aria-live="polite" aria-label="${opts.label ?? 'Loading'}">
    <svg viewBox="0 0 320 108" width="${widthPx}" height="${heightPx}" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Base Road -->
      <line x1="12" y1="90" x2="308" y2="90" stroke="${roadStroke}" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="16" y1="96" x2="304" y2="96" stroke="${roadStroke}" stroke-width="1.5" stroke-dasharray="10 18" stroke-linecap="round" class="df-road-dash"/>
      ${mode === 'determinate' ? `<line x1="12" y1="90" x2="${12 + activeRoadWidth}" y2="90" stroke="${accentStroke}" stroke-width="3" stroke-linecap="round"/>` : ''}

      <!-- Car Group -->
      <g transform="translate(${carOffset}, 0)" class="${mode === 'indeterminate' ? 'df-car-cruise' : ''}">
        <!-- Trailing Wind / Speed Lines -->
        <line x1="-22" y1="54" x2="-6" y2="54" stroke="${accentStroke}" stroke-width="2" stroke-linecap="round" class="df-wind-1"/>
        <line x1="-28" y1="62" x2="-10" y2="62" stroke="${inkStroke}" stroke-width="1.5" stroke-linecap="round" opacity="0.5" class="df-wind-2"/>
        <line x1="-18" y1="70" x2="-4" y2="70" stroke="${accentStroke}" stroke-width="1.5" stroke-linecap="round" class="df-wind-3"/>

        <!-- Suspension Bounce Group -->
        <g class="df-car-body-grp">
          <!-- Car Silhouette -->
          <path d="M12 72 L12 60 Q14 52 24 50 L38 35 Q43 30 52 30 L82 30 Q90 30 96 37 L108 50 L118 52 Q124 54 124 62 L124 72 Z" fill="${bgFill}" stroke="${inkStroke}" stroke-width="2.8" stroke-linejoin="round"/>
          <!-- Cabin Window -->
          <path d="M40 49 L49 36 L78 36 L89 49 Z" fill="${surface === 'dark' ? '#1A2B33' : '#EFEFE9'}" stroke="${inkStroke}" stroke-width="2.1" stroke-linejoin="round"/>
          <line x1="64" y1="36" x2="64" y2="49" stroke="${inkStroke}" stroke-width="1.6"/>
          <!-- Racing Accent Strip & Headlight -->
          <line x1="22" y1="60" x2="108" y2="60" stroke="${accentStroke}" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M119 56 L124 56 L124 62 L119 62 Z" fill="${accentStroke}"/>
          <!-- Roof L-Plate / Training Beacon -->
          <rect x="57" y="24" width="14" height="6" rx="2" fill="${accentStroke}"/>
        </g>

        <!-- Rear Wheel -->
        <g transform="translate(34, 74)">
          <circle cx="0" cy="0" r="12" fill="${bgFill}" stroke="${inkStroke}" stroke-width="2.6"/>
          <g class="df-wheel-spin">
            <circle cx="0" cy="0" r="4.5" fill="${accentStroke}"/>
            <line x1="-8" y1="0" x2="8" y2="0" stroke="${inkStroke}" stroke-width="1.6"/>
            <line x1="0" y1="-8" x2="0" y2="8" stroke="${inkStroke}" stroke-width="1.6"/>
          </g>
        </g>

        <!-- Front Wheel -->
        <g transform="translate(98, 74)">
          <circle cx="0" cy="0" r="12" fill="${bgFill}" stroke="${inkStroke}" stroke-width="2.6"/>
          <g class="df-wheel-spin">
            <circle cx="0" cy="0" r="4.5" fill="${accentStroke}"/>
            <line x1="-8" y1="0" x2="8" y2="0" stroke="${inkStroke}" stroke-width="1.6"/>
            <line x1="0" y1="-8" x2="0" y2="8" stroke="${inkStroke}" stroke-width="1.6"/>
          </g>
        </g>
      </g>
    </svg>
    ${opts.label ? `<div class="df-car-label">${opts.label}</div>` : ''}
  </div>`;
}

export const CLIENT_CAR_LOADER_SCRIPT = `
  function renderDriveFlowCarLoader(opts) {
    const o = opts || {};
    const mode = o.mode || 'indeterminate';
    const size = o.size || 'md';
    const surface = o.surface || 'alabaster';
    const progress = Math.max(0, Math.min(100, Number(o.progress || 0)));
    const widthPx = size === 'sm' ? 150 : size === 'lg' ? 420 : 280;
    const heightPx = Math.round(widthPx * 0.34);

    const bgFill = surface === 'dark' ? '#101B20' : surface === 'white' ? '#FFFFFF' : '#F6F6F3';
    const inkStroke = surface === 'dark' ? '#E6ECEE' : '#14181A';
    const accentStroke = surface === 'dark' ? '#00e1ff' : '#1AB4A2';
    const roadStroke = surface === 'dark' ? '#1F3139' : '#D2D6D1';

    const carOffset = mode === 'determinate' ? Math.round((progress / 100) * 194) : 72;
    const activeRoadWidth = mode === 'determinate' ? Math.max(8, carOffset + 24) : 0;

    return '<div class="df-car-loader surface-' + surface + '" role="status" aria-live="polite" aria-label="' + esc(o.label || 'Loading') + '">' +
      '<svg viewBox="0 0 320 108" width="' + widthPx + '" height="' + heightPx + '" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="12" y1="90" x2="308" y2="90" stroke="' + roadStroke + '" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="16" y1="96" x2="304" y2="96" stroke="' + roadStroke + '" stroke-width="1.5" stroke-dasharray="10 18" stroke-linecap="round" class="df-road-dash"/>' +
        (mode === 'determinate' ? '<line x1="12" y1="90" x2="' + (12 + activeRoadWidth) + '" y2="90" stroke="' + accentStroke + '" stroke-width="3" stroke-linecap="round"/>' : '') +
        '<g transform="translate(' + carOffset + ', 0)" class="' + (mode === 'indeterminate' ? 'df-car-cruise' : '') + '">' +
          '<line x1="-22" y1="54" x2="-6" y2="54" stroke="' + accentStroke + '" stroke-width="2" stroke-linecap="round" class="df-wind-1"/>' +
          '<line x1="-28" y1="62" x2="-10" y2="62" stroke="' + inkStroke + '" stroke-width="1.5" stroke-linecap="round" opacity="0.5" class="df-wind-2"/>' +
          '<line x1="-18" y1="70" x2="-4" y2="70" stroke="' + accentStroke + '" stroke-width="1.5" stroke-linecap="round" class="df-wind-3"/>' +
          '<g class="df-car-body-grp">' +
            '<path d="M12 72 L12 60 Q14 52 24 50 L38 35 Q43 30 52 30 L82 30 Q90 30 96 37 L108 50 L118 52 Q124 54 124 62 L124 72 Z" fill="' + bgFill + '" stroke="' + inkStroke + '" stroke-width="2.8" stroke-linejoin="round"/>' +
            '<path d="M40 49 L49 36 L78 36 L89 49 Z" fill="' + (surface === 'dark' ? '#1A2B33' : '#EFEFE9') + '" stroke="' + inkStroke + '" stroke-width="2.1" stroke-linejoin="round"/>' +
            '<line x1="64" y1="36" x2="64" y2="49" stroke="' + inkStroke + '" stroke-width="1.6"/>' +
            '<line x1="22" y1="60" x2="108" y2="60" stroke="' + accentStroke + '" stroke-width="2.2" stroke-linecap="round"/>' +
            '<path d="M119 56 L124 56 L124 62 L119 62 Z" fill="' + accentStroke + '"/>' +
            '<rect x="57" y="24" width="14" height="6" rx="2" fill="' + accentStroke + '"/>' +
          '</g>' +
          '<g transform="translate(34, 74)">' +
            '<circle cx="0" cy="0" r="12" fill="' + bgFill + '" stroke="' + inkStroke + '" stroke-width="2.6"/>' +
            '<g class="df-wheel-spin"><circle cx="0" cy="0" r="4.5" fill="' + accentStroke + '"/><line x1="-8" y1="0" x2="8" y2="0" stroke="' + inkStroke + '" stroke-width="1.6"/><line x1="0" y1="-8" x2="0" y2="8" stroke="' + inkStroke + '" stroke-width="1.6"/></g>' +
          '</g>' +
          '<g transform="translate(98, 74)">' +
            '<circle cx="0" cy="0" r="12" fill="' + bgFill + '" stroke="' + inkStroke + '" stroke-width="2.6"/>' +
            '<g class="df-wheel-spin"><circle cx="0" cy="0" r="4.5" fill="' + accentStroke + '"/><line x1="-8" y1="0" x2="8" y2="0" stroke="' + inkStroke + '" stroke-width="1.6"/><line x1="0" y1="-8" x2="0" y2="8" stroke="' + inkStroke + '" stroke-width="1.6"/></g>' +
          '</g>' +
        '</g>' +
      '</svg>' +
      (o.label ? '<div class="df-car-label">' + esc(o.label) + '</div>' : '') +
    '</div>';
  }
`;
