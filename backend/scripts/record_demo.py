"""Record actual demo API output in the repository's examples directory."""

import asyncio
import json
from pathlib import Path

import httpx

from app.config import Settings
from app.main import create_app


async def record():
    destination = Path(__file__).resolve().parents[2] / "examples"
    destination.mkdir(exist_ok=True)
    app = create_app(Settings(demo=True))
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://demo") as http:
            examples_response = await http.get("/api/v1/examples")
            examples_response.raise_for_status()
            for sample in examples_response.json():
                hiring = sample["hiring_request"]
                analyzed = await http.post("/api/v1/hiring/analyze", json=hiring)
                analyzed.raise_for_status()
                analysis = analyzed.json()
                token = analysis.pop("analysis_token")
                health = analysis["health_check"]
                report = await http.post("/api/v1/hiring/generate-report", json={
                    "hiring_request": hiring, "health_check": health, "analysis_token": token, "intent": "assumptions",
                    "answers": [{"question_id": question["id"], "answer": None, "status": "unanswered"}
                                for question in health["questions"]],
                    "assumptions": health["suggested_assumptions"],
                })
                report.raise_for_status()
                path = destination / f"{sample['id']}.json"
                path.write_text(json.dumps({"analysis": analysis, "report": report.json()},
                                           indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                print(f"Recorded {path.name}: {health['readiness']}, {len(health['questions'])} clarifications")


if __name__ == "__main__":
    asyncio.run(record())

