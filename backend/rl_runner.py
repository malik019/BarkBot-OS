import asyncio
from pathlib import Path
import numpy as np

try:
    import onnxruntime as ort
except ImportError:
    ort = None

from toadi_client import ToadiClient

MODELS_DIR = Path(__file__).parent / "models"


class RLPolicyManager:
    def __init__(self, toadi: ToadiClient):
        self.toadi = toadi
        self.mode = "manual"  # "manual" | "dog_wag" | "rl_policy"
        self.active_model_name: str | None = None
        self.session = None
        self._task: asyncio.Task | None = None

    def list_models(self) -> list[str]:
        MODELS_DIR.mkdir(parents=True, exist_ok=True)
        return sorted([f.name for f in MODELS_DIR.glob("*.onnx")])

    def load_model(self, model_name: str) -> dict:
        if model_name in ("", "none", None):
            self.session = None
            self.active_model_name = None
            return {"loaded": None}
        model_path = MODELS_DIR / model_name
        if not model_path.exists():
            raise FileNotFoundError(f"Model niet gevonden: {model_name}")
        if ort is None:
            raise RuntimeError("onnxruntime is niet geïnstalleerd")
        self.session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
        self.active_model_name = model_name
        return {"loaded": model_name}

    async def set_mode(self, mode: str, model_name: str | None = None) -> dict:
        if model_name is not None:
            self.load_model(model_name)
        self.mode = mode
        await self.toadi.stop()
        if self._task and not self._task.done():
            self._task.cancel()
        if mode in ("dog_wag", "rl_policy"):
            self._task = asyncio.create_task(self._control_loop())
        return {"mode": self.mode, "active_model": self.active_model_name}

    async def _control_loop(self):
        wag_dir = 1
        try:
            while self.mode in ("dog_wag", "rl_policy"):
                if self.mode == "dog_wag":
                    await self.toadi.spin(speed=0.25, rotation=20.0 * wag_dir)
                    wag_dir *= -1
                    await asyncio.sleep(0.7)
                elif self.mode == "rl_policy" and self.session is not None:
                    status = await self.toadi.get_status()
                    odo = status.get("odometry", {})
                    obs = np.array([[
                        float(odo.get("yaw", 0.0)),
                        float(status.get("battery", {}).get("percentage", 100.0)) / 100.0,
                        0.0,
                        0.0,
                    ]], dtype=np.float32)
                    input_name = self.session.get_inputs()[0].name
                    outputs = self.session.run(None, {input_name: obs})
                    action = int(np.argmax(outputs[0]))
                    if action == 1:
                        await self.toadi.forward(speed=0.2, distance=0.2, turn_radius=0.0)
                    elif action == 2:
                        await self.toadi.forward(speed=0.2, distance=0.2, turn_radius=-0.6)
                    elif action == 3:
                        await self.toadi.forward(speed=0.2, distance=0.2, turn_radius=0.6)
                    elif action == 4:
                        await self.toadi.spin(speed=0.2, rotation=-25.0)
                    elif action == 5:
                        await self.toadi.spin(speed=0.2, rotation=25.0)
                    else:
                        await self.toadi.stop()
                    await asyncio.sleep(0.25)
                else:
                    await asyncio.sleep(0.5)
        except asyncio.CancelledError:
            await self.toadi.stop()
