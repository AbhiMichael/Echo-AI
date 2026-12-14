import pyperclip

def clipboard(action: str = "read", text: str = None):
    try:
        if action == "write" and text:
            pyperclip.copy(text)
            return {
                "status": "success",
                "message": "Text copied to clipboard",
                "copied_text": text
            }
        else:
            content = pyperclip.paste()
            return {
                "status": "success",
                "message": "Read clipboard content",
                "clipboard_content": content
            }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Clipboard operation failed: {str(e)}"
        }
