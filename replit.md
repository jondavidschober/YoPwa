# Yo App - Real-time Messaging Application

## Overview

This is a full-stack real-time messaging application called "Yo" that allows users to send simple "Yo" messages to their friends. The application is built with a modern web stack featuring React frontend, Express backend, PostgreSQL database, and WebSocket integration for real-time communication.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript for the user interface
- **Vite** as the build tool and development server
- **TailwindCSS** for styling with a custom design system
- **shadcn/ui** component library for consistent UI components
- **React Router (wouter)** for client-side routing
- **TanStack Query** for server state management and API caching
- **Progressive Web App (PWA)** capabilities with service worker

### Backend Architecture
- **Express.js** server with TypeScript
- **RESTful API** design with WebSocket support for real-time features
- **Session-based authentication** using Replit Auth OIDC
- **PostgreSQL** session storage with connect-pg-simple
- **WebSocket Server** for real-time message notifications

### Database Design  
- **Dual Database Support**: PostgreSQL (Replit) + SQLite (self-hosted)
- **Drizzle ORM** for type-safe database operations across both systems
- **SQLite for Self-hosting**: Zero-config local database with file persistence
- Schema includes users, friendships, yo_messages, and sessions tables
- Supports friendship requests with pending/accepted status
- Message read/unread tracking

## Key Components

### Authentication System
- **Simple Demo Authentication** for easy self-hosting
- **Session management** with configurable storage (memory/SQLite)
- **Middleware protection** for authenticated routes
- User profile management with email-based friend discovery
- **Self-hosted Ready**: Docker + SQLite for zero-dependency deployment

### Real-time Communication
- **WebSocket server** for instant message delivery
- **Push notifications** support via service worker
- **Real-time friend status** updates
- **Unread message counters** with live updates

### Core Features
- **Friend Management**: Add friends by email, accept/decline requests
- **Yo Messaging**: Send simple "Yo" messages to friends
- **Activity Feed**: View recent messages and friend activity
- **User Statistics**: Track sent/received messages and friend counts
- **Mobile-First Design**: Responsive layout optimized for mobile devices

## Data Flow

1. **User Authentication**: Users authenticate via Replit Auth OIDC
2. **Session Management**: Sessions stored in PostgreSQL with automatic cleanup
3. **Friend Discovery**: Users can add friends by email address
4. **Real-time Messaging**: WebSocket connections enable instant message delivery
5. **Data Persistence**: All user data, friendships, and messages stored in PostgreSQL
6. **Client State**: TanStack Query manages API responses and caching

## External Dependencies

### Production Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL database connectivity
- **drizzle-orm**: Type-safe ORM for database operations
- **@radix-ui/***: Accessible UI primitive components
- **@tanstack/react-query**: Server state management
- **passport & openid-client**: Authentication handling
- **ws**: WebSocket implementation

### Development Tools
- **Vite**: Fast development server and build tool
- **TypeScript**: Type safety across the stack
- **TailwindCSS**: Utility-first CSS framework
- **PostCSS**: CSS processing pipeline

## Deployment Strategy

### Build Process
- **Frontend**: Vite builds React app to `dist/public`
- **Backend**: esbuild bundles Express server to `dist/index.js`
- **Database**: Drizzle migrations handle schema updates

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string (required)
- **SESSION_SECRET**: Session encryption key (required)
- **REPLIT_DOMAINS**: Allowed authentication domains
- **ISSUER_URL**: OIDC provider URL (defaults to Replit)

### Hosting Requirements
- **Node.js** runtime environment
- **PostgreSQL** database instance
- **WebSocket** support for real-time features
- **HTTPS** required for secure authentication and PWA features

The application follows a modern full-stack architecture with emphasis on real-time communication, type safety, and user experience. The modular design allows for easy feature extension and maintenance.