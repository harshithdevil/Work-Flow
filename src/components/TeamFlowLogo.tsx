interface TeamFlowLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function TeamFlowLogo({ size = 'md' }: TeamFlowLogoProps) {
  const dims =
    size === 'lg'
      ? 'h-20 w-20 rounded-full'
      : size === 'sm'
      ? 'h-9 w-9 rounded-full'
      : 'h-12 w-12 rounded-full';

  const svgSize = size === 'lg' ? 40 : size === 'sm' ? 18 : 24;

  return (
    <div
      className={`${dims} relative inline-flex shrink-0 items-center justify-center border border-white/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_10px_28px_-6px_rgba(255,91,31,0.55),0_4px_0_#8C2905]`}
      style={{
        background:
          'radial-gradient(circle at 30% 25%, #FF8A3D 0%, #FF5B1F 55%, #C93A07 100%)',
      }}
      aria-hidden="true"
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="6" y="7" width="20" height="4.2" rx="2.1" fill="#0B0B0F" />
        <rect x="6" y="13.9" width="14.5" height="4.2" rx="2.1" fill="#0B0B0F" />
        <rect x="6" y="20.8" width="9.5" height="4.2" rx="2.1" fill="#0B0B0F" />
        <circle cx="24" cy="22.9" r="2.6" fill="#0B0B0F" />
      </svg>
    </div>
  );
}
