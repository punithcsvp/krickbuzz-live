
import {
  Activity,
  Radio,
  Trophy,
  MessageCircle,
  Sparkles,
  Target,
  ChevronRight,
  CircleDot,
} from "lucide-react";

const recentBalls = [
  { value: "1", type: "run" },
  { value: "4", type: "four" },
  { value: "0", type: "dot" },
  { value: "1", type: "run" },
  { value: "W", type: "wicket" },
  { value: "2", type: "run" },
];

export default function MatchDashboard({ user }) {
  return (
    <section className="match-dashboard">
      <div className="dashboard-heading">
        <div>
          <div className="live-pill"><span /> MATCH CENTRE</div>
          <h1>Welcome back, <span>{user?.name || "Fan"}</span></h1>
          <p>Your cricket action starts here.</p>
        </div>
        <div className="live-indicator"><span /> LIVE DEMO</div>
      </div>

      <div className="match-card">
        <div className="match-card-header">
          <span><Radio size={15} /> INTERNATIONAL CRICKET</span>
          <span className="live-text">● LIVE</span>
        </div>

        <div className="match-info">
          <span>DEMO MATCH</span>
          <span>India vs Australia</span>
        </div>

        <div className="score-layout">
          <div className="score-team">
            <span className="score-flag">🇮🇳</span>
            <strong>INDIA</strong>
            <b>0/0</b>
            <small>0.0 Overs</small>
          </div>

          <div className="versus">VS</div>

          <div className="score-team">
            <span className="score-flag">🇦🇺</span>
            <strong>AUSTRALIA</strong>
            <b>—</b>
            <small>Yet to bat</small>
          </div>
        </div>

        <div className="match-status">
          <CircleDot size={15} />
          Waiting for the first delivery
        </div>
      </div>

      <div className="match-dashboard-grid">
        <div className="dashboard-panel score-feed">
          <div className="panel-heading">
            <h3><Activity size={18} /> Recent Deliveries</h3>
            <span>DEMO FEED</span>
          </div>

          <p className="feed-placeholder">
            Ball-by-ball updates will appear here.
          </p>

          <div className="ball-list">
            {recentBalls.map((ball, index) => (
              <div key={index} className={`ball-item ${ball.type}`}>
                {ball.value}
              </div>
            ))}
          </div>

          <div className="panel-footer">
            <span>Sample display · Not live data</span>
            <ChevronRight size={16} />
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <h3><Target size={18} /> Your Match Activity</h3>
          </div>

          <div className="activity-item">
            <div className="activity-icon"><Trophy size={19} /></div>
            <div><strong>Predictions</strong><small>Predict match outcomes</small></div>
            <ChevronRight size={17} />
          </div>

          <div className="activity-item">
            <div className="activity-icon"><MessageCircle size={19} /></div>
            <div><strong>Fan Chat</strong><small>Connect with cricket fans</small></div>
            <ChevronRight size={17} />
          </div>

          <div className="activity-item">
            <div className="activity-icon"><Sparkles size={19} /></div>
            <div><strong>Ask the Match</strong><small>Explore match insights</small></div>
            <ChevronRight size={17} />
          </div>
        </div>
      </div>

      <div className="dashboard-note">
        <Activity size={17} />
        <span>Welcome to Krikbuzz Live. Your match centre is ready.</span>
      </div>
    </section>
  );
}
