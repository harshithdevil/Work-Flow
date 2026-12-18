import {
  Component,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { scaledMs } from '../config/motion';
import type { ToastMessage } from '../types/teamflow';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isCoarsePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

/** Studio CGI background with top-left warm orange rim light & bottom-right cobalt fill + subtle opposite pointer parallax */
export function StudioBackdrop() {
  const orangeGlowRef = useRef<HTMLDivElement>(null);
  const cobaltGlowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || isCoarsePointer()) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      // Move 10-20px opposite to pointer
      const ox = (-nx * 36).toFixed(1);
      const oy = (-ny * 28).toFixed(1);
      const cx = (-nx * 28).toFixed(1);
      const cy = (-ny * 24).toFixed(1);
      if (orangeGlowRef.current) {
        orangeGlowRef.current.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      }
      if (cobaltGlowRef.current) {
        cobaltGlowRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0B0B0F]"
      aria-hidden="true"
    >
      {/* Top-Left Warm Signal Orange Rim Light */}
      <div
        ref={orangeGlowRef}
        className="absolute -top-44 -left-32 h-[560px] w-[560px] transition-transform duration-500 ease-out"
      >
        <div
          className="animate-glow-orange h-full w-full rounded-full opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 91, 31, 0.36) 0%, rgba(255, 138, 61, 0.14) 36%, rgba(255, 91, 31, 0) 70%)',
            filter: 'blur(72px)',
          }}
        />
      </div>

      {/* Bottom-Right Cobalt Fill Light */}
      <div
        ref={cobaltGlowRef}
        className="absolute -bottom-44 -right-32 h-[580px] w-[580px] transition-transform duration-500 ease-out"
      >
        <div
          className="animate-glow-cobalt h-full w-full rounded-full opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(59, 91, 255, 0.36) 0%, rgba(139, 92, 246, 0.12) 40%, rgba(59, 91, 255, 0) 72%)',
            filter: 'blur(78px)',
          }}
        />
      </div>

      <div className="noise-overlay absolute inset-0" />
    </div>
  );
}

/** 3D CSS Slab card with desktop pointer-tilt (max 6deg) and moving specular highlight */
export function TiltSlab({
  children,
  className = '',
  style,
  maxTiltDeg = 6,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  maxTiltDeg?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || prefersReducedMotion() || isCoarsePointer()) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotY = ((px - 0.5) * 2 * maxTiltDeg).toFixed(2);
    const rotX = ((0.5 - py) * 2 * maxTiltDeg).toFixed(2);

    el.style.setProperty('--tilt-x', `${rotX}deg`);
    el.style.setProperty('--tilt-y', `${rotY}deg`);
    el.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--spot-opacity', '0');
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={style}
      className={`tilt-slab ${className}`}
    >
      {children}
    </div>
  );
}

export function useAnimatedNumber(
  value: number,
  baseDurationMs: number = 360
): number {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);
  const durationMs = scaledMs(baseDurationMs);

  useEffect(() => {
    if (prefersReducedMotion()) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const startVal = currentRef.current;
    if (startVal === value) return;

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Matches cubic-bezier(0.22, 1, 0.36, 1) feel
      const eased = 1 - Math.pow(1 - t, 3.2);
      const next = Math.round(startVal + (value - startVal) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = value;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return display;
}

export function AnimatedNumber({ value }: { value: number }) {
  const animated = useAnimatedNumber(value);
  return <>{animated}</>;
}

export function AnimatedProgressBar({
  percentage,
  gradientClass = 'from-[#FF5B1F] to-[#FF8A3D]',
  heightClass = 'h-2',
}: {
  percentage: number;
  gradientClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  return (
    <div
      className={`tube-track ${heightClass} w-full overflow-hidden rounded-full`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`tube-fill h-full w-full origin-left rounded-full bg-gradient-to-r ${gradientClass}`}
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}

export function ProgressRing({
  percentage,
  size = 58,
  strokeWidth = 6,
  idSuffix = 'ring',
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  idSuffix?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const gradId = `tf-ring-grad-${idSuffix}`;
  const highlightId = `tf-ring-hi-${idSuffix}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF5B1F" />
            <stop offset="100%" stopColor="#FF8A3D" />
          </linearGradient>
          <linearGradient id={highlightId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
            <stop offset="60%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        {/* Recessed dark tube track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#0B0B0F"
          strokeWidth={strokeWidth + 1.5}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        {/* Glossy orange tube fill */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition:
              'stroke-dashoffset calc(520ms * var(--speed)) var(--ease-entrance)',
            filter: 'drop-shadow(0 0 6px rgba(255, 91, 31, 0.45))',
          }}
        />
        {/* Specular inner highlight */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${highlightId})`}
          strokeWidth={Math.max(1.5, strokeWidth * 0.35)}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition:
              'stroke-dashoffset calc(520ms * var(--speed)) var(--ease-entrance)',
          }}
        />
      </svg>
      <span className="absolute font-mono text-[11px] font-bold text-[#F5F5F7] tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-24 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 lg:bottom-6 lg:right-6"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === 'error'
            ? 'border-[#FF3B5C]/45 bg-[#1C1216] text-[#F5F5F7]'
            : toast.tone === 'warning'
            ? 'border-[#FFC53D]/45 bg-[#1C1911] text-[#F5F5F7]'
            : toast.tone === 'success'
            ? 'border-[#22C55E]/45 bg-[#101C15] text-[#F5F5F7]'
            : 'border-[#3B5BFF]/45 bg-[#131624] text-[#F5F5F7]';

        const iconColor =
          toast.tone === 'error'
            ? 'text-[#FF3B5C]'
            : toast.tone === 'warning'
            ? 'text-[#FFC53D]'
            : toast.tone === 'success'
            ? 'text-[#22C55E]'
            : 'text-[#8AA0FF]';

        const Icon =
          toast.tone === 'error' || toast.tone === 'warning'
            ? AlertTriangle
            : toast.tone === 'success'
            ? CheckCircle2
            : Info;

        return (
          <div
            key={toast.id}
            className={`animate-modal-panel flex items-start gap-3 rounded-2xl border p-3.5 shadow-[0_18px_36px_-12px_rgba(0,0,0,0.85)] ${toneStyles}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#F5F5F7]">{toast.title}</p>
              {toast.detail && (
                <p className="mt-0.5 text-[11px] text-[#9A9AAE] leading-relaxed">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#9A9AAE] hover:text-[#F5F5F7] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center p-6">
          <div className="slab-panel max-w-md w-full p-6 text-center space-y-4">
            <AlertTriangle className="mx-auto h-9 w-9 text-[#FF3B5C]" />
            <h1 className="text-lg font-bold text-[#F5F5F7]">Something went wrong</h1>
            <p className="text-xs text-[#9A9AAE] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-raised-primary rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
