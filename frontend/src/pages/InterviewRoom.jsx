
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import api from "../api";
import "./InterviewRoom.css";

const QUESTION_TIME = 120;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

function parseStoredData(value, fallback = {}) {
  if (!value) return fallback;

  if (typeof value === "object") return value;

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  return fallback;
}

function getFeedbackData(feedback) {
  const data = parseStoredData(feedback, {});

  return {
    strengths: Array.isArray(data.strengths) ? data.strengths : [],
    weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses : [],
    sample_answer: data.sample_answer || "",
  };
}

// Reusable feedback display
function FeedbackDisplay({ feedback, title = "AI Feedback" }) {
  const data = getFeedbackData(feedback);

  return (
    <div className="feedback-box">
      <h4>{title}</h4>

      <strong>💪 Strengths</strong>
      {data.strengths.length > 0 ? (
        <ul>
          {data.strengths.map((item, index) => (
            <li key={index}>{String(item)}</li>
          ))}
        </ul>
      ) : (
        <p>No strengths available.</p>
      )}

      <strong>🎯 Areas to Improve</strong>
      {data.weaknesses.length > 0 ? (
        <ul>
          {data.weaknesses.map((item, index) => (
            <li key={index}>{String(item)}</li>
          ))}
        </ul>
      ) : (
        <p>No improvement points available.</p>
      )}

      <strong>✨ Sample Answer</strong>
      <p>{data.sample_answer || "No sample answer available."}</p>
    </div>
  );
}

