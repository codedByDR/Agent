import os, sys, httpx
from dotenv import load_dotenv
load_dotenv()
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage

api_key = os.getenv("LLM_API_KEY", "")
base_url = os.getenv("LLM_BASE_URL", "https://genailab.tcs.in")
model = os.getenv("LLM_MODEL", "azure_ai/genailab-maas-DeepSeek-R1")

print(f"Base URL: {base_url}")
print(f"Model: {model}")
print(f"API Key: {api_key[:8]}...{api_key[-4:]}" if len(api_key) > 12 else f"API Key: {api_key}")

client = httpx.Client(verify=False)
llm = ChatOpenAI(model=model, api_key=api_key, base_url=base_url, temperature=0.3, http_client=client)

print("Sending test message...")
try:
    response = llm.invoke([HumanMessage(content="Reply with exactly: NILA_OK")])
    print(f"Response: {response.content[:200]}")
    print("LLM_CONNECTION_OK")
except Exception as e:
    print(f"ERROR: {e}")
    sys.exit(1)
