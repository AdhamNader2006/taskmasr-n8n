import { useEffect, useState } from 'react';

const SEEN_KEY = 'taskmasr_intro_seen';

// The opening screen: the mark draws itself, the name rises letter by letter,
// then the screen lifts away. Shown once per visit; a click or any key skips it.
export default function Intro() {
  const [phase, setPhase] = useState(() => (sessionStorage.getItem(SEEN_KEY) ? 'done' : 'play')); // play | leave | done

  const finish = () => {
    sessionStorage.setItem(SEEN_KEY, '1');
    setPhase((now) => (now === 'play' ? 'leave' : now));
  };

  useEffect(() => {
    if (phase === 'play') {
      const timer = setTimeout(finish, 3600);
      window.addEventListener('keydown', finish);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', finish);
      };
    }
    if (phase === 'leave') {
      const timer = setTimeout(() => setPhase('done'), 650);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  if (phase === 'done') return null;
  return (
    <div className={'intro ' + phase} onClick={finish}>
      <div className="intro-box">
        <svg className="intro-mark" viewBox="-1 -1 42 42" aria-hidden="true">
          <rect width="40" height="40" rx="10" />
          <path d="M11 21.5l6.2 6.2L29 14" pathLength="1" />
          <circle cx="34" cy="6" r="6" />
        </svg>
        <h1 aria-label="TaskMasr">
          {'TaskMasr'.split('').map((letter, i) => (
            <span key={i} aria-hidden="true" className={i > 3 ? 'blue' : ''} style={{ '--i': i }}>{letter}</span>
          ))}
        </h1>
        <p>Describe a job. Get three fixed prices from verified freelancers.</p>
        <div className="intro-bar" />
      </div>
    </div>
  );
}
