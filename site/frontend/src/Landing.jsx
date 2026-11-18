import { useState } from 'react';
import { Logo, Tag } from './ui.jsx';

export const DRAFT_KEY = 'taskmasr_first_message';

const EXAMPLE_OFFERS = [
  { name: 'Mona A.', rating: '4.8', price: '1,500 EGP', days: '3 days', tone: 'blue' },
  { name: 'Karim S.', rating: '4.6', price: '1,350 EGP', days: '4 days', tone: 'violet' },
  { name: 'Hoda R.', rating: '4.9', price: '', days: '', tone: 'green' },
];

export default function Landing({ start, signIn }) {
  const [text, setText] = useState('');
  const go = (e) => {
    e.preventDefault();
    if (text.trim()) sessionStorage.setItem(DRAFT_KEY, text.trim());
    start();
  };

  return (
    <>
      <section className="hero">
        <div>
          <h1>Describe the job. Get three offers to compare.</h1>
          <p className="lead">
            Tell the TaskMasr assistant what you need, in Arabic or English. It writes a clear brief and sends it to
            the three best-matched freelancers. Each one answers with one total price and a delivery time.
          </p>
          <form className="starter" onSubmit={go}>
            <textarea
              dir="auto"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="What do you need done?"
              placeholder="What do you need done? A logo, a website, a translation, a data sheet"
            />
            <button className="btn dark">Start my brief</button>
          </form>
          <ul className="promises">
            <li><Tag tone="blue">Verified freelancers</Tag></li>
            <li><Tag tone="green">Price agreed before work starts</Tag></li>
            <li><Tag tone="amber">Two free revisions</Tag></li>
          </ul>
        </div>

        <div className="demo" aria-hidden="true">
          <p className="demo-label">Example</p>
          <div className="demo-brief">
            <strong>Logo for a camera shop</strong>
            <span>Logo design, needed in 5 days</span>
          </div>
          {EXAMPLE_OFFERS.map((offer, i) => (
            <div className="demo-offer" key={offer.name} style={{ '--i': i }}>
              <span className={'avatar ' + offer.tone}>{offer.name[0]}</span>
              <span className="demo-who">
                <strong>{offer.name}</strong>
                <span>{offer.rating} stars</span>
              </span>
              {offer.price ? (
                <span className="demo-price">
                  <strong>{offer.price}</strong>
                  <span>{offer.days}</span>
                </span>
              ) : (
                <Tag tone="amber">Preparing a price</Tag>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="how">
        <h2>How it works</h2>
        <ol className="steps">
          <li>
            <h3>Describe it</h3>
            <p>A short chat with the assistant, usually 4 to 8 questions, until the brief is clear.</p>
          </li>
          <li>
            <h3>Compare three offers</h3>
            <p>Each freelancer sends one total price and a delivery time, usually within 2 to 4 hours.</p>
          </li>
          <li>
            <h3>Pay the price you chose</h3>
            <p>The price does not change after you accept it, and two free revisions are included.</p>
          </li>
        </ol>
      </section>

      <section className="band">
        <div>
          <h2>Freelancer?</h2>
          <p>Set your own price for each job you are matched with. Payouts go to your wallet or InstaPay twice a week.</p>
        </div>
        <button className="btn light" onClick={signIn}>Sign in as a freelancer</button>
      </section>

      <footer className="foot">
        <Logo height={24} />
        <span>Freelance work in Egypt. Every freelancer sets their own price.</span>
      </footer>
    </>
  );
}
