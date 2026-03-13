from fastapi import APIRouter, Depends
from auth import get_current_user
import models, schemas
from agent.graph import run_agent

router = APIRouter(prefix="/api/agent", tags=["agent"])


@router.post("", response_model=schemas.AgentResponse)
async def process_agent_message(
    payload: schemas.AgentMessage,
    current_user: models.User = Depends(get_current_user),
):
    result = run_agent(payload.text, payload.language)
    return schemas.AgentResponse(**result)
