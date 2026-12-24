import asyncio
import json
import os
import time
import urllib.request
import numpy as np

RELAY_URL = os.environ.get("BARKBOT_RELAY_URL", "http://localhost:3001")
MOWER_IP = os.environ.get("MOWER_IP", "10.42.0.191")
WS_FOLLOW_URL = os.environ.get("TOADI_FOLLOW_WS", f"ws://{MOWER_IP}:8080/events/follow")
IMG_URL = os.environ.get("TOADI_CAM_URL", f"http://{MOWER_IP}:8080/image/front/img.jpg")
TARGET_LABEL = os.environ.get("TARGET_LABEL", "person").strip().lower()
WS_TARGET_STALE_SEC = float(os.environ.get("WS_TARGET_STALE_SEC", "1.5"))
DIFF_THRESHOLD = float(os.environ.get("MOTION_DIFF_THRESHOLD", "30.0"))
MIN_CHANGED_PIXELS = int(os.environ.get("MOTION_MIN_PIXELS", "120"))
MAX_BLOB_AREA = float(os.environ.get("MOTION_MAX_AREA", "0.75"))


def get_follow_active() -> bool:
    try:
        with urllib.request.urlopen(f"{RELAY_URL}/api/status", timeout=1.5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return bool(data.get("followState", {}).get("active"))
    except Exception:
        return False


def send_follow_step(offset_x: float, area_ratio: float) -> dict:
    payload = json.dumps({
        "action": "followStep",
        "offsetX": round(max(-1.0, min(1.0, float(offset_x))), 3),
        "areaRatio": round(max(0.0, min(1.0, float(area_ratio))), 4),
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{RELAY_URL}/api/act",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _extract_from_box(x1: float, y1: float, x2: float, y2: float, img_w: float = 640.0, img_h: float = 480.0):
    w = max(0.0, x2 - x1)
    h = max(0.0, y2 - y1)
    if w <= 0 or h <= 0:
        return None
    if img_w > 1.5 and (x2 > 1.5 or y2 > 1.5):
        cx = ((x1 + x2) * 0.5) / img_w
        area_ratio = (w * h) / (img_w * img_h)
    else:
        cx = (x1 + x2) * 0.5
        area_ratio = w * h
    offset_x = (cx - 0.5) * 2.0
    return offset_x, area_ratio


def parse_follow_event(raw_msg: str):
    try:
        data = json.loads(raw_msg)
    except Exception:
        return None
    if not isinstance(data, dict):
        return None

    if set(data.keys()) == {"statuslog"} and isinstance(data.get("statuslog"), dict) and "slam" in data["statuslog"]:
        return None

    for ox_key in ("offsetX", "offset_x", "dx"):
        for ar_key in ("areaRatio", "area_ratio", "area"):
            if ox_key in data and ar_key in data and data[ox_key] is not None and data[ar_key] is not None:
                return float(data[ox_key]), float(data[ar_key])

    candidates = []

    def walk(node):
        if isinstance(node, dict):
            if "slam" in node and len(node) == 1:
                return
            label = str(node.get("label") or node.get("class") or node.get("name") or "").lower()
            box = node.get("bbox") or node.get("box") or node.get("rect")
            if isinstance(box, (list, tuple)) and len(box) == 4:
                candidates.append((label, [float(v) for v in box], node))
            elif all(k in node for k in ("x1", "y1", "x2", "y2")):
                candidates.append((label, [float(node["x1"]), float(node["y1"]), float(node["x2"]), float(node["y2"])], node))
            elif all(k in node for k in ("xmin", "ymin", "xmax", "ymax")):
                candidates.append((label, [float(node["xmin"]), float(node["ymin"]), float(node["xmax"]), float(node["ymax"])], node))
            elif all(k in node for k in ("x", "y", "width", "height")):
                x, y, w, h = float(node["x"]), float(node["y"]), float(node["width"]), float(node["height"])
                candidates.append((label, [x, y, x + w, y + h], node))
            for k, v in node.items():
                if k != "slam":
                    walk(v)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(data)
    if not candidates:
        return None

    matched = [c for c in candidates if TARGET_LABEL and TARGET_LABEL in c[0]]
    pool = matched if matched else candidates

    best = None
    for _, coords, ctx in pool:
        img_w = float(ctx.get("imageWidth") or ctx.get("imgWidth") or ctx.get("width_px") or 640.0)
        img_h = float(ctx.get("imageHeight") or ctx.get("imgHeight") or ctx.get("height_px") or 480.0)
        parsed = _extract_from_box(coords[0], coords[1], coords[2], coords[3], img_w, img_h)
        if parsed and (best is None or parsed[1] > best[1]):
            best = parsed
    return best


def decode_gray_jpeg(jpeg_bytes: bytes):
    try:
        import cv2
        arr = np.frombuffer(jpeg_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_GRAYSCALE)
        if img is not None:
            h, w = img.shape[:2]
            return cv2.resize(img, (320, max(1, int(320 * h / w))))
    except Exception:
        pass
    try:
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(jpeg_bytes)).convert("L")
        w, h = im.size
        im = im.resize((320, max(1, int(320 * h / w))))
        return np.asarray(im, dtype=np.uint8)
    except Exception:
        return None


def fallback_motion_step(prev_gray):
    with urllib.request.urlopen(IMG_URL, timeout=3.0) as resp:
        curr_gray = decode_gray_jpeg(resp.read())

    if curr_gray is None:
        return None, prev_gray
    if prev_gray is None or prev_gray.shape != curr_gray.shape:
        return None, curr_gray

    diff = np.abs(curr_gray.astype(np.float32) - prev_gray.astype(np.float32))
    mask = diff > DIFF_THRESHOLD
    ys, xs = np.where(mask)
    if len(xs) < MIN_CHANGED_PIXELS:
        return None, curr_gray

    h, w = curr_gray.shape
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    area_ratio = ((x1 - x0 + 1) * (y1 - y0 + 1)) / float(w * h)
    if area_ratio < 0.015 or area_ratio > MAX_BLOB_AREA:
        return None, curr_gray

    cx = ((x0 + x1) * 0.5) / float(w)
    offset_x = (cx - 0.5) * 2.0
    return (offset_x, area_ratio), curr_gray


async def ws_listener(state: dict):
    try:
        import websockets
    except ImportError:
        state["ws_available"] = False
        return

    while True:
        if not get_follow_active():
            await asyncio.sleep(0.4)
            continue

        try:
            async with websockets.connect(WS_FOLLOW_URL, open_timeout=2.5, ping_interval=10) as ws:
                state["ws_connected"] = True
                while get_follow_active():
                    try:
                        msg = await asyncio.wait_for(ws.recv(), timeout=0.5)
                    except asyncio.TimeoutError:
                        continue
                    parsed = parse_follow_event(msg)
                    if parsed is not None:
                        state["latest_target"] = parsed
                        state["last_ws_target_time"] = time.monotonic()
        except Exception as exc:
            state["ws_connected"] = False
            state["last_ws_error"] = str(exc)
            await asyncio.sleep(1.0)


async def control_loop():
    state = {
        "ws_available": True,
        "ws_connected": False,
        "latest_target": None,
        "last_ws_target_time": 0.0,
        "last_ws_error": "",
    }
    prev_gray = None
    logged_mode = None

    asyncio.create_task(ws_listener(state))
    print(f"Follow tracker starting: WS {WS_FOLLOW_URL} (fallback {IMG_URL}) -> {RELAY_URL} [label={TARGET_LABEL or 'any'}]")

    while True:
        if not get_follow_active():
            prev_gray = None
            state["latest_target"] = None
            await asyncio.sleep(0.4)
            continue

        now = time.monotonic()
        ws_has_target = state["ws_connected"] and ((now - state["last_ws_target_time"]) < WS_TARGET_STALE_SEC)

        if ws_has_target and state["latest_target"] is not None:
            if logged_mode != "ws":
                print("Using Toadi /events/follow WebSocket target detections")
                logged_mode = "ws"
            ox, ar = state["latest_target"]
            try:
                res = await asyncio.to_thread(send_follow_step, ox, ar)
                print(f"WS TARGET offsetX={ox:+.2f} area={ar:.3f} -> step={res.get('step')}")
            except Exception as exc:
                print(f"Relay error: {exc}")
        else:
            if logged_mode != "fallback":
                print("Using /image/front/img.jpg motion/blob fallback (no WS target stream)")
                logged_mode = "fallback"
            try:
                target, prev_gray = await asyncio.to_thread(fallback_motion_step, prev_gray)
                if target:
                    ox, ar = target
                    res = await asyncio.to_thread(send_follow_step, ox, ar)
                    print(f"CAM MOTION offsetX={ox:+.2f} area={ar:.3f} -> step={res.get('step')}")
                else:
                    print("CAM NO TARGET motion detected")
            except Exception as exc:
                print(f"Fallback tracker error: {exc}")

        await asyncio.sleep(0.45)


def main():
    asyncio.run(control_loop())


if __name__ == "__main__":
    main()
