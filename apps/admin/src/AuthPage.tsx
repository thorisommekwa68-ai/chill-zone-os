import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, KeyRound, LockKeyhole, Mail, ShieldCheck, Waves } from 'lucide-react';
import { supabase } from './supabase';

type AuthPageProps = {
  recoveryMode: boolean;
  accessMessage: string;
  onAuthenticated: () => void;
};

export default function AuthPage({ recoveryMode, accessMessage, onAuthenticated }: AuthPageProps) {
  const [forgotPassword, setForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const configured = Boolean(supabase);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!supabase) {
      setError('Add your Supabase URL and anon or publishable key to apps/admin/.env.local to enable sign in.');
      return;
    }

    setBusy(true);
    try {
      if (recoveryMode) {
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) throw updateError;
        setMessage('Password updated. You can sign in to the operations dashboard.');
        onAuthenticated();
      } else if (forgotPassword) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (resetError) throw resetError;
        setMessage('If an admin account exists for that email, a password reset link is on its way.');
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

  return (
    <main className="auth-page admin-auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="auth-brand" href="/" aria-label="Chill Zone operations">
          <span className="auth-brand-mark"><Waves size={20} /></span>
          <span><strong>CHILL ZONE</strong><small>CAR WASH · OPERATIONS</small></span>
        </a>

        <p className="auth-eyebrow">TEAM ACCESS</p>
        <h1 id="auth-title">{recoveryMode ? 'Choose a new password.' : forgotPassword ? 'Reset your password.' : 'Sign in to operations.'}</h1>
        <p className="auth-intro">
          {recoveryMode
            ? 'Set a new password for your administrator account.'
            : forgotPassword
              ? 'Enter your admin email and we’ll send a secure reset link.'
              : 'Use your administrator account to manage the branch.'}
        </p>

        {!configured && (
          <div className="auth-config-note" role="status">
            Supabase isn’t connected yet. Add the project URL and anon or publishable key to <code>apps/admin/.env.local</code>.
          </div>
        )}
        {accessMessage && <div className="auth-error" role="alert">{accessMessage}</div>}
        {message && <div className="auth-message" role="status"><Check size={16} />{message}</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}

        <form className="auth-form" onSubmit={submit}>
          {!recoveryMode && (
            <label>
              Administrator email
              <span className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required placeholder="name@chillzone.co.za" /></span>
            </label>
          )}
          {!recoveryMode && !forgotPassword && (
            <label>
              Password
              <span className="auth-input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required placeholder="Your password" /></span>
            </label>
          )}
          {recoveryMode && (
            <label>
              New password
              <span className="auth-input-wrap"><KeyRound size={17} /><input type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" /></span>
            </label>
          )}
          <button className="auth-submit" disabled={busy || !configured} type="submit">
            {busy ? 'Please wait…' : recoveryMode ? 'Update password' : forgotPassword ? 'Send reset link' : 'Sign in'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        {!recoveryMode && (
          <div className="auth-links">
            {forgotPassword
              ? <button type="button" onClick={() => { setForgotPassword(false); setMessage(''); setError(''); }}><ArrowLeft size={14} /> Back to sign in</button>
              : <button type="button" onClick={() => { setForgotPassword(true); setMessage(''); setError(''); }}>Forgot password?</button>}
          </div>
        )}
        <div className="admin-access-note"><ShieldCheck size={15} /> Admin access is assigned by a system administrator. Public sign up is disabled.</div>
        <div className="auth-secure-note"><LockKeyhole size={14} /> Protected operations access.</div>
      </section>
    </main>
  );
}
