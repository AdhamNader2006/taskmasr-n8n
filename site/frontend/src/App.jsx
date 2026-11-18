import { useEffect, useState } from 'react';
import { api } from './api.js';
import { CompanyApply, FreelancerApply } from './Apply.jsx';
import Auth from './Auth.jsx';
import Client from './Client.jsx';
import { getLang, setLang, t } from './i18n.js';
import Intro from './Intro.jsx';
import { Categories, DRAFT_KEY, Home } from './Landing.jsx';
import { About, FindWork, Outcomes, Plans, Talent } from './Pages.jsx';
import { Chat, Logo } from './ui.jsx';

const HELP_KEY = 'taskmasr_help_session';
const NAV = [
  ['talent', 'Hire talent'],
  ['work', 'Find work'],
  ['outcomes', 'Outcomes'],
  ['about', 'About TaskMasr'],
  ['plans', 'Plans'],
];

export default function App() {
  const [me, setMe] = useState(null); // null while loading
  const [view, setView] = useState('home');
  const [search, setSearch] = useState('');
  const [lang, setLangNow] = useState(getLang);

  const go = (next) => {
    setView(next);
    window.scrollTo(0, 0);
  };
  const refresh = () => api('me').then(setMe).catch(() => setMe({ signed_in: false }));
  useEffect(() => {
    refresh();
  }, []);

  if (!me) return <Intro />;

  // Drawing the page again in the other language is all it takes: see i18n.js.
  const switchLang = () => {
    setLang(lang === 'ar' ? 'en' : 'ar');
    setLangNow(getLang());
  };
  const signOut = async () => {
    await api('logout', {}).catch(() => {});
    setMe({ signed_in: false });
    go('home');
  };
  const signedIn = () => refresh().then(() => go('dashboard'));
  // A customer starts a job: keep what they typed, then sign up or open the chat.
  const start = (text) => {
    if (text.trim()) sessionStorage.setItem(DRAFT_KEY, text.trim());
    go(me.signed_in && me.role === 'client' ? 'dashboard' : 'signup');
  };
  // The same, starting from a field or a job picked in the catalog.
  const startJob = (job) => (job ? start(t('I need help with') + ' ' + t(job.name) + ': ') : go('categories'));

  const pages = {
    home: <Home go={go} />,
    categories: <Categories start={start} startJob={startJob} />,
    talent: <Talent query={search} start={startJob} />,
    work: <FindWork go={go} />,
    outcomes: <Outcomes />,
    about: <About go={go} />,
    plans: <Plans me={me} go={go} />,
    apply: <FreelancerApply />,
    company: <CompanyApply />,
    help: <Help />,
    signin: <Auth key="signin" mode="signin" switchTo={go} done={signedIn} />,
    signup: <Auth key="signup" mode="signup" switchTo={go} done={signedIn} />,
    dashboard: !me.signed_in ? (
      <Auth key="signin" mode="signin" switchTo={go} done={signedIn} />
    ) : me.role === 'client' ? (
      <Client />
    ) : (
      <FreelancerHome name={me.name} go={go} />
    ),
  };

  return (
    <>
      <Intro />
      <header className="top">
        <button className="home" onClick={() => go('home')} aria-label="TaskMasr home">
          <Logo />
        </button>
        <nav className="menu" aria-label="Main">
          {NAV.map(([name, label]) => (
            <button key={name} className={'navlink' + (view === name ? ' on' : '')} onClick={() => go(name)}>{label}</button>
          ))}
        </nav>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go('talent'); }}>
          <input
            type="search"
            dir="auto"
            value={search}
            onChange={(e) => { setSearch(e.target.value); if (view !== 'talent') go('talent'); }}
            placeholder="Search skills or freelancers"
            aria-label="Search skills or freelancers"
          />
        </form>
        <nav className="account" aria-label="Account">
          <button className="navlink lang" onClick={switchLang} lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'English' : 'العربية'}</button>
          <button className={'navlink' + (view === 'help' ? ' on' : '')} onClick={() => go('help')}>Help</button>
          {me.signed_in ? (
            <>
              <button className={'navlink' + (view === 'dashboard' ? ' on' : '')} onClick={() => go('dashboard')}>My work</button>
              <button className="navlink" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className={'navlink' + (view === 'signin' ? ' on' : '')} onClick={() => go('signin')}>Sign in</button>
              <button className="btn dark small" onClick={() => go('categories')}>Start a job</button>
            </>
          )}
        </nav>
      </header>
      <main>{pages[view] || pages.home}</main>
    </>
  );
}

function FreelancerHome({ name, go }) {
  return (
    <div className="card auth">
      <h2>Welcome{name ? ', ' + name : ''}</h2>
      <p className="muted">You are signed in as a freelancer. Quote requests, deliveries and payouts are the next part of the site to be built. You can already choose your plan.</p>
      <button className="btn dark wide" onClick={() => go('plans')}>See plans and fees</button>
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
    if (reply.escalated) out.push({ from: 'note', text: t('Passed to the TaskMasr team. They will reply to you.') });
    return out;
  };
  return (
    <div className="card pane narrow">
      <header className="pane-head">
        <h2>Help</h2>
      </header>
      <Chat send={send} placeholder="Ask about TaskMasr or your orders" empty="Ask how TaskMasr works, or about one of your orders." />
    </div>
  );
}
