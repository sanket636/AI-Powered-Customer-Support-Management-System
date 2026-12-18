from app.services.intelligence import analyze_ticket

def test_technical_urgent_ticket():
    result = analyze_ticket("Urgent: app not working", "I am unable to login and this failed.")
    assert result["priority"] in ("high", "critical")
    assert result["category"] in ("account", "technical")
    assert result["sentiment"] == "negative"
