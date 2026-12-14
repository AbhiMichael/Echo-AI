import os
import time
from PIL import ImageGrab

def take_screenshot():
    workspace_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    screenshots_dir = os.path.join(workspace_dir, "screenshots")
    os.makedirs(screenshots_dir, exist_ok=True)
    
    filename = f"echo_screenshot_{int(time.time())}.png"
    file_path = os.path.join(screenshots_dir, filename)
    
    try:
        screenshot = ImageGrab.grab()
        screenshot.save(file_path)
        return {
            "status": "success",
            "message": "Screenshot captured",
            "file_path": file_path,
            "filename": filename
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to capture screenshot: {str(e)}"
        }
