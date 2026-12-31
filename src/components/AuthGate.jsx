import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const PIN_STORAGE_KEY = 'moktar_session_pin_hash';

async function hashPin(pin) {
  const data = new TextEncoder().encode(pin);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function AuthGate({ children, onAuthReady }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('collector');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // লগইন-পরবর্তী দ্রুত স্ক্রিন লক (PIN)
  const [pinLocked, setPinLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [hasSavedPin, setHasSavedPin] = useState(false);

  const loadRole = async (currentSession) => {
    if (!currentSession?.user?.id) {
      setRole('collector');
      onAuthReady?.({ session: null, role: null, lockScreen: () => {} });
      return;
    }

    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', currentSession.user.id)
      .maybeSingle();

    const resolvedRole = !error && data?.role ? data.role : 'collector';
    setRole(resolvedRole);

    const savedHash = localStorage.getItem(`${PIN_STORAGE_KEY}_${currentSession.user.id}`);
    setHasSavedPin(Boolean(savedHash));

    onAuthReady?.({
      session: currentSession,
      role: resolvedRole,
      lockScreen: () => {
        setPinInput('');
        setPinError('');
        setPinLocked(true);
      },
    });
  };

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      await loadRole(currentSession);
      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      await loadRole(nextSession ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);
    if (error) {
      setAuthError('ইমেইল বা পাসওয়ার্ড সঠিক নয়।');
      return;
    }
    setPassword('');
    setPinLocked(false);
  };

  const handleSignOut = async () => {
    setPinLocked(false);
    setPinInput('');
    await supabase.auth.signOut();
  };

  const handleSavePin = async (e) => {
    e.preventDefault();
    setPinError('');
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('৪ সংখ্যার PIN দিন (যেমন: 4829)।');
      return;
    }
    const digest = await hashPin(pinInput);
    localStorage.setItem(`${PIN_STORAGE_KEY}_${session.user.id}`, digest);
    setHasSavedPin(true);
    setPinInput('');
    setPinLocked(false);
  };

  const handleUnlockPin = async (e) => {
    e.preventDefault();
    setPinError('');
    const savedHash = localStorage.getItem(`${PIN_STORAGE_KEY}_${session.user.id}`);
    const inputHash = await hashPin(pinInput);
    if (!savedHash || inputHash !== savedHash) {
      setPinError('PIN ভুল হয়েছে।');
      return;
    }
    setPinInput('');
    setPinLocked(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6">
        <p className="text-sm">নিরাপত্তা যাচাই হচ্ছে...</p>
      </div>
    );
  }

  // ১. Supabase লগইন ছাড়া কেউ ভেতরে ঢুকতে পারবে না
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-6 text-white space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold">Moktar Enterprise</h1>
            <p className="text-xs text-slate-400 mt-1">Supabase ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন</p>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">ইমেইল</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm"
              placeholder="owner@example.com"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">পাসওয়ার্ড</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm"
              placeholder="••••••••"
            />
          </div>

          {authError && <p className="text-xs text-red-400">{authError}</p>}

          <button
            type="submit"
            className="w-full py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
          >
            লগইন করুন
          </button>
        </form>
      </div>
    );
  }

  // ২. লগইন-পরবর্তী দ্রুত স্ক্রিন লক (PIN)
  if (pinLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
        <form
          onSubmit={hasSavedPin ? handleUnlockPin : handleSavePin}
          className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-6 text-white space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold">
              {hasSavedPin ? 'স্ক্রিন আনলক (৪-ডিজিট PIN)' : 'দ্রুত লকের জন্য ৪-ডিজিট PIN সেট করুন'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {session.user.email} ({role})
            </p>
          </div>

          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
            className="w-full px-3 py-2 rounded bg-slate-800 border border-slate-700 text-center tracking-widest text-lg"
            placeholder="0000"
          />

          {pinError && <p className="text-xs text-red-400">{pinError}</p>}

          <button
            type="submit"
            className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
          >
            {hasSavedPin ? 'আনলক করুন' : 'PIN সেভ করুন'}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
          >
            অ্যাকাউন্ট পরিবর্তন / লগআউট
          </button>
        </form>
      </div>
    );
  }

  return children;
}