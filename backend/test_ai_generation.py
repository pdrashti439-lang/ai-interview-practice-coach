from app.ai_service import generate_interview_questions


questions = generate_interview_questions(
    role="Python Developer",
    difficulty="easy",
    total_questions=5
)

print("\nAI GENERATED QUESTIONS\n")

for i, question in enumerate(questions, start=1):
    print(f"{i}. {question['question']}")
    print(f"   Topic: {question['topic']}")
    print()