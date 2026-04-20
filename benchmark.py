import asyncio
import time
import handlers
from telegram.ext import ContextTypes

class MockBot:
    async def edit_message_text(self, *args, **kwargs):
        await asyncio.sleep(0.1)

class MockContext:
    def __init__(self):
        self.bot = MockBot()

async def run_benchmark():
    context = MockContext()
    chat_id = 123
    handlers.games[chat_id] = {
        "mode": "playing",
        "hand_message_id": [1, 2, 3, 4],
        "players_chat_id": [11, 22, 33, 44],
        "chat_title": "Test Group",
        "initial_message_id": 100
    }

    start_time = time.time()
    await handlers._stop_game(context, chat_id)
    end_time = time.time()

    print(f"Elapsed time: {end_time - start_time:.4f} seconds")

if __name__ == "__main__":
    asyncio.run(run_benchmark())
