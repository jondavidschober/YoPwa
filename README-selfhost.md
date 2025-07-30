# Yo App - Self-Hosted Setup

A simple, self-hosted version of the Yo messaging app with SQLite database and Docker support.

## Features

- 🟣 **Authentic Yo Experience**: Colorful friend list, one-tap messaging
- 🔔 **Real-time Notifications**: WebSocket + Push notifications
- 📱 **PWA Ready**: Install as mobile/desktop app
- 🗄️ **SQLite Database**: No external database required
- 🐳 **Docker Support**: Easy deployment and scaling

## Quick Start

### Option 1: Docker (Recommended)

1. **Clone and build:**
   ```bash
   git clone <your-repo>
   cd yo-app
   docker-compose up -d
   ```

2. **Access the app:**
   - Open http://localhost:5000
   - Login with any email address
   - Start sending Yos!

### Option 2: Manual Setup

1. **Requirements:**
   - Node.js 18+
   - npm or yarn

2. **Install and run:**
   ```bash
   npm install
   npm run build
   npm start
   ```

3. **Environment variables:**
   ```bash
   export DATABASE_URL="file:./data/yo.db"
   export SESSION_SECRET="your-secret-key"
   export NODE_ENV="production"
   ```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite database path | `file:./data/yo.db` |
| `SESSION_SECRET` | Session encryption key | Auto-generated |
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `5000` |

### Docker Compose

Edit `docker-compose.yml` to customize:

```yaml
environment:
  - DATABASE_URL=file:/app/data/yo.db
  - SESSION_SECRET=your-super-secret-key
  - PORT=5000
ports:
  - "5000:5000"  # Change left port for external access
volumes:
  - ./data:/app/data  # Persistent database storage
```

## Usage

1. **Login**: Enter any email address (creates account automatically)
2. **Add Friends**: Use the "Add Friend" button, enter friend's email
3. **Send Yos**: Tap any colorful friend row to send a Yo
4. **Real-time**: Notifications appear instantly via WebSocket
5. **PWA**: Install as app on mobile/desktop for best experience

## Data Storage

- **Database**: SQLite file stored in `./data/yo.db`
- **Sessions**: In-memory (can be upgraded to SQLite sessions)
- **Backups**: Simply copy the `./data/` directory

## Deployment

### Production Deployment

```bash
# Build the app
npm run build

# Start with PM2 (recommended)
npm install -g pm2
pm2 start dist/index.js --name yo-app

# Or start directly
npm start
```

### Reverse Proxy (Nginx)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

## Troubleshooting

### Common Issues

1. **Database locked**: Stop all instances before starting
2. **Port in use**: Change port in docker-compose.yml or environment
3. **WebSocket issues**: Check firewall and proxy configuration
4. **Storage issues**: Ensure `./data` directory is writable

### Logs

```bash
# Docker logs
docker-compose logs -f yo-app

# Manual logs
npm start 2>&1 | tee yo-app.log
```

### Health Check

Visit `http://localhost:5000/api/auth/user` - should return 401 (normal when not logged in)

## Security Notes

- Change `SESSION_SECRET` in production
- Use HTTPS in production (required for PWA features)
- Consider setting up backups for `./data/` directory
- Rate limiting can be added for API endpoints

## Development

```bash
# Development mode
npm run dev

# Database operations
npm run db:push  # Apply schema changes
```

## License

MIT License - Feel free to modify and distribute!