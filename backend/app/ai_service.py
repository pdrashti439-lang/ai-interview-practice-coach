
import os
import json
import re
import requests

from dotenv import load_dotenv

load_dotenv()

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")


# =====================================================
# COMMON OLLAMA JSON REQUEST
# =====================================================

def _generate_json(prompt, num_predict=500):

    for attempt in range(2):

        try:
            response = requests.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "format": "json",
                    "stream": False,
                    "keep_alive": "10m",
                    "options": {
                        "temperature": 0.1,
                        "num_predict": num_predict,
                        "num_ctx": 4096
                    }
                },
                timeout=(10, 180)
            )

            response.raise_for_status()

            result = response.json()
            ai_text = result.get("response", "")

            if not ai_text:
                raise ValueError("Ollama returned an empty response")

            try:
                data = json.loads(ai_text)

                if not isinstance(data, dict):
                    raise ValueError("AI response must be a JSON object")

                return data

            except (json.JSONDecodeError, ValueError):
                if attempt == 1:
                    raise ValueError("AI returned invalid JSON")

        except requests.RequestException as error:
            raise RuntimeError(
                f"Ollama connection error: {error}"
            )

    raise RuntimeError("AI could not generate a valid response")


# =====================================================
# HELPER: NORMALIZE ANSWER
# =====================================================

def _is_non_answer(answer):

    normalized = re.sub(
        r"[^a-z0-9\s']",
        "",
        answer.lower()
    )

    normalized = " ".join(normalized.split())

    non_answers = {
        "no",
        "no idea",
        "idk",
        "i dont know",
        "i don't know",
        "dont know",
        "don't know",
        "not sure",
        "i am not sure",
        "im not sure",
        "i have no idea",
        "nothing",
        "dont understand",
        "don't understand",
        "i cannot answer",
        "i can't answer"
    }

    return normalized in non_answers or not normalized


# =====================================================
# HELPER: VALIDATE EVALUATION
# =====================================================

def _validate_evaluation(evaluation):

    try:
        score = float(evaluation["score"])
    except (KeyError, TypeError, ValueError):
        raise RuntimeError("AI returned an invalid evaluation score")

    if not 0 <= score <= 10:
        raise RuntimeError("AI score must be between 0 and 10")

    strengths = evaluation.get("strengths", [])
    weaknesses = evaluation.get("weaknesses", [])
    sample_answer = evaluation.get("sample_answer", "")

    if not isinstance(strengths, list):
        strengths = []

    if not isinstance(weaknesses, list):
        weaknesses = []

    if not isinstance(sample_answer, str):
        sample_answer = ""

    return {
        "score": round(score, 1),
        "strengths": [str(item) for item in strengths],
        "weaknesses": [str(item) for item in weaknesses],
        "sample_answer": sample_answer.strip()
    }


# =====================================================
# 1. GENERATE INTERVIEW QUESTIONS
# =====================================================

def generate_interview_questions(
    role,
    difficulty,
    total_questions,
    resume_text=None
):

    resume_section = ""

    if resume_text:
        resume_section = f"""
Candidate resume:
{resume_text[:8000]}

Use only skills, projects and technologies actually
mentioned in the resume. Include some resume-based questions.
"""

    prompt = f"""
You are a professional technical interviewer.

Role: {role}
Difficulty: {difficulty}
Required number of questions: {total_questions}

{resume_section}

Generate exactly {total_questions} unique interview questions.

Requirements:
- Match the selected role and difficulty.
- Include technical and conceptual questions.
- Give each question a short topic.
- Do not provide answers.
- Do not invent candidate experience.

Return JSON:
{{
  "questions": [
    {{
      "question": "Question text",
      "topic": "Topic"
    }}
  ]
}}
"""

    data = _generate_json(
        prompt,
        num_predict=min(1800, max(500, total_questions * 90))
    )

    questions = data.get("questions", [])

    if not isinstance(questions, list):
        raise RuntimeError("AI returned an invalid questions list")

    if len(questions) != total_questions:
        raise RuntimeError(
            f"AI generated {len(questions)} questions instead of "
            f"{total_questions}. Please try again."
        )

    for question in questions:

        if not isinstance(question, dict) or not question.get("question"):
            raise RuntimeError("AI generated an incomplete question")

        question["topic"] = question.get("topic") or "General"

    return questions


# =====================================================
# 2. EVALUATE INTERVIEW ANSWER
# =====================================================

