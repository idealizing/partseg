#!/bin/bash
# Start development server

set -e

# Load environment
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Start backend
echo "Starting backend..."
cd backend
python main.py &
BACKEND_PID=$!

# Start frontend
echo "Starting frontend..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

# Wait
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
