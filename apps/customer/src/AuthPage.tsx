import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, KeyRound, LockKeyhole, Mail, Waves } from 'lucide-react';
import { supabase } from './supabase';

type AuthPageProps = {
  recoveryMode: boolean;
  onAuthenticated: () => void;
};

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function AuthPage({ recoveryMode, onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const configured = Boolean(supabase);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setMessage('');
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!supabase) {
      setError('Add your Supabase URL and anon or publishable key to apps/customer/.env.local to enable sign in.');
      return;
    }

    setBusy(true);
    try {
      if (recoveryMode) {
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) throw updateError;
        setMessage('Your password has been updated. You can continue to your booking.');
        onAuthenticated();
      } else if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setMessage('If an account exists for that email, a password reset link is on its way.');
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onAuthenticated();
        } else {
          setMessage('Check your email to confirm your account, then sign in to continue your booking.');
          setMode('signin');
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        if (data.session) onAuthenticated();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We could not complete that request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = recoveryMode
    ? 'Choose a new password.'
    : mode === 'signup'
      ? 'Create your account.'
      : mode === 'forgot'
        ? 'Reset your password.'
        : 'Welcome back.';

  return (
    <main className="auth-page customer-auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="auth-brand" href="/" aria-label="Chill Zone home">
          <span className="auth-brand-mark"><Waves size={20} /></span>
          <span><strong>CHILL ZONE</strong><small>CAR WASH &amp; MORE</small></span>
        </a>

        <p className="auth-eyebrow">YOUR CAR. OUR CARE.</p>
        <h1 id="auth-title">{title}</h1>
        <p className="auth-intro">
          {recoveryMode
            ? 'Set a new password to get back to your booking.'
            : mode === 'signup'
              ? 'Create an account to book your next fresh ride.'
              : mode === 'forgot'
                ? 'Enter your email and we’ll send you a secure reset link.'
                : 'Sign in to continue to your wash booking.'}
        </p>

        {!configured && (
          <div className="auth-config-note" role="status">
            Supabase isn’t connected yet. Add the project URL and anon or publishable key to <code>apps/customer/.env.local</code>.
          </div>
        )}
        {message && <div className="auth-message" role="status"><Check size={16} />{message}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}

        <form className="auth-form" onSubmit={submit}>
          {mode === 'signup' && !recoveryMode && (
            <label>
              Full name
              <span className="auth-input-wrap"><KeyRound size={17} /><input autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)} required placeholder="Your name" /></span>
            </label>
          )}
          {!recoveryMode && mode !== 'forgot' && (
            <label>
              Email address
              <span className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="you@example.com" /></span>
            </label>
          )}
          {mode === 'forgot' && !recoveryMode && (
            <label>
              Email address
              <span className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="you@example.com" /></span>
            </label>
          )}
          {!recoveryMode && mode !== 'forgot' && (
            <label>
              Password
              <span className="auth-input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" /></span>
            </label>
          )}
          {recoveryMode && (
            <label>
              New password
              <span className="auth-input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" /></span>
            </label>
          )}
          <button className="auth-submit" disabled={busy || !configured} type="submit">
            {busy ? 'Please wait…' : recoveryMode ? 'Update password' : mode === 'forgot' ? 'Send reset link' : mode === 'signup' ? 'Create account' : 'Sign in'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        {!recoveryMode && (
          <div className="auth-links">
            {mode === 'signin' && (
              <>
                <button type="button" onClick={() => changeMode('forgot')}>Forgot password?</button>
                <p>New to Chill Zone? <button type="button" onClick={() => changeMode('signup')}>Create an account</button></p>
              </>
            )}
            {mode === 'signup' && <p>Already have an account? <button type="button" onClick={() => changeMode('signin')}>Sign in</button></p>}
            {mode === 'forgot' && <button type="button" onClick={() => changeMode('signin')}><ArrowLeft size={14} /> Back to sign in</button>}
          </div>
        )}
        <div className="auth-secure-note"><LockKeyhole size={14} /> Your account is protected by secure sign in.</div>
      </section>
    </main>
  );
}
