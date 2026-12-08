import './LandingGuide.css'

const checks = [
  {
    title: 'Price at your size',
    text: 'Choose YES or NO and enter what you want to spend. The ticket shows your estimated price per share at that size, with the protocol fee included.',
    where: 'In the trade ticket',
  },
  {
    title: 'Minimum shares',
    text: 'Check the minimum you would accept if the order fills. If the refreshed quote drops below it, you review the new quote before Preflight asks for a signature.',
    where: 'In trade review',
  },
  {
    title: 'How it resolves',
    text: 'Read the condition for YES, the exact close time, and the reference. For manual resolution, review also shows who has on-chain authority to settle the result.',
    where: 'In trade review',
  },
] as const

export function LandingGuide() {
  return (
    <section className="landing-guide" id="how-it-works" aria-labelledby="landing-guide-title">
      <header className="guide-heading">
        <p className="landing-meta">The preflight check</p>
        <h2 id="landing-guide-title" tabIndex={-1}>Read the order, not just the odds.</h2>
      </header>
      <ol className="guide-steps" role="list">
        {checks.map(({ title, text, where }, index) => (
          <li className="guide-step" key={title}>
            <span className="landing-meta guide-index" aria-hidden="true">{`0${index + 1}`}</span>
            <h3>{title}</h3>
            <p>{text}</p>
            <span className="landing-meta guide-location">{where}</span>
          </li>
        ))}
      </ol>
      <div className="guide-end">
        <div>
          <h3>Check a market before you connect.</h3>
          <p className="landing-meta">Solana devnet · Test assets only</p>
        </div>
        <a className="guide-action" href="#markets">Open devnet markets <span aria-hidden="true">→</span></a>
      </div>
    </section>
  )
}
