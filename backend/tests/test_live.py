import os
import unittest

from app.config import Settings
from app.fixtures import load_fixture
from test_workflow import analyze, session, submission, API


@unittest.skipUnless(os.environ.get("RUN_LIVE_LLM_TESTS") == "1", "Requires explicit opt-in and provider credentials")
class LiveTests(unittest.IsolatedAsyncioTestCase):
    async def test_configured_provider_analyzes_and_generates(self):
        settings = Settings.from_env()
        self.assertFalse(settings.demo)
        self.assertTrue(settings.api_key and settings.model, "Configure credentials and the deployment name first")
        request = load_fixture("sample_requests")[0]["hiring_request"]
        async with session(settings) as http:
            result = await analyze(http, request)
            self.assertEqual(result["mode"], "live")
            response = await http.post(API + "generate-report", json=submission(result, request))
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["mode"], "live")

