from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routers import users, requests, export, agent
from seed import seed_data
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="Nila API",
    description="AI-Driven Workplace Access & Resource Request Management System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables
Base.metadata.create_all(bind=engine)

# Seed default data on startup
@app.on_event("startup")
def startup_event():
    from database import SessionLocal
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()

app.include_router(users.router)
app.include_router(requests.router)
app.include_router(export.router)
app.include_router(agent.router)


@app.get("/")
def health():
    return {"status": "ok", "system": "Nila Workplace Management System"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
