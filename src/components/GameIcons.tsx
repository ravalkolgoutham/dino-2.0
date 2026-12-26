export function HeartPip({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className="h-7 w-7 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M14 24.2C13.4 24.2 3.5 17.5 3.5 10.3C3.5 6.8 6.2 4 9.5 4C11.6 4 13.2 5.1 14 6.5C14.8 5.1 16.4 4 18.5 4C21.8 4 24.5 6.8 24.5 10.3C24.5 17.5 14.6 24.2 14 24.2Z"
        fill={filled ? '#E85D3F' : '#523B2F'}
        stroke="#2B1B14"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M8.5 8.5C9.2 7.5 10.3 7 11.4 7.3"
          stroke="#FFD6C9"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}

export function AmberIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5L20 12L12 21.5L4 12Z"
        fill="#F4A236"
        stroke="#2B1B14"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M12 5.5L15.8 11.5L12 14.8L8.2 11.5Z" fill="#FFE17D" />
    </svg>
  );
}

export function FruitIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <ellipse
        cx="9"
        cy="6"
        rx="4"
        ry="2.2"
        transform="rotate(-28 9 6)"
        fill="#48BB78"
        stroke="#2B1B14"
        strokeWidth="1.8"
      />
      <ellipse
        cx="15"
        cy="6"
        rx="4"
        ry="2.2"
        transform="rotate(28 15 6)"
        fill="#48BB78"
        stroke="#2B1B14"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="14"
        r="7.2"
        fill="#FF5E8E"
        stroke="#2B1B14"
        strokeWidth="2.3"
      />
      <circle cx="9.6" cy="11.6" r="2" fill="#FFD6E4" />
    </svg>
  );
}

export function ShieldIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.6L20 6.2C20 13.5 16.5 18.8 12 21.4C7.5 18.8 4 13.5 4 6.2L12 2.6Z"
        fill="#56D6E8"
        stroke="#2B1B14"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.4L16.2 8.5C16.1 12.8 14.3 15.8 12 17.5C9.7 15.8 7.9 12.8 7.8 8.5L12 6.4Z"
        fill="#E0FBFF"
      />
    </svg>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H3V15H6L11 19V5Z" fill={muted ? 'none' : 'currentColor'} />
      {muted ? (
        <>
          <path d="M22 9L16 15" />
          <path d="M16 9L22 15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5" />
          <path d="M18.8 5.5C21.8 8.5 21.8 15.5 18.8 18.5" />
        </>
      )}
    </svg>
  );
}

export function PauseIcon({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      {paused ? (
        <path d="M7 5.2C7 4.4 7.9 3.9 8.6 4.4L19.2 11.2C19.9 11.6 19.9 12.6 19.2 13L8.6 19.8C7.9 20.2 7 19.7 7 18.9V5.2Z" />
      ) : (
        <>
          <rect x="6" y="4.5" width="4.5" height="15" rx="1.8" />
          <rect x="13.5" y="4.5" width="4.5" height="15" rx="1.8" />
        </>
      )}
    </svg>
  );
}

export function RestartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11A8 8 0 1 0 18.4 16.6" />
      <path d="M20 4V11H13" />
    </svg>
  );
}

export function PaletteIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3C7 3 3 6.8 3 11.5C3 16.2 6.8 20 11.5 20H13C14.7 20 16 18.7 16 17C16 16.2 15.7 15.5 15.2 15C14.7 14.5 14.9 13.7 15.6 13.7H17.5C19.9 13.7 21 12.1 21 10.2C21 6.2 17 3 12 3Z" fill="#FFF8EB" />
      <circle cx="8" cy="10" r="1.4" fill="#E85D3F" stroke="none" />
      <circle cx="11.5" cy="7.5" r="1.4" fill="#F2C14E" stroke="none" />
      <circle cx="15.5" cy="9" r="1.4" fill="#2A9D8F" stroke="none" />
      <circle cx="8.5" cy="14.5" r="1.4" fill="#6C4287" stroke="none" />
    </svg>
  );
}

export function ArrowUpIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5" />
      <path d="M5.5 11.5L12 5L18.5 11.5" />
    </svg>
  );
}

export function ArrowDownIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5V19" />
      <path d="M5.5 12.5L12 19L18.5 12.5" />
    </svg>
  );
}
