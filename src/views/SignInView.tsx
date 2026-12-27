import React, { useState } from 'react';
import { CinemaImage } from '../components/CinemaImage';
import { IMAGES } from '../data/mockData';

interface SignInViewProps {
  currentCity: string;
  onSignIn: (email: string, name: string) => void;
  onBackToApp: () => void;
}

export const SignInView: React.FC<SignInViewProps> = ({
  currentCity,
  onSignIn,
  onBackToApp,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetNote, setResetNote] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const derivedName =
      fullName.trim() ||
      (cleanEmail.includes('@') ? cleanEmail.split('@')[0].replace(/[._-]+/g, ' ') : 'Cinema Guest');
    const prettyName = derivedName.replace(/\b\w/g, (c) => c.toUpperCase());

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 4) {
      setErrorMsg('Please enter your password (at least 4 characters).');
      return;
    }
    setErrorMsg(null);
    onSignIn(cleanEmail, prettyName);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-6 bg-dark-surface animate-view-in">
      <div className="w-full max-w-5xl rounded-lg bg-dark-surface-container-low border border-metallic-gold/50 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left 5 Cols: Pure Audience Cinema Pitch */}
        <section className="lg:col-span-5 relative bg-midnight-black p-6 md:p-8 flex flex-col justify-between gap-6 overflow-hidden">
          <CinemaImage
            src={IMAGES.hero}
            alt="FULL HOUSE Cinema Premiere"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-midnight-black via-midnight-black/70 to-midnight-black/50" />

          <div className="relative z-10 flex items-center gap-2.5">
            <span className="w-10 h-10 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                theaters
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-dark-on-surface tracking-widest">
                FULL HOUSE
              </span>
              <span className="font-label text-[11px] text-metallic-gold tracking-wider">
                YOUR CINEMA. YOUR EXPERIENCE.
              </span>
            </div>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <span className="font-label text-label-sm text-metallic-gold tracking-widest">
              MOVIEGOER ACCOUNT · {currentCity.toUpperCase()}
            </span>
            <h1 className="font-headline text-headline-lg text-dark-on-surface text-balance">
              ONE ACCOUNT. EVERY SCREEN.
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Sign in to book seats with 3D auditorium previews, pre-order snacks, reserve parking, read &amp; share movie reviews, and earn loyalty rewards.
            </p>
          </div>

          <div className="relative z-10 flex flex-col gap-1 pt-4 border-t border-dark-outline-variant/60">
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              PRIVACY FIRST
            </span>
            <p className="font-body text-body-sm text-dark-on-surface">
              Your bookings, reviews, and rewards stay private inside your personal account.
            </p>
          </div>
        </section>

        {/* Right 7 Cols: Pure Customer Login / Sign Up */}
        <section className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  {mode === 'signin' ? 'SIGN IN TO FULL HOUSE' : 'CREATE YOUR ACCOUNT'}
                </h2>
                <p className="font-body text-body-sm text-dark-on-surface-variant">
                  {mode === 'signin'
                    ? 'Enter your email and password to access your passes & rewards.'
                    : 'Join free to unlock instant QR tickets, snack pickup, and loyalty points.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`px-3.5 py-1.5 rounded font-label text-label-sm cursor-pointer transition-colors ${
                    mode === 'signin'
                      ? 'bg-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  className={`px-3.5 py-1.5 rounded font-label text-label-sm cursor-pointer transition-colors ${
                    mode === 'register'
                      ? 'bg-cinema-red text-on-cinema-red'
                      : 'bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              {mode === 'register' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="full-name" className="font-label text-label-sm text-dark-on-surface-variant">
                    FULL NAME
                  </label>
                  <input
                    id="full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2.5 focus:outline-none focus:border-metallic-gold"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-email" className="font-label text-label-sm text-dark-on-surface-variant">
                  EMAIL ADDRESS
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-4 py-2.5 focus:outline-none focus:border-metallic-gold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="font-label text-label-sm text-dark-on-surface-variant">
                    PASSWORD
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setResetNote(`Password reset instructions sent to ${email.trim() || 'your email'}.`)
                    }
                    className="font-body text-body-sm text-metallic-gold hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface pl-4 pr-11 py-2.5 focus:outline-none focus:border-metallic-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {errorMsg && <p className="font-body text-body-sm text-error">{errorMsg}</p>}
              {resetNote && <p className="font-body text-body-sm text-success">{resetNote}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
              >
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-dark-outline-variant">
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Want to browse movies &amp; showtimes first?
            </span>
            <button
              type="button"
              onClick={onBackToApp}
              className="px-4 py-2 rounded border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-high font-label text-label-sm cursor-pointer transition-colors"
            >
              Continue as Guest →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
