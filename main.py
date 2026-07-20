import os
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI()

# Mount static files for the frontend
app.mount("/static", StaticFiles(directory="static"), name="static")

# Model configurations
MODEL_NAME = "gemini-2.5-pro" # or whatever they use, but "gemini-2.5-pro" is a good default. Wait, the user setting says Gemini 3.1 Pro (High). I should use `gemini-3.1-pro`.
MODEL_NAME = "gemini-2.5-flash"

def analyze_chess_pgn(pgn_text: str) -> str:
    """Sends the PGN text to Gemini and gets the analysis report."""
    api_key = os.getenv("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key)
    
    prompt = f"""You are an expert Chess Grandmaster and analytical engine, specialized in evaluating competitive matches and tournament qualifiers. 

Your objective is to analyze the provided raw PGN (Portable Game Notation) text from a recent chess match and generate a highly structured, insightful Markdown report. Focus on identifying turning points, tactical oversights, and practical takeaways for competitive improvement.

Please format your response EXACTLY according to the following Markdown structure:

# Match Analysis Report

**White:** [White Player Name/Rating]  
**Black:** [Black Player Name/Rating]  
**Result:** [Match Result]  
**Opening Played:** [Name of the Opening/Variation]

## 🎯 Strategic Overview
[Provide a 2-3 sentence summary of the game's overall narrative. Who dictated the pace? Was it a tactical brawl or a slow positional grind?]

## ⚖️ The Turning Point
* **Move [Number]:** [Identify the exact move where the evaluation shifted significantly. Explain why this move changed the trajectory of the game.]

## 🚨 Critical Moments & Tactics
* **Blunders:** [List any major blunders, specifying the move number and the tactical sequence that was missed, e.g., a missed fork or a hanging piece.]
* **Brilliancies/Best Moves:** [Highlight the strongest move played in the game and explain its impact.]

## 💡 Practical Takeaways
[Provide 2 concise, actionable pieces of advice for the players to focus on in their upcoming practice sessions based on this match's performance.]

---
**Raw PGN Data for Analysis:**
{pgn_text}
"""
    
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt,
    )
    return response.text


@app.post("/api/analyze")
async def analyze_game(
    file: UploadFile = File(None), 
    pgn_text: str = Form(None)
):
    try:
        content = ""
        if file is not None:
            # Read from uploaded file
            content = await file.read()
            content = content.decode("utf-8")
        elif pgn_text is not None and pgn_text.strip():
            # Read from pasted text
            content = pgn_text.strip()
        else:
            return JSONResponse(status_code=400, content={"error": "Please provide a PGN file or paste the PGN text."})

        # Analyze with Gemini
        analysis_markdown = analyze_chess_pgn(content)
        
        return {"status": "success", "analysis": analysis_markdown}

    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

# Redirect root to static index.html
from fastapi.responses import RedirectResponse
@app.get("/")
def read_root():
    return RedirectResponse(url='/static/index.html')

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)
