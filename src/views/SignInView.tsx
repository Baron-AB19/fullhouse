import React, { useState } from 'react';
import { detectStaffRoleFromEmail } from '../data/theatreAuth';

const REGISTERED_USERS_KEY = 'full_house_registered_users_v1';

interface RegisteredUser {
  name: string;
  email: string;
  password: string;
}

function loadRegisteredUsers(): Record<string, RegisteredUser> {
  try {
    const raw = window.localStorage.getItem(REGISTERED_USERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, RegisteredUser>) : {};
  } catch {
    return {};
  }
}

function saveRegisteredUsers(users: Record<string, RegisteredUser>) {
  try {
    window.localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

interface SignInViewProps {
  currentCity: string;
  onSignIn: (email: string, name: string) => void;
  onBackToApp: () => void;
}

export const SignInView: React.FC<SignInViewProps> = ({
  onSignIn,
  onBackToApp,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<'register' | 'signin' | null>(null);
  const [resetNote, setResetNote] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const lowerEmail = cleanEmail.toLowerCase();
    const derivedName =
      fullName.trim() ||
      (cleanEmail.includes('@') ? cleanEmail.split('@')[0].replace(/[._-]+/g, ' ') : 'Cinema Guest');
    const prettyName = derivedName.replace(/\b\w/g, (c) => c.toUpperCase());

    setResetNote(null);
    setErrorAction(null);

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email.');
      return;
    }
    if (!password || password.length < 4) {
      setErrorMsg('Password must be at least 4 characters.');
      return;
    }

    // Allow recognized venue/admin IDs through silently without requiring audience signup
    if (mode === 'signin' && detectStaffRoleFromEmail(cleanEmail)) {
      setErrorMsg(null);
      onSignIn(cleanEmail, prettyName);
      return;
    }

    const users = loadRegisteredUsers();

    if (mode === 'signin') {
      const existing = users[lowerEmail];
      if (!existing) {
        setErrorMsg('Not registered yet.');
        setErrorAction('register');
        return;
      }
      if (existing.password !== password) {
        setErrorMsg('Incorrect password.');
        return;
      }
      setErrorMsg(null);
      onSignIn(existing.email, existing.name);
      return;
    }

    // Register mode
    if (users[lowerEmail]) {
      setErrorMsg('Account already exists.');
      setErrorAction('signin');
      return;
    }

    users[lowerEmail] = { name: prettyName, email: cleanEmail, password };
    saveRegisteredUsers(users);
    setErrorMsg(null);
    onSignIn(cleanEmail, prettyName);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 pb-24 lg:pb-10 bg-dark-surface animate-view-in">
      <div className="w-full max-w-[420px] rounded-xl bg-dark-surface-container-low border border-metallic-gold/40 p-7 sm:p-8 shadow-xl flex flex-col gap-6">
        {/* Centered Brand & Heading */}
        <div className="flex flex-col items-center text-center gap-2.5">
          <span className="w-11 h-11 rounded-lg bg-cinema-red flex items-center justify-center text-on-cinema-red">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              theaters
            </span>
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-headline-md text-dark-on-surface tracking-widest">
              FULL HOUSE
            </h1>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              {mode === 'signin' ? 'Sign in to continue' : 'Create your account'}
            </p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div
          className="grid grid-cols-2 p-1 rounded-lg bg-dark-surface-container border border-dark-outline-variant/60"
          role="tablist"
          aria-label="Account mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setErrorAction(null);
            }}
            className={`h-9 rounded-md font-label text-label-sm whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'signin'
                ? 'bg-cinema-red text-on-cinema-red shadow-sm'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
              setErrorAction(null);
            }}
            className={`h-9 rounded-md font-label text-label-sm whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'register'
                ? 'bg-cinema-red text-on-cinema-red shadow-sm'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="full-name" className="font-label text-label-sm text-dark-on-surface-variant">
                Name
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-3.5 focus:outline-none focus:border-metallic-gold transition-colors"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="font-label text-label-sm text-dark-on-surface-variant">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface px-3.5 focus:outline-none focus:border-metallic-gold transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="auth-password" className="font-label text-label-sm text-dark-on-surface-variant">
                Password
              </label>
              <button
                type="button"
                onClick={() =>
                  setResetNote(`Reset link sent to ${email.trim() || 'your email'}.`)
                }
                className="font-body text-body-sm text-metallic-gold hover:underline whitespace-nowrap cursor-pointer"
              >
                Forgot?
              </button>
            </div>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-body-md text-dark-on-surface pl-3.5 pr-11 focus:outline-none focus:border-metallic-gold transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-dark-on-surface-variant hover:text-metallic-gold cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="font-body text-body-sm text-dark-error text-center">
              {errorMsg}{' '}
              {errorAction === 'register' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setErrorAction(null);
                  }}
                  className="font-label text-metallic-gold underline cursor-pointer"
                >
                  Please sign up
                </button>
              )}
              {errorAction === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setErrorAction(null);
                  }}
                  className="font-label text-metallic-gold underline cursor-pointer"
                >
                  Please log in
                </button>
              )}
            </p>
          )}
          {resetNote && <p className="font-body text-body-sm text-success text-center">{resetNote}</p>}

          <button
            type="submit"
            className="mt-1 w-full h-11 rounded-md bg-cinema-red text-on-cinema-red hover:bg-light-primary font-label text-label-lg whitespace-nowrap transition-colors cursor-pointer"
          >
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Minimal Guest Exit */}
        <button
          type="button"
          onClick={onBackToApp}
          className="mx-auto font-label text-label-sm text-metallic-gold hover:underline whitespace-nowrap cursor-pointer"
        >
          Continue as Guest →
        </button>
      </div>
    </div>
  );
};
