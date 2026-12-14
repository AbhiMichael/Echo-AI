from core.memory import MemoryManager

def set_reminder(title: str, due_date: str = None):
    try:
        memory = MemoryManager()
        reminder_id = memory.add_reminder(title=title, due_date=due_date)
        return {
            "status": "success",
            "message": f"Saved reminder: '{title}'",
            "reminder_id": reminder_id,
            "due_date": due_date or "No specific date"
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to set reminder: {str(e)}"
        }

def list_reminders():
    try:
        memory = MemoryManager()
        reminders = memory.get_reminders()
        return {
            "status": "success",
            "count": len(reminders),
            "reminders": reminders
        }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Failed to list reminders: {str(e)}"
        }
