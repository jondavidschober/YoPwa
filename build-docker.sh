#!/bin/bash

# Build script for Yo App Docker deployment

echo "🟣 Building Yo App Docker Image"

# Create data directory for SQLite
mkdir -p ./data

echo "🔨 Building Docker image..."
docker build -t yo-app:latest .

if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully!"
    echo ""
    echo "🚀 To run the app:"
    echo "   docker-compose up -d"
    echo ""
    echo "📱 Access at: http://localhost:5000"
    echo "🔍 View logs: docker-compose logs -f yo-app"
    echo "⏹️  Stop app: docker-compose down"
else
    echo "❌ Docker build failed!"
    exit 1
fi