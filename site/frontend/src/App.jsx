import { useEffect, useState } from 'react';
import { api } from './api.js';
import Auth from './Auth.jsx';
import Client from './Client.jsx';
import Intro from './Intro.jsx';
import Landing from './Landing.jsx';
import { Chat, Logo } from './ui.jsx';

const HELP_KEY = 'taskmasr_help_session';

export default function App() {
  const [me, setMe] = useState(null); // null while loading
  const [view, setView] = useState('home'); // home | signup | signin | help

  const refresh = () => api('me').then(setMe).catch(() => setMe({ signed_in: false }));
  useEffect(() => {
    refresh();
  }, []);

  const signOut = async () => {
    await api('logout', {}).catch(() => {});
    setMe({ signed_in: false });
    setView('home');
  };

  if (!me) return <Intro />;

  let page;
  if (view === 'help') page = <Help />;
  else if (me.signed_in) page = me.role === 'client' ? <Client /> : <FreelancerHome name={me.name} />;
  else if (view === 'home') page = <Landing start={() => setView('signup')} signIn={() => setView('signin')} />;
  else page = <Auth key={view} mode={view} switchTo={setView} done={() => { setView('home'); refresh(); }} />;

  return (
    <>
      <Intro />
      <header className="top">
        <button className="home" onClick={() => setView('home')} aria-label="TaskMasr home">
          <Logo />
        </button>
        <nav>
          <button className={'navlink' + (view === 'help' ? ' on' : '')} onClick={() => setView(view === 'help' ? 'home' : 'help')}>
            Help
          </button>
          {me.signed_in ? (
            <>
              <span className="avatar blue" title={me.name}>{(me.name || '?')[0]}</span>
              <button className="navlink" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className={'navlink' + (view === 'signin' ? ' on' : '')} onClick={() => setView('signin')}>Sign in</button>
              <button className="btn dark small" onClick={() => setView('signup')}>Start a job</button>
            </>
          )}
        </nav>
      </header>
      <main>{page}</main>
    </>
  );
}

function FreelancerHome({ name }) {
  return (
    <div className="card auth">
      <h2>{name ? 'Welcome, ' + name : 'Welcome'}</h2>
      <p className="muted">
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
    <div className="card pane narrow">
      <header className="pane-head">
        <h2>Help</h2>
      </header>
      <Chat send={send} placeholder="Ask about TaskMasr or your orders" empty="Ask how TaskMasr works, or about one of your orders." />
    </div>
  );
}
