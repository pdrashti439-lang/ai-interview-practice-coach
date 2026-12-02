
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./InterviewSetup.css";

function InterviewSetup() {
  const navigate = useNavigate();

  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [totalQuestions, setTotalQuestions] = useState("5");

  const [resumeFile, setResumeFile] = useState(null);
  const [resumeId, setResumeId] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Select a PDF resume
  const handleResumeChange = (e) => {
    const file = e.target.files[0];

    setError("");
    setSuccess("");
    setResumeId(null);

    if (!file) {
      setResumeFile(null);
      return;
    }

    if (file.type !== "application/pdf") {
      setResumeFile(null);
      e.target.value = "";
      setError("Please select a PDF file only.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeFile(null);
      e.target.value = "";
      setError("Resume size must be less than 5 MB.");
      return;
    }

    setResumeFile(file);
  };

  // Upload resume to backend
  const handleResumeUpload = async () => {
    if (!resumeFile) {
      setError("Please select a PDF resume first.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", resumeFile);

      const response = await api.post("/resumes/upload", formData);

      const uploadedId =
        response.data.resume_id ??
        response.data.id ??
        response.data.resume?.id;

      if (!uploadedId) {
        setError(
          "Resume uploaded, but its ID was not returned by the server. Please check the upload response."
        );
        return;
      }

      setResumeId(uploadedId);
      setSuccess("Resume uploaded successfully!");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Resume upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  // Start interview
  const handleStart = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    if (resumeFile && !resumeId) {
      setError("Please upload your selected resume before starting.");
      setLoading(false);
      return;
    }

    try {
      const interviewData = {
        role,
        difficulty,
        total_questions: Number(totalQuestions),
      };

      // Include resume ID only if a resume was uploaded
      if (resumeId) {
        interviewData.resume_id = resumeId;
      }

      const response = await api.post("/sessions/", interviewData);

      const sessionId =
        response.data.id ?? response.data.session_id;

      if (sessionId) {
        navigate(`/interview/${sessionId}`);
      } else {
        setError(
          "Interview created, but its session ID was not returned."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Could not create interview. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="setup-page">
      <div className="setup-card">

        <button
          type="button"
          className="back-button"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>

        <div className="setup-heading">
          <div className="setup-icon">✦</div>

          <p className="setup-tag">AI POWERED INTERVIEW</p>

          <h1>Set Up Your Interview</h1>

          <p>
            Customize your interview and get ready to practice
            with your personal AI coach.
          </p>
        </div>

        <form onSubmit={handleStart}>

          <label>Target Job Role</label>

          <input
            type="text"
            placeholder="e.g. Python Developer"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          />

          <label>Interview Difficulty</label>

          <div className="difficulty-options">
            {["Easy", "Medium", "Hard"].map((level) => (
              <button
                type="button"
                key={level}
                className={
                  difficulty === level
                    ? "difficulty active"
                    : "difficulty"
                }
                onClick={() => setDifficulty(level)}
              >
                {level}
              </button>
            ))}
          </div>

          <label>Number of Questions</label>

          <select
            value={totalQuestions}
            onChange={(e) => setTotalQuestions(e.target.value)}
          >
            <option value="5">5 Questions</option>
            <option value="10">10 Questions</option>
            <option value="15">15 Questions</option>
          </select>

          {/* Resume Upload Section */}
          <div className="resume-upload-section">

            <label>Upload Resume (Optional)</label>

            <p>
              Upload your PDF resume to get personalized
              interview questions based on your skills and experience.
            </p>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleResumeChange}
            />

            {resumeFile && (
              <div className="selected-resume">
                <span>📄 {resumeFile.name}</span>
              </div>
            )}

            {resumeFile && (
              <button
                type="button"
                className="upload-resume-button"
                onClick={handleResumeUpload}
                disabled={uploading || Boolean(resumeId)}
              >
                {uploading
                  ? "Uploading Resume..."
                  : resumeId
                  ? "✓ Resume Uploaded"
                  : "Upload Resume"}
              </button>
            )}

            {success && (
              <p className="resume-success">{success}</p>
            )}

          </div>

          {error && (
            <p className="setup-error">{error}</p>
          )}

          <button
            type="submit"
            className="start-interview-button"
            disabled={loading || uploading}
          >
            {loading
              ? "Creating Interview..."
              : "Start AI Interview →"}
          </button>

        </form>

        <div className="setup-note">
          ✦ Your AI coach will generate questions based on your
          selected role and, if uploaded, your resume.
        </div>

      </div>
    </div>
  );
}

export default InterviewSetup;
