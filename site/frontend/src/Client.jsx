import { useEffect, useState } from 'react';
import { api } from './api.js';
import { t } from './i18n.js';
import { DRAFT_KEY } from './Landing.jsx';
import { Chat, Tag } from './ui.jsx';

const TONES = ['blue', 'violet', 'green'];
const money = (amount) => Number(amount).toLocaleString('en') + ' ' + t('EGP');

// The client's page: the intake chat beside the list of jobs and their offers.
export default function Client() {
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
        text: t('Your brief is with the matched freelancers now. Their offers appear under Your jobs, usually within 2 to 4 hours.'),
      });
      setBriefSent(true);
      loadJobs();
    }
    return out;
  };

  return (
    <div className="work">
      <div className="card pane">
        <header className="pane-head">
          <h2>{briefSent ? 'Brief sent' : 'Describe your job'}</h2>
          {briefSent && (
            <button className="btn outline small" onClick={() => { setBriefSent(false); setChatKey((k) => k + 1); }}>
              Describe another job
            </button>
          )}
        </header>
        <Chat
          key={chatKey}
          load={() => api('intake').then((r) => r.messages)}
          send={send}
          draft={chatKey === 0 ? draft : ''}
          placeholder="Write in Arabic or English"
          empty="Say what you need done. The assistant asks a few short questions, then writes the brief."
        />
      </div>
      <aside className="pane">
        <header className="pane-head">
          <h2>Your jobs</h2>
        </header>
        <Jobs jobs={jobs} />
      </aside>
    </div>
  );
}

function Jobs({ jobs }) {
  if (!jobs.length) {
    return <p className="card empty">No jobs yet. When you confirm a brief, it shows up here with its offers.</p>;
  }
  return (
    <ul className="jobs">
      {jobs.map((job) => (
        <li className="card" key={job.id}>
          <h3 dir="auto">{job.title || t('Job') + ' ' + job.id}</h3>
          <p className="muted small">{[job.category, job.deadline && t('Deadline') + ': ' + job.deadline].filter(Boolean).join(', ')}</p>
          {job.offers.length === 0 ? (
            <p className="muted small">No freelancer matched this brief. Ask Help to have the team look at it.</p>
          ) : (
            <ul className="offers">
              {job.offers.map((offer, i) => (
                <li key={offer.match_id}>
                  <span className={'avatar ' + TONES[i % TONES.length]}>{(offer.freelancer || '?')[0]}</span>
                  <span className="who" dir="auto">
                    <strong>{offer.freelancer}</strong>
                    {offer.rating ? <span className="muted small">{Number(offer.rating).toFixed(1)} stars</span> : null}
                  </span>
                  {offer.status === 'waiting_quote' ? (
                    <Tag tone="amber">Preparing a price</Tag>
                  ) : (
                    <span className="price">
                      <strong>{money(offer.price)}</strong>
                      <span className="muted small">
                        {offer.delivery_days + ' ' + t(offer.delivery_days === 1 ? 'day' : 'days')}
                        {offer.status === 'accepted' ? ', ' + t('accepted') : ''}
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
