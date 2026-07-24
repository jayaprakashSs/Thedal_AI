import asyncio, sys
sys.path.insert(0, 'app')

async def test():
    from services.requirement_service import parse_requirements
    try:
        result = await parse_requirements(
            "1. Fix logout to clear JWT cookie server-side\n2. Add copy button to code blocks in chat"
        )
        print("SUCCESS:", result)
    except Exception as e:
        print(f"ERROR type: {type(e).__name__}")
        print(f"ERROR msg: {e}")
        import traceback
        traceback.print_exc()

asyncio.run(test())
