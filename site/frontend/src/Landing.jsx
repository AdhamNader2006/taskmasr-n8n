import { useState } from 'react';
import { CATALOG } from './catalog.js';
import { Logo, Tag } from './ui.jsx';

export const DRAFT_KEY = 'taskmasr_first_message';

const PATHS = [
  { view: 'categories', tone: 'blue', title: 'I need work done', text: 'Describe the job to our assistant and compare offers from verified freelancers.', action: 'Continue as a customer' },
  { view: 'apply', tone: 'green', title: 'I am a freelancer', text: 'Apply once, get matched with jobs in your field and set your own price.', action: 'Apply as a freelancer' },
  { view: 'company', tone: 'violet', title: 'We are a company', text: 'Hire one freelancer or a whole team for bigger projects.', action: 'Register a company' },
];

// Each fact is [colour, title, text].
export const FOR_CUSTOMERS = [
  ['blue', 'A clear brief in minutes', 'Our AI assistant asks a few short questions in Arabic or English and writes the brief for you.'],
  ['green', 'Three offers in 2 to 4 hours', 'The three best-matched freelancers each send their own price and delivery time. You choose.'],
  ['amber', 'No fee for customers', 'You pay exactly the price you accepted, by InstaPay, Vodafone Cash or Orange Cash. Work starts when we confirm the transfer.'],
  ['violet', 'Two free revisions', 'Every order includes two revisions inside the brief. If you still disagree, our team decides using the brief.'],
];
export const FOR_FREELANCERS = [
  ['blue', 'You set the price', 'Each request gets one total price and a delivery time from you. Answer within 2 hours. After 4 hours the request moves to another freelancer.'],
  ['green', 'Paid on Sundays and Wednesdays', 'Payouts go to your InstaPay, Vodafone Cash, Orange Cash, Etisalat Cash or WE Pay. On busy days we also pay daily.'],
  ['amber', 'A fee only when you earn', 'TaskMasr takes 10% of a job on the Free plan, 5% on Regular and 1% on Pro.'],
  ['violet', 'Your details stay private', 'Clients see your name, picture, skills and rating. Your ID, phone and address are seen only by our team.'],
];

// The first page after the opening screen: choose how you will use TaskMasr.
export function Home({ go }) {
  return (
    <>
      <section className="choose">
        <h1>The first work platform that makes work easier in Egypt.</h1>
        <p className="lead">Describe a job and get three offers from verified freelancers. Choose how you will use TaskMasr.</p>
        <div className="paths">
          {PATHS.map((path, i) => (
            <button key={path.view} className={'path ' + path.tone} style={{ '--i': i }} onClick={() => go(path.view)}>
              <h2>{path.title}</h2>
              <p>{path.text}</p>
              <span className="path-action">{path.action}</span>
            </button>
          ))}
        </div>
      </section>
      <Steps />
      <Payments />
      <Foot />
    </>
  );
}

// Choose a field of work, then one of its job branches.
// pick is { field, job }. With onJob, choosing a job calls it instead of marking the job.
export function JobPicker({ pick, setPick, onJob }) {
  return (
    <div className="picker">
      <div className="fields" role="group" aria-label="Fields of work">
        {CATALOG.map((field) => (
          <button key={field.name} className={'chip ' + field.tone + (pick.field === field ? ' on' : '')} aria-pressed={pick.field === field} onClick={() => setPick(pick.field === field ? {} : { field })}>
            {field.name}
          </button>
        ))}
      </div>
      {pick.field && (
        <ul className="grid">
          {pick.field.jobs.map((job) => (
            <li key={job.name}>
              <button className={'tile' + (pick.job === job ? ' on' : '')} onClick={() => (onJob ? onJob(job) : setPick({ field: pick.field, job: pick.job === job ? null : job }))}>
                <strong>{job.name}</strong>
                <span className="muted small">{job.about}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// The customer's start: write the job in your own words, or pick a field and a job.
export function Categories({ start, startJob }) {
  const [text, setText] = useState('');
  const [pick, setPick] = useState({ field: CATALOG[0] });
  return (
    <>
      <section className="page">
        <h1>What do you need done?</h1>
        <p className="lead">Write it in your own words, or pick a field and a job. Our assistant asks a few questions, then the three best-matched freelancers send you their offers.</p>
        <form className="starter" onSubmit={(e) => { e.preventDefault(); start(text); }}>
          <textarea dir="auto" rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="What do you need done?" placeholder="A logo for my shop, a website for a clinic, a contract translated to English" />
          <button className="btn dark">Start my brief</button>
        </form>
        <h2 className="section-title">Fields and jobs</h2>
        <JobPicker pick={pick} setPick={setPick} onJob={startJob} />
        <h2 className="section-title">What you get</h2>
        <Facts list={FOR_CUSTOMERS} />
      </section>
      <Payments />
      <Foot />
    </>
  );
}

export function Facts({ list }) {
  return (
    <ul className="rules">
      {list.map(([tone, title, text]) => (
        <li key={title}>
          <Tag tone={tone}>{title}</Tag>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

export function Payments() {
  return (
    <section className="pay">
      <h2>Pay and get paid the Egyptian way</h2>
      <ul>
        <li><Tag tone="violet">InstaPay</Tag></li>
        <li><Tag tone="red">Vodafone Cash</Tag></li>
        <li><Tag tone="amber">Orange Cash</Tag></li>
      </ul>
      <p>Clients pay TaskMasr before work starts and enter the transfer reference. Freelancers are paid to their own wallet or InstaPay account after the client approves the work.</p>
    </section>
  );
}

export function Steps() {
  return (
    <section className="how">
      <h2>How it works</h2>
      <ol className="steps">
        <li>
          <h3>Describe it</h3>
          <p>A short chat with the assistant, usually 4 to 8 questions, until the brief is clear.</p>
        </li>
        <li>
          <h3>Compare three offers</h3>
          <p>Each freelancer sends their own total price and a delivery time, usually within 2 to 4 hours.</p>
        </li>
        <li>
          <h3>Pay the offer you chose</h3>
          <p>The price does not change after you accept it, and two free revisions are included.</p>
        </li>
      </ol>
    </section>
  );
}

export function Foot() {
  return (
    <footer className="foot">
      <Logo height={24} />
      <span>Freelance work in Egypt. Every freelancer sets their own price.</span>
    </footer>
  );
}
