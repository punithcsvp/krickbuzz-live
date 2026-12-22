
import { useEffect, useState } from "react";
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

const API_URL = "http://localhost:8080/api";
const WS_URL = "ws://localhost:8080/ws";

export default function MatchDashboard({ user }) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("CONNECTING");

  useEffect(() => {
    let socket;
    let active = true;
    let latestSeq = 0;

    const token = localStorage.getItem("krikbuzzToken");

    async function fetchMatch() {
      const response = await fetch(`${API_URL}/matches`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load match information.");
      }

      const data = await response.json();

      const matchData = Array.isArray(data)
        ? data.find((item) => item.id === "demo")
        : data;

      if (!matchData) {
        throw new Error("Demo match not found.");
      }

      if (active) {
        setMatch(matchData);
      }
    }

    async function fetchBalls() {
      const response = await fetch(
        `${API_URL}/matches/demo/balls`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load ball-by-ball information.");
      }

      const data = await response.json();
      const ballData = Array.isArray(data) ? data : [];

      if (active) {
        setBalls(ballData);
        latestSeq = ballData.reduce(
          (max, ball) => Math.max(max, Number(ball.seq) || 0),
          0
        );
      }
    }

    async function connectDashboard() {
      try {
        if (!token) {
          throw new Error("Please log in again to continue.");
        }

        await fetchMatch();
        await fetchBalls();

        if (!active) return;

        socket = new WebSocket(
          `${WS_URL}?matchId=demo&since=${latestSeq}`
        );

        socket.onopen = () => {
          if (active) setConnectionStatus("LIVE");
        };

        socket.onmessage = async (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type !== "ball") return;

            const seq = Number(message.seq);

            // Ignore duplicate or older deliveries.
            if (!seq || seq <= latestSeq) return;

            latestSeq = seq;

            const newBall = {
              ...message,
              matchId: "demo",
            };

            if (active) {
              setBalls((previous) => [...previous, newBall]);
            }

            // Refresh the official scoreboard from the backend.
            await fetchMatch();
          } catch (err) {
            console.error("Live update error:", err);
          }
        };

        socket.onerror = () => {
          if (active) setConnectionStatus("DISCONNECTED");
        };

        socket.onclose = () => {
          if (active) setConnectionStatus("DISCONNECTED");
        };
      } catch (err) {
        if (active) {
          setError(err.message);
          setConnectionStatus("DISCONNECTED");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    connectDashboard();

    return () => {
      active = false;

      if (socket) {
        socket.close();
      }
    };
  }, []);

  const recentBalls = balls.slice(-6).reverse();

  function getBallValue(ball) {
    if (ball.wicket) return "W";

    const runs = Number(ball.runs) || 0;
    const extras = Number(ball.extras) || 0;

    return String(runs + extras);
  }

  function getBallType(ball) {
    if (ball.wicket) return "wicket";

    const runs = Number(ball.runs) || 0;

    if (runs === 4) return "four";
    if (runs === 6) return "six";
    if (runs === 0) return "dot";

    return "run";
  }

  function formatOvers(value) {
    return Number(value || 0).toFixed(1);
  }

  return (
    <section className="match-dashboard">
      <div className="dashboard-heading">
        <div>
          <div className="live-pill"><span /> MATCH CENTRE</div>
          <h1>
            Welcome back, <span>{user?.name || "Fan"}</span>
          </h1>
          <p>Your cricket action starts here.</p>
        </div>

        <div className="live-indicator">
          <span />
          {connectionStatus === "LIVE" ? "LIVE DEMO" : connectionStatus}
        </div>
      </div>

      <div className="match-card">
        <div className="match-card-header">
          <span>
            <Radio size={15} /> INTERNATIONAL CRICKET
          </span>
          <span className="live-text">● LIVE</span>
        </div>

        <div className="match-info">
          <span>DEMO MATCH</span>
          <span>
            {match
              ? `${match.team1} vs ${match.team2}`
              : "India vs Australia"}
          </span>
        </div>

        <div className="score-layout">
          <div className="score-team">
            <span className="score-flag">🇮🇳</span>
            <strong>{match?.team1?.toUpperCase() || "INDIA"}</strong>
            <b>
              {loading
                ? "..."
                : `${match?.team1Score ?? 0}/${match?.team1Wickets ?? 0}`}
            </b>
            <small>
              {formatOvers(match?.team1Overs)} Overs
            </small>
          </div>

          <div className="versus">VS</div>

          <div className="score-team">
            <span className="score-flag">🇦🇺</span>
            <strong>{match?.team2?.toUpperCase() || "AUSTRALIA"}</strong>
            <b>
              {loading
                ? "..."
                : `${match?.team2Score ?? 0}/${match?.team2Wickets ?? 0}`}
            </b>
            <small>
              {match?.team2Overs > 0
                ? `${formatOvers(match.team2Overs)} Overs`
                : "Yet to bat"}
            </small>
          </div>
        </div>

        <div className="match-status">
          <CircleDot size={15} />
          {loading
            ? "Loading match information..."
            : error
              ? error
              : connectionStatus === "LIVE"
                ? "Live match updates connected"
                : "Waiting for live connection"}
        </div>
      </div>

      {error && (
        <div className="dashboard-note">
          <Activity size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="match-dashboard-grid">
        <div className="dashboard-panel score-feed">
          <div className="panel-heading">
            <h3>
              <Activity size={18} /> Recent Deliveries
            </h3>
            <span>
              {connectionStatus === "LIVE" ? "LIVE FEED" : "MATCH FEED"}
            </span>
          </div>

          <p className="feed-placeholder">
            {balls.length > 0
              ? `${balls.length} deliveries recorded`
              : loading
                ? "Loading deliveries..."
                : "Waiting for the first delivery."}
          </p>

          <div className="ball-list">
            {recentBalls.map((ball, index) => (
              <div
                key={ball.seq ?? index}
                className={`ball-item ${getBallType(ball)}`}
                title={ball.commentary || ""}
              >
                {getBallValue(ball)}
              </div>
            ))}
          </div>

          <div className="panel-footer">
            <span>Live data · WebSocket updates</span>
            <ChevronRight size={16} />
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <h3>
              <Target size={18} /> Your Match Activity
            </h3>
          </div>

          <div className="activity-item">
            <div className="activity-icon">
              <Trophy size={19} />
            </div>
            <div>
              <strong>Predictions</strong>
              <small>Predict match outcomes</small>
            </div>
            <ChevronRight size={17} />
          </div>

          <div className="activity-item">
            <div className="activity-icon">
              <MessageCircle size={19} />
            </div>
            <div>
              <strong>Fan Chat</strong>
              <small>Connect with cricket fans</small>
            </div>
            <ChevronRight size={17} />
          </div>

          <div className="activity-item">
            <div className="activity-icon">
              <Sparkles size={19} />
            </div>
            <div>
              <strong>Ask the Match</strong>
              <small>Explore match insights</small>
            </div>
            <ChevronRight size={17} />
          </div>
        </div>
      </div>

      <div className="dashboard-note">
        <Activity size={17} />
        <span>
          Welcome to Krikbuzz Live. Your match centre is ready.
        </span>
      </div>
    </section>
  );
}
