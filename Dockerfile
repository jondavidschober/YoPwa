# Use Node.js 20 LTS
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (needed for build)
RUN npm ci

# Copy source code
COPY . .

# Replace the main server file with production version for Docker
RUN cp server/index-prod.ts server/index.ts
RUN cp server/routes-sqlite.ts server/routes.ts  
RUN cp server/storage-sqlite.ts server/storage.ts
RUN cp server/simpleAuth-sqlite.ts server/simpleAuth.ts
RUN cp server/db-sqlite.ts server/db.ts

# Build the application (use production version)
RUN npm run build

# Remove dev dependencies to reduce image size
RUN npm ci --only=production

# Create SQLite directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 5000

# Set environment variables
ENV NODE_ENV=production
ENV DATABASE_URL=file:/app/data/yo.db
ENV SESSION_SECRET=yo-super-secret-key-change-this-in-production

# Start the application  
CMD ["node", "dist/index.js"]