import { useEffect, useRef, useState } from 'react';
import logo from './logo.svg';

export function Logo({ height = 30 }) {
  return <img className="logo" src={logo} alt="TaskMasr" height={height} />;
}

// A small coloured dot with a label: the "colour touches" used for states.
export function Tag({ tone = 'blue', children }) {
  return <span className={'tag ' + tone}>{children}</span>;
}

// A chat box used by both the intake assistant and Help.
// load() returns earlier messages; send(text) returns the replies to show.
export function Chat({ load, send, placeholder, empty, draft = '' }) {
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
        {busy && (
          <div className="bubble assistant typing" aria-label="Writing">
            <i /><i /><i />
          </div>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="composer" onSubmit={submit}>
        <textarea
          dir="auto"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
          placeholder={placeholder}
          aria-label="Your message"
        />
        <button className="btn blue" disabled={busy || !text.trim()}>Send</button>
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
