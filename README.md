
# AI Interview Practice Coach

## Project Overview

AI Interview Practice Coach is an AI-powered web application designed to help students and job seekers prepare for technical interviews.

The application generates interview questions based on the selected job role, evaluates user answers, provides feedback, and tracks interview performance.

Users can also upload their resumes to receive personalized interview questions.

## Main Features

### 1. User Authentication
- User registration and login.
- JWT-based authentication.
- Protected dashboard and interview pages.

### 2. AI Interview Practice
- Select a target job role.
- Choose interview difficulty: Easy, Medium, or Hard.
- Select the number of questions.
- Generate interview questions using AI.
- Answer questions one at a time.

### 3. AI Answer Evaluation
- Evaluate submitted answers.
- Generate scores out of 10.
- Identify strengths and weaknesses.
- Provide sample answers for improvement.

### 4. AI Follow-up Questions
- Generate follow-up questions based on user answers.
- Evaluate follow-up responses.
- Include follow-up performance in interview results.

### 5. Resume-Based Interview
- Upload a PDF resume.
- Extract resume text.
- Generate personalized interview questions based on resume content.

### 6. Dashboard
- View total completed interviews.
- View average and highest scores.
- View interviews in progress.
- Access recent interview sessions.

### 7. Interview History
- View previous interview sessions.
- Access completed interview results.
- Continue interviews that are still in progress.

### 8. Performance Analytics
- Display interview score statistics.
- Compare interview performance.
- View performance by topic.
- Track improvement over time.

### 9. PDF Report
- Generate downloadable interview performance reports.
- Include interview questions and answers.
- Display scores, feedback, and overall performance summary.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- HTML
- CSS
- Axios
- React Router
- Recharts
- jsPDF

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- SQLite
- JWT Authentication

### AI and Machine Learning
- Ollama
- Large Language Models (LLM)

### Other Libraries
- pypdf
- NumPy
- Pandas
- Matplotlib
- Scikit-learn
- Joblib

## System Requirements

- Python 3.10 or later
- Node.js and npm
- Ollama
- Visual Studio Code
- Web browser

## Project Folder Structure

```text
AI Interview Practice Coach/
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   ├── services/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── auth.py
│   │   ├── ai_service.py
│   │   └── pdf_utils.py
│   │
│   ├── uploads/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   └── index.css
│   │
│   ├── package.json
│   └── package-lock.json
│
├── README.md
└── .gitignore
```

## Installation and Setup

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd "AI Interview Practice Coach"
```

### Step 2: Backend Setup

Open a terminal and navigate to the backend folder.

```bash
cd backend
```

Create a Python virtual environment.

```bash
python3 -m venv venv
```

Activate the virtual environment on Linux:

```bash
source venv/bin/activate
```

Install the required Python packages.

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder and configure the required environment variables, including a secure JWT secret and the Ollama model configuration.

Do not upload the `.env` file to GitHub.

### Step 3: Start the Backend Server

Run:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### Step 4: Ollama Setup

Install Ollama and download the model configured in the backend.

Example:

```bash
ollama pull llama3.2
```

Make sure Ollama is running before starting an AI interview.

### Step 5: Frontend Setup

Open another terminal and navigate to the frontend folder.

```bash
cd frontend
```

Install frontend dependencies.

```bash
npm install
```

Start the frontend server.

```bash
npm run dev
```

Open the URL displayed in the terminal, usually:

http://localhost:5173

## How to Use the Application

1. Register a new account.
2. Log in using your credentials.
3. Open the dashboard.
4. Select Start New Interview.
5. Enter the job role.
6. Select interview difficulty and number of questions.
7. Optionally upload a PDF resume.
8. Start the AI interview.
9. Answer the generated questions and follow-up questions.
10. View your final interview score and AI feedback.
11. Open Interview History to review previous sessions.
12. Open Analytics to track performance.
13. Download the interview performance PDF report.

## Database

The application uses SQLite for storing:

- User information.
- Resume information.
- Interview sessions.
- Interview questions.
- User answers.
- AI evaluation scores.
- Interview summaries.

SQLAlchemy is used for database operations.

## Security

- JWT-based authentication.
- Protected frontend routes.
- Authenticated backend APIs.
- User ownership checks for interview and resume data.
- PDF upload validation.
- Environment variables for sensitive configuration.

## Future Enhancements

- Voice-based interview answers.
- Interview timer.
- Retry questions with low scores.
- Additional interview analytics.

## Conclusion

AI Interview Practice Coach provides an interactive platform for interview preparation using artificial intelligence. It helps users practise technical interviews, understand their strengths and weaknesses, and improve their interview performance through personalized questions and AI-generated feedback.

## Author

**Name:** Drashti Patel


