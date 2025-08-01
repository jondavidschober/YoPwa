#!/bin/bash

# YoPwa Simple Deployment Script
# Usage: ./deploy.sh yourdomain.com [email@example.com]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if domain is provided
if [ -z "$1" ]; then
    print_error "Usage: $0 <domain> [email]"
    print_error "Example: $0 myapp.example.com admin@example.com"
    exit 1
fi

DOMAIN=$1
EMAIL=${2:-"admin@${DOMAIN}"}

print_status "🚀 Starting YoPwa deployment for domain: $DOMAIN"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is available
if ! docker compose version &> /dev/null; then
    print_error "Docker Compose is not available. Please install Docker Compose."
    exit 1
fi

# Generate session secret if not already set
if [ -z "$SESSION_SECRET" ]; then
    export SESSION_SECRET=$(openssl rand -base64 32)
    print_status "Generated new session secret"
fi

# Create Caddyfile from template
print_status "📝 Creating Caddyfile for domain: $DOMAIN"
export DOMAIN=$DOMAIN
envsubst < Caddyfile.template > Caddyfile

# Create data directory if it doesn't exist
print_status "📁 Creating data directory"
mkdir -p data

# Set proper permissions
print_status "🔐 Setting permissions"
chmod 755 data

# Pull latest images
print_status "⬇️  Pulling Docker images"
docker compose -f docker-compose.prod.yml pull caddy

# Build the application
print_status "🔨 Building application"
docker compose -f docker-compose.prod.yml build yo-app

# Stop any existing containers
print_status "🛑 Stopping existing containers"
docker compose -f docker-compose.prod.yml down

# Start the services
print_status "🚀 Starting services"
docker compose -f docker-compose.prod.yml up -d

# Wait for services to be healthy
print_status "⏳ Waiting for services to start..."
sleep 5

# Check if services are running
if docker compose -f docker-compose.prod.yml ps | grep -q "Up"; then
    print_success "✅ Services are running!"
else
    print_error "❌ Failed to start services. Check logs with: docker compose -f docker-compose.prod.yml logs"
    exit 1
fi

# Show status
print_status "📊 Service Status:"
docker compose -f docker-compose.prod.yml ps

echo ""
print_success "🎉 Deployment complete!"
echo ""
print_status "Your YoPwa app is now running at:"
print_success "🌐 https://$DOMAIN"
echo ""
print_status "Caddy will automatically obtain SSL certificates from Let's Encrypt."
print_status "This may take a few minutes on first run."
echo ""
print_status "Useful commands:"
echo "  📊 View logs:     docker compose -f docker-compose.prod.yml logs -f"
echo "  🔄 Restart:       docker compose -f docker-compose.prod.yml restart"
echo "  🛑 Stop:          docker compose -f docker-compose.prod.yml down"
echo "  📈 Status:        docker compose -f docker-compose.prod.yml ps"
echo ""
print_warning "⚠️  Make sure your domain $DOMAIN points to this server's IP address!"
print_warning "⚠️  Ports 80 and 443 must be open on your firewall."
echo ""
print_status "Session Secret: $SESSION_SECRET"
print_warning "💾 Save this session secret somewhere safe!"