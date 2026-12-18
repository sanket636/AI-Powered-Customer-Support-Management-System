POSITIVE = {"thanks", "thank", "great", "good", "excellent", "happy", "resolved"}
NEGATIVE = {"angry", "bad", "broken", "urgent", "failed", "terrible", "frustrated", "error", "unable"}

def analyze_ticket(title: str, description: str) -> dict:
    text = f"{title} {description}".lower()
    words = set(text.replace(".", " ").replace(",", " ").split())
    neg = len(words & NEGATIVE)
    pos = len(words & POSITIVE)
    sentiment = "negative" if neg > pos else "positive" if pos > neg else "neutral"
    if any(k in text for k in ("payment", "refund", "invoice", "billing")):
        category = "billing"
    elif any(k in text for k in ("login", "password", "account", "access")):
        category = "account"
    elif any(k in text for k in ("bug", "error", "crash", "technical", "not working")):
        category = "technical"
    else:
        category = "general"
    priority = "critical" if any(k in text for k in ("security breach", "fraud", "data leak")) else                "high" if any(k in text for k in ("urgent", "unable", "not working", "failed")) else                "medium" if sentiment == "negative" else "low"
    summary = (description[:220] + ("..." if len(description) > 220 else "")).strip()
    return {"sentiment": sentiment, "category": category, "priority": priority, "summary": summary}

async def generate_reply_suggestion(ticket_title: str, description: str) -> str:
    from app.core.config import settings
    if not settings.gemini_api_key:
        return ("Thanks for contacting support. We have reviewed your request and are investigating it. "
                "We will share an update as soon as we have more information.")
    import httpx
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
    prompt = f"Write a concise, empathetic customer-support reply. Do not invent facts. Ticket: {ticket_title}. Details: {description}"
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(url, params={"key": settings.gemini_api_key},
            json={"contents": [{"parts": [{"text": prompt}]}]})
        response.raise_for_status()
        data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]
