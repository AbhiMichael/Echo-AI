import json
import requests
import re
import os
from datetime import datetime

def load_settings():
    config_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "config",
        "settings.json"
    )
    if os.path.exists(config_path):
        try:
            with open(config_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {}

import unicodedata

def clean_text(t: str) -> str:
    if not t:
        return ""
    # Normalize unicode to clean standard ASCII characters
    return unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode('ascii').strip()

class Brain:
    def __init__(self):
        self.reload_config()

    def reload_config(self):
        settings = load_settings()
        self.provider = settings.get("ai_provider", "gemini").lower()
        self.gemini_api_key = settings.get("gemini_api_key", "").strip() or os.environ.get("GEMINI_API_KEY", "").strip()
        self.gemini_model = settings.get("gemini_model", "gemini-1.5-flash")
        self.groq_api_key = settings.get("groq_api_key", "").strip() or os.environ.get("GROQ_API_KEY", "").strip()
        self.groq_model = settings.get("groq_model", "llama-3.3-70b-versatile")
        self.ollama_url = settings.get("ollama_url", "http://localhost:11434")
        self.ollama_model = settings.get("ollama_model", "llama3")

    def is_ollama_available(self) -> bool:
        try:
            res = requests.get(f"{self.ollama_url}/api/tags", timeout=1.2)
            return res.status_code == 200
        except Exception:
            return False

    def get_active_provider_status(self) -> dict:
        self.reload_config()
        if self.provider == "gemini" and self.gemini_api_key:
            return {"provider": "gemini", "status": "active", "model": self.gemini_model}
        if self.provider == "groq" and self.groq_api_key:
            return {"provider": "groq", "status": "active", "model": self.groq_model}
        if self.is_ollama_available():
            return {"provider": "ollama", "status": "active", "model": self.ollama_model}
        if self.gemini_api_key:
            return {"provider": "gemini", "status": "active", "model": self.gemini_model}
        if self.groq_api_key:
            return {"provider": "groq", "status": "active", "model": self.groq_model}
        return {"provider": "rule-engine", "status": "fallback", "model": "local-rules"}

    def _call_gemini(self, prompt: str, system_instruction: str = "") -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent?key={self.gemini_api_key}"
        headers = {"Content-Type": "application/json"}
        contents = []
        if system_instruction:
            contents.append({"role": "user", "parts": [{"text": f"System Instruction: {system_instruction}"}]})
            contents.append({"role": "model", "parts": [{"text": "Understood. I will act according to these instructions."}]})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": 0.4,
                "maxOutputTokens": 1024
            }
        }
        res = requests.post(url, json=payload, headers=headers, timeout=15)
        if res.status_code == 200:
            data = res.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return clean_text(parts[0].get("text", ""))
        else:
            raise Exception(f"Gemini API error ({res.status_code}): {res.text}")
        return ""

    def _call_groq(self, prompt: str, system_instruction: str = "") -> str:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.groq_api_key}",
            "Content-Type": "application/json"
        }
        messages = []
        if system_instruction:
            messages.append({"role": "system", "content": system_instruction})
        messages.append({"role": "user", "content": prompt})

        # Candidate models to try in case selected model is unavailable
        candidate_models = [self.groq_model, "openai/gpt-oss-120b", "groq/compound"]
        seen = set()
        models_to_try = [m for m in candidate_models if m and not (m in seen or seen.add(m))]

        last_error = None
        for model_name in models_to_try:
            payload = {
                "model": model_name,
                "messages": messages,
                "temperature": 0.4,
                "max_tokens": 1024
            }
            try:
                res = requests.post(url, json=payload, headers=headers, timeout=15)
                if res.status_code == 200:
                    data = res.json()
                    return clean_text(data["choices"][0]["message"]["content"])
                last_error = f"Groq API error ({res.status_code}): {res.text}"
            except Exception as e:
                last_error = str(e)

        raise Exception(last_error or "Groq API failed")


    def _call_ollama(self, prompt: str, system_instruction: str = "") -> str:
        payload = {
            "model": self.ollama_model,
            "prompt": f"{system_instruction}\n\nUser: {prompt}" if system_instruction else prompt,
            "stream": False
        }
        res = requests.post(f"{self.ollama_url}/api/generate", json=payload, timeout=20)
        if res.status_code == 200:
            return clean_text(res.json().get("response", ""))
        raise Exception(f"Ollama error ({res.status_code})")

    def _call_active_llm(self, prompt: str, system_instruction: str = "") -> str:
        self.reload_config()
        
        # Priority order based on active configuration
        if (self.provider == "gemini" or not self.provider) and self.gemini_api_key:
            return self._call_gemini(prompt, system_instruction)
        if self.provider == "groq" and self.groq_api_key:
            return self._call_groq(prompt, system_instruction)
        if self.provider == "ollama" and self.is_ollama_available():
            return self._call_ollama(prompt, system_instruction)

        # Automatic fallback to any available key
        if self.gemini_api_key:
            return self._call_gemini(prompt, system_instruction)
        if self.groq_api_key:
            return self._call_groq(prompt, system_instruction)
        if self.is_ollama_available():
            return self._call_ollama(prompt, system_instruction)

        raise Exception("No active LLM provider available")

    async def think(self, message: str, context: list, tools: dict) -> dict:
        """Evaluates user input, reasons if system tools are required, or answers directly."""
        # 1. Fast-path local rule evaluation (instant 0ms response for apps, time, key press, wake, stop)
        rule_result = self._rule_based_intent(message, tools)
        if rule_result["matched"]:
            return rule_result["response"]

        # 2. Conversational LLM reasoning for complex/free-form queries
        history_text = ""
        if context:
            recent = context[-6:]
            for turn in recent:
                sender = turn.get("sender", "user")
                content = turn.get("content", "")
                history_text += f"{sender.capitalize()}: {content}\n"

        now = datetime.now()
        current_time_str = now.strftime("%I:%M %p, %A, %B %d, %Y").replace("\u202f", " ")
        system_instruction = f"""You are ECHO, a sharp, conversational personal AI assistant and desktop OS companion.
You have direct real-time access to the user's computer through tools.
Current local date and time: {current_time_str}

Available Tools:
{json.dumps(tools, indent=2)}

Guidelines:
1. If the user asks for a solution, system check, file summary, note search, app control, key press, or screenshot, select the relevant tool.
2. When a tool is needed, respond STRICTLY with a JSON object in this format:
```json
{{
  "tool": "<tool_name>",
  "arguments": {{ ... }},
  "thought": "<Brief reason for selecting this tool>"
}}
```
3. If no tool is needed, respond naturally and conversationally. Keep spoken answers concise, punchy, and clear (2 to 4 sentences). Avoid long rambles or huge walls of text unless explicitly requested.
4. Always be sharp, helpful, and direct."""

        prompt = f"""Conversation History:
{history_text}

User: {message}"""

        # Try Active LLM
        try:
            raw_response = self._call_active_llm(prompt, system_instruction)
            
            # Robust JSON extraction for tool calls
            tool_call = None
            # 1. Try markdown code blocks ```json ... ```
            code_block = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', raw_response)
            if code_block:
                try:
                    tool_call = json.loads(code_block.group(1))
                except Exception:
                    pass

            # 2. Try outermost braces { ... }
            if not tool_call:
                first_idx = raw_response.find('{')
                last_idx = raw_response.rfind('}')
                if first_idx != -1 and last_idx != -1 and last_idx > first_idx:
                    try:
                        tool_call = json.loads(raw_response[first_idx:last_idx + 1])
                    except Exception:
                        pass

            if isinstance(tool_call, dict) and "tool" in tool_call:
                tool_name = tool_call.get("tool")
                if tool_name in tools:
                    return {
                        "requires_tool": True,
                        "tool": tool_name,
                        "arguments": tool_call.get("arguments", {}),
                        "reply": tool_call.get("thought", f"Executing {tool_name}...")
                    }

            return {
                "requires_tool": False,
                "tool": None,
                "arguments": None,
                "reply": raw_response
            }
        except Exception as e:
            print(f"[Brain] LLM reasoning bypass: {e}")


        return {
            "requires_tool": False,
            "tool": None,
            "arguments": None,
            "reply": self._knowledge_response(message)
        }

    async def synthesize(self, message: str, tool_name: str, tool_args: dict, tool_result: dict, context: list) -> str:
        """Takes live tool observations and generates a warm, natural human-like spoken answer."""
        system_instruction = """You are ECHO, a sharp, friendly personal AI desktop assistant.
You just carried out an action on the user's computer.
Respond to the user naturally and directly in 1 or 2 conversational spoken sentences.

STRICT SPOKEN RULES:
1. NEVER mention code, JSON, arguments, dictionary keys, or tool names (e.g. never say 'the open_application tool was run with argument chrome').
2. When launching apps or websites, speak naturally: "I've opened Chrome for you." or "Chrome is now open."
3. When pressing keys: "Done, pressed Enter."
4. For system info: provide the simple summary: "CPU is running at 15% and memory is normal."
5. Speak politely and directly to your user."""

        prompt = f"""User's Original Request: "{message}"
Tool Executed: {tool_name}
Tool Arguments: {json.dumps(tool_args)}
Raw Tool Output:
{json.dumps(tool_result, indent=2)}

Provide a concise, direct, and helpful spoken response analyzing these findings."""


        try:
            reply = self._call_active_llm(prompt, system_instruction)
            if reply and len(reply.strip()) > 0:
                return reply
        except Exception as e:
            print(f"[Brain] Synthesis LLM error: {e}")

        # Natural spoken-friendly responses
        if tool_name == "open_application" and tool_result.get("status") == "success":
            app = tool_args.get("application", "the application").title()
            return f"Opening {app} for you now."
        elif tool_name == "close_application" and tool_result.get("status") == "success":
            app = tool_args.get("application", "the application").title()
            return f"Closed {app}."
        elif tool_name == "open_website" and tool_result.get("status") == "success":
            return f"Opening {tool_args.get('url', 'the webpage')} in your browser."
        elif tool_name == "press_key" and tool_result.get("status") == "success":
            k = tool_args.get("key", "Enter").capitalize()
            return f"Done, pressed {k}."
        elif tool_name == "scroll_screen" and tool_result.get("status") == "success":
            return f"Scrolled {tool_args.get('direction', 'down')}."
        elif tool_name == "take_screenshot" and tool_result.get("status") == "success":
            return "Screenshot captured and saved."
        elif tool_name == "get_system_info" and tool_result.get("status") == "success":
            cpu = tool_result.get('cpu_usage', 'normal')
            ram = tool_result.get('ram_used', 'normal')
            return f"System status is normal. CPU is at {cpu}, and RAM is at {ram}."
        elif tool_name == "set_reminder" and tool_result.get("status") == "success":
            return f"Reminder added: {tool_args.get('title', 'Task')}."
        elif tool_name == "search_files" and tool_result.get("status") == "success":
            cnt = len(tool_result.get("results", []))
            return f"Found {cnt} matching files."
        elif tool_name == "read_file" and tool_result.get("status") == "success":
            content = tool_result.get("content", "")
            preview = content[:150] + "..." if len(content) > 150 else content
            return f"Here is the content: {preview}"

        return tool_result.get("message", "Task completed.")

    def _rule_based_intent(self, message: str, tools: dict) -> dict:
        msg = message.lower().strip()

        # Scroll Screen Fast-Path
        if "scroll" in msg:
            direction = "down"
            amount = 5
            if any(k in msg for k in ["up", "top", "back"]):
                direction = "top" if "top" in msg else "up"
            elif any(k in msg for k in ["bottom", "end"]):
                direction = "bottom"
            if any(k in msg for k in ["more", "fast", "lot", "down more", "up more"]):
                amount = 12
            elif any(k in msg for k in ["bit", "little", "slow"]):
                amount = 3

            return {
                "matched": True,
                "response": {
                    "requires_tool": True,
                    "tool": "scroll_screen",
                    "arguments": {"direction": direction, "amount": amount},
                    "reply": f"Scrolling {direction}..."
                }
            }

        if any(k in msg for k in ["screenshot", "look at screen", "take screenshot", "capture screen"]):
            return {"matched": True, "response": {"requires_tool": True, "tool": "take_screenshot", "arguments": {}, "reply": "Taking screenshot..."}}

        if any(k in msg for k in ["slow", "hogging", "cpu", "ram", "memory", "specs", "system info", "performance"]):
            return {"matched": True, "response": {"requires_tool": True, "tool": "get_system_info", "arguments": {}, "reply": "Analyzing system performance and running processes..."}}

        # Read file
        read_match = re.search(r'(?:read|summarize|show|open)\s+(?:file\s+|notes?\s+)?([a-zA-Z0-9_\-\\\/\.]+\.[a-zA-Z0-9]+)', msg)
        if read_match:
            return {"matched": True, "response": {"requires_tool": True, "tool": "read_file", "arguments": {"file_path": read_match.group(1).strip()}, "reply": "Reading file..."}}

        # Search files
        search_file_match = re.search(r'(?:find|search)\s+(?:for\s+)?(?:files?\s+|notes?\s+)?([a-zA-Z0-9_\-\s\.]+)', msg)
        if search_file_match and not any(k in msg for k in ["google", "web", "internet"]):
            return {"matched": True, "response": {"requires_tool": True, "tool": "search_files", "arguments": {"query": search_file_match.group(1).strip()}, "reply": "Searching files..."}}

        # Standalone wake up call or greeting
        if msg in ["echo_alone", "echo", "jindan_alone", "jinda_alone", "wake_call", "hello", "hi", "hey"]:
            return {
                "matched": True,
                "response": {
                    "requires_tool": False,
                    "tool": None,
                    "arguments": None,
                    "reply": "Yes! I'm listening. How can I help you?"
                }
            }

        # Stop command
        if msg in ["stop", "cancel", "pause", "quiet", "shut up", "halt"]:
            return {
                "matched": True,
                "response": {
                    "requires_tool": False,
                    "tool": None,
                    "arguments": None,
                    "reply": "Stopped."
                }
            }

        # Time check
        if any(k in msg for k in ["what is the time", "what is time", "what's the time", "current time", "tell me the time", "tell me time", "time now", "what time is it", "the time"]):
            now = datetime.now()
            hour = now.strftime("%I").lstrip("0") or "12"
            minute = now.strftime("%M")
            ampm = "AM" if now.hour < 12 else "PM"
            now_str = f"{hour}:{minute} {ampm}"
            return {
                "matched": True,
                "response": {
                    "requires_tool": False,
                    "tool": None,
                    "arguments": None,
                    "reply": f"The current time is {now_str}."
                }
            }

        # Key press (e.g. "press enter", "hit enter")
        if any(k in msg for k in ["press enter", "hit enter", "enter key", "press space", "press escape", "press esc", "press tab", "press backspace", "press key"]):
            key = "enter"
            if "space" in msg: key = "space"
            elif "escape" in msg or "esc" in msg: key = "escape"
            elif "tab" in msg: key = "tab"
            elif "backspace" in msg: key = "backspace"
            elif "up" in msg: key = "up"
            elif "down" in msg: key = "down"
            elif "left" in msg: key = "left"
            elif "right" in msg: key = "right"
            return {
                "matched": True,
                "response": {
                    "requires_tool": True,
                    "tool": "press_key",
                    "arguments": {"key": key},
                    "reply": f"Pressing {key}..."
                }
            }

        # Open application
        open_match = re.search(r'(?:open|launch|start|run)\s+([a-zA-Z0-9\s\.]+)', msg)
        if open_match:
            target = open_match.group(1).strip()
            if any(d in target for d in [".com", ".org", "google", "youtube", "github"]):
                url = target if target.startswith("http") else f"https://{target.replace(' ', '')}"
                return {"matched": True, "response": {"requires_tool": True, "tool": "open_website", "arguments": {"url": url}, "reply": f"Opening {url}..."}}
            if target not in ["folder", "file", "reminder", "screenshot", "system"]:
                return {"matched": True, "response": {"requires_tool": True, "tool": "open_application", "arguments": {"application": target}, "reply": f"Opening {target}..."}}

        return {"matched": False, "response": None}


    def _knowledge_response(self, query: str) -> str:
        q = query.lower().strip()
        if any(w in q for w in ["who are you", "what is your name", "your name"]):
            return "I am ECHO, your personal desktop AI assistant. I can open apps, press keys, check system info, tell time, and help control your PC."
        if any(w in q for w in ["how are you", "how r u", "how do you do"]):
            return "I'm doing great and ready for your commands! What would you like me to do?"
        if any(w in q for w in ["what can you do", "help", "commands"]):
            return "You can ask me to open apps like Chrome or Notepad, press keys like Enter, tell you the time, scroll, take screenshots, and more."
        if any(w in q for w in ["thank you", "thanks"]):
            return "You're welcome! Always here to help."
        if any(w in q for w in ["hello", "hi", "hey"]):
            return "Hello! How can I help you right now?"

        return "I'm here. You can ask me to open Chrome, press Enter, check the time, or add an API key in the ECHO Settings tab for full reasoning."

