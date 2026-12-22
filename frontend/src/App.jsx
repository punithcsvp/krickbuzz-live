
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
  Trophy,
  Radio,
  MessageCircle,
  Sparkles,
} from "lucide-react";

const API_URL = "http://localhost:8080/api";

export default function App() {
  const [page, setPage] = useState("home");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("krikbuzzUser");
    return saved ? JSON.parse(saved) : null;
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  function updateForm(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleAuth(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const isSignup = page === "signup";

      const response = await fetch(
        `${API_URL}/auth/${isSignup ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isSignup
              ? form
              : { email: form.email, password: form.password }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || "Authentication failed");
      }

      localStorage.setItem("krikbuzzToken", data.token);

      const userData = {
        id: data.userId,
        name: data.name,
        email: data.email,
        role: data.role,
      };

      localStorage.setItem("krikbuzzUser", JSON.stringify(userData));
      setUser(userData);
      setPage("dashboard");
    } catch (error) {
      setMessage(error.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("krikbuzzToken");
    localStorage.removeItem("krikbuzzUser");
    setUser(null);
    setForm({ name: "", email: "", password: "" });
    setPage("home");
  }

  return (
    <main className="app">
      <nav className="navbar">
        <button className="brand" onClick={() => setPage("home")}>
          <span className="brand-icon"><Activity size={22} /></span>
          krikbuzz<span>.live</span>
        </button>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="nav-user">{user.name}</span>
              <button className="nav-login" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <button className="nav-login" onClick={() => {
                setMessage("");
                setPage("login");
              }}>Login</button>
              <button className="nav-signup" onClick={() => {
                setMessage("");
                setPage("signup");
              }}>Get Started <ArrowRight size={15} /></button>
            </>
          )}
        </div>
      </nav>

      {page === "home" && (
        <section className="hero">
          <div className="hero-content">
            <div className="live-pill"><span /> YOUR GAME. YOUR MOMENT.</div>
            <h1>Every ball.<br />Every <span>moment.</span></h1>
            <p className="hero-description">
              Experience cricket like never before. Live scores,
              ball-by-ball action, predictions and a community
              that lives every moment with you.
            </p>

            <div className="hero-buttons">
              <button className="primary-button" onClick={() => setPage("signup")}>
                Join the action <ArrowRight size={18} />
              </button>
              <button className="secondary-button" onClick={() => setPage("login")}>
                I have an account
              </button>
            </div>

            <div className="hero-stats">
              <div><strong>LIVE</strong><small>Match updates</small></div>
              <div><strong>24/7</strong><small>Cricket action</small></div>
              <div><strong>ONE</strong><small>Cricket community</small></div>
            </div>
          </div>

          <div className="match-preview">
            <div className="preview-top"><span><Radio size={14} /> DEMO MATCH</span><span className="live-text">● LIVE</span></div>
            <p className="match-label">INTERNATIONAL · DEMO</p>
            <div className="team-row"><span className="team-flag">🇮🇳</span><strong>India</strong><span className="team-score">0/0</span></div>
            <div className="team-row"><span className="team-flag">🇦🇺</span><strong>Australia</strong><span className="team-score">—</span></div>
            <div className="preview-footer">Match centre <ArrowRight size={15} /></div>
          </div>

          <div className="feature-grid">
            <div className="feature-card"><Activity /><strong>Ball by ball</strong><p>Never miss a moment.</p></div>
            <div className="feature-card"><Trophy /><strong>Predict & climb</strong><p>Show your cricket IQ.</p></div>
            <div className="feature-card"><MessageCircle /><strong>Fans together</strong><p>Share every reaction.</p></div>
            <div className="feature-card"><Sparkles /><strong>Ask the match</strong><p>Get smart insights.</p></div>
          </div>
        </section>
      )}

      {(page === "login" || page === "signup") && (
        <section className="auth-section">
          <div className="auth-card">
            <div className="auth-icon"><Activity size={27} /></div>
            <p className="auth-eyebrow">WELCOME TO THE GAME</p>
            <h2>{page === "signup" ? "Create your account" : "Welcome back"}</h2>
            <p className="auth-subtitle">
              {page === "signup"
                ? "Join the action. Every ball counts."
                : "Your cricket experience awaits."}
            </p>

            <form onSubmit={handleAuth}>
              {page === "signup" && (
                <label className="field">
                  <span>Full name</span>
                  <div className="input-wrap">
                    <User size={18} />
                    <input name="name" placeholder="Enter your name" value={form.name} onChange={updateForm} required maxLength={100} />
                  </div>
                </label>
              )}

              <label className="field">
                <span>Email address</span>
                <div className="input-wrap">
                  <Mail size={18} />
                  <input type="email" name="email" placeholder="you@example.com" value={form.email} onChange={updateForm} required />
                </div>
              </label>

              <label className="field">
                <span>Password</span>
                <div className="input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder={page === "signup" ? "Minimum 8 characters" : "Enter your password"}
                    value={form.password}
                    onChange={updateForm}
                    minLength={page === "signup" ? 8 : undefined}
                    required
                  />
                  <button type="button" className="eye-button" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              {message && <p className="auth-error">{message}</p>}

              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? "Please wait..." : page === "signup" ? "Create account" : "Login"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="auth-switch">
              {page === "signup" ? "Already part of the game?" : "New to Krikbuzz?"}
              <button onClick={() => {
                setMessage("");
                setPage(page === "signup" ? "login" : "signup");
              }}>
                {page === "signup" ? "Login" : "Create account"}
              </button>
            </p>
          </div>
        </section>
      )}

      {page === "dashboard" && user && (
        <section className="dashboard">
          <div className="live-pill"><span /> ACCOUNT CONNECTED</div>
          <h1>Welcome, <span>{user.name}</span>!</h1>
          <p>You are successfully logged in to Krikbuzz Live.</p>
          <div className="dashboard-card">
            <Activity size={25} />
            <div><strong>{user.email}</strong><small>Account · {user.role}</small></div>
          </div>
          <button className="primary-button" onClick={logout}>Logout</button>
        </section>
      )}

      <footer className="footer">© 2026 krikbuzz.live · Made for cricket fans.</footer>
    </main>
  );
}
