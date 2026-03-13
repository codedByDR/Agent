import sys
print(f"Python: {sys.version}")
errors = []
for name, imp in [
    ("langchain_openai", "from langchain_openai import ChatOpenAI"),
    ("langgraph", "from langgraph.graph import StateGraph, END"),
    ("httpx", "import httpx"),
    ("fastapi", "import fastapi"),
    ("sqlalchemy", "import sqlalchemy"),
    ("reportlab", "import reportlab"),
    ("pandas", "import pandas"),
    ("openpyxl", "import openpyxl"),
]:
    try:
        exec(imp)
        print(f"  {name}: OK")
    except Exception as e:
        print(f"  {name}: FAIL - {e}")
        errors.append(name)
if errors:
    print(f"FAILED: {errors}")
else:
    print("ALL_IMPORTS_OK")