def evaluate_interview_answer(question, answer, role):

    clean_answer = answer.strip()

    prompt = f"""
You are a strict, fair and professional technical interview evaluator.

Job role: {role}

Interview question:
{question}

Candidate answer:
{clean_answer[:5000]}

Evaluate ONLY the candidate's actual answer.

STRICT SCORING RUBRIC:

0/10:
- Empty answer.
- "I don't know", "no idea", "idk", "no", or similar non-answer.
- Completely irrelevant answer.

1-2/10:
- Very little relevant knowledge.
- Major technical misunderstandings.
- Only a few related words without an explanation.

3-4/10:
- Partially correct answer.
- Some basic understanding, but important information is missing.

5-6/10:
- Mostly correct basic explanation.
- Some important details or examples are missing.

7-8/10:
- Correct and clear explanation.
- Good technical understanding.
- Relevant example or practical detail.

9-10/10:
- Accurate, complete and well-explained answer.
- Strong technical reasoning and relevant examples.

IMPORTANT RULES:
- Never give 7/10 or more for a vague or incomplete answer.
- Never assume that the candidate knows something they did not explain.
- Do not award marks merely because the answer contains technical words.
- A very short answer should receive marks only for the correct information it actually contains.
- Do not give marks for an answer that does not address the question.
- Do not invent strengths.
- If the answer is incorrect, explain the mistake in weaknesses.
- Provide a correct sample answer suitable for the selected job role.
- Strengths and weaknesses must be lists of short, useful points.
- Return a score as a number between 0 and 10.

Return ONLY this JSON:
{{
  "score": 0,
  "strengths": [],
  "weaknesses": ["The answer does not explain the concept."],
  "sample_answer": "A correct sample answer."
}}
"""

    evaluation = _generate_json(prompt, num_predict=650)

    result = _validate_evaluation(evaluation)

    # Deterministic protection against obvious non-answers.
    # The AI may still provide a useful sample answer,
    # but it cannot award marks for an empty/non-answer.
    if _is_non_answer(clean_answer):

        result["score"] = 0.0
        result["strengths"] = []
        result["weaknesses"] = [
            "The answer does not provide an explanation or address the question."
        ]

    if not result["sample_answer"]:
        raise RuntimeError("AI did not generate a sample answer")

    return result


# =====================================================
# 3. GENERATE FINAL INTERVIEW SUMMARY
# =====================================================

def generate_interview_summary(role, scores, questions_data):

    average_score = (
        round(sum(scores) / len(scores), 2)
        if scores else 0
    )

    prompt = f"""
You are a professional interview coach.

Job role: {role}
Calculated overall score: {average_score}/10

Interview performance:
{json.dumps(questions_data, ensure_ascii=False)}

Create a concise and honest performance report.

Requirements:
- The calculated score is authoritative. Do not change it.
- Base strengths and improvements on the actual answers.
- Do not claim the candidate demonstrated a skill without evidence.
- If answers are missing or incorrect, clearly mention this.
- Give practical recommendations for improvement.
- Use simple and encouraging language.
- Do not give generic praise.

Return ONLY this JSON:
{{
  "summary": "Honest performance summary",
  "strengths": ["A strength supported by an actual answer"],
  "improvements": ["An area that needs improvement"],
  "recommendations": ["A practical next step"]
}}
"""

    data = _generate_json(prompt, num_predict=650)

    if (
        not isinstance(data.get("summary"), str)
        or not data["summary"].strip()
    ):
        raise RuntimeError("AI did not generate a valid summary")

    for key in ("strengths", "improvements", "recommendations"):

        if not isinstance(data.get(key), list):
            data[key] = []

    return data


# =====================================================
# 4. GENERATE AI FOLLOW-UP QUESTION
# =====================================================

def generate_follow_up_question(
    question,
    answer,
    role,
    difficulty
):

    prompt = f"""
You are a professional technical interviewer.

Candidate job role: {role}
Interview difficulty: {difficulty}

Original interview question:
{question}

Candidate's answer:
{answer[:4000]}

Generate exactly ONE relevant follow-up question.

Requirements:
- The question must relate to the original question.
- If the candidate gave a correct answer, ask for deeper reasoning,
  a practical example or an application.
- If the candidate gave an incomplete or incorrect answer,
  ask a helpful clarification question.
- Do not ask why the candidate does not know something.
- Do not criticize or embarrass the candidate.
- Do not repeat the original question.
- Keep the question short and clear.

Return ONLY this JSON:
{{
  "follow_up_question": "Your follow-up question"
}}
"""

    data = _generate_json(prompt, num_predict=250)

    follow_up = data.get("follow_up_question")

    if not isinstance(follow_up, str) or not follow_up.strip():
        raise RuntimeError("AI did not generate a valid follow-up question")

    return follow_up.strip()
