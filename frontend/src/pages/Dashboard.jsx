
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState({
    total_interviews: 0,
    average_score: 0,
    best_score: 0,
    recent_interviews: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef(null);

  // Fetch dashboard statistics and interview history
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsResponse, sessionsResponse] = await Promise.all([
          api.get("/stats/dashboard"),
          api.get("/sessions/"),
        ]);

        setStats(statsResponse.data);

        setSessions(
          Array.isArray(sessionsResponse.data)
            ? sessionsResponse.data
            : []
        );
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load dashboard information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    setProfileOpen(false);
    navigate("/login", { replace: true });
  };

  // In-progress interviews
  const inProgressSessions = sessions.filter(
    (session) => session.status !== "completed"
  );

  // Recent interviews
  const recentSessions = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    )
    .slice(0, 5);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="dashboard-layout">

      {/* Sidebar */}
      <aside className="dashboard-sidebar">

        <div className="brand">
          <div className="brand-icon">AI</div>
          <span>
            Interview<span className="brand-light">Coach</span>
          </span>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav className="sidebar-nav">

          <a
            href="/dashboard"
            className="nav-link active"
          >
            <span>⌂</span> Dashboard
          </a>

          <a href="#interview" className="nav-link">
            <span>▣</span> My Interviews
          </a>

          <a href="#history" className="nav-link">
            <span>◷</span> Interview History
          </a>

          <button
            className="nav-link"
            onClick={() => navigate("/analytics")}
            type="button"
          >
            <span>▥</span> Analytics
          </button>

        </nav>

        <div className="sidebar-bottom">

          <div className="help-card">
            <div className="help-icon">✦</div>
            <h4>Need help?</h4>
            <p>
              Keep practicing to improve your interview skills.
            </p>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            ⇥ &nbsp; Logout
          </button>

        </div>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">

        {/* Top Bar */}
        <header className="dashboard-topbar">

          <div>
            <p className="topbar-date">
              YOUR PERSONAL INTERVIEW SPACE
            </p>
            <h2>Dashboard</h2>
          </div>

          {/* Profile Menu */}
          <div className="profile-area" ref={profileRef}>

            <button
              type="button"
              className={`profile-trigger ${profileOpen ? "profile-active" : ""}`}
              onClick={() => setProfileOpen((previous) => !previous)}
              aria-expanded={profileOpen}
              aria-haspopup="true"
            >
              <span className="profile-avatar">C</span>

              <span className="profile-text">
                <strong>My Account</strong>
                <small>Candidate</small>
              </span>

              <span className={`profile-arrow ${profileOpen ? "profile-arrow-open" : ""}`}>
                ▾
              </span>
            </button>

            {profileOpen && (
              <div className="profile-dropdown">

                <div className="profile-dropdown-header">
                  <div className="profile-dropdown-avatar">C</div>

                  <div>
                    <strong>My Account</strong>
                    <p>Candidate</p>
                  </div>
                </div>

                <div className="profile-dropdown-divider"></div>

                <div className="profile-details">
                  <span className="profile-detail-icon">👤</span>
                  <div>
                    <strong>Account Type</strong>
                    <p>Interview Candidate</p>
                  </div>
                </div>

                <div className="profile-dropdown-divider"></div>

                <button
                  type="button"
                  className="profile-logout"
                  onClick={handleLogout}
                >
                  <span>↪</span>
                  Logout
                </button>

              </div>
            )}

          </div>

        </header>

        {/* Welcome Section */}
        <section className="welcome-banner">

          <div className="welcome-content">

            <span className="welcome-tag">
              ✦ AI POWERED LEARNING
            </span>

            <h1>Welcome back!</h1>

            <p>
              Ready to become interview-ready?
              Practice smarter, improve your answers,
              and build confidence with your AI coach.
            </p>

            <button
              className="primary-btn"
              onClick={() => navigate("/interview/setup")}
            >
              Start New Interview <span>→</span>
            </button>

          </div>

          <div className="welcome-art">

            <div className="art-circle circle-one"></div>
            <div className="art-circle circle-two"></div>

            <div className="art-card">

              <div className="art-sparkle">✦</div>
              <div className="art-avatar">AI</div>

              <h3>Your AI Coach</h3>
              <p>Practice. Learn. Improve.</p>

              <div className="art-progress">
                <span></span>
              </div>

              <small>YOUR NEXT SUCCESS STARTS HERE</small>

            </div>

          </div>

        </section>

        {/* Statistics */}
        <section className="stats-section" id="analytics">

          <div className="section-heading">
            <div>
              <h2>Your Overview</h2>
              <p>Track your interview preparation progress.</p>
            </div>
          </div>

          {error && (
            <p className="error-message">{error}</p>
          )}

          <div className="stats-grid">

            <div className="stat-card">
              <div className="stat-icon purple">▣</div>
              <p>Total Interviews</p>

              <h2>
                {loading ? "..." : stats.total_interviews}
              </h2>

              <small>Completed sessions</small>
            </div>

            <div className="stat-card">
              <div className="stat-icon blue">◉</div>
              <p>Average Score</p>

              <h2>
                {loading
                  ? "..."
                  : Number(stats.average_score || 0).toFixed(1)}
                <span>/10</span>
              </h2>

              <small>Your overall performance</small>
            </div>

            <div className="stat-card">
              <div className="stat-icon orange">★</div>
              <p>Best Score</p>

              <h2>
                {loading
                  ? "..."
                  : Number(stats.best_score || 0).toFixed(1)}
                <span>/10</span>
              </h2>

              <small>Your highest interview score</small>
            </div>

            <div className="stat-card">
              <div className="stat-icon green">◷</div>
              <p>In Progress</p>

              <h2>
                {loading ? "..." : inProgressSessions.length}
              </h2>

              <small>Interviews not completed</small>
            </div>

          </div>

          <button
            className="primary-btn"
            onClick={() => navigate("/analytics")}
          >
            View Full Analytics →
          </button>

        </section>

        {/* Quick Actions */}
        <section className="quick-section" id="interview">

          <div className="section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Choose how you want to prepare today.</p>
            </div>
          </div>

          <div className="action-grid">

            <div className="action-card">
              <div className="action-icon purple">✦</div>
              <h3>New Interview</h3>

              <p>
                Practice questions based on your role and difficulty.
              </p>

              <button
                onClick={() => navigate("/interview/setup")}
              >
                Start Practicing →
              </button>
            </div>

            <div className="action-card">
              <div className="action-icon blue">▤</div>
              <h3>Resume Interview</h3>

              <p>
                Upload your resume and get personalized questions.
              </p>

              <button
                onClick={() => navigate("/interview/setup")}
              >
                Explore →
              </button>
            </div>

            <div className="action-card">
              <div className="action-icon orange">▥</div>
              <h3>Performance Analytics</h3>

              <p>
                Understand your strengths and areas to improve.
              </p>

              <button
                onClick={() => navigate("/analytics")}
              >
                View Analytics →
              </button>
            </div>

          </div>

        </section>

        {/* Recent Interviews */}
        <section className="recent-section" id="history">

          <div className="section-heading">
            <div>
              <h2>Recent Interviews</h2>
              <p>Your latest practice sessions.</p>
            </div>
          </div>

          {loading ? (

            <div className="empty-state">
              <h3>Loading interview history...</h3>
            </div>

          ) : recentSessions.length === 0 ? (

            <div className="empty-state">
              <div className="empty-icon">▤</div>

              <h3>Your interview journey starts here!</h3>

              <p>
                Complete your first AI interview to see your
                interview history and performance.
              </p>

              <button
                onClick={() => navigate("/interview/setup")}
              >
                Start Your First Interview →
              </button>
            </div>

          ) : (

            <div className="history-list">

              {recentSessions.map((session) => (

                <div className="history-item" key={session.id}>

                  <div className="history-info">

                    <h3>{session.role}</h3>

                    <p>
                      {session.difficulty} &nbsp;·&nbsp;
                      {formatDate(session.created_at)}
                    </p>

                    <small>
                      {session.total_questions} questions
                    </small>

                  </div>

                  <div className="history-result">

                    {session.status === "completed" ? (
                      <>
                        <strong>
                          {Number(
                            session.overall_score || 0
                          ).toFixed(1)}/10
                        </strong>

                        <span className="status-completed">
                          Completed
                        </span>
                      </>
                    ) : (
                      <span className="status-pending">
                        In Progress
                      </span>
                    )}

                  </div>

                  <button
                    className="history-btn"
                    onClick={() =>
                      navigate(`/interview/${session.id}`)
                    }
                  >
                    {session.status === "completed"
                      ? "View Result →"
                      : "Continue →"}
                  </button>

                </div>

              ))}

            </div>

          )}

        </section>

        {/* Footer */}
        <footer className="dashboard-footer">
          Made with <span>♥</span> for your career success.
        </footer>

      </main>
    </div>
  );
}

export default Dashboard;
