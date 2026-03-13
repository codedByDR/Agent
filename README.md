# Nila – AI-Driven Workplace Access & Resource Request Management System

## Project Structure

```
v2/
├── backend/                  # FastAPI Python backend
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── auth.py
│   ├── routers/
│   │   ├── requests.py
│   │   ├── users.py
│   │   ├── export.py
│   │   └── agent.py
│   ├── agent/
│   │   ├── graph.py          # LangGraph state machine
│   │   ├── nodes.py          # IntentNode, PolicyNode, ExecutionNode, OutputNode
│   │   └── tools.py
│   └── requirements.txt
└── frontend/                 # React.js frontend
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/
        │   └── client.js
        ├── context/
        │   ├── AuthContext.jsx
        │   └── NilaContext.jsx
        ├── hooks/
        │   └── useVoice.js
        ├── components/
        │   ├── Nila/
        │   │   ├── NilaWidget.jsx
        │   │   └── NilaAvatar.jsx
        │   ├── Dashboard/
        │   │   ├── EmployeeDashboard.jsx
        │   │   └── ApproverDashboard.jsx
        │   ├── RequestForm/
        │   │   └── RequestForm.jsx
        │   ├── RequestRegister/
        │   │   └── RequestRegister.jsx
        │   ├── RequestDetail/
        │   │   └── RequestDetail.jsx
        │   ├── Auth/
        │   │   └── LoginPage.jsx
        │   └── Shared/
        │       ├── Navbar.jsx
        │       ├── StatusBadge.jsx
        │       ├── PriorityBadge.jsx
        │       └── RequestTimeline.jsx
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── NewRequest.jsx
            ├── Register.jsx
            └── RequestView.jsx
```

## Setup Instructions

### Backend
```bash
cd backend
pip install -r requirements.txt
# Configure .env with DB_URL and API keys
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Default Accounts (seeded)
| Role     | Email                    | Password   |
|----------|--------------------------|------------|
| Admin    | admin@nila.com           | admin123   |
| Approver | approver@nila.com        | approver123|
| Employee | employee@nila.com        | employee123|
