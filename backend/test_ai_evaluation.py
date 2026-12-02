from app.ai_service import evaluate_interview_answer


question = "What is Python?"

answer = """
Python is a programming language.
It is easy to learn and is used in web development,
AI, automation and data science.
"""

evaluation = evaluate_interview_answer(
    question=question,
    answer=answer,
    role="Python Developer"
)


print("\nAI ANSWER EVALUATION\n")

print("Score:", evaluation["score"], "/ 10")

print("\nStrengths:")

for item in evaluation["strengths"]:
    print("-", item)

print("\nWeaknesses:")

for item in evaluation["weaknesses"]:
    print("-", item)

print("\nSample Answer:")
print(evaluation["sample_answer"])