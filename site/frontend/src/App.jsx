import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const HELP_KEY = 'taskmasr_help_session';
const DRAFT_KEY = 'taskmasr_first_message';

export default function App() {
  const [me, setMe] = useState(null); // null while loading
  const [view, setView] = useState('home'); // home | signup | signin | help

  const refresh = () => api('me').then(setMe).catch(() => setMe({ signed_in: false }));
  useEffect(() => {
    refresh();
  }, []);

  const signOut = async () => {
    await api('logout', {}).catch(() => {});
    setView('home');
    refresh();
  };

  if (!me) return null;

  let page;
  if (view === 'help') page = <Help />;
  else if (me.signed_in) page = me.role === 'client' ? <ClientHome /> : <FreelancerHome name={me.name} />;
  else if (view === 'home') page = <Landing start={() => setView('signup')} />;
  else page = <Auth key={view} mode={view} switchTo={setView} done={() => { setView('home'); refresh(); }} />;

  return (
    <>
      <header className="top">
        <button className="plate" onClick={() => setView('home')} aria-label="TaskMasr home">
          <span lang="ar" dir="rtl">تاسك مصر</span>
          <span>TaskMasr</span>
        </button>
        <nav>
          <button className="link" onClick={() => setView(view === 'help' ? 'home' : 'help')}>
            {view === 'help' ? 'Back' : 'Help'}
          </button>
          {me.signed_in ? (
            <button className="link" onClick={signOut}>Sign out</button>
          ) : (
            <button className="link" onClick={() => setView('signin')}>Sign in</button>
          )}
        </nav>
      </header>
      <main>{page}</main>
    </>
  );
}

function Landing({ start }) {
  const [text, setText] = useState('');
  const go = (e) => {
    e.preventDefault();
    if (text.trim()) sessionStorage.setItem(DRAFT_KEY, text.trim());
    start();
  };
  return (
    <div className="landing">
      <h1>Describe the job. Get three fixed prices.</h1>
      <p className="lead">
        Tell the TaskMasr assistant what you need, in Arabic or English. It writes a clear brief and sends it to the
        three best-matched freelancers. Each one answers with one total price and a delivery time.
      </p>
      <form className="starter" onSubmit={go}>
        <label htmlFor="first">What do you need done?</label>
        <textarea
          id="first"
          dir="auto"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A logo for my camera shop in Alexandria, a website for a clinic, a contract translated to English"
        />
        <button className="primary">Start my brief</button>
      </form>
      <ol className="steps">
        <li><span><strong>Describe it.</strong> A short chat, usually 4 to 8 questions.</span></li>
        <li><span><strong>Compare three offers.</strong> Each has a fixed total price and a delivery time, usually within 2 to 4 hours.</span></li>
        <li><span><strong>Pay the price you chose.</strong> Two free revisions are included.</span></li>
      </ol>
    </div>
  );
}

function Auth({ mode, switchTo, done }) {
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
      <form className="single" onSubmit={sendCode}>
        <h2>Enter your code</h2>
        <p>We sent a 6-digit code to {form.email}. It works for 15 minutes.</p>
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
        <div className="actions">
          <button className="primary" disabled={busy || code.length !== 6}>Confirm code</button>
          <button type="button" className="link" onClick={() => { setSent(null); setError(''); }}>Use a different email</button>
        </div>
      </form>
    );
  }

  return (
    <form className="single" onSubmit={sendDetails}>
      <h2>{signup ? 'Create your account' : 'Sign in'}</h2>
      {!signup && (
        <fieldset className="roles">
          <legend>I use TaskMasr as a</legend>
          {['client', 'freelancer'].map((role) => (
            <label key={role}>
              <input type="radio" name="role" value={role} checked={form.role === role} onChange={set('role')} />
              {role === 'client' ? 'Client' : 'Freelancer'}
            </label>
          ))}
        </fieldset>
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
      <div className="actions">
        <button className="primary" disabled={busy}>Send me a code</button>
        <button type="button" className="link" onClick={() => switchTo(signup ? 'signin' : 'signup')}>
          {signup ? 'I already have an account' : 'Create an account'}
        </button>
      </div>
    </form>
  );
}

function ClientHome() {
  const [jobs, setJobs] = useState([]);
  const [chatKey, setChatKey] = useState(0);
  const [briefSent, setBriefSent] = useState(false);
  // What the person typed on the first page, carried into the chat box once.
  const [draft] = useState(() => {
    const text = sessionStorage.getItem(DRAFT_KEY) || '';
    sessionStorage.removeItem(DRAFT_KEY);
    return text;
  });

  const loadJobs = () => api('jobs').then((r) => setJobs(r.jobs)).catch(() => {});
  useEffect(() => {
    loadJobs();
    const timer = setInterval(loadJobs, 60000);
    return () => clearInterval(timer);
  }, []);

  const send = async (text) => {
    const reply = await api('intake', { text });
    const out = [{ from: 'assistant', text: reply.output }];
    if (reply.brief_saved) {
      out.push({
        from: 'note',
        text: 'Your brief is with the matched freelancers now. Their offers appear under Your jobs, usually within 2 to 4 hours.',
      });
      setBriefSent(true);
      loadJobs();
    }
    return out;
  };

  return (
    <div className="work">
      <div className="pane">
        <h2>{briefSent ? 'Brief sent' : 'Describe your job'}</h2>
        <Chat
          key={chatKey}
          load={() => api('intake').then((r) => r.messages)}
          send={send}
          draft={chatKey === 0 ? draft : ''}
          placeholder="Write in Arabic or English"
          empty="Say what you need done. The assistant asks a few short questions, then writes the brief."
        />
        {briefSent && (
          <button className="secondary" onClick={() => { setBriefSent(false); setChatKey((k) => k + 1); }}>
            Describe another job
          </button>
        )}
      </div>
      <aside className="pane">
        <h2>Your jobs</h2>
        <Jobs jobs={jobs} />
      </aside>
    </div>
  );
}

const money = (amount) => Number(amount).toLocaleString('en') + ' EGP';

function Jobs({ jobs }) {
  if (!jobs.length) {
    return <p className="empty">No jobs yet. When you confirm a brief, it shows up here with its offers.</p>;
  }
  return (
    <ul className="jobs">
      {jobs.map((job) => (
        <li key={job.id}>
          <h3 dir="auto">{job.title || 'Job ' + job.id}</h3>
          <p className="meta">{[job.category, job.deadline && 'Deadline: ' + job.deadline].filter(Boolean).join(', ')}</p>
          {job.offers.length === 0 ? (
            <p className="meta">No freelancer matched this brief. Ask Help to have the team look at it.</p>
          ) : (
            <ul className="offers">
              {job.offers.map((offer) => (
                <li key={offer.match_id} className={offer.status}>
                  <span dir="auto">
                    {offer.freelancer}
                    {offer.rating ? ' (' + Number(offer.rating).toFixed(1) + ' stars)' : ''}
                  </span>
                  <span className="what">
                    {offer.status === 'waiting_quote'
                      ? 'Preparing a price'
                      : money(offer.price) + ', ' + offer.delivery_days + (offer.delivery_days === 1 ? ' day' : ' days')}
                    {offer.status === 'accepted' ? ' (accepted)' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

function FreelancerHome({ name }) {
  return (
    <div className="single wide">
      <h2>{name ? 'Welcome, ' + name : 'Welcome'}</h2>
      <p>
        You are signed in as a freelancer. Quote requests, deliveries and payouts are the next part of the site to be
        built, so there is nothing to do here yet.
      </p>
    </div>
  );
}

function Help() {
  const [sessionId] = useState(() => {
    let id = localStorage.getItem(HELP_KEY);
    if (!id) {
      id = Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem(HELP_KEY, id);
    }
    return id;
  });
  const send = async (text) => {
    const reply = await api('help', { text, session_id: sessionId });
    const out = [{ from: 'assistant', text: reply.reply }];
    if (reply.escalated) out.push({ from: 'note', text: 'Passed to the TaskMasr team. They will reply to you.' });
    return out;
  };
  return (
    <div className="single wide">
      <h2>Help</h2>
      <Chat send={send} placeholder="Ask about TaskMasr or your orders" empty="Ask how TaskMasr works, or about one of your orders." />
    </div>
  );
}

// A chat box used by both the intake assistant and Help.
// load() returns earlier messages; send(text) returns the replies to show.
function Chat({ load, send, placeholder, empty, draft = '' }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const log = useRef(null);

  useEffect(() => {
    if (load) load().then(setMessages).catch(() => {});
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, busy]);

  const submit = async (e) => {
    e.preventDefault();
    const mine = text.trim();
    if (!mine || busy) return;
    setError('');
    setText('');
    setBusy(true);
    setMessages((list) => [...list, { from: 'me', text: mine }]);
    try {
      const replies = await send(mine);
      setMessages((list) => [...list, ...replies]);
    } catch (err) {
      // Put the message back in the box so nothing typed is lost.
      setMessages((list) => list.slice(0, -1));
      setText(mine);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="chat">
      <div className="log" ref={log} aria-live="polite">
        {messages.length === 0 && !busy && <p className="empty">{empty}</p>}
        {messages.map((message, i) => (
          <div key={i} className={'bubble ' + message.from} dir="auto">
            <Rich text={message.text} />
          </div>
        ))}
        {busy && <div className="bubble assistant typing">Writing</div>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="composer" onSubmit={submit}>
        <textarea
          dir="auto"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
          placeholder={placeholder}
          aria-label="Your message"
        />
        <button className="primary" disabled={busy || !text.trim()}>Send</button>
      </form>
    </section>
  );
}

// The assistants write **bold** now and then; show it as bold instead of stars.
function Rich({ text }) {
  return String(text ?? '')
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) => (/^\*\*[^*]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}
