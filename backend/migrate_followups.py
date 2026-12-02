
from sqlalchemy import inspect, text
from app.database import engine

columns = {
    "follow_up_question": "TEXT",
    "follow_up_answer": "TEXT",
    "follow_up_score": "FLOAT",
    "follow_up_feedback": "TEXT",
    "follow_up_answered_at": "DATETIME"
}

inspector = inspect(engine)

if "session_questions" not in inspector.get_table_names():
    raise RuntimeError("session_questions table was not found")

existing_columns = {
    column["name"]
    for column in inspector.get_columns("session_questions")
}

with engine.begin() as connection:
    for column_name, column_type in columns.items():

        if column_name not in existing_columns:
            connection.execute(
                text(
                    f"ALTER TABLE session_questions "
                    f"ADD COLUMN {column_name} {column_type}"
                )
            )
            print(f"Added: {column_name}")
        else:
            print(f"Already exists: {column_name}")

print("\nDatabase migration completed successfully!")
