// Emblem kaca pembesar berisi baris tabel (sama dengan src/app/icon.svg),
// tanpa latar supaya bisa dipakai di atas permukaan apa pun.
export function BrandLogo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <clipPath id="brand-lensa">
          <circle cx="27" cy="27" r="13" />
        </clipPath>
      </defs>
      <g clipPath="url(#brand-lensa)">
        <rect x="12" y="17.5" width="30" height="4.5" fill="#e9edf5" />
        <rect x="12" y="25" width="30" height="3.5" fill="#a9b2c6" />
        <rect x="12" y="31.5" width="30" height="3.5" fill="#a9b2c6" />
      </g>
      <circle cx="27" cy="27" r="16" fill="none" stroke="#f2b84b" strokeWidth="6" />
      <path d="M39 39 L52 52" stroke="#f2b84b" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
