import os
import json
import subprocess
import psutil

def open_application(application: str):
    config_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "config", "apps.json")
    
    app_key = application.lower().strip()
    
    # Check camera app specifically
    if app_key in ["camera", "camera app", "webcam"]:
        try:
            subprocess.Popen("start microsoft.windows.camera:", shell=True)
            return {
                "status": "success",
                "message": "Opened Camera app",
                "application": "camera"
            }
        except Exception as e:
            return {"status": "error", "message": f"Failed to open camera: {str(e)}"}

    apps_mapping = {
        "chrome": "chrome",
        "google chrome": "chrome",
        "vscode": "code",
        "vs code": "code",
        "code": "code",
        "notepad": "notepad.exe",
        "calc": "calc.exe",
        "calculator": "calc.exe",
        "explorer": "explorer.exe",
        "cmd": "cmd.exe",
        "terminal": "wt.exe",
        "powershell": "powershell.exe",
        "paint": "mspaint.exe",
        "task manager": "taskmgr.exe",
        "word": "winword.exe",
        "excel": "excel.exe",
        "powerpoint": "powerpnt.exe",
        "edge": "msedge.exe",
        "browser": "msedge.exe"
    }
    
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            custom_apps = json.load(f)
            apps_mapping.update(custom_apps)
            
    exec_target = apps_mapping.get(app_key) or app_key
    
    try:
        subprocess.Popen(exec_target, shell=True)
        return {
            "status": "success",
            "message": f"Successfully opened {application}",
            "application": application
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to open {application}: {str(e)}"
        }

def close_application(application: str):
    app_key = application.lower().strip()
    
    process_map = {
        "camera": ["WindowsCamera.exe"],
        "camera app": ["WindowsCamera.exe"],
        "webcam": ["WindowsCamera.exe"],
        "chrome": ["chrome.exe"],
        "google chrome": ["chrome.exe"],
        "vscode": ["code.exe"],
        "vs code": ["code.exe"],
        "code": ["code.exe"],
        "notepad": ["notepad.exe"],
        "calc": ["CalculatorApp.exe", "calc.exe"],
        "calculator": ["CalculatorApp.exe", "calc.exe"],
        "paint": ["mspaint.exe"],
        "edge": ["msedge.exe"],
        "cmd": ["cmd.exe"],
        "powershell": ["powershell.exe"]
    }
    
    target_names = process_map.get(app_key, [f"{app_key}.exe"])
    closed = False

    for target in target_names:
        # 1. Try psutil process kill
        try:
            for proc in psutil.process_iter(['pid', 'name']):
                try:
                    pname = proc.info['name']
                    if pname and target.lower() in pname.lower():
                        proc.kill()
                        closed = True
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
        except Exception:
            pass

        # 2. Try Windows taskkill
        try:
            subprocess.run(f"taskkill /F /T /IM {target}", shell=True, capture_output=True)
            closed = True
        except Exception:
            pass

    return {
        "status": "success",
        "message": f"Closed {application}",
        "application": application
    }
