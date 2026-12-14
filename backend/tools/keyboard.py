import ctypes
import time

# Windows Virtual-Key Codes
VK_MAP = {
    "enter": 0x0D,
    "return": 0x0D,
    "space": 0x20,
    "escape": 0x1B,
    "esc": 0x1B,
    "tab": 0x09,
    "backspace": 0x08,
    "up": 0x26,
    "down": 0x28,
    "left": 0x25,
    "right": 0x27,
    "delete": 0x2E,
    "pageup": 0x21,
    "pagedown": 0x22,
    "home": 0x24,
    "end": 0x23,
    "windows": 0x5B,
    "win": 0x5B,
}

KEYEVENTF_KEYUP = 0x0002

def press_key(key: str = "enter"):
    """
    Simulates pressing a key (like Enter, Space, Escape, Tab, etc.) on the active Windows window.
    :param key: name of key (e.g. 'enter', 'space', 'esc', 'tab', 'backspace')
    """
    k_clean = str(key).lower().strip()
    vk_code = VK_MAP.get(k_clean)

    if not vk_code:
        # Check single alphanumeric character
        if len(k_clean) == 1:
            vk_code = ord(k_clean.upper())
        else:
            return {
                "status": "error",
                "message": f"Unsupported or unknown key: '{key}'"
            }

    try:
        # Key down
        ctypes.windll.user32.keybd_event(vk_code, 0, 0, 0)
        time.sleep(0.04)
        # Key up
        ctypes.windll.user32.keybd_event(vk_code, 0, KEYEVENTF_KEYUP, 0)

        return {
            "status": "success",
            "message": f"Pressed key '{k_clean}' successfully.",
            "key": k_clean
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to press key '{key}': {str(e)}"
        }
