import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ENTRANCE_EASE, scaledMs, scaledSec } from '../config/motion';

export type MonkeyState =
  | 'idle'
  | 'covering'
  | 'peeking'
  | 'error'
  | 'success';

interface MonkeyMascotProps {
  state: MonkeyState;
  /** Normalized cursor/text horizontal progress 0..1 from email field */
  lookRatio: number;
}

export function MonkeyMascot({ state, lookRatio }: MonkeyMascotProps) {
  const reducedMotion = useReducedMotion();
  const [blinking, setBlinking] = useState(false);

  // Occasional natural blink in idle/peeking states
  useEffect(() => {
    if (reducedMotion || state === 'covering') return;

    let closeTimer = 0;
    const interval = window.setInterval(() => {
      setBlinking(true);
      closeTimer = window.setTimeout(() => {
        setBlinking(false);
      }, scaledMs(110));
    }, scaledMs(2400));

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(closeTimer);
    };
  }, [reducedMotion, state]);

  const clampedRatio = Math.max(0, Math.min(1, lookRatio));
  const pupilOffsetX =
    state === 'peeking' ? 1.5 : (clampedRatio - 0.5) * 8;
  const pupilOffsetY = state === 'peeking' ? 2.5 : state === 'idle' ? 0.5 : 0;

  const handDuration = reducedMotion ? 0.01 : scaledSec(0.28);
  const eyeDuration = reducedMotion ? 0.01 : scaledSec(0.16);
  const reactionDuration = reducedMotion ? 0.01 : scaledSec(0.32);

  // Hand transforms:
  // Base left hand center ~44, base right hand center ~96
  // Left eye center (53, 50), Right eye center (87, 50)
  // idle/error/success -> tucked cleanly below the chin
  // covering -> both hands centered squarely over the eyes (no rotation drift)
  // peeking -> left hand lowers below eye while right hand drops down for a playful peek
  const leftHandTarget =
    state === 'covering'
      ? { x: 9, y: -38, rotate: 0 }
      : state === 'peeking'
      ? { x: 6, y: -12, rotate: -6 }
      : { x: -4, y: 18, rotate: -8 };

  const rightHandTarget =
    state === 'covering'
      ? { x: -9, y: -38, rotate: 0 }
      : state === 'peeking'
      ? { x: 4, y: 16, rotate: 10 }
      : { x: 4, y: 18, rotate: 8 };

  const headAnim =
    state === 'error' && !reducedMotion
      ? { x: [0, -9, 9, -6, 6, -3, 0], y: 0 }
      : state === 'success' && !reducedMotion
      ? { x: 0, y: [0, -10, 0, -5, 0] }
      : { x: 0, y: 0 };

  const eyesClosed = blinking && state !== 'covering';

  return (
    <div
      className="mx-auto flex h-24 w-28 items-center justify-center select-none"
      data-testid="monkey-mascot"
      data-monkey-state={state}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 140 120"
        className="h-full w-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle studio rim glow behind mascot */}
        <defs>
          <radialGradient id="monkeyRim" cx="35%" cy="25%" r="75%">
            <stop offset="0%" stopColor="#FF8A3D" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#3B5BFF" stopOpacity="0.06" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="60" r="52" fill="url(#monkeyRim)" />

        <motion.g
          animate={headAnim}
          transition={{ duration: reactionDuration, ease: ENTRANCE_EASE }}
        >
          {/* Ears (separate parts) */}
          <g data-part="ears">
            <circle cx="24" cy="56" r="15" fill="#7A4928" />
            <circle cx="24" cy="56" r="9" fill="#F2B88D" />
            <circle cx="116" cy="56" r="15" fill="#7A4928" />
            <circle cx="116" cy="56" r="9" fill="#F2B88D" />
          </g>

          {/* Head */}
          <g data-part="head">
            <ellipse cx="70" cy="56" rx="44" ry="40" fill="#8C542E" />
            {/* Soft top hair tuft */}
            <path
              d="M58 18C63 10 71 10 73 16C77 11 84 14 82 20"
              stroke="#7A4928"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>

          {/* Face mask & muzzle */}
          <g data-part="face">
            {/* Upper eye sockets mask */}
            <circle cx="53" cy="50" r="16" fill="#F4C7A1" />
            <circle cx="87" cy="50" r="16" fill="#F4C7A1" />
            {/* Lower cheeks / muzzle */}
            <ellipse cx="70" cy="71" rx="31" ry="21" fill="#F4C7A1" />
            {/* Cute nostrils */}
            <circle cx="65" cy="67" r="2.2" fill="#5A3319" />
            <circle cx="75" cy="67" r="2.2" fill="#5A3319" />
            {/* Mouth expression */}
            {state === 'success' ? (
              <path
                d="M58 76C63 85 77 85 82 76"
                stroke="#5A3319"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            ) : state === 'error' ? (
              <path
                d="M60 80C65 75 75 75 80 80"
                stroke="#5A3319"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M61 77C66 82 74 82 79 77"
                stroke="#5A3319"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Two Eyes */}
          <g data-part="eyes">
            {/* Left Eye */}
            <g transform="translate(53, 50)">
              <circle cx="0" cy="0" r="10.5" fill="#FFFFFF" />
              {eyesClosed ? (
                <path
                  d="M-7 0Q0 4 7 0"
                  stroke="#3E2312"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : (
                <motion.g
                  animate={{ x: pupilOffsetX, y: pupilOffsetY }}
                  transition={{ duration: eyeDuration, ease: ENTRANCE_EASE }}
                >
                  <circle cx="0" cy="0" r="5" fill="#181822" />
                  <circle cx="1.8" cy="-1.8" r="1.7" fill="#FFFFFF" />
                </motion.g>
              )}
            </g>

            {/* Right Eye */}
            <g transform="translate(87, 50)">
              <circle cx="0" cy="0" r="10.5" fill="#FFFFFF" />
              {eyesClosed ? (
                <path
                  d="M-7 0Q0 4 7 0"
                  stroke="#3E2312"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : (
                <motion.g
                  animate={{ x: pupilOffsetX, y: pupilOffsetY }}
                  transition={{ duration: eyeDuration, ease: ENTRANCE_EASE }}
                >
                  <circle cx="0" cy="0" r="5" fill="#181822" />
                  <circle cx="1.8" cy="-1.8" r="1.7" fill="#FFFFFF" />
                </motion.g>
              )}
            </g>
          </g>

          {/* Two Hands */}
          <g data-part="hands">
            {/* Left Hand */}
            <motion.g
              animate={leftHandTarget}
              transition={{ duration: handDuration, ease: ENTRANCE_EASE }}
              style={{ originX: '44px', originY: '90px' }}
            >
              <rect x="25" y="75" width="38" height="30" rx="14" fill="#7A4928" />
              <rect x="31" y="81" width="26" height="19" rx="9.5" fill="#E8B088" />
              {/* Solid overlapping fingers */}
              <rect x="27" y="69" width="11.5" height="16" rx="5.5" fill="#8C542E" />
              <rect x="38" y="67" width="12" height="18" rx="6" fill="#7A4928" />
              <rect x="49.5" y="69" width="11.5" height="16" rx="5.5" fill="#8C542E" />
            </motion.g>

            {/* Right Hand */}
            <motion.g
              animate={rightHandTarget}
              transition={{ duration: handDuration, ease: ENTRANCE_EASE }}
              style={{ originX: '96px', originY: '90px' }}
            >
              <rect x="77" y="75" width="38" height="30" rx="14" fill="#7A4928" />
              <rect x="83" y="81" width="26" height="19" rx="9.5" fill="#E8B088" />
              {/* Solid overlapping fingers */}
              <rect x="79" y="69" width="11.5" height="16" rx="5.5" fill="#8C542E" />
              <rect x="90" y="67" width="12" height="18" rx="6" fill="#7A4928" />
              <rect x="101.5" y="69" width="11.5" height="16" rx="5.5" fill="#8C542E" />
            </motion.g>
          </g>
        </motion.g>
      </svg>
    </div>
  );
}
