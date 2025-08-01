#!/bin/bash

# YoPwa Management Script
# Simple commands to manage your deployed app

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

COMPOSE_FILE="docker-compose.prod.yml"

case "$1" in
    "status")
        print_status "📊 Service Status:"
        docker compose -f $COMPOSE_FILE ps
        ;;
    "logs")
        print_status "📋 Showing logs (press Ctrl+C to exit):"
        docker compose -f $COMPOSE_FILE logs -f
        ;;
    "restart")
        print_status "🔄 Restarting services..."
        docker compose -f $COMPOSE_FILE restart
        print_success "✅ Services restarted"
        ;;
    "stop")
        print_status "🛑 Stopping services..."
        docker compose -f $COMPOSE_FILE down
        print_success "✅ Services stopped"
        ;;
    "start")
        print_status "🚀 Starting services..."
        docker compose -f $COMPOSE_FILE up -d
        print_success "✅ Services started"
        ;;
    "rebuild")
        print_status "🔨 Rebuilding and restarting..."
        docker compose -f $COMPOSE_FILE down
        docker compose -f $COMPOSE_FILE build yo-app
        docker compose -f $COMPOSE_FILE up -d
        print_success "✅ Rebuild complete"
        ;;
    "update")
        print_status "⬇️  Pulling latest Caddy image..."
        docker compose -f $COMPOSE_FILE pull caddy
        print_status "🔨 Rebuilding app..."
        docker compose -f $COMPOSE_FILE build yo-app
        print_status "🔄 Restarting services..."
        docker compose -f $COMPOSE_FILE down
        docker compose -f $COMPOSE_FILE up -d
        print_success "✅ Update complete"
        ;;
    "cleanup")
        print_status "🧹 Cleaning up unused Docker resources..."
        docker system prune -f
        print_success "✅ Cleanup complete"
        ;;
    "backup")
        BACKUP_DIR="backups/$(date +%Y%m%d_%H%M%S)"
        print_status "💾 Creating backup in $BACKUP_DIR..."
        mkdir -p "$BACKUP_DIR"
        cp -r data "$BACKUP_DIR/"
        cp Caddyfile "$BACKUP_DIR/" 2>/dev/null || true
        print_success "✅ Backup created in $BACKUP_DIR"
        ;;
    "ssl")
        print_status "🔒 SSL Certificate Status:"
        docker compose -f $COMPOSE_FILE exec caddy caddy list-certificates
        ;;
    *)
        echo "YoPwa Management Script"
        echo ""
        echo "Usage: $0 <command>"
        echo ""
        echo "Commands:"
        echo "  status    - Show service status"
        echo "  logs      - Show and follow logs"
        echo "  restart   - Restart all services" 
        echo "  stop      - Stop all services"
        echo "  start     - Start all services"
        echo "  rebuild   - Rebuild app and restart"
        echo "  update    - Pull latest images and rebuild"
        echo "  cleanup   - Clean up unused Docker resources"
        echo "  backup    - Backup database and config"
        echo "  ssl       - Show SSL certificate status"
        echo ""
        echo "Examples:"
        echo "  $0 status"
        echo "  $0 logs"
        echo "  $0 restart"
        exit 1
        ;;
esac