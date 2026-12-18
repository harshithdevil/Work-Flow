import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import teamAssignImg from '../assets/images/team_assign_tasks_1797594563091.jpg';
import teamCreateImg from '../assets/images/team_create_projects_1797594560899.jpg';
import teamFinishImg from '../assets/images/team_finish_together_1797594561240.jpg';
import teamTrackImg from '../assets/images/team_track_progress_1797594560286.jpg';
import { ENTRANCE_EASE, MOTION_SCALE, scaledMs, scaledSec } from '../config/motion';

interface SlideItem {
  id: string;
  src: string;
  caption: string;
  alt: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'create',
    src: teamCreateImg,
    caption: 'Create projects',
    alt: 'Team members organizing shared project folders',
  },
  {
    id: 'assign',
    src: teamAssignImg,
    caption: 'Assign tasks',
    alt: 'Teammates passing task cards into a shared queue',
  },
  {
    id: 'track',
    src: teamTrackImg,
    caption: 'Track progress',
    alt: 'Progress rings and milestone bars rising cleanly',
  },
  {
    id: 'finish',
    src: teamFinishImg,
    caption: 'Finish together',
    alt: 'Teammates celebrating beside a finished checkmark',
  },
];

const SLIDE_INTERVAL_MS = scaledMs(5000);
const SLIDE_FADE_DURATION = scaledSec(0.38);

export function TeamStageCarousel() {
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) {
      setActiveIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return;
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 7).toFixed(2)),
      ry: Number((nx * 8).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const currentSlide = SLIDES[reducedMotion ? 0 : activeIndex];
  const hasFailed = Boolean(failedSlides[currentSlide.id]);

  return (
    <section
      aria-label="TeamFlow highlights"
      className="relative flex flex-col items-center justify-center w-full select-none"
    >
      {/* Soft blurred orange and cobalt glows on graphite background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-6 h-56 w-56 lg:h-80 lg:w-80 rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 91, 31, 0.48) 0%, rgba(255, 91, 31, 0) 70%)',
          filter: 'blur(64px)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-6 h-56 w-56 lg:h-80 lg:w-80 rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(59, 91, 255, 0.46) 0%, rgba(59, 91, 255, 0) 70%)',
          filter: 'blur(68px)',
        }}
      />

      {/* Floating + Pointer Parallax Image Frame */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative w-full max-w-[280px] sm:max-w-[340px] lg:max-w-[460px]"
      >
        <div
          className={reducedMotion ? '' : 'animate-stage-float'}
          style={{
            transform: reducedMotion
              ? undefined
              : `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: `transform ${Math.round(280 * MOTION_SCALE)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <div className="slab-panel overflow-hidden rounded-[24px] p-2 sm:p-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#0B0B0F]">
              {SLIDES.map((slide, idx) => {
                const activeIndexResolved = reducedMotion ? 0 : activeIndex;
                const isActive = idx === activeIndexResolved;
                const slideFailed = Boolean(failedSlides[slide.id]);

                return (
                  <motion.div
                    key={slide.id}
                    initial={false}
                    animate={{
                      opacity: isActive ? 1 : 0,
                      scale: isActive ? 1 : 1.02,
                    }}
                    transition={{
                      duration: reducedMotion ? 0.01 : SLIDE_FADE_DURATION,
                      ease: ENTRANCE_EASE,
                    }}
                    aria-hidden={!isActive}
                    className="absolute inset-0 h-full w-full"
                    style={{ pointerEvents: isActive ? 'auto' : 'none' }}
                  >
                    {slideFailed ? (
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(255,91,31,0.28) 0%, #14141B 52%, rgba(59,91,255,0.28) 100%)',
                        }}
                      >
                        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-[#FF5B1F] to-[#3B5BFF] opacity-70" />
                      </div>
                    ) : (
                      <img
                        src={slide.src}
                        alt={slide.alt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedSlides((prev) => ({
                            ...prev,
                            [slide.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover"
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Caption under the image */}
      <div className="mt-4 lg:mt-6 min-h-[28px] text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={currentSlide.caption}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{
              duration: reducedMotion ? 0.01 : scaledSec(0.24),
              ease: ENTRANCE_EASE,
            }}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F5F5F7]"
          >
            {currentSlide.caption}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Small Pagination Dots */}
      <div
        className="mt-2 flex items-center justify-center gap-1"
        role="tablist"
        aria-label="Slide selector"
      >
        {SLIDES.map((slide, idx) => {
          const active = idx === (reducedMotion ? 0 : activeIndex);
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Show slide ${idx + 1}: ${slide.caption}`}
              onClick={() => setActiveIndex(idx)}
              className="flex min-h-[32px] min-w-[24px] items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5B1F]"
            >
              <span
                style={{
                  transitionDuration: `calc(240ms * var(--speed))`,
                }}
                className={`block h-2 rounded-full transition-all ${
                  active
                    ? 'w-5 bg-[#FF5B1F]'
                    : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
