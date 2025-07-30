#!/bin/bash

# Yo App Self-Hosted Startup Script

echo "🟣 Starting Yo App (Self-Hosted Version)"

# Check if data directory exists
if [ ! -d "./data" ]; then
    echo "📁 Creating data directory..."
    mkdir -p ./data
fi

# Set default environment variables
export NODE_ENV="${NODE_ENV:-production}"
export DATABASE_URL="${DATABASE_URL:-file:./data/yo.db}"
export SESSION_SECRET="${SESSION_SECRET:-$(openssl rand -hex 32 2>/dev/null || echo 'yo-default-secret-change-this')}"
export PORT="${PORT:-5000}"

echo "📊 Configuration:"
echo "   Environment: $NODE_ENV"
echo "   Database: $DATABASE_URL"
echo "   Port: $PORT"
echo "   Session Secret: [HIDDEN]"

# Check if build exists
if [ ! -d "./dist" ]; then
    echo "🔨 Building application..."
    npm run build
fi

echo "🚀 Starting server..."
node dist/index.js