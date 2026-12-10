import os
import httpx

TOADI_IP = os.getenv("TOADI_IP", "10.42.0.191")
BASE_URL = f"http://{TOADI_IP}:8080"

MAX_SPEED = 0.35
MAX_STEP_DISTANCE = 0.40


class ToadiClient:
    def __init__(self, base_url: str = BASE_URL):
        self.base_url = base_url

    async def get_status(self) -> dict:
        async with httpx.AsyncClient(timeout=2.0) as client:
            battery, docking, estop, odometry = {}, {}, {}, {}
            try:
                r = await client.get(f"{self.base_url}/api/system/batteryStatus")
                if r.status_code == 200:
                    battery = r.json()
                r = await client.get(f"{self.base_url}/api/system/dockingInfo")
                if r.status_code == 200:
                    docking = r.json()
                r = await client.get(f"{self.base_url}/api/system/emergencyStop")
                if r.status_code == 200:
                    estop = r.json()
                r = await client.get(f"{self.base_url}/api/slam/odometry")
                if r.status_code == 200:
                    odometry = r.json()
                return {
                    "online": True,
                    "battery": battery,
                    "docking": docking,
                    "emergency_stop": estop,
                    "odometry": odometry,
                }
            except Exception as exc:
                return {"online": False, "error": str(exc)}

    async def get_camera_frame(self) -> bytes | None:
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(f"{self.base_url}/image/front/img.jpg")
                if r.status_code == 200:
                    return r.content
        except Exception:
            return None
        return None

    async def forward(self, speed: float = 0.2, distance: float = 0.25, turn_radius: float = 0.0) -> bool:
        speed = max(0.0, min(speed, MAX_SPEED))
        distance = max(0.0, min(abs(distance), MAX_STEP_DISTANCE))
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.put(
                    f"{self.base_url}/api/navigation/forward",
                    params={"speed": speed, "distance": distance, "turnRadius": turn_radius},
                )
                return r.status_code == 200
        except Exception:
            return False

    async def backwards(self, speed: float = 0.2, distance: float = 0.25, turn_radius: float = 0.0) -> bool:
        speed = max(0.0, min(speed, MAX_SPEED))
        distance = max(0.0, min(abs(distance), MAX_STEP_DISTANCE))
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(
                    f"{self.base_url}/navigation/backwards",
                    params={"speed": speed, "distance": distance, "turnRadius": turn_radius},
                )
                return r.status_code == 200
        except Exception:
            return False

    async def spin(self, speed: float = 0.25, rotation: float = 30.0) -> bool:
        speed = max(0.0, min(speed, MAX_SPEED))
        rotation = max(-360.0, min(rotation, 360.0))
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(
                    f"{self.base_url}/navigation/spinaround",
                    params={"speed": speed, "rotation": rotation},
                )
                return r.status_code == 200
        except Exception:
            return False

    async def stop(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.put(f"{self.base_url}/api/navigation/stop")
                return r.status_code == 200
        except Exception:
            return False
