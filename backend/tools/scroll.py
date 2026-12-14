import ctypes
import time

MOUSEEVENTF_WHEEL = 0x0800

def scroll_screen(direction: str = "down", amount: int = 5):
    """
    Simulates mouse wheel scrolling on the active Windows window.
    :param direction: 'down', 'up', 'bottom', or 'top'
    :param amount: number of scroll increments (default 5)
    """
    dir_clean = str(direction).lower().strip()
    
    # Calculate wheel delta per notch
    if dir_clean in ["up", "top", "page_up"]:
        delta_per_notch = 120
    else:
        delta_per_notch = -120

    if dir_clean in ["top", "bottom"]:
        notches = 20
    else:
        notches = max(1, min(amount, 30))

    try:
        # Smooth scrolling with tiny increments
        for _ in range(notches):
            ctypes.windll.user32.mouse_event(MOUSEEVENTF_WHEEL, 0, 0, delta_per_notch, 0)
            time.sleep(0.015)

        return {
            "status": "success",
            "message": f"Scrolled {dir_clean} by {notches} steps.",
            "direction": dir_clean,
            "steps": notches
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to scroll: {str(e)}"
        }
