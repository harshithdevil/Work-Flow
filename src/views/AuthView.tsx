import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
  type ConfirmationResult,
} from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { MonkeyMascot, type MonkeyState } from '../components/MonkeyMascot';
import { TeamFlowLogo } from '../components/TeamFlowLogo';
import { TeamStageCarousel } from '../components/TeamStageCarousel';
import { SLIDE_TRANSITION, scaledMs } from '../config/motion';
import {
  auth,
  formatAuthError,
  getSavedKeepSignedIn,
  googleProvider,
  isMobileBrowser,
  setAuthKeepSignedIn,
} from '../firebase';
import {
  DEFAULT_COUNTRY,
  filterCountries,
  formatNationalPhone,
  validatePhoneInput,
  type CountryOption,
} from '../utils/phoneAuth';

type LoginStep = 'phone' | 'otp' | 'email';
type EmailSubMode = 'login' | 'signup' | 'forgot';
type FocusedField = 'none' | 'email' | 'password' | 'confirmPassword';

interface AuthViewProps {
  initialError?: string;
}

const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -48 : 48,
    opacity: 0,
  }),
};

export function AuthView({ initialError = '' }: AuthViewProps) {
  const [step, setStep] = useState<LoginStep>('phone');
  const [slideDir, setSlideDir] = useState<number>(1);
  const [keepSignedIn, setKeepSignedIn] = useState<boolean>(() =>
    getSavedKeepSignedIn()
  );

  // Country & Phone step state
  const [selectedCountry, setSelectedCountry] =
    useState<CountryOption>(DEFAULT_COUNTRY);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [formattedE164, setFormattedE164] = useState('');

  // OTP step state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Email + Password step state
  const [emailMode, setEmailMode] = useState<EmailSubMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Monkey mascot tracking & reactions
  const [focusedField, setFocusedField] = useState<FocusedField>('none');
  const [emailLookRatio, setEmailLookRatio] = useState(0.5);
  const [monkeyReaction, setMonkeyReaction] = useState<'none' | 'error' | 'success'>(
    'none'
  );

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const confirmPasswordInputRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [infoMessage, setInfoMessage] = useState('');

  const countryMenuRef = useRef<HTMLDivElement>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  const filteredCountries = useMemo(
    () => filterCountries(countryQuery),
    [countryQuery]
  );

  // Close country dropdown on outside click or Escape
  useEffect(() => {
    if (!countryDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        countryMenuRef.current &&
        !countryMenuRef.current.contains(e.target as Node)
      ) {
        setCountryDropdownOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setCountryDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [countryDropdownOpen]);

  // 30s OTP resend countdown
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  // Auto-reset error shake back to idle/focused state
  useEffect(() => {
    if (monkeyReaction !== 'error') return;
    const timer = window.setTimeout(() => {
      setMonkeyReaction('none');
    }, scaledMs(480));
    return () => window.clearTimeout(timer);
  }, [monkeyReaction]);

  // Clean up invisible reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // Ignore cleanup failures
        }
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  const monkeyState: MonkeyState = useMemo(() => {
    if (monkeyReaction === 'success') return 'success';
    if (monkeyReaction === 'error') return 'error';
    if (
      (focusedField === 'password' && !showPassword) ||
      (focusedField === 'confirmPassword' && !showConfirmPassword)
    ) {
      return 'covering';
    }
    if (
      (focusedField === 'password' && showPassword) ||
      (focusedField === 'confirmPassword' && showConfirmPassword) ||
      showPassword ||
      showConfirmPassword
    ) {
      return 'peeking';
    }
    return 'idle';
  }, [
    monkeyReaction,
    focusedField,
    showPassword,
    showConfirmPassword,
  ]);

  const updateLookFromInput = (el: HTMLInputElement | null, fallbackLen: number) => {
    const pos = el?.selectionStart ?? fallbackLen;
    const ratio = Math.min(1, Math.max(0, pos / 26));
    setEmailLookRatio(ratio);
  };

  const goToStep = (next: LoginStep, dir: number) => {
    setSlideDir(dir);
    setError('');
    setInfoMessage('');
    setFocusedField('none');
    setMonkeyReaction('none');
    setStep(next);
  };

  const getOrCreateRecaptcha = useCallback((): RecaptchaVerifier => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore reset error
      }
      recaptchaVerifierRef.current = null;
    }
    const container = document.getElementById('recaptcha-container');
    if (container) {
      container.innerHTML = '';
    }
    const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
    });
    recaptchaVerifierRef.current = verifier;
    return verifier;
  }, []);

  const handleToggleKeepSignedIn = async () => {
    const next = !keepSignedIn;
    setKeepSignedIn(next);
    try {
      await setAuthKeepSignedIn(next);
    } catch {
      // Persistence errors are handled cleanly during auth submission
    }
  };

  const handleSendOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setInfoMessage('');

    const { e164, error: phoneErr } = validatePhoneInput(
      phoneInput,
      selectedCountry
    );
    if (phoneErr || !e164) {
      setError(phoneErr ?? 'Enter a valid phone number.');
      return;
    }

    setBusy(true);
    try {
      await setAuthKeepSignedIn(keepSignedIn);
      const verifier = getOrCreateRecaptcha();
      const result = await signInWithPhoneNumber(auth, e164, verifier);
      setConfirmationResult(result);
      setFormattedE164(`${selectedCountry.dialCode} ${phoneInput}`.trim());
      setOtpDigits(['', '', '', '', '', '']);
      setResendSeconds(30);
      goToStep('otp', 1);
      window.setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 120);
    } catch (err) {
      setError(formatAuthError(err));
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaVerifierRef.current = null;
      }
    } finally {
      setBusy(false);
    }
  };

  const submitOtpCode = useCallback(
    async (code: string) => {
      if (!confirmationResult) {
        setError('Verification session expired. Request a new code.');
        return;
      }
      if (code.length !== 6) {
        setError('Enter the 6-digit verification code.');
        return;
      }
      setBusy(true);
      setError('');
      setInfoMessage('');
      try {
        await setAuthKeepSignedIn(keepSignedIn);
        await confirmationResult.confirm(code);
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
    },
    [confirmationResult, keepSignedIn]
  );

  const handleOtpChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...otpDigits];
      for (let offset = 0; offset < cleaned.length && index + offset < 6; offset++) {
        next[index + offset] = cleaned[offset];
      }
      setOtpDigits(next);
      const lastFilled = Math.min(5, index + cleaned.length - 1);
      otpRefs.current[lastFilled]?.focus();
      const joined = next.join('');
      if (joined.length === 6) {
        void submitOtpCode(joined);
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (error) setError('');

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (joined.length === 6 && !next.includes('')) {
      void submitOtpCode(joined);
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      e.preventDefault();
      const next = [...otpDigits];
      next[index - 1] = '';
      setOtpDigits(next);
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    setError('');
    const focusIdx = Math.min(5, pasted.length);
    otpRefs.current[focusIdx]?.focus();
    if (pasted.length === 6) {
      void submitOtpCode(pasted);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      await setAuthKeepSignedIn(keepSignedIn);
      if (isMobileBrowser()) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setInfoMessage('Popup blocked by your browser. Redirecting to Google sign-in...');
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(formatAuthError(redirectErr));
        }
      } else {
        setError(formatAuthError(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email address.');
      setMonkeyReaction('error');
      return;
    }

    if (emailMode === 'forgot') {
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setMonkeyReaction('success');
        setInfoMessage(
          `Password reset link sent to ${trimmedEmail}. Check your inbox and spam folder.`
        );
      } catch (err) {
        setMonkeyReaction('error');
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!password) {
      setError('Enter your password.');
      setMonkeyReaction('error');
      return;
    }

    if (emailMode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      setMonkeyReaction('error');
      return;
    }

    setBusy(true);
    try {
      await setAuthKeepSignedIn(keepSignedIn);
      if (emailMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );
        const trimmedName = displayName.trim();
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
        }
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
      setMonkeyReaction('success');
    } catch (err) {
      setMonkeyReaction('error');
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
    window.requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword((prev) => !prev);
    window.requestAnimationFrame(() => {
      confirmPasswordInputRef.current?.focus();
    });
  };

  const otpCode = otpDigits.join('');

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* Invisible reCAPTCHA mount target outside animated cards */}
      <div id="recaptcha-container" className="sr-only" aria-hidden="true" />

      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center gap-7 px-4 py-8 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-12 lg:px-10">
        {/* Right half on desktop / Top smaller stage on mobile */}
        <div className="order-1 w-full lg:order-2">
          <TeamStageCarousel />
        </div>

        {/* Left half on desktop / Below image on mobile */}
        <main className="order-2 lg:order-1 login-frosted-card animate-page-enter w-full max-w-[390px] mx-auto p-6 sm:p-7">
          {step === 'email' ? (
            <div className="flex flex-col items-center text-center">
              <MonkeyMascot state={monkeyState} lookRatio={emailLookRatio} />
              <h1 className="mt-2 font-display text-[22px] font-extrabold tracking-tight text-[#F5F5F7]">
                {emailMode === 'signup'
                  ? 'Create your account'
                  : emailMode === 'forgot'
                  ? 'Reset your password'
                  : 'Sign in with email'}
              </h1>
              <p className="mt-1 text-[13px] leading-snug text-[#9A9AAE]">
                Use your TeamFlow email and password.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <TeamFlowLogo size="lg" />
              <h1 className="mt-5 font-display text-[22px] font-extrabold tracking-tight text-[#F5F5F7]">
                {step === 'otp' ? formattedE164 : 'Sign in to TeamFlow'}
              </h1>
              <p className="mt-1.5 text-[13px] leading-snug text-[#9A9AAE]">
                {step === 'otp'
                  ? 'We sent a 6-digit code to your phone.'
                  : 'Confirm your country and enter your phone number.'}
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF3B5C]/45 bg-[#FF3B5C]/15 p-3 text-xs text-[#F5F5F7]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B5C]"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#22C55E]/45 bg-[#22C55E]/15 p-3 text-xs text-[#F5F5F7]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]"
                aria-hidden="true"
              />
              <span>{infoMessage}</span>
            </div>
          )}

          <div className="mt-4 pt-2.5 [overflow-x:clip] [overflow-y:visible]">
            <AnimatePresence mode="wait" custom={slideDir}>
              {step === 'phone' && (
                <motion.div
                  key="step-phone"
                  custom={slideDir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SLIDE_TRANSITION}
                >
                  <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
                    {/* Floating-label searchable Country Selector */}
                    <div className="relative" ref={countryMenuRef}>
                      <span className="pointer-events-none absolute -top-2 left-3 z-10 bg-[#14141B] px-1.5 text-[11px] font-semibold text-[#9A9AAE]">
                        Country
                      </span>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={countryDropdownOpen}
                        onClick={() => {
                          setCountryDropdownOpen((prev) => !prev);
                          setCountryQuery('');
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl border border-white/12 bg-[#14141B]/90 px-3.5 py-2.5 text-left text-sm text-[#F5F5F7] transition-colors hover:border-white/25 focus:border-[#FF5B1F] focus:outline-none"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base leading-none" aria-hidden="true">
                            {selectedCountry.flag}
                          </span>
                          <span className="truncate font-semibold">
                            {selectedCountry.name}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs text-[#9A9AAE]">
                            {selectedCountry.dialCode}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-[#9A9AAE] transition-transform ${
                              countryDropdownOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      {countryDropdownOpen && (
                        <div className="absolute left-0 right-0 top-[54px] z-40 rounded-2xl border border-white/15 bg-[#14141B] shadow-[0_28px_56px_-10px_rgba(0,0,0,0.98)] overflow-hidden">
                          <div className="relative border-b border-white/10 p-2">
                            <Search
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9A9AAE]"
                              aria-hidden="true"
                            />
                            <input
                              type="text"
                              autoFocus
                              value={countryQuery}
                              onChange={(e) => setCountryQuery(e.target.value)}
                              placeholder="Search country or code..."
                              aria-label="Search country"
                              className="w-full rounded-lg bg-[#0B0B0F] pl-8 pr-3 py-2 text-xs text-[#F5F5F7] placeholder:text-[#9A9AAE] focus:outline-none"
                            />
                          </div>
                          <ul
                            role="listbox"
                            aria-label="Countries"
                            className="max-h-56 overflow-y-auto p-1"
                          >
                            {filteredCountries.length === 0 ? (
                              <li className="px-3 py-3 text-center text-xs text-[#9A9AAE]">
                                No matching countries
                              </li>
                            ) : (
                              filteredCountries.map((country) => {
                                const isSelected = country.iso === selectedCountry.iso;
                                return (
                                  <li key={`${country.iso}-${country.dialCode}`}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={isSelected}
                                      onClick={() => {
                                        setSelectedCountry(country);
                                        setPhoneInput((prev) =>
                                          formatNationalPhone(prev, country)
                                        );
                                        setCountryDropdownOpen(false);
                                        setError('');
                                      }}
                                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                                        isSelected
                                          ? 'bg-[#FF5B1F]/20 text-[#F5F5F7]'
                                          : 'text-[#F5F5F7] hover:bg-white/[0.06]'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2.5 min-w-0">
                                        <span className="text-base leading-none">
                                          {country.flag}
                                        </span>
                                        <span className="truncate font-medium">
                                          {country.name}
                                        </span>
                                      </span>
                                      <span className="flex items-center gap-2 shrink-0">
                                        <span className="font-mono text-[#9A9AAE]">
                                          {country.dialCode}
                                        </span>
                                        {isSelected && (
                                          <Check
                                            className="h-3.5 w-3.5 text-[#FF8A3D]"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </span>
                                    </button>
                                  </li>
                                );
                              })
                            )}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Floating-label Phone Number Input */}
                    <div className="relative">
                      <label
                        htmlFor="auth-phone-input"
                        className="pointer-events-none absolute -top-2 left-3 z-10 bg-[#14141B] px-1.5 text-[11px] font-semibold text-[#9A9AAE]"
                      >
                        Phone number
                      </label>
                      <div className="flex min-h-[50px] items-center rounded-xl border border-white/12 bg-[#14141B]/90 px-3.5 focus-within:border-[#FF5B1F] transition-colors">
                        <span className="mr-2.5 border-r border-white/10 pr-2.5 font-mono text-sm font-semibold text-[#F5F5F7] select-none">
                          {selectedCountry.dialCode}
                        </span>
                        <input
                          id="auth-phone-input"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          value={phoneInput}
                          onChange={(e) => {
                            setPhoneInput(
                              formatNationalPhone(e.target.value, selectedCountry)
                            );
                            if (error) setError('');
                          }}
                          placeholder={selectedCountry.iso === 'IN' ? '98765 43210' : 'Phone number'}
                          className="w-full bg-transparent py-2.5 font-mono text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Keep me signed in toggle */}
                    <div className="flex min-h-[44px] items-center justify-between px-0.5">
                      <label
                        htmlFor="keep-signed-in-toggle"
                        className="cursor-pointer select-none text-sm font-medium text-[#F5F5F7]"
                      >
                        Keep me signed in
                      </label>
                      <button
                        id="keep-signed-in-toggle"
                        type="button"
                        role="switch"
                        aria-checked={keepSignedIn}
                        onClick={handleToggleKeepSignedIn}
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                          keepSignedIn
                            ? 'border-[#FF8A3D]/60 bg-[#FF5B1F]'
                            : 'border-white/15 bg-[#1C1C26]'
                        }`}
                      >
                        <span
                          style={{ transitionDuration: 'calc(200ms * var(--speed))' }}
                          className={`inline-block h-5 w-5 rounded-full bg-[#F5F5F7] shadow transition-transform ${
                            keepSignedIn ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Uppercase NEXT Primary CTA */}
                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-raised-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold uppercase tracking-wider disabled:opacity-60"
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>SENDING...</span>
                        </>
                      ) : (
                        <span>NEXT</span>
                      )}
                    </button>
                  </form>

                  {/* Divider + Secondary OAuth / Email */}
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-xs font-semibold text-[#9A9AAE]">or</span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={busy}
                      className="btn-raised-secondary flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl text-xs font-bold disabled:opacity-60"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.6 12 2.6 6.8 2.6 2.6 6.8 2.6 12s4.2 9.4 9.4 9.4c5.4 0 9-3.8 9-9.1 0-.6-.1-1.1-.2-1.6H12z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => goToStep('email', 1)}
                      disabled={busy}
                      className="btn-raised-secondary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-xs font-bold disabled:opacity-60"
                    >
                      <Mail className="h-4 w-4 text-[#8AA0FF]" aria-hidden="true" />
                      <span>Continue with email</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 'otp' && (
                <motion.div
                  key="step-otp"
                  custom={slideDir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SLIDE_TRANSITION}
                  className="space-y-5"
                >
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => goToStep('phone', -1)}
                      disabled={busy}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#FF8A3D] hover:text-[#F5F5F7] transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Wrong number?</span>
                    </button>
                  </div>

                  {/* 6-box OTP input */}
                  <div
                    className="grid grid-cols-6 gap-2"
                    role="group"
                    aria-label="6-digit verification code"
                  >
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        aria-label={`Verification digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        disabled={busy}
                        className="h-12 w-full rounded-xl border border-white/15 bg-[#14141B] text-center font-mono text-lg font-bold text-[#F5F5F7] focus:border-[#FF5B1F] focus:outline-none disabled:opacity-60"
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={busy || otpCode.length !== 6}
                    onClick={() => void submitOtpCode(otpCode)}
                    className="btn-raised-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>VERIFYING...</span>
                      </>
                    ) : (
                      <span>VERIFY</span>
                    )}
                  </button>

                  <div className="text-center">
                    {resendSeconds > 0 ? (
                      <p className="font-mono text-xs text-[#9A9AAE] tabular-nums">
                        Resend code in {resendSeconds}s
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSendOtp()}
                        className="min-h-[44px] px-3 text-xs font-semibold text-[#8AA0FF] hover:text-[#F5F5F7] transition-colors"
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {step === 'email' && (
                <motion.div
                  key="step-email"
                  custom={slideDir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={SLIDE_TRANSITION}
                >
                  {/* Mode Switcher */}
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#0B0B0F]/70 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('login');
                        setError('');
                        setInfoMessage('');
                        setMonkeyReaction('none');
                      }}
                      className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                        emailMode === 'login'
                          ? 'bg-gradient-to-r from-[#FF5B1F] to-[#FF8A3D] text-[#0B0B0F]'
                          : 'text-[#9A9AAE] hover:text-[#F5F5F7]'
                      }`}
                    >
                      Log in
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('signup');
                        setError('');
                        setInfoMessage('');
                        setMonkeyReaction('none');
                      }}
                      className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                        emailMode === 'signup'
                          ? 'bg-gradient-to-r from-[#FF5B1F] to-[#FF8A3D] text-[#0B0B0F]'
                          : 'text-[#9A9AAE] hover:text-[#F5F5F7]'
                      }`}
                    >
                      Sign up
                    </button>
                  </div>

                  <form
                    onSubmit={handleEmailSubmit}
                    className="mt-4 space-y-3.5"
                    noValidate
                  >
                    {emailMode === 'signup' && (
                      <div>
                        <label
                          htmlFor="auth-display-name"
                          className="block text-xs font-semibold text-[#9A9AAE]"
                        >
                          Your Name
                        </label>
                        <div className="relative mt-1.5">
                          <UserIcon
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A9AAE]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-display-name"
                            type="text"
                            autoComplete="name"
                            value={displayName}
                            onFocus={() => setFocusedField('none')}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Optional (defaults to email name)"
                            className="min-h-[46px] w-full rounded-xl border border-white/12 bg-[#14141B] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-semibold text-[#9A9AAE]"
                      >
                        Email Address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A9AAE]"
                          aria-hidden="true"
                        />
                        <input
                          ref={emailInputRef}
                          id="auth-email"
                          name="username"
                          type="email"
                          autoComplete="username"
                          value={email}
                          onFocus={(e) => {
                            setFocusedField('email');
                            updateLookFromInput(e.currentTarget, e.currentTarget.value.length);
                          }}
                          onBlur={() => setFocusedField('none')}
                          onClick={(e) =>
                            updateLookFromInput(e.currentTarget, e.currentTarget.value.length)
                          }
                          onKeyUp={(e) =>
                            updateLookFromInput(e.currentTarget, e.currentTarget.value.length)
                          }
                          onChange={(e) => {
                            setEmail(e.target.value);
                            updateLookFromInput(e.currentTarget, e.target.value.length);
                            if (monkeyReaction === 'error') setMonkeyReaction('none');
                          }}
                          placeholder="you@example.com"
                          className="min-h-[46px] w-full rounded-xl border border-white/12 bg-[#14141B] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
                        />
                      </div>
                    </div>

                    {emailMode !== 'forgot' && (
                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-semibold text-[#9A9AAE]"
                          >
                            Password
                          </label>
                          {emailMode === 'login' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEmailMode('forgot');
                                setError('');
                                setInfoMessage('');
                                setFocusedField('none');
                                setMonkeyReaction('none');
                              }}
                              className="min-h-[36px] text-xs font-semibold text-[#8AA0FF] hover:text-[#F5F5F7] transition-colors"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative mt-1">
                          <Lock
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A9AAE]"
                            aria-hidden="true"
                          />
                          <input
                            ref={passwordInputRef}
                            id="auth-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={
                              emailMode === 'signup' ? 'new-password' : 'current-password'
                            }
                            value={password}
                            onFocus={() => setFocusedField('password')}
                            onBlur={() => setFocusedField('none')}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (monkeyReaction === 'error') setMonkeyReaction('none');
                            }}
                            placeholder="••••••••"
                            className="min-h-[46px] w-full rounded-xl border border-white/12 bg-[#14141B] pl-10 pr-12 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={togglePasswordVisibility}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#9A9AAE] hover:bg-white/[0.06] hover:text-[#F5F5F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5B1F] transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {emailMode === 'signup' && (
                      <div>
                        <label
                          htmlFor="auth-confirm-password"
                          className="block text-xs font-semibold text-[#9A9AAE]"
                        >
                          Confirm Password
                        </label>
                        <div className="relative mt-1.5">
                          <Lock
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A9AAE]"
                            aria-hidden="true"
                          />
                          <input
                            ref={confirmPasswordInputRef}
                            id="auth-confirm-password"
                            name="confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onFocus={() => setFocusedField('confirmPassword')}
                            onBlur={() => setFocusedField('none')}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              if (monkeyReaction === 'error') setMonkeyReaction('none');
                            }}
                            placeholder="••••••••"
                            className="min-h-[46px] w-full rounded-xl border border-white/12 bg-[#14141B] pl-10 pr-12 py-2.5 text-sm text-[#F5F5F7] placeholder:text-[#9A9AAE]/60 focus:border-[#FF5B1F] focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label={
                              showConfirmPassword
                                ? 'Hide confirm password'
                                : 'Show confirm password'
                            }
                            aria-pressed={showConfirmPassword}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={toggleConfirmPasswordVisibility}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#9A9AAE] hover:bg-white/[0.06] hover:text-[#F5F5F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5B1F] transition-colors"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-raised-primary flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold disabled:opacity-60"
                    >
                      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>
                        {busy
                          ? 'Please wait...'
                          : emailMode === 'login'
                          ? 'Log in with Email'
                          : emailMode === 'signup'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                      </span>
                    </button>

                    {emailMode === 'forgot' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('login');
                          setError('');
                          setInfoMessage('');
                        }}
                        className="min-h-[44px] w-full text-center text-xs font-semibold text-[#9A9AAE] hover:text-[#F5F5F7] transition-colors"
                      >
                        Back to Log in
                      </button>
                    )}
                  </form>

                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => goToStep('phone', -1)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-semibold text-[#9A9AAE] hover:text-[#F5F5F7] transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back to phone sign-in</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
