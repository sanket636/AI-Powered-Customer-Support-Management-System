from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database import Base, engine
from app.api import auth, tickets, dashboard
from app.services.notifications import manager

Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name, version="1.0.0",
    description="AI-assisted customer support ticket management API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router, prefix="/api")
app.include_router(tickets.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")

@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy", "service": settings.app_name}

@app.websocket("/ws/notifications")
async def notifications(websocket: WebSocket, token: str):
    accepted = await manager.connect(websocket, token)
    if not accepted:
        return
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
