import os
import sys
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, Any

# Ensure backend directory is in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from core.event_manager import EventManager
from core.assistant import EchoAssistant
from core.memory import MemoryManager
from core.tool_manager import ToolManager

app = FastAPI(title="ECHO Local AI Assistant API", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

event_manager = EventManager()
assistant = EchoAssistant(event_manager=event_manager)
memory_manager = MemoryManager()
tool_manager = ToolManager()

import json

class MessageRequest(BaseModel):
    message: str

class ReminderRequest(BaseModel):
    title: str
    due_date: Optional[str] = None

class ToolExecuteRequest(BaseModel):
    tool: str
    arguments: Optional[Dict[str, Any]] = {}

class SettingsUpdateRequest(BaseModel):
    ai_provider: Optional[str] = None
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
    groq_api_key: Optional[str] = None
    groq_model: Optional[str] = None
    ollama_url: Optional[str] = None
    ollama_model: Optional[str] = None

@app.get("/")
async def root():
    provider_info = assistant.brain.get_active_provider_status()
    return {
        "status": "online",
        "assistant": "ECHO",
        "version": "1.0.0",
        "active_provider": provider_info.get("provider"),
        "active_model": provider_info.get("model"),
        "ai_ready": provider_info.get("status") == "active",
        "ollama_connected": assistant.brain.is_ollama_available()
    }

@app.get("/api/settings")
async def get_settings():
    config_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "config", "settings.json")
    if os.path.exists(config_path):
        with open(config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            # Mask API keys partially for security
            return {
                **data,
                "gemini_api_key_set": bool(data.get("gemini_api_key")),
                "groq_api_key_set": bool(data.get("groq_api_key")),
                "active_status": assistant.brain.get_active_provider_status()
            }
    return {}

@app.post("/api/settings")
async def update_settings(req: SettingsUpdateRequest):
    config_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "config", "settings.json")
    current_data = {}
    if os.path.exists(config_path):
        with open(config_path, "r", encoding="utf-8") as f:
            current_data = json.load(f)

    update_dict = req.dict(exclude_unset=True)
    for k, v in update_dict.items():
        if v is not None:
            current_data[k] = v

    with open(config_path, "w", encoding="utf-8") as f:
        json.dump(current_data, f, indent=2)

    assistant.brain.reload_config()
    return {
        "status": "success",
        "message": "Settings updated successfully",
        "active_status": assistant.brain.get_active_provider_status()
    }

@app.post("/api/message")
async def process_message(req: MessageRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    response = await assistant.process_message(req.message)
    return response


@app.get("/api/history")
async def get_history(limit: int = 30):
    return memory_manager.get_conversation_history(limit=limit)

@app.get("/api/reminders")
async def get_reminders():
    return memory_manager.get_reminders()

@app.post("/api/reminders")
async def create_reminder(req: ReminderRequest):
    reminder_id = memory_manager.add_reminder(title=req.title, due_date=req.due_date)
    return {"status": "success", "reminder_id": reminder_id}

@app.get("/api/tools")
async def get_tools():
    return tool_manager.get_available_tools()

@app.post("/api/tools/execute")
async def execute_tool(req: ToolExecuteRequest):
    result = tool_manager.execute_tool(req.tool, req.arguments)
    return result

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await event_manager.connect(websocket)
    try:
        await websocket.send_json({"event": "assistant_idle", "data": {"status": "connected"}})
        while True:
            data = await websocket.receive_json()
            event = data.get("event")
            payload = data.get("data", {})
            
            if event == "send_message":
                msg = payload.get("message", "")
                if msg:
                    await assistant.process_message(msg)
            elif event == "execute_command":
                tool = payload.get("tool")
                args = payload.get("arguments", {})
                if tool:
                    tool_manager.execute_tool(tool, args)
    except WebSocketDisconnect:
        event_manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        event_manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
