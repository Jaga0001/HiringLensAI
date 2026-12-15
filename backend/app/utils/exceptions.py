class AppError(Exception):
    def __init__(self, status: int, code: str, message: str, recovery: str):
        super().__init__(code)
        self.status = status
        self.code = code
        self.message = message
        self.recovery = recovery

    def detail(self):
        return {"code": self.code, "message": self.message, "recovery": self.recovery}


class InvalidOutput(Exception):
    """Provider output could not be decoded or verified."""
