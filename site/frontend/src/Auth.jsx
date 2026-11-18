import { useState } from 'react';
import { api } from './api.js';

// Sign-up (clients) and sign-in (clients and freelancers). Both end with a 6-digit email code.
export default function Auth({ mode, switchTo, done }) {
  const signup = mode === 'signup';
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'client' });
  const [sent, setSent] = useState(null); // reply to the first step; null until a code was sent
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const run = async (work) => {
    setError('');
    setBusy(true);
    try {
      await work();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendDetails = (e) => {
    e.preventDefault();
    run(async () => {
      const reply = signup
        ? await api('signup', { name: form.name, email: form.email, phone: form.phone })
        : await api('login', { email: form.email, role: form.role });
      setCode('');
      setSent(reply);
    });
  };

  const sendCode = (e) => {
    e.preventDefault();
    run(async () => {
      if (signup) await api('signup/verify', { client_id: Number(sent.client_id), code });
      else await api('login/verify', { email: form.email, role: form.role, code });
      done();
    });
  };

  if (sent) {
    return (
      <form className="card auth" onSubmit={sendCode}>
        <h2>Enter your code</h2>
        <p className="muted">We sent a 6-digit code to {form.email}. It works for 15 minutes.</p>
        {sent.dev_code && (
          <p className="note">Emails are off while the site is being tested. Your code is <strong>{sent.dev_code}</strong>.</p>
        )}
        <label className="field">
          <span>Code</span>
          <input
            className="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            autoFocus
            required
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn dark wide" disabled={busy || code.length !== 6}>Confirm code</button>
        <button type="button" className="textlink" onClick={() => { setSent(null); setError(''); }}>Use a different email</button>
      </form>
    );
  }

  return (
    <form className="card auth" onSubmit={sendDetails}>
      <h2>{signup ? 'Create your account' : 'Sign in'}</h2>
      <p className="muted">{signup ? 'It takes a minute. We email you a code, no password needed.' : 'We email you a code, no password needed.'}</p>
      {!signup && (
        <div className="switch" role="radiogroup" aria-label="I use TaskMasr as a">
          {['client', 'freelancer'].map((role) => (
            <label key={role} className={form.role === role ? 'on' : ''}>
              <input type="radio" name="role" value={role} checked={form.role === role} onChange={set('role')} />
              {role === 'client' ? 'Client' : 'Freelancer'}
            </label>
          ))}
        </div>
      )}
      {signup && (
        <label className="field">
          <span>Name</span>
          <input type="text" dir="auto" value={form.name} onChange={set('name')} autoComplete="name" required />
        </label>
      )}
      <label className="field">
        <span>Email</span>
        <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
      </label>
      {signup && (
        <label className="field">
          <span>Mobile number (optional)</span>
          <input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="01012345678" />
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn dark wide" disabled={busy}>Send me a code</button>
      <button type="button" className="textlink" onClick={() => switchTo(signup ? 'signin' : 'signup')}>
        {signup ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
