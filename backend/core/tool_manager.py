import os
import json
from tools.system import get_system_info
from tools.browser import open_website, browser_search
from tools.open_app import open_application, close_application
from tools.file_search import create_folder, search_files, open_folder, read_file
from tools.screenshot import take_screenshot
from tools.clipboard import clipboard
from tools.reminder import set_reminder, list_reminders
from tools.scroll import scroll_screen
from tools.keyboard import press_key

class ToolManager:
    def __init__(self):
        self.tools = {
            "scroll_screen": {
                "func": scroll_screen,
                "description": "Scroll the active desktop screen, webpage, or document (direction: 'down', 'up', 'top', or 'bottom')",
                "parameters": {"direction": "string ('down' or 'up')", "amount": "optional integer (scroll intensity 1-15, default 5)"}
            },
            "get_system_info": {
                "func": get_system_info,
                "description": "Fetch live system metrics including CPU usage, RAM, top memory & CPU consuming processes, OS, disk, and battery",
                "parameters": {}
            },
            "open_website": {
                "func": open_website,
                "description": "Open a URL in the default browser",
                "parameters": {"url": "string (URL to open)"}
            },
            "browser_search": {
                "func": browser_search,
                "description": "Perform a web search query on Google",
                "parameters": {"query": "string (Search term or query)"}
            },
            "open_application": {
                "func": open_application,
                "description": "Open any desktop application (e.g. chrome, vscode, notepad, calc, paint, word, excel, explorer, cmd, powershell)",
                "parameters": {"application": "string (Application name)"}
            },
            "close_application": {
                "func": close_application,
                "description": "Close/terminate a running desktop application",
                "parameters": {"application": "string (Application name to close)"}
            },
            "open_folder": {
                "func": open_folder,
                "description": "Open a folder in Windows File Explorer (e.g. desktop, downloads, documents, screenshots, or path)",
                "parameters": {"folder": "string (Folder name or directory path)"}
            },
            "create_folder": {
                "func": create_folder,
                "description": "Create a directory inside permitted filesystem locations",
                "parameters": {"folder_name": "string (Directory name)", "target_dir": "optional string (Parent directory)"}
            },
            "search_files": {
                "func": search_files,
                "description": "Search local files by name within permitted directories",
                "parameters": {"query": "string (File pattern/name)", "search_path": "optional string (Directory path)"}
            },
            "read_file": {
                "func": read_file,
                "description": "Read the contents of a local text/code/document file (txt, md, py, js, json, csv, etc.) to analyze or summarize it",
                "parameters": {"file_path": "string (Path or filename to read)"}
            },
            "take_screenshot": {
                "func": take_screenshot,
                "description": "Capture a desktop screenshot and save to X/screenshots directory",
                "parameters": {}
            },
            "clipboard": {
                "func": clipboard,
                "description": "Read or write content to system clipboard",
                "parameters": {"action": "string ('read' or 'write')", "text": "optional string (Text to copy if writing)"}
            },
            "set_reminder": {
                "func": set_reminder,
                "description": "Store a new task or reminder in SQLite",
                "parameters": {"title": "string (Reminder task text)", "due_date": "optional string (Date/time)"}
            },
            "list_reminders": {
                "func": list_reminders,
                "description": "Retrieve active reminders from SQLite",
                "parameters": {}
            },
            "press_key": {
                "func": press_key,
                "description": "Simulate pressing a keyboard key on the active window (e.g. 'enter', 'space', 'esc', 'tab', 'backspace')",
                "parameters": {"key": "string (Key name, e.g. 'enter')"}
            }
        }
        self.tool_config = self._load_config()

    def _load_config(self):
        config_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "config", "tools.json")
        if os.path.exists(config_path):
            with open(config_path, "r") as f:
                return json.load(f)
        return {}

    def get_available_tools(self):
        available = {}
        for name, meta in self.tools.items():
            conf = self.tool_config.get(name, {"enabled": True})
            if conf.get("enabled", True):
                available[name] = {
                    "description": meta["description"],
                    "parameters": meta["parameters"],
                    "requires_confirmation": conf.get("requires_confirmation", False)
                }
        return available

    def execute_tool(self, tool_name: str, arguments: dict = None):
        if arguments is None:
            arguments = {}

        if tool_name not in self.tools:
            return {
                "status": "error",
                "message": f"Tool '{tool_name}' is not registered or supported."
            }

        try:
            func = self.tools[tool_name]["func"]
            result = func(**arguments)
            return result
        except Exception as e:
            return {
                "status": "error",
                "message": f"Execution error in tool '{tool_name}': {str(e)}"
            }
