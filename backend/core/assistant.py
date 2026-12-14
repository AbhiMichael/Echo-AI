import json
from core.memory import MemoryManager
from core.brain import Brain
from core.tool_manager import ToolManager
from core.event_manager import EventManager

class EchoAssistant:
    def __init__(self, event_manager: EventManager):
        self.memory = MemoryManager()
        self.brain = Brain()
        self.tool_manager = ToolManager()
        self.event_manager = event_manager

    async def process_message(self, message: str) -> dict:
        self.memory.add_message(sender="user", content=message)
        await self.event_manager.broadcast("assistant_thinking", {"message": message})

        context = self.memory.get_conversation_history(limit=10)
        available_tools = self.tool_manager.get_available_tools()
        brain_response = await self.brain.think(message=message, context=context, tools=available_tools)

        tool_used = None
        tool_result = None
        final_reply = brain_response.get("reply", "")

        if brain_response.get("requires_tool"):
            tool_name = brain_response.get("tool")
            arguments = brain_response.get("arguments", {})
            tool_used = tool_name

            await self.event_manager.broadcast("assistant_tool_start", {
                "tool": tool_name, "arguments": arguments, "status": "executing"
            })

            tool_result = self.tool_manager.execute_tool(tool_name, arguments)

            await self.event_manager.broadcast("assistant_tool_end", {
                "tool": tool_name, "result": tool_result
            })

            # Closed-loop agent synthesis: LLM analyzes tool output and answers user's goal
            final_reply = await self.brain.synthesize(
                message=message,
                tool_name=tool_name,
                tool_args=arguments,
                tool_result=tool_result,
                context=context
            )

        self.memory.add_message(sender="assistant", content=final_reply, tool_used=tool_used, tool_result=tool_result)

        await self.event_manager.broadcast("assistant_response", {
            "reply": final_reply, "tool_used": tool_used, "tool_result": tool_result
        })
        await self.event_manager.broadcast("assistant_idle")

        return {"reply": final_reply, "tool_used": tool_used, "tool_result": tool_result}

# Backward compatibility alias
JindanAssistant = EchoAssistant
