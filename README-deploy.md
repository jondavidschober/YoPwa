# YoPwa Simple Deployment 🚀

Dead simple deployment for YoPwa with automatic HTTPS using Let's Encrypt. Just like [Thruster](https://github.com/basecamp/thruster) but for Node.js apps!

## Quick Start

1. **Point your domain to your server's IP address**
2. **Run the deployment script:**

```bash
./deploy.sh yourdomain.com
```

That's it! Your app will be running with automatic HTTPS at `https://yourdomain.com`

## What This Does

- 🚀 Builds and runs your YoPwa app in Docker
- 🔒 Automatically obtains SSL certificates from Let's Encrypt
- 🌐 Sets up Caddy as a reverse proxy with HTTP/2
- 🔄 Configures automatic restarts
- 📊 Adds health checks
- 🛡️ Applies security headers
- 💨 Enables gzip compression
- 📁 Handles static asset caching

## Requirements

- Docker and Docker Compose installed
- Domain name pointing to your server's public IP
- Ports 80 and 443 open on your firewall

## Usage

### Deploy

```bash
# Basic deployment
./deploy.sh myapp.example.com

# With custom email for Let's Encrypt
./deploy.sh myapp.example.com admin@myapp.example.com
```

### Manage Your App

```bash
# Check status
./manage.sh status

# View logs
./manage.sh logs

# Restart services
./manage.sh restart

# Stop everything
./manage.sh stop

# Update and rebuild
./manage.sh update

# Create backup
./manage.sh backup

# Check SSL certificates
./manage.sh ssl
```

## Files Created

- `docker-compose.prod.yml` - Production Docker Compose configuration
- `Caddyfile` - Caddy reverse proxy configuration (auto-generated)
- `deploy.sh` - Main deployment script
- `manage.sh` - Management utility script

## Environment Variables

The deploy script automatically generates a secure session secret. You can also set:

```bash
export SESSION_SECRET="your-custom-secret"
./deploy.sh yourdomain.com
```

## Troubleshooting

### Check if services are running

```bash
./manage.sh status
```

### View logs

```bash
./manage.sh logs
```

### Common issues

1. **Domain not pointing to server**: Make sure your DNS A record points to your server's IP
2. **Firewall blocking ports**: Ensure ports 80 and 443 are open
3. **Let's Encrypt rate limits**: If you hit rate limits, wait an hour and try again

### Manual Docker commands

```bash
# View all containers
docker compose -f docker-compose.prod.yml ps

# View logs for specific service
docker compose -f docker-compose.prod.yml logs caddy
docker compose -f docker-compose.prod.yml logs yo-app

# Rebuild just the app
docker compose -f docker-compose.prod.yml build yo-app

# Force recreate everything
docker compose -f docker-compose.prod.yml up -d --force-recreate
```

## Architecture

```
Internet → Caddy (Port 80/443) → YoPwa App (Port 5000)
           ↓
      Let's Encrypt SSL
      Gzip Compression
      Security Headers
      Static Asset Caching
```

## Security Features

- Automatic HTTPS with Let's Encrypt
- HSTS headers for secure connections
- XSS protection headers
- Content type sniffing prevention
- Clickjacking protection
- Secure referrer policy

## Performance Features

- HTTP/2 support via Caddy
- Gzip compression for all content
- Long-term caching for static assets
- Efficient reverse proxy setup

---

**That's it!** Your YoPwa app is now running with enterprise-grade reliability and security. 🎉
