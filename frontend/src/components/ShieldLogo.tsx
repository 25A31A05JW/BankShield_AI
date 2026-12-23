interface ShieldLogoProps {
  className?: string;
}

export function ShieldLogo({ className = 'w-8 h-8' }: ShieldLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shieldBorderGrad" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id="shieldFillGrad" x1="18" y1="3" x2="18" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E2A52" />
          <stop offset="100%" stopColor="#09162B" />
        </linearGradient>
      </defs>
      <path
        d="M18 3L5 8.5V17.2C5 25.1 10.55 31.3 18 33.5C25.45 31.3 31 25.1 31 17.2V8.5L18 3Z"
        fill="url(#shieldFillGrad)"
        stroke="url(#shieldBorderGrad)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 18.2L16.2 21.9L23.8 14.3"
        stroke="#22D3EE"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