// Generate PDF report
function downloadInterviewReport(result) {
  const doc = new jsPDF();

  const summary = parseStoredData(result.summary, {
    summary:
      typeof result.summary === "string"
        ? result.summary
        : "No AI summary available.",
  });

  const strengths = Array.isArray(summary.strengths)
    ? summary.strengths
    : [];

  const improvements = Array.isArray(summary.improvements)
    ? summary.improvements
    : [];

  const recommendations = Array.isArray(summary.recommendations)
    ? summary.recommendations
    : [];

  const questions = Array.isArray(result.questions)
    ? result.questions
    : [];

  const margin = 15;
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("AI Interview Practice Coach", margin, 20);

  doc.setFontSize(15);
  doc.text("Interview Performance Report", margin, 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  doc.text(`Role: ${result.role || "Not available"}`, margin, 43);
  doc.text(
    `Date: ${new Date().toLocaleDateString("en-IN")}`,
    margin,
    50
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(
    `Overall Score: ${result.overall_score ?? "N/A"}/10`,
    margin,
    65
  );

  let y = 80;

  doc.setFontSize(13);
  doc.text("AI Interview Summary", margin, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const summaryLines = doc.splitTextToSize(
    String(summary.summary || "No AI summary available."),
    pageWidth - margin * 2
  );

  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 5 + 12;

  const addSection = (heading, items) => {
    if (!items.length) return;

    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(heading, margin, y);
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    items.forEach((item) => {
      const lines = doc.splitTextToSize(
        `- ${String(item)}`,
        pageWidth - margin * 2 - 5
      );

      if (y + lines.length * 5 > 275) {
        doc.addPage();
        y = 20;
      }

      doc.text(lines, margin + 2, y);
      y += lines.length * 5 + 3;
    });

    y += 5;
  };

  addSection("Your Strengths", strengths);
  addSection("Areas to Improve", improvements);
  addSection("Recommendations", recommendations);

  // Question-wise performance
  doc.addPage("a4", "landscape");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("Question-wise Performance", margin, 20);

  const tableRows = questions.map((question, index) => {
    const mainFeedback = getFeedbackData(question.feedback);
    const followUpFeedback = getFeedbackData(
      question.follow_up_feedback
    );

    const feedbackText = [
      mainFeedback.strengths.length
        ? `Main strengths: ${mainFeedback.strengths.join(", ")}`
        : "",
      mainFeedback.weaknesses.length
        ? `Main improvements: ${mainFeedback.weaknesses.join(", ")}`
        : "",
      mainFeedback.sample_answer
        ? `Main sample answer: ${mainFeedback.sample_answer}`
        : "",
      followUpFeedback.strengths.length
        ? `Follow-up strengths: ${followUpFeedback.strengths.join(", ")}`
        : "",
      followUpFeedback.weaknesses.length
        ? `Follow-up improvements: ${followUpFeedback.weaknesses.join(", ")}`
        : "",
      followUpFeedback.sample_answer
        ? `Follow-up sample answer: ${followUpFeedback.sample_answer}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    return [
      `Q${index + 1}. ${question.question || ""}`,
      question.answer || "No answer",
      question.score !== null && question.score !== undefined
        ? `${question.score}/10`
        : "N/A",
      [
        question.follow_up_question || "No follow-up question",
        `Answer: ${question.follow_up_answer || "No follow-up answer"}`,
      ].join("\n"),
      question.follow_up_score !== null &&
      question.follow_up_score !== undefined
        ? `${question.follow_up_score}/10`
        : "N/A",
      feedbackText || "No feedback available",
    ];
  });

  autoTable(doc, {
    startY: 30,
    head: [[
      "Main Question",
      "Main Answer",
      "Score",
      "Follow-up Question & Answer",
      "Follow-up Score",
      "AI Feedback",
    ]],
    body: tableRows,
    theme: "grid",
    styles: {
      fontSize: 7,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [117, 84, 200],
    },
    columnStyles: {
      0: { cellWidth: 48 },
      1: { cellWidth: 48 },
      2: { cellWidth: 17 },
      3: { cellWidth: 65 },
      4: { cellWidth: 20 },
      5: { cellWidth: 65 },
    },
    margin: {
      left: margin,
      right: margin,
      bottom: 18,
    },
  });

  // Page numbers
  const pageCount = doc.internal.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    const pageHeight = doc.internal.pageSize.getHeight();
    const currentPageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");

    doc.text(
      `Page ${i} of ${pageCount}`,
      currentPageWidth - margin,
      pageHeight - 8,
      { align: "right" }
    );
  }

  doc.save(`Interview_Report_${Date.now()}.pdf`);
}

function InterviewRoom() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answer, setAnswer] = useState("");
  const [followUpAnswer, setFollowUpAnswer] = useState("");

  const [evaluation, setEvaluation] = useState(null);
  const [followUpEvaluation, setFollowUpEvaluation] = useState(null);
  const [followUpQuestion, setFollowUpQuestion] = useState("");

  const [result, setResult] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIME);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Load interview
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const response = await api.get(`/sessions/${sessionId}`);
        const data = response.data;

        if (!data.questions || data.questions.length === 0) {
          setError("No questions found for this interview.");
          return;
        }

        data.questions.sort((a, b) => a.order_no - b.order_no);
        setSession(data);

        if (data.status === "completed") {
          setResult({
            role: data.role,
            overall_score: data.overall_score,
            summary: data.summary,
            questions: data.questions,
          });
          return;
        }

        const firstPending = data.questions.findIndex((question) => {
          const mainAnswered =
            question.answer !== null &&
            question.answer !== undefined &&
            question.score !== null &&
            question.score !== undefined;

          const followUpAnswered =
            question.follow_up_answer !== null &&
            question.follow_up_answer !== undefined &&
            question.follow_up_score !== null &&
            question.follow_up_score !== undefined;

          return !mainAnswered || !followUpAnswered;
        });

        const selectedIndex =
          firstPending === -1 ? data.questions.length - 1 : firstPending;

        setCurrentIndex(selectedIndex);

        const selectedQuestion = data.questions[selectedIndex];

        if (
          selectedQuestion.answer &&
          selectedQuestion.follow_up_question &&
          !selectedQuestion.follow_up_answer
        ) {
          const savedEvaluation = getFeedbackData(
            selectedQuestion.feedback
          );

          setEvaluation({
            score: selectedQuestion.score,
            strengths: savedEvaluation.strengths,
            weaknesses: savedEvaluation.weaknesses,
            sample_answer: savedEvaluation.sample_answer,
          });

          setFollowUpQuestion(selectedQuestion.follow_up_question);
          setAnswer(selectedQuestion.answer);
        }
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load interview."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  const currentQuestion = session?.questions?.[currentIndex];

  // Timer
  useEffect(() => {
    if (!session || !currentQuestion || evaluation || result || loading) {
      return;
    }

    setSecondsLeft(QUESTION_TIME);

    const timer = setInterval(() => {
      setSecondsLeft((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.id, currentIndex, evaluation, result, loading]);

  // Submit main answer
  const handleSubmit = async () => {
    if (!answer.trim()) {
      setError("Please write your answer before submitting.");
      return;
    }

    if (!currentQuestion) return;

    setError("");
    setSubmitting(true);

    try {
      const response = await api.post(
        `/sessions/${sessionId}/questions/${currentQuestion.id}/answer`,
        { answer: answer.trim() }
      );

      const data = response.data;

      setEvaluation(data);
      setFollowUpQuestion(data.follow_up_question || "");

      setSession((previous) => ({
        ...previous,
        questions: previous.questions.map((question) =>
          question.id === currentQuestion.id
            ? {
                ...question,
                answer: answer.trim(),
                score: data.score,
                feedback: JSON.stringify({
                  strengths: data.strengths || [],
                  weaknesses: data.weaknesses || [],
                  sample_answer: data.sample_answer || "",
                }),
                follow_up_question: data.follow_up_question || null,
                follow_up_answer: null,
                follow_up_score: null,
                follow_up_feedback: null,
              }
            : question
        ),
      }));

      if (!data.follow_up_question) {
        setError(
          "The AI did not generate a follow-up question. Please check the backend."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to evaluate your answer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Submit follow-up answer
  const handleSubmitFollowUp = async () => {
    if (!followUpAnswer.trim()) {
      setError("Please write your follow-up answer.");
      return;
    }

    if (!currentQuestion) return;

    setError("");
    setSubmitting(true);

    try {
      const response = await api.post(
        `/sessions/${sessionId}/questions/${currentQuestion.id}/follow-up`,
        { answer: followUpAnswer.trim() }
      );

      const data = response.data;
      setFollowUpEvaluation(data);

      setSession((previous) => ({
        ...previous,
        questions: previous.questions.map((question) =>
          question.id === currentQuestion.id
            ? {
                ...question,
                follow_up_answer: followUpAnswer.trim(),
                follow_up_score: data.score,
                follow_up_feedback: JSON.stringify({
                  strengths: data.strengths || [],
                  weaknesses: data.weaknesses || [],
                  sample_answer: data.sample_answer || "",
                }),
              }
            : question
        ),
      }));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to evaluate your follow-up answer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Move to next question
  const handleNext = () => {
    if (currentIndex < session.questions.length - 1) {
      setCurrentIndex((previous) => previous + 1);

      setAnswer("");
      setFollowUpAnswer("");
      setEvaluation(null);
      setFollowUpEvaluation(null);
      setFollowUpQuestion("");
      setError("");
    }
  };

  // Complete interview
  const handleComplete = async () => {
    setError("");
    setSubmitting(true);

    try {
      const response = await api.post(
        `/sessions/${sessionId}/complete`
      );

      setResult(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to complete interview."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="interview-loading">Loading interview...</div>;
  }

  if (error && !session) {
    return (
      <div className="interview-loading">
        <p>{error}</p>
        <button onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  // Final result screen
  if (result) {
    const summary = parseStoredData(result.summary, {
      summary:
        typeof result.summary === "string"
          ? result.summary
          : "Interview completed successfully.",
    });

    const summaryText =
      summary.summary || "Interview completed successfully.";

    const strengths = Array.isArray(summary.strengths)
      ? summary.strengths
      : [];

    const improvements = Array.isArray(summary.improvements)
      ? summary.improvements
      : [];

    const recommendations = Array.isArray(summary.recommendations)
      ? summary.recommendations
      : [];

    return (
      <div className="interview-page">
        <div className="result-card">
          <div className="result-icon">🎉</div>
          <h1>Interview Completed!</h1>
          <p className="result-role">{result.role}</p>

          <div className="final-score">
            <span>Overall Score</span>
            <strong>{result.overall_score}/10</strong>
          </div>

          <h3>AI Interview Summary</h3>
          <p className="summary-text">{summaryText}</p>

          {strengths.length > 0 && (
            <div className="feedback-box">
              <h3>💪 Your Strengths</h3>
              <ul>
                {strengths.map((item, index) => (
                  <li key={index}>{String(item)}</li>
                ))}
              </ul>
            </div>
          )}

          {improvements.length > 0 && (
            <div className="feedback-box">
              <h3>🎯 Areas to Improve</h3>
              <ul>
                {improvements.map((item, index) => (
                  <li key={index}>{String(item)}</li>
                ))}
              </ul>
            </div>
          )}

          {recommendations.length > 0 && (
            <div className="feedback-box">
              <h3>✨ Recommendations</h3>
              <ul>
                {recommendations.map((item, index) => (
                  <li key={index}>{String(item)}</li>
                ))}
              </ul>
            </div>
          )}

          {result.questions?.length > 0 && (
            <div className="question-results">
              <h2>Question-wise Performance</h2>

              {result.questions.map((question, index) => (
                <div
                  className="question-result-card"
                  key={question.id || index}
                >
                  <h3>
                    Question {index + 1}: {question.question}
                  </h3>

                  <div className="question-result-score">
                    Main Answer Score: {question.score ?? "—"}/10
                  </div>

                  <h4>Your Answer</h4>
                  <p>{question.answer || "No answer available."}</p>

                  <FeedbackDisplay feedback={question.feedback} />

                  {question.follow_up_question && (
                    <>
                      <h4>AI Follow-up Question</h4>
                      <p>{question.follow_up_question}</p>

                      <h4>Your Follow-up Answer</h4>
                      <p>
                        {question.follow_up_answer ||
                          "No follow-up answer available."}
                      </p>

                      <div className="question-result-score">
                        Follow-up Score: {question.follow_up_score ?? "—"}/10
                      </div>

                      <FeedbackDisplay
                        feedback={question.follow_up_feedback}
                        title="AI Follow-up Feedback"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            className="primary-btn"
            onClick={() => downloadInterviewReport(result)}
          >
            Download PDF Report ↓
          </button>

          <button
            className="primary-btn"
            style={{ marginTop: "12px" }}
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="interview-loading">
        No question available.
      </div>
    );
  }

  const isLastQuestion =
    currentIndex === session.questions.length - 1;

  return (
    <div className="interview-page">
      <div className="interview-top">
        <button
          className="back-btn"
          onClick={() => navigate("/dashboard")}
        >
          ← Dashboard
        </button>

        <span className="interview-role">{session.role}</span>
        <span className="difficulty">{session.difficulty}</span>
      </div>

      <div className="interview-card">
        <div className="question-progress">
          <span>
            Question {currentIndex + 1} of {session.questions.length}
          </span>

          <span>
            {Math.round(
              ((currentIndex + 1) / session.questions.length) * 100
            )}%
          </span>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${
                ((currentIndex + 1) / session.questions.length) * 100
              }%`,
            }}
          />
        </div>

        {/* Interview Timer */}
        {!evaluation && (
          <div
            className={`interview-timer ${
              secondsLeft <= 30 ? "timer-warning" : ""
            }`}
          >
            <span>⏱ Time Remaining</span>
            <strong>{formatTime(secondsLeft)}</strong>

            {secondsLeft === 0 && (
              <small>
                Time is up! Submit your current answer when ready.
              </small>
            )}

            {secondsLeft > 0 && secondsLeft <= 30 && (
              <small>
                Hurry! Only 30 seconds or less remaining.
              </small>
            )}
          </div>
        )}

        <p className="question-label">YOUR INTERVIEW QUESTION</p>

        <h2 className="question-text">{currentQuestion.question}</h2>

        {currentQuestion.topic && (
          <span className="topic-tag">{currentQuestion.topic}</span>
        )}

        {/* Main answer section */}
        {!evaluation ? (
          <>
            <label className="answer-label" htmlFor="answer">
              Your Answer
            </label>

            <textarea
              id="answer"
              className="answer-input"
              placeholder="Type your interview answer here..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={7}
            />

            {error && <p className="error-message">{error}</p>}

            <button
              className="primary-btn submit-btn"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Evaluating..." : "Submit Answer"}
            </button>
          </>
        ) : (
          <div className="evaluation-section">
            <div className="score-box">
              <span>Your Main Answer Score</span>
              <strong>{evaluation.score}/10</strong>
            </div>

            <div className="feedback-box">
              <h3>💪 Strengths</h3>

              {evaluation.strengths?.length ? (
                <ul>
                  {evaluation.strengths.map((item, index) => (
                    <li key={index}>{String(item)}</li>
                  ))}
                </ul>
              ) : (
                <p>No strengths provided.</p>
              )}
            </div>

            <div className="feedback-box">
              <h3>🎯 Areas to Improve</h3>

              {evaluation.weaknesses?.length ? (
                <ul>
                  {evaluation.weaknesses.map((item, index) => (
                    <li key={index}>{String(item)}</li>
                  ))}
                </ul>
              ) : (
                <p>No improvement points provided.</p>
              )}
            </div>

            <div className="feedback-box sample-answer">
              <h3>✨ Sample Answer</h3>
              <p>
                {evaluation.sample_answer || "No sample answer provided."}
              </p>
            </div>

            {/* Follow-up question section */}
            {followUpQuestion && (
              <div className="feedback-box">
                <h3>🤖 AI Follow-up Question</h3>
                <p>{followUpQuestion}</p>

                {!followUpEvaluation ? (
                  <>
                    <label
                      className="answer-label"
                      htmlFor="followUpAnswer"
                    >
                      Your Follow-up Answer
                    </label>

                    <textarea
                      id="followUpAnswer"
                      className="answer-input"
                      placeholder="Answer the follow-up question here..."
                      value={followUpAnswer}
                      onChange={(e) =>
                        setFollowUpAnswer(e.target.value)
                      }
                      rows={6}
                    />

                    <button
                      className="primary-btn"
                      onClick={handleSubmitFollowUp}
                      disabled={submitting}
                    >
                      {submitting
                        ? "Evaluating..."
                        : "Submit Follow-up Answer"}
                    </button>
                  </>
                ) : (
                  <div className="evaluation-section">
                    <div className="score-box">
                      <span>Follow-up Answer Score</span>
                      <strong>{followUpEvaluation.score}/10</strong>
                    </div>

                    <div className="feedback-box">
                      <h3>💪 Follow-up Strengths</h3>
                      {followUpEvaluation.strengths?.length ? (
                        <ul>
                          {followUpEvaluation.strengths.map(
                            (item, index) => (
                              <li key={index}>{String(item)}</li>
                            )
                          )}
                        </ul>
                      ) : (
                        <p>No strengths provided.</p>
                      )}
                    </div>

                    <div className="feedback-box">
                      <h3>🎯 Areas to Improve</h3>
                      {followUpEvaluation.weaknesses?.length ? (
                        <ul>
                          {followUpEvaluation.weaknesses.map(
                            (item, index) => (
                              <li key={index}>{String(item)}</li>
                            )
                          )}
                        </ul>
                      ) : (
                        <p>No improvement points provided.</p>
                      )}
                    </div>

                    <div className="feedback-box sample-answer">
                      <h3>✨ Follow-up Sample Answer</h3>
                      <p>
                        {followUpEvaluation.sample_answer ||
                          "No sample answer provided."}
                      </p>
                    </div>

                    {isLastQuestion ? (
                      <button
                        className="primary-btn"
                        onClick={handleComplete}
                        disabled={submitting}
                      >
                        {submitting
                          ? "Completing..."
                          : "Complete Interview"}
                      </button>
                    ) : (
                      <button
                        className="primary-btn"
                        onClick={handleNext}
                      >
                        Next Question →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {!followUpQuestion && (
              <p className="error-message">
                No follow-up question was generated. Please check the backend.
              </p>
            )}
          </div>
        )}

        {error && <p className="error-message">{error}</p>}
      </div>
    </div>
  );
}

export default InterviewRoom;
