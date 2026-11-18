import { useEffect, useState } from 'react';
import { api } from './api.js';
import { keysOf } from './catalog.js';
import { Facts, Foot, FOR_CUSTOMERS, FOR_FREELANCERS, JobPicker, Payments } from './Landing.jsx';
import { Tag } from './ui.jsx';

const TONES = ['blue', 'violet', 'green'];
const count = (value) => Number(value || 0).toLocaleString('en');
const titleOf = (pick, all) => (pick.job ? pick.job.name : pick.field ? pick.field.name : all);

// Loads the freelancers for a search text and a picked field or job.
function usePeople(query, pick) {
  const [list, setList] = useState(null);
  const keys = keysOf(pick);
  useEffect(() => {
    const timer = setTimeout(() => {
      api('talent?q=' + encodeURIComponent(query.trim()) + '&keys=' + encodeURIComponent(keys)).then((r) => setList(r.talent)).catch(() => setList([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, keys]);
  return list;
}

// Freelancers with their rating. Used by Hire talent and Outcomes.
function People({ list, none }) {
  if (!list) return null;
  if (!list.length) return <p className="card empty">{none}</p>;
  return (
    <ul className="people">
      {list.map((person, i) => (
        <li className="card" key={person.id}>
          <span className={'avatar ' + TONES[i % TONES.length]}>{person.name[0]}</span>
          <span className="who">
            <strong dir="auto">{person.name}</strong>
            <span className="muted small" dir="auto">{person.skills}</span>
          </span>
          <span className="facts">
            {person.rating ? (
              <>
                <span className="stars" style={{ '--rate': person.rating }} aria-hidden="true">★★★★★</span>
                {person.reviews > 0 ? (
                  <span><strong>{Number(person.rating).toFixed(1)}</strong> from {count(person.reviews)} ratings</span>
                ) : (
                  <span><strong>{Number(person.rating).toFixed(1)}</strong> overall rating</span>
                )}
              </>
            ) : (
              <span>New on TaskMasr</span>
            )}
            {person.on_time_rate ? <span className="muted small">{Math.round(person.on_time_rate)}% delivered on time</span> : null}
            {person.online && <Tag tone="green">Online</Tag>}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Hire talent: pick a field and a job, or search, and see who does it.
export function Talent({ query, start }) {
  const [pick, setPick] = useState({});
  const list = usePeople(query, pick);
  return (
    <>
      <section className="page">
        <h1>Hire talent</h1>
        <p className="lead">Pick a field, then the kind of job. You see the verified freelancers who do it and how clients rated them on that job.</p>
        <JobPicker pick={pick} setPick={setPick} />
        <h2 className="section-title">{titleOf(pick, 'All freelancers')}</h2>
        <People list={list} none="No freelancer here yet. Describe your job and we find the match for you." />
        <button className="btn dark" onClick={() => start(pick.job || pick.field)}>Describe your job</button>
      </section>
      <Foot />
    </>
  );
}

// Find work: what a freelancer gets and how to join.
export function FindWork({ go }) {
  return (
    <>
      <section className="page">
        <h1>Find work</h1>
        <p className="lead">TaskMasr brings the jobs to you. Clients describe what they need, and we send each brief to the three freelancers whose skills fit best. You answer with your own price.</p>
        <ol className="steps">
          <li>
            <h3>Apply once</h3>
            <p>Tell us about your work and confirm your identity. We answer within 3 to 7 days.</p>
          </li>
          <li>
            <h3>Send your price</h3>
            <p>When a brief matches your skills, reply with one total price and a delivery time.</p>
          </li>
          <li>
            <h3>Deliver and get paid</h3>
            <p>The client pays before you start. Your money is sent after the client approves the work.</p>
          </li>
        </ol>
        <h2 className="section-title">Good to know</h2>
        <Facts list={FOR_FREELANCERS} />
        <div className="actions">
          <button className="btn dark" onClick={() => go('apply')}>Apply as a freelancer</button>
          <button className="btn outline" onClick={() => go('plans')}>See plans and fees</button>
        </div>
      </section>
      <Payments />
      <Foot />
    </>
  );
}

// Outcomes: numbers read straight from the database, for everything or for one kind of job.
export function Outcomes() {
  const [pick, setPick] = useState({});
  const [stats, setStats] = useState(null);
  const keys = keysOf(pick);
  const list = usePeople('', pick);
  useEffect(() => {
    api('stats?keys=' + encodeURIComponent(keys)).then(setStats).catch(() => setStats({ reviews: [] }));
  }, [keys]);
  const rated = list && [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  return (
    <>
      <section className="page">
        <h1>Outcomes</h1>
        <p className="lead">Results on TaskMasr, straight from our records. Pick a field and a job to see how its freelancers were rated.</p>
        <JobPicker pick={pick} setPick={setPick} />
        <h2 className="section-title">{titleOf(pick, 'All of TaskMasr')}</h2>
        {stats && (
          <ul className="stats">
            <li><strong>{count(stats.completed)}</strong><span>jobs completed</span></li>
            <li><strong>{count(stats.freelancers)}</strong><span>verified freelancers</span></li>
            <li><strong>{stats.rating ? Number(stats.rating).toFixed(1) : '0'}</strong><span>average rating out of 5</span></li>
            <li><strong>{count(stats.briefs)}</strong><span>briefs written</span></li>
          </ul>
        )}
        <h2 className="section-title">Freelancer ratings</h2>
        <People list={rated} none="No freelancer in this job yet." />
        <h2 className="section-title">What clients said</h2>
        {stats && stats.reviews.length === 0 && <p className="card empty">Reviews appear here as jobs are completed.</p>}
        <ul className="reviews">
          {stats && stats.reviews.map((review, i) => (
            <li className="card" key={i}>
              <Tag tone="amber">{review.stars} of 5 stars</Tag>
              <p dir="auto">{review.comment}</p>
              <span className="muted small" dir="auto">{review.category}</span>
            </li>
          ))}
        </ul>
      </section>
      <Foot />
    </>
  );
}

const RULES = [
  ['blue', 'Verified people', 'Every freelancer and company is checked by our team before joining.'],
  ['green', 'Payment through TaskMasr', 'Clients pay TaskMasr, not the freelancer. The freelancer is paid after the client approves the work.'],
  ['amber', 'The brief decides', 'Disagreements are settled by our team using the brief: full payment, part of it, or a refund.'],
  ['violet', 'Everything stays on the site', 'Chat happens here. Phone numbers, emails and outside links are hidden in messages.'],
];

// About TaskMasr: what it is, what customers, freelancers and companies get, and the rules.
export function About({ go }) {
  return (
    <>
      <section className="page">
        <h1>About TaskMasr</h1>
        <p className="lead">The first work platform that makes work easier in Egypt. An AI assistant turns what you need into a clear brief, and verified freelancers answer with their own price and delivery time.</p>
        <h2 className="section-title">For customers</h2>
        <Facts list={FOR_CUSTOMERS} />
        <h2 className="section-title">For freelancers</h2>
        <Facts list={FOR_FREELANCERS} />
        <h2 className="section-title">For companies</h2>
        <p className="wide-text">Companies register once and are checked by our team, like freelancers. Then they hire one freelancer for a task or a whole team for a bigger project.</p>
        <h2 className="section-title">The rules everyone works by</h2>
        <Facts list={RULES} />
        <div className="actions">
          <button className="btn dark" onClick={() => go('categories')}>Start a job</button>
          <button className="btn outline" onClick={() => go('work')}>Find work</button>
          <button className="btn outline" onClick={() => go('company')}>Register a company</button>
        </div>
      </section>
      <Payments />
      <Foot />
    </>
  );
}

const PLANS = [
  { id: 'free', name: 'Free', fee: 10, month: 0, tone: 'blue', note: 'Every freelancer starts here.' },
  { id: 'regular', name: 'Regular', fee: 5, month: 499, tone: 'green', note: 'Pays for itself from 10,000 EGP of work a month.' },
  { id: 'pro', name: 'Pro', fee: 1, month: 1399, year: 13999, tone: 'violet', note: 'For freelancers who work on TaskMasr full time.' },
];

// Plans: the fee TaskMasr takes from each job depends on the freelancer's plan.
export function Plans({ me, go }) {
  const [yearly, setYearly] = useState(false);
  const [reply, setReply] = useState(null);
  const [error, setError] = useState('');

  const choose = async (plan) => {
    setError('');
    setReply(null);
    if (!(me.signed_in && me.role === 'freelancer')) return go('signin');
    try {
      setReply(await api('subscribe', { plan: plan.id, period: yearly && plan.year ? 'year' : 'month' }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <section className="page">
        <h1>Plans for freelancers</h1>
        <p className="lead">Clients never pay a fee. Freelancers pay a share of each job's total price, and a paid plan makes that share smaller.</p>
        <label className="toggle">
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
          Show yearly price for Pro
        </label>
        <ul className="plans">
          {PLANS.map((plan) => {
            const byYear = yearly && plan.year;
            return (
              <li className={'card plan ' + plan.tone} key={plan.id}>
                <Tag tone={plan.tone}>{plan.name}</Tag>
                <p className="plan-price">
                  <strong>{plan.month ? count(byYear ? plan.year : plan.month) : '0'}</strong>
                  <span> EGP {plan.month ? (byYear ? 'per year' : 'per month') : ''}</span>
                </p>
                {byYear && <p className="muted small">Instead of {count(plan.month * 12)} EGP.</p>}
                <p className="plan-fee"><strong>{plan.fee}%</strong> fee on each job</p>
                <p className="muted small">On a 2,000 EGP job you keep {count(2000 - 20 * plan.fee)} EGP.</p>
                <p className="muted small">{plan.note}</p>
                {plan.month ? (
                  <button className="btn dark wide" onClick={() => choose(plan)}>Choose this plan</button>
                ) : (
                  <button className="btn outline wide" onClick={() => go('apply')}>Apply as a freelancer</button>
                )}
              </li>
            );
          })}
        </ul>
        {reply && (
          <p className="note" role="status">
            Send {count(reply.amount)} EGP to {reply.pay_to || 'the TaskMasr payment number'} and write {reply.code} in the transfer note. Your plan starts when the team confirms the payment.
          </p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {!me.signed_in && <p className="muted small">Sign in as a freelancer to choose a paid plan.</p>}
      </section>
      <Foot />
    </>
  );
}
