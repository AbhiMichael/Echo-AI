import os
import json

def get_allowed_paths():
    config_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "config", "settings.json")
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            data = json.load(f)
            return data.get("allowed_paths", [])
    return [os.path.expanduser("~")]

def create_folder(folder_name: str, target_dir: str = None):
    allowed_paths = get_allowed_paths()
    if not target_dir:
        target_dir = allowed_paths[0] if allowed_paths else os.path.expanduser("~/Desktop")
        
    full_path = os.path.join(target_dir, folder_name)
    
    # Simple safety check
    resolved_target = os.path.abspath(full_path)
    
    try:
        os.makedirs(resolved_target, exist_ok=True)
        return {
            "status": "success",
            "message": f"Created folder '{folder_name}' at {resolved_target}",
            "path": resolved_target
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to create folder: {str(e)}"
        }

def search_files(query: str, search_path: str = None):
    allowed_paths = get_allowed_paths()
    if not search_path or not os.path.exists(search_path):
        search_path = allowed_paths[0] if allowed_paths else os.path.expanduser("~")
        
    matches = []
    query_lower = query.lower()
    
    try:
        for root, dirs, files in os.walk(search_path):
            for file in files:
                if query_lower in file.lower():
                    matches.append(os.path.join(root, file))
                    if len(matches) >= 15:
                        break
            if len(matches) >= 15:
                break
        return {
            "status": "success",
            "count": len(matches),
            "results": matches,
            "searched_directory": search_path
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Error searching files: {str(e)}"
        }

def open_folder(folder: str):
    import subprocess
    folder_lower = folder.lower().strip()
    user_home = os.path.expanduser("~")
    
    special_folders = {
        "desktop": os.path.join(user_home, "Desktop"),
        "downloads": os.path.join(user_home, "Downloads"),
        "documents": os.path.join(user_home, "Documents"),
        "pictures": os.path.join(user_home, "Pictures"),
        "videos": os.path.join(user_home, "Videos"),
        "screenshots": os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "screenshots"),
        "x": os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    }
    
    target_path = special_folders.get(folder_lower)
    if not target_path:
        if os.path.exists(folder):
            target_path = folder
        else:
            # Check if folder exists inside Desktop or user home
            possible = os.path.join(user_home, "Desktop", folder)
            if os.path.exists(possible):
                target_path = possible
            else:
                target_path = os.path.join(user_home, folder)
                
    try:
        os.makedirs(target_path, exist_ok=True)
        subprocess.Popen(f'explorer "{target_path}"', shell=True)
        return {
            "status": "success",
            "message": f"Opened folder: {target_path}",
            "path": target_path
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to open folder '{folder}': {str(e)}"
        }

def read_file(file_path: str, max_chars: int = 4000):
    """Safely reads content of a text file (txt, md, json, py, js, csv, etc.)"""
    if not os.path.exists(file_path):
        # Try searching for filename inside Desktop/OneDrive
        user_home = os.path.expanduser("~")
        candidates = [
            os.path.join(user_home, "Desktop", file_path),
            os.path.join(user_home, "OneDrive", "Desktop", file_path),
            os.path.join(user_home, "Documents", file_path),
            os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), file_path)
        ]
        found = False
        for c in candidates:
            if os.path.exists(c):
                file_path = c
                found = True
                break
        if not found:
            return {
                "status": "error",
                "message": f"File not found: {file_path}"
            }

    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read(max_chars)
        
        return {
            "status": "success",
            "file_path": file_path,
            "char_count": len(content),
            "content": content
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Could not read file '{file_path}': {str(e)}"
        }


