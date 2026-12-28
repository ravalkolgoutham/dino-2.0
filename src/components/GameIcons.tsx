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

export function TrophyIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 4H17V9.5A5 5 0 0 1 7 9.5V4Z" fill="#F4C95D" />
      <path d="M7 6H4.5A2.5 2.5 0 0 0 7 10.5" />
      <path d="M17 6H19.5A2.5 2.5 0 0 1 17 10.5" />
      <path d="M12 14.5V19" />
      <path d="M8.5 19H15.5" />
    </svg>
  );
}

export function MagnetIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6 12V6H10V12A2 2 0 0 0 14 12V6H18V12A6 6 0 0 1 6 12Z"
        fill="#48BB78"
        stroke="#2B1B14"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="6" y="4" width="4" height="3.5" fill="#FFD166" stroke="#2B1B14" strokeWidth="1.6" />
      <rect x="14" y="4" width="4" height="3.5" fill="#FFD166" stroke="#2B1B14" strokeWidth="1.6" />
    </svg>
  );
}

export function RocketIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5C15.8 5.2 17 9.5 16.5 15L12 17.5L7.5 15C7 9.5 8.2 5.2 12 2.5Z"
        fill="#E85D3F"
        stroke="#2B1B14"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.5" r="2.3" fill="#56D6E8" stroke="#2B1B14" strokeWidth="1.6" />
      <path d="M9.5 16.5L12 21.5L14.5 16.5Z" fill="#FFD166" stroke="#2B1B14" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function ClockIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#669DF6" stroke="#2B1B14" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="6" fill="#FFF8EB" />
      <path d="M12 8V12L14.8 13.8" stroke="#2B1B14" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function UserIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.8" fill="#FFF8EB" />
      <path d="M5 19.5C5.6 15.8 8.4 14 12 14C15.6 14 18.4 15.8 19 19.5" />
    </svg>
  );
}

export function FossilIcon({ className = 'h-4 w-4', filled = true }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill={filled ? '#F4C95D' : '#5E4436'}
        stroke="#2B1B14"
        strokeWidth="2.2"
      />
      <path
        d="M12.5 12C12.5 11.2 13.1 10.6 13.9 10.6C15.2 10.6 16.2 11.6 16.2 13C16.2 15.2 14.3 16.8 12 16.8C8.9 16.8 6.8 14.4 6.8 11.5C6.8 8.2 9.4 5.9 12.6 5.9C15.6 5.9 17.8 8 18.1 10.7"
        fill="none"
        stroke={filled ? '#6E4212' : '#9B7F6E'}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SlidersIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7H9" />
      <path d="M13 7H20" />
      <circle cx="11" cy="7" r="2.2" fill="#FFF8EB" />
      <path d="M4 17H13" />
      <path d="M17 17H20" />
      <circle cx="15" cy="17" r="2.2" fill="#FFF8EB" />
    </svg>
  );
}

export function ShuffleIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 4H20V8" />
      <path d="M4 20L20 4" />
      <path d="M20 16V20H16" />
      <path d="M15 15L20 20" />
      <path d="M4 4L9 9" />
    </svg>
  );
}

export function GiftIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect
        x="3"
        y="9"
        width="18"
        height="12"
        rx="2.2"
        fill="#F4A236"
        stroke="#2B1B14"
        strokeWidth="2.2"
      />
      <rect
        x="2"
        y="6"
        width="20"
        height="4.5"
        rx="1.5"
        fill="#FFD166"
        stroke="#2B1B14"
        strokeWidth="2.2"
      />
      <rect x="10.2" y="6" width="3.6" height="15" fill="#E85D3F" stroke="#2B1B14" strokeWidth="1.6" />
      <path
        d="M12 6C10.5 2.5 6.8 2.8 7.5 5.2C7.9 6.3 10.1 6 12 6Z"
        fill="#E85D3F"
        stroke="#2B1B14"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12 6C13.5 2.5 17.2 2.8 16.5 5.2C16.1 6.3 13.9 6 12 6Z"
        fill="#E85D3F"
        stroke="#2B1B14"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlameIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5C13.8 6 18 8.3 18 13.4C18 17.5 15.3 21 12 21C8.7 21 6 17.5 6 13.4C6 10.6 7.4 8.5 8.8 7.1C8.9 8.8 9.6 9.8 10.4 10.1C9.9 7.3 10.7 4.7 12 2.5Z"
        fill="#FF7B29"
        stroke="#2B1B14"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M12 11.4C13.2 13 14.5 14.1 14.5 16.1C14.5 17.8 13.4 19.1 12 19.1C10.6 19.1 9.5 17.8 9.5 16.1C9.5 14.2 10.7 13 12 11.4Z"
        fill="#FFE066"
      />
    </svg>
  );
}

export function BoltIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M13.5 2.5L5.5 13.2H11.6L10.3 21.5L18.5 10.4H12.4L13.5 2.5Z"
        fill="#FFD166"
        stroke="#2B1B14"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

