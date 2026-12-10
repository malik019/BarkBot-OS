#!/usr/bin/env bash
set -e

fuser -k 3001/tcp 2>/dev/null || true
fuser -k 5173/tcp 2>/dev/null || true

(cd backend && node server.js) &
BACK_PID=$!

(cd frontend && npm run dev -- --host 0.0.0.0) &
FRONT_PID=$!

trap "kill $BACK_PID $FRONT_PID 2>/dev/null" EXIT
wait
