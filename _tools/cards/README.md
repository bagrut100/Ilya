# Flashcard sources
One JSON file per learning unit (<prefix>.json). `python3 _tools/build_flashcards.py` turns each into
<unit folder>/<prefix>_flashcards.html, using the shared engine `_tools/flashcards.js` (inlined).

Schema:
{"title": "...", "sections": ["א. ...", "ב. ..."],
 "cards": [{"s": 0, "k": "נוסחה|מושג|מלכודת|חישוב|גרף|ניסוי", "q": "<html>", "a": "<html>"}]}
Formulas go in <span class="eq">...</span> (shown left-to-right).
