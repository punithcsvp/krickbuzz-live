import { Activity, Bell, ChevronRight, CircleDot, Radio, ShieldCheck, Trophy, Users } from 'lucide-react'

function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Krikbuzz Live home">
          <span className="brand-mark"><CircleDot size={21} /></span>
          <span>krikbuzz<span className="brand-live">.live</span></span>
        </a>
        <div className="topbar-right">
          <span className="live-pill"><i /> DEMO ENVIRONMENT</span>
          <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
          <button className="sign-in">Sign in</button>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><Radio size={14} /> THE GAME, AS IT HAPPENS</div>
        <h1>Every ball.<br /><span>Every moment.</span></h1>
        <p>Your match centre for live scores, fan predictions and the pulse of the crowd.</p>
        <div className="hero-actions">
          <button className="primary-button">Explore live match <ChevronRight size={17} /></button>
          <span className="demo-note"><Activity size={15} /> Always-live demo match coming online</span>
        </div>
      </section>

      <section className="match-section" aria-labelledby="matches-heading">
        <div className="section-heading">
          <div><div className="section-kicker">MATCH CENTRE</div><h2 id="matches-heading">On the field</h2></div>
          <span className="updating">CONNECTING SOON</span>
        </div>
        <article className="match-card">
          <div className="match-card-top">
            <span className="match-label">DEMO MATCH <span className="dot-separator">·</span> T20</span>
            <span className="status-upcoming">INITIALIZING</span>
          </div>
          <div className="teams">
            <div className="team"><div className="team-flag india">IND</div><div><strong>India</strong><small>Home team</small></div></div>
            <div className="versus">VS</div>
            <div className="team"><div className="team-flag australia">AUS</div><div><strong>Australia</strong><small>Away team</small></div></div>
          </div>
          <div className="match-divider" />
          <div className="match-footer"><span>Match ID: <b>demo</b></span><span>Live ball simulator <CircleDot size={13} /></span></div>
        </article>
      </section>

      <section className="feature-grid" aria-label="Krikbuzz features">
        <div className="feature"><span className="feature-icon"><Activity /></span><h3>Ball by ball</h3><p>Follow every delivery with a live, replayable feed.</p></div>
        <div className="feature"><span className="feature-icon"><Trophy /></span><h3>Predict & climb</h3><p>Call the next over and compete on the leaderboard.</p></div>
        <div className="feature"><span className="feature-icon"><Users /></span><h3>Fans together</h3><p>React, chat and experience every turning point.</p></div>
        <div className="feature"><span className="feature-icon"><ShieldCheck /></span><h3>Ask the match</h3><p>Get answers grounded in the match's actual data.</p></div>
      </section>
      <footer><span>© 2026 Krikbuzz Live</span><span>Built for fans. Driven by every ball.</span></footer>
    </main>
  )
}

export default App
