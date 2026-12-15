import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

DEFAULT_ENDPOINT = "https://he-hiring-resource.services.ai.azure.com/providers/microsoft/v1/systemone"
DISCLAIMER = "HiringLens AI supports recruiter judgment. Hiring managers and recruiters are responsible for final decisions."
SOURCING_NOTICE = "Sourcing strategy only. No live candidate search has been performed."


@dataclass(frozen=True)
class Settings:
    api_key: str = ""
    endpoint: str = DEFAULT_ENDPOINT
    model: str = ""
    timeout: float = 90
    retries: int = 2
    demo: bool = False
    provider: str = "systemone"
    auth: str = "api-key"
    response_format: str = "json_object"
    jsearch_api_key: str = ""
    jsearch_rapidapi_key: str = ""
    tavily_api_key: str = ""
    cors: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")

    @classmethod
    def from_env(cls):
        load_dotenv(Path(__file__).resolve().parents[1] / ".env")
        env = os.environ
        return cls(
            api_key=env.get("LLM_API_KEY", "").strip(),
            endpoint=env.get("LLM_ENDPOINT", DEFAULT_ENDPOINT).strip(),
            model=env.get("LLM_MODEL", "").strip(),
            timeout=min(300, max(.1, float(env.get("LLM_TIMEOUT_SECONDS", "90")))),
            retries=min(4, max(0, int(env.get("LLM_MAX_RETRIES", "2")))),
            demo=env.get("DEMO_MODE", "false").lower() in {"1", "true", "yes"},
            provider=env.get("LLM_PROVIDER", "systemone").strip(),
            auth=env.get("LLM_AUTH", "api-key").strip(),
            response_format=env.get("LLM_RESPONSE_FORMAT", "json_object").strip(),
            jsearch_api_key=env.get("JSEARCH_API_KEY", "").strip(),
            jsearch_rapidapi_key=env.get("JSEARCH_RAPIDAPI_KEY", "").strip(),
            tavily_api_key=env.get("TAVILY_API_KEY", "").strip(),
            cors=tuple(value.strip() for value in env.get("CORS_ORIGINS", ",".join(cls.cors)).split(",") if value.strip()),
        )

    @property
    def mode(self):
        return "demo" if self.demo else "live"

    @property
    def model_label(self):
        return "Synthetic fixtures" if self.demo else self.model or "Model not configured"

    @property
    def fast_groq_model(self):
        return (self.model == "openai/gpt-oss-20b"
                and self.endpoint.rstrip("/") == "https://api.groq.com/openai/v1/chat/completions")
