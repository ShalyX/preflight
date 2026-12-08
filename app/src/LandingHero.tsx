import './LandingHero.css'

export function LandingHero() {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-intro">
        <p className="landing-meta landing-eyebrow">For prediction markets</p>
        <h1 id="landing-title">Know your price <em>before you sign.</em></h1>
        <p className="landing-summary">See the estimated price at your order size, how many shares you could get, and what decides the outcome.</p>
        <div className="landing-actions">
          <a className="landing-primary" href="#markets">Explore markets <span aria-hidden="true">→</span></a>
          <a className="landing-secondary" href="https://github.com/ShalyX/preflight/releases/tag/hackathon-demo">Watch the demo <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <figure className="example-ticket" aria-labelledby="example-ticket-title">
        <div className="example-ticket-head">
          <div>
            <p className="landing-meta">Trade ticket</p>
            <h2 id="example-ticket-title">Buying YES</h2>
          </div>
          <p className="landing-meta example-folio">Example 01<br />Devnet</p>
        </div>
        {/* Static snapshot from the recorded devnet demo at 0:19. Both prices use the same quote. */}
        <dl className="example-prices">
          <div className="example-rate">
            <dt>Market price</dt>
            <dd className="example-price">58.7¢</dd>
            <dd className="example-unit">per YES share</dd>
          </div>
          <div className="example-rate example-estimate">
            <dt>At this order size</dt>
            <dd className="example-price"><span className="approx" aria-hidden="true">~</span>61.4¢</dd>
            <dd className="example-unit">estimated per YES share</dd>
          </div>
        </dl>
        <dl className="example-order">
          <div><dt>Order size</dt><dd>5 mUSDC</dd></div>
          <div><dt>Estimated shares</dt><dd>~8.14 YES</dd></div>
        </dl>
        <figcaption className="example-caption">
          <span>Fees and price impact can make your order price different.</span>
          <span className="landing-meta">Archived devnet quote · Not a fill</span>
        </figcaption>
      </figure>
    </section>
  )
}
