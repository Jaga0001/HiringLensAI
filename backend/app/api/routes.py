import hashlib
import hmac
import json

from fastapi import APIRouter, Request, Response

from ..fixtures import load_fixture
from ..schemas.hiring_report import AnalysisResponse, Example, ExportRequest, GenerateRequest, HealthStatus, ReportEnvelope
from ..schemas.requests import HiringRequest
from ..services.export_service import export_report
from ..services.llm_client import LLMClient, configuration_error
from ..services.market_intelligence_service import market_intelligence
from ..services.report_generator import generate
from ..services.requirement_analyzer import analyze
from ..services.validation_service import validate_submission, verify_export
from ..utils.exceptions import AppError

router = APIRouter(prefix="/api")


def client(request: Request):
    return LLMClient(request.app.state.settings, request.app.state.http)


def signature(request, hiring, health):
    payload = json.dumps([hiring.model_dump(mode="json"), health.model_dump(mode="json")],
                         ensure_ascii=False, sort_keys=True).encode()
    return hmac.new(request.app.state.analysis_secret, payload, hashlib.sha256).hexdigest()


@router.get("/health", response_model=HealthStatus)
async def health_status(request: Request):
    settings = request.app.state.settings
    error = configuration_error(settings)
    return HealthStatus(mode=settings.mode, provider="fixtures" if settings.demo else settings.provider or "unconfigured",
                        model=settings.model_label, configuration_error=error.message if error else None)


@router.get("/v1/examples", response_model=list[Example])
async def examples():
    return load_fixture("sample_requests")


@router.post("/v1/hiring/analyze", response_model=AnalysisResponse)
async def analyze_hiring(data: HiringRequest, request: Request):
    adapter = client(request)
    health = await analyze(data, adapter)
    return AnalysisResponse(health_check=health, analysis_token=signature(request, data, health),
                            model=adapter.settings.model_label, mode=adapter.settings.mode)


@router.post("/v1/hiring/generate-report", response_model=ReportEnvelope)
async def generate_report(data: GenerateRequest, request: Request):
    if not hmac.compare_digest(data.analysis_token, signature(request, data.hiring_request, data.health_check)):
        raise AppError(409, "stale_analysis", "This health check no longer matches the current request or server session.", "Run the requirement analysis again.")
    validate_submission(data)
    adapter = client(request)
    market = await market_intelligence(data, adapter, request.app.state.market_cache) if data.fetch_market_intelligence else None
    return await generate(data, adapter, market)


@router.post("/v1/hiring/export")
async def export(data: ExportRequest):
    verify_export(data.report)
    content, media, extension = export_report(data.report, data.format)
    return Response(content, media_type=media, headers={
        "Content-Disposition": f'attachment; filename="hiringlens-report.{extension}"',
        "Cache-Control": "no-store",
    })

