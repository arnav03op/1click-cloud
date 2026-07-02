// Inline SVG brand-style logos for cloud providers.
// Self-contained (no external image requests) so they render reliably and offline.

export function AwsLogo({ size = 24, color = '#ffffff', style = {} }) {
  const h = size;
  const w = size * (90 / 54);
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 90 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="AWS"
      style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}
    >
      <text
        x="3"
        y="33"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="700"
        fontSize="33"
        letterSpacing="-1.5"
        fill={color}
      >
        aws
      </text>
      {/* Signature orange "smile" with arrowhead */}
      <path d="M7 41 C 28 52, 62 52, 83 42" stroke="#FF9900" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M83 42 l -2 -6.5 l 8 2.5 z" fill="#FF9900" />
    </svg>
  );
}

export function GcpLogo({ size = 24, style = {} }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Google Cloud"
      style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}
    >
      <defs>
        {/* Four Google brand colours as hard-stop bands */}
        <linearGradient id="gcpBrand" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="25%" stopColor="#4285F4" />
          <stop offset="25%" stopColor="#EA4335" />
          <stop offset="50%" stopColor="#EA4335" />
          <stop offset="50%" stopColor="#FBBC05" />
          <stop offset="75%" stopColor="#FBBC05" />
          <stop offset="75%" stopColor="#34A853" />
          <stop offset="100%" stopColor="#34A853" />
        </linearGradient>
      </defs>
      <path
        d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"
        fill="url(#gcpBrand)"
      />
    </svg>
  );
}
