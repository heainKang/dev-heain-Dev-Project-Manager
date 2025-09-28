#!/bin/bash

echo "🚀 Starting Dev Project Manager..."

# Check if node_modules exists in both directories
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    cd frontend && npm install && cd ..
fi

# Install concurrently globally if not already installed
if ! command -v concurrently &> /dev/null; then
    echo "📦 Installing concurrently..."
    npm install
fi

echo "🌟 Starting both servers..."
echo "🔗 Frontend: http://localhost:3000"
echo "🔗 Backend: http://localhost:3001"
echo ""

npm start