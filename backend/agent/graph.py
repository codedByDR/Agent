"""
LangGraph-powered agentic workflow:
  IntentNode → PolicyNode → ExecutionNode → OutputNode
"""
from typing import TypedDict, Optional, List
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage
import json
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://genailab.tcs.in")
LLM_MODEL = os.getenv("LLM_MODEL", "azure_ai/genailab-maas-DeepSeek-R1")

_http_client = httpx.Client(verify=False)

llm = ChatOpenAI(
    model=LLM_MODEL,
    api_key=LLM_API_KEY,
    base_url=LLM_BASE_URL,
    temperature=0.3,
    http_client=_http_client,
)

SUPPORTED_TYPES = [
    "System Access Request",
    "Equipment Request",
    "Facility Request",
    "General Service Request",
]

PRIORITY_LEVELS = ["Low", "Medium", "High"]

STATUS_VALUES = ["Submitted", "Under Review", "Approved", "Rejected", "Fulfilled", "Closed"]


class AgentState(TypedDict):
    user_text: str
    language: str
    intent: Optional[str]
    policy_ok: bool
    policy_reason: Optional[str]
    action: Optional[str]
    route: Optional[str]
    prefill: Optional[dict]
    message: str
    data: Optional[dict]


def intent_node(state: AgentState) -> AgentState:
    """Classify user intent: create | track | approve | navigate | unknown"""
    system = """You are Nila, a professional AI assistant for a workplace request management system.
Analyse the user message and respond with a JSON object:
{
  "intent": "create|track|approve|navigate|unknown",
  "request_type": "System Access Request|Equipment Request|Facility Request|General Service Request|null",
  "priority": "Low|Medium|High|null",
  "description": "short extracted description or null",
  "target": "my_requests|pending|dashboard|null",
  "language": "en|ta"
}
Only respond with the JSON, no explanation."""

    try:
        response = llm.invoke([
            SystemMessage(content=system),
            HumanMessage(content=state["user_text"])
        ])
        parsed = json.loads(response.content.strip())
        state["intent"] = parsed.get("intent", "unknown")
        state["language"] = parsed.get("language", state.get("language", "en"))
        state["data"] = parsed
    except Exception:
        state["intent"] = "unknown"
        state["data"] = {}
    return state


def policy_node(state: AgentState) -> AgentState:
    """Check that inferred request type/priority are within supported values."""
    data = state.get("data") or {}
    request_type = data.get("request_type")
    priority = data.get("priority")

    if state["intent"] == "create":
        if request_type and request_type not in SUPPORTED_TYPES:
            state["policy_ok"] = False
            state["policy_reason"] = f"Request type '{request_type}' is not supported."
            return state
        if priority and priority not in PRIORITY_LEVELS:
            state["policy_ok"] = False
            state["policy_reason"] = f"Priority '{priority}' is not valid."
            return state

    state["policy_ok"] = True
    state["policy_reason"] = None
    return state


def execution_node(state: AgentState) -> AgentState:
    """Map intent to UI actions, routes, and prefill data."""
    if not state["policy_ok"]:
        state["action"] = "error"
        state["message"] = state["policy_reason"] or "Policy check failed."
        return state

    data = state.get("data") or {}
    intent = state["intent"]
    lang = state.get("language", "en")

    type_id_map = {
        "System Access Request": 1,
        "Equipment Request": 2,
        "Facility Request": 3,
        "General Service Request": 4,
    }

    if intent == "create":
        prefill = {}
        if data.get("request_type"):
            prefill["request_type_id"] = type_id_map.get(data["request_type"], None)
            prefill["request_type_name"] = data["request_type"]
        if data.get("priority"):
            prefill["priority"] = data["priority"]
        if data.get("description"):
            prefill["short_description"] = data["description"]

        state["action"] = "open_form"
        state["route"] = "/requests/new"
        state["prefill"] = prefill
        state["message"] = (
            f"திறக்கிறேன்! கோரிக்கை படிவம் தயாராக உள்ளது."
            if lang == "ta"
            else f"Opening the request form for you!"
        )

    elif intent == "track":
        state["action"] = "navigate"
        state["route"] = "/requests"
        state["message"] = (
            "உங்கள் கோரிக்கைகளை காட்டுகிறேன்."
            if lang == "ta"
            else "Showing your requests."
        )

    elif intent == "approve":
        state["action"] = "navigate"
        state["route"] = "/dashboard"
        state["message"] = (
            "அனுமதி நிலுவை பட்டியலை காட்டுகிறேன்."
            if lang == "ta"
            else "Navigating to the approver dashboard."
        )

    elif intent == "navigate":
        target = data.get("target", "dashboard")
        route_map = {
            "my_requests": "/requests",
            "pending": "/dashboard",
            "dashboard": "/dashboard",
        }
        state["action"] = "navigate"
        state["route"] = route_map.get(target, "/dashboard")
        state["message"] = (
            "செல்கிறேன்…"
            if lang == "ta"
            else "Navigating…"
        )

    else:
        state["action"] = "respond"
        state["message"] = (
            "மன்னிக்கவும், என்னால் புரிந்துகொள்ள முடியவில்லை. மீண்டும் சொல்லுங்கள்."
            if lang == "ta"
            else "I'm sorry, I didn't quite understand that. Could you rephrase?"
        )

    return state


def output_node(state: AgentState) -> AgentState:
    """Final packaging – nothing extra to do here."""
    return state


def _route_after_policy(state: AgentState) -> str:
    return "execution" if state["policy_ok"] else "execution"


# Build the graph
workflow = StateGraph(AgentState)
workflow.add_node("classify", intent_node)
workflow.add_node("policy", policy_node)
workflow.add_node("execution", execution_node)
workflow.add_node("output", output_node)

workflow.set_entry_point("classify")
workflow.add_edge("classify", "policy")
workflow.add_edge("policy", "execution")
workflow.add_edge("execution", "output")
workflow.add_edge("output", END)

nila_graph = workflow.compile()


def run_agent(text: str, language: str = "en") -> dict:
    result = nila_graph.invoke({
        "user_text": text,
        "language": language,
        "intent": None,
        "policy_ok": False,
        "policy_reason": None,
        "action": None,
        "route": None,
        "prefill": None,
        "message": "",
        "data": None,
    })
    return {
        "intent": result.get("intent", "unknown"),
        "action": result.get("action", "respond"),
        "message": result.get("message", ""),
        "data": result.get("data"),
        "route": result.get("route"),
        "prefill": result.get("prefill"),
    }
