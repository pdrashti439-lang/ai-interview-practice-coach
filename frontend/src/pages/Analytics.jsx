
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";

import api from "../api";
import "./Analytics.css";

function Analytics() {
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState({
    total_interviews: 0,
    average_score: 0,
    best_score: 0,
    lowest_score: 0,
    recent_interviews: [],
    topic_performance: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch analytics and interview history
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [statsResponse, sessionsResponse] =
          await Promise.all([
            api.get("/stats/dashboard"),
            api.get("/sessions/"),
          ]);

        setStats(statsResponse.data);

        const completed = (
          Array.isArray(sessionsResponse.data)
            ? sessionsResponse.data
            : []
        )
          .filter(
            (item) =>
              item.status === "completed" &&
              item.overall_score !== null &&
              item.overall_score !== undefined
          )
          .sort(
            (a, b) =>
              new Date(a.created_at) -
              new Date(b.created_at)
          );

        setSessions(completed);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load analytics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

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

  if (loading) {
    return (
      <div className="analytics-page">
        Loading your analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <h2>Unable to load analytics</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  const scores = sessions
    .map((item) => Number(item.overall_score))
    .filter(Number.isFinite);

  const average = scores.length
    ? scores.reduce((total, score) => total + score, 0) /
      scores.length
    : 0;

  const highest = scores.length
    ? Math.max(...scores)
    : 0;

  const lowest = scores.length
    ? Math.min(...scores)
    : 0;

  const chartData = sessions.map((item, index) => ({
    name: `Interview ${index + 1}`,
    score: Number(item.overall_score),
    role: item.role,
  }));

  // Topic-wise performance data
  const topicData = (
    Array.isArray(stats.topic_performance)
      ? stats.topic_performance
      : []
  ).map((item) => ({
    topic: item.topic || "General",
    average_score: Number(item.average_score) || 0,
    total_answers: Number(item.total_answers) || 0,
  }));

  const recentSessions = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.created_at) -
        new Date(a.created_at)
    )
    .slice(0, 5);

  return (
    <div className="analytics-page">

      {/* Header */}
      <div className="analytics-header">
        <div>
          <h1>My Analytics</h1>
          <p>
            Track your interview preparation progress.
          </p>
        </div>

        <button
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = "/dashboard";
            }
          }}
        >
          ← Back
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="analytics-stats">

        <div className="analytics-stat-card">
          <span>Total Completed</span>
          <h2>{stats.total_interviews}</h2>
          <p>Completed interviews</p>
        </div>

        <div className="analytics-stat-card">
          <span>Average Score</span>
          <h2>
            {Number(stats.average_score || 0).toFixed(1)}/10
          </h2>
          <p>Your overall performance</p>
        </div>

        <div className="analytics-stat-card">
          <span>Highest Score</span>
          <h2>
            {Number(stats.best_score || 0).toFixed(1)}/10
          </h2>
          <p>Your best performance</p>
        </div>

        <div className="analytics-stat-card">
          <span>Lowest Score</span>
          <h2>{lowest.toFixed(1)}/10</h2>
          <p>Room for improvement</p>
        </div>

      </div>

      {sessions.length === 0 ? (
        <div className="analytics-empty">
          <h2>No analytics available yet</h2>
          <p>
            Complete an interview to see your performance charts.
          </p>
        </div>
      ) : (
        <>
          {/* Score Comparison */}
          <div className="analytics-chart-card">
            <h2>Interview Score Comparison</h2>
            <p>
              Compare your scores across completed interviews.
            </p>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 10]} />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toFixed(1)}/10`,
                      "Score",
                    ]}
                    labelFormatter={(label, items) =>
                      items?.[0]?.payload?.role || label
                    }
                  />
                  <Bar
                    dataKey="score"
                    fill="#7554c8"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance Progress */}
          <div className="analytics-chart-card">
            <h2>Performance Progress</h2>
            <p>
              See how your scores change over time.
            </p>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 10]} />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toFixed(1)}/10`,
                      "Score",
                    ]}
                    labelFormatter={(label, items) =>
                      items?.[0]?.payload?.role || label
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#24a68a"
                    strokeWidth={3}
                    dot={{ r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Score by Topic */}
          <div className="analytics-chart-card">
            <h2>Score by Topic</h2>
            <p>
              Understand your strengths and topics that need more practice.
            </p>

            {topicData.length > 0 ? (
              <>
                <div className="topic-chart-container">
                  <ResponsiveContainer
                    width="100%"
                    height={Math.max(350, topicData.length * 45)}
                  >
                    <BarChart
                      data={topicData}
                      layout="vertical"
                      margin={{
                        top: 10,
                        right: 30,
                        left: 30,
                        bottom: 10,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        domain={[0, 10]}
                        tickCount={6}
                      />
                      <YAxis
                        type="category"
                        dataKey="topic"
                        width={150}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(value, name, props) => [
                          `${Number(value).toFixed(1)}/10`,
                          "Average Score",
                        ]}
                        labelFormatter={(label) => label}
                        content={({ active, payload, label }) => {
                          if (active && payload?.length) {
                            const item = payload[0].payload;

                            return (
                              <div className="topic-tooltip">
                                <strong>{label}</strong>
                                <p>
                                  Average Score:{" "}
                                  {item.average_score.toFixed(1)}/10
                                </p>
                                <p>
                                  Total Answers: {item.total_answers}
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="average_score"
                        name="Average Score"
                        fill="#7554c8"
                        radius={[0, 8, 8, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Topic Performance Details */}
                <div className="topic-performance-list">
                  <h3>Topic Performance Details</h3>

                  {topicData.map((item, index) => (
                    <div
                      className="analytics-history-item"
                      key={`${item.topic}-${index}`}
                    >
                      <div>
                        <h3>{item.topic}</h3>
                        <p>
                          {item.total_answers} answers evaluated
                        </p>
                      </div>

                      <strong>
                        {item.average_score.toFixed(1)}/10
                      </strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>No topic performance data available yet.</p>
            )}
          </div>

          {/* Recent Interview History */}
          <div className="analytics-chart-card">
            <h2>Recent Interview Performance</h2>
            <p>
              Your latest completed interview sessions.
            </p>

            <div className="analytics-history-list">
              {recentSessions.map((session) => (
                <div
                  className="analytics-history-item"
                  key={session.id}
                >
                  <div>
                    <h3>{session.role}</h3>
                    <p>
                      {session.difficulty} ·{" "}
                      {formatDate(session.created_at)}
                    </p>
                  </div>

                  <strong>
                    {Number(session.overall_score).toFixed(1)}/10
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Average Performance */}
      <div className="analytics-chart-card">
        <h2>Performance Summary</h2>
        <p>
          Your average score across completed interviews.
        </p>

        <h2>{average.toFixed(1)} / 10</h2>

        <p>
          {average >= 8
            ? "Excellent performance! Keep practicing."
            : average >= 6
            ? "Good progress! Continue improving your answers."
            : average >= 4
            ? "Keep practicing to improve your interview confidence."
            : "Focus on learning the fundamentals and practicing regularly."}
        </p>
      </div>

    </div>
  );
}

export default Analytics;
