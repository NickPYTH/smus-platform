export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className={`logo${light ? ' logo--light' : ''}`}>
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#2447F9" />
      <path d="M27.5 14.2A9.2 9.2 0 1 0 27.5 25.8" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" />
      <circle cx="27.6" cy="20" r="3.4" fill="#D6F24B" />
    </svg>
    <span>СМУС</span>
  </span>
);
