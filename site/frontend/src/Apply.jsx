import { useState } from 'react';
import { api } from './api.js';
import { Foot } from './Landing.jsx';

function Field({ label, wide, children }) {
  return (
    <label className={'field' + (wide ? ' wide' : '')}>
      <span>{label}</span>
      {children}
    </label>
  );
}

// Runs a form action and keeps the busy and error states.
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
  return { busy, error, run };
}

function Received({ title, children }) {
  return (
    <>
      <section className="page">
        <div className="card done">
          <h1>{title}</h1>
          <p className="lead">{children}</p>
        </div>
      </section>
      <Foot />
    </>
  );
}

// Freelancer application: details, work, payout, three photos, then the email code.
export function FreelancerApply() {
  const [step, setStep] = useState('form'); // form | code | done
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState('');
  const { busy, error, run } = useAction();

  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    run(async () => {
      setSent(await api('apply', form));
      setStep('code');
    });
  };
  const confirm = (e) => {
    e.preventDefault();
    run(async () => {
      await api('apply/verify', { application_id: Number(sent.application_id), code });
      setStep('done');
    });
  };

  if (step === 'done') {
    return (
      <Received title="Application received">
        Thank you. Our team reviews every application by hand. We will accept or answer you within 3 to 7 days, and we
        will email you the result.
      </Received>
    );
  }
  if (step === 'code') {
    return (
      <form className="card auth" onSubmit={confirm}>
        <h2>Confirm your email</h2>
        <p className="muted">We sent a 6-digit code to your email. It works for 15 minutes.</p>
        {sent.dev_code && <p className="note">Emails are off while the site is being tested. Your code is <strong>{sent.dev_code}</strong>.</p>}
        <Field label="Code">
          <input className="code" type="text" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus required />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn dark wide" disabled={busy || code.length !== 6}>Confirm code</button>
      </form>
    );
  }
  return (
    <>
      <section className="page">
        <h1>Apply as a freelancer</h1>
        <p className="lead">Tell us about you and your work. Your ID is used only to confirm who you are and is seen only by our team.</p>
        <form className="card form" onSubmit={submit}>
          <h2>About you</h2>
          <div className="row">
            <Field label="Full name, as on your ID"><input name="name" dir="auto" autoComplete="name" required /></Field>
            <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>
            <Field label="Mobile number"><input name="phone" type="tel" placeholder="01012345678" required /></Field>
            <Field label="Age"><input name="age" type="number" min="18" max="90" required /></Field>
            <Field label="National ID number (14 digits)"><input name="national_id" inputMode="numeric" pattern="[0-9]{14}" required /></Field>
            <Field label="Address"><input name="address" dir="auto" required /></Field>
          </div>
          <h2>Your work</h2>
          <div className="row">
            <Field label="Job title"><input name="job" dir="auto" placeholder="Graphic designer" required /></Field>
            <Field label="Skills, separated by commas"><input name="skills" dir="auto" placeholder="logo, branding, packaging" required /></Field>
            <Field label="Portfolio link"><input name="portfolio_url" type="url" placeholder="https://" required /></Field>
            <Field label="LinkedIn (optional)"><input name="linkedin_url" type="url" placeholder="https://" /></Field>
          </div>
          <h2>Where we pay you</h2>
          <div className="row">
            <Field label="Method">
              <select name="payout_method" required defaultValue="">
                <option value="" disabled>Choose</option>
                <option value="instapay">InstaPay</option>
                <option value="vodafone_cash">Vodafone Cash</option>
                <option value="orange_cash">Orange Cash</option>
                <option value="etisalat_cash">Etisalat Cash</option>
                <option value="we_pay">WE Pay</option>
              </select>
            </Field>
            <Field label="Wallet number or InstaPay address"><input name="payout_number" required /></Field>
            <Field label="Name registered on it" wide><input name="payout_name" dir="auto" required /></Field>
          </div>
          <h2>Photos</h2>
          <p className="muted small">JPG or PNG, clear and well lit, up to 5 MB each.</p>
          <div className="row">
            <Field label="Photo of your national ID"><input name="id_photo" type="file" accept="image/jpeg,image/png" required /></Field>
            <Field label="Selfie holding your ID"><input name="selfie" type="file" accept="image/jpeg,image/png" required /></Field>
            <Field label="Profile picture" wide><input name="profile_photo" type="file" accept="image/jpeg,image/png" required /></Field>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn dark" disabled={busy}>{busy ? 'Sending your application' : 'Send my application'}</button>
        </form>
      </section>
      <Foot />
    </>
  );
}

// Company registration: reviewed by the team like a freelancer application.
export function CompanyApply() {
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();

  const submit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      await api('company', data);
      setDone(true);
    });
  };

  if (done) {
    return (
      <Received title="Registration received">
        Thank you. Our team reviews every company by hand. We will accept or answer you within 3 to 7 days, and we will
        email you the result.
      </Received>
    );
  }
  return (
    <>
      <section className="page">
        <h1>Register a company</h1>
        <p className="lead">Companies can hire one freelancer for a task or a whole team for a bigger project. Tell us who you are and what you need.</p>
        <form className="card form" onSubmit={submit}>
          <h2>The company</h2>
          <div className="row">
            <Field label="Company name"><input name="name" dir="auto" required /></Field>
            <Field label="Commercial registration number (optional)"><input name="registration_no" /></Field>
            <Field label="Field of work" wide><input name="industry" dir="auto" placeholder="Retail, software, real estate" /></Field>
          </div>
          <h2>Who we talk to</h2>
          <div className="row">
            <Field label="Your name"><input name="contact_name" dir="auto" autoComplete="name" required /></Field>
            <Field label="Work email"><input name="email" type="email" autoComplete="email" required /></Field>
            <Field label="Mobile number" wide><input name="phone" type="tel" placeholder="01012345678" /></Field>
          </div>
          <h2>What you need</h2>
          <div className="switch">
            <label><input type="radio" name="hiring" value="one" defaultChecked />One freelancer</label>
            <label><input type="radio" name="hiring" value="team" />A team</label>
          </div>
          <Field label="Describe the work or the team you are looking for" wide>
            <textarea name="details" dir="auto" rows={4} />
          </Field>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn dark" disabled={busy}>Send registration</button>
        </form>
      </section>
      <Foot />
    </>
  );
}
