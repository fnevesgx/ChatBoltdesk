# Replit.md - BoltDesk Chat Application

## Overview

BoltDesk is a comprehensive multichannel customer service platform that integrates WhatsApp, Instagram, Telegram, Facebook, and web chat into a unified interface. The application is built as a full-stack React application with Express.js backend, featuring real-time messaging, ticket management, user authentication, and integration with the RuBOT API for external chat services.

## System Architecture

### Frontend Architecture
- **Framework**: React 19.1.0 with TypeScript
- **State Management**: TanStack React Query for server state, React Context for local state
- **Routing**: Wouter for client-side routing
- **UI Components**: Shadcn/ui components with Radix UI primitives
- **Styling**: Tailwind CSS with custom theme support (light/dark modes)
- **Build Tool**: Vite with custom configuration for aliases and plugins

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Passport.js with local strategy and session management
- **Real-time Communication**: WebSocket integration for live messaging
- **File Handling**: Multer for file uploads with memory storage
- **API Integration**: Axios for external API calls to RuBOT services

### Database Schema
- **Users**: Core user table with authentication and profile data
- **Messages**: Chat messages with support for different media types
- **Contacts**: User contact relationships and metadata
- **Tags**: Labeling system for contact organization
- **Shared Media**: File attachments and media storage
- **Departments**: Organizational structure for user management

## Key Components

### Authentication System
- Local authentication with bcrypt password hashing
- Session-based authentication with Express sessions
- RuBOT API integration for external service authentication
- Session expiration handling with automatic redirects

### Real-time Messaging
- WebSocket service for real-time message delivery
- Message queuing and delivery confirmation
- Audio transcription support via OpenAI Whisper API
- File upload handling for images, audio, and documents

### Multi-language Support
- Internationalization support for Portuguese, English, and Spanish
- Context-based language switching with localStorage persistence
- Comprehensive translation system for UI elements

### UI/UX Features
- Responsive design with mobile-first approach
- Three-column layout (contacts, chat, details) with collapsible panels
- Dark/light theme switching with system preference detection
- Ticket management system with unique identifier generation

## Data Flow

### Message Flow
1. User sends message through chat interface
2. Message validation and processing on frontend
3. WebSocket transmission to server
4. Database persistence via Drizzle ORM
5. Real-time broadcast to connected clients
6. Optional audio transcription processing

### Authentication Flow
1. User credentials submitted to `/api/auth/login`
2. Passport.js validation against database
3. Session creation and cookie setup
4. Optional RuBOT API authentication for external services
5. User data and permissions loaded into React context

### API Integration Flow
1. RuBOT API authentication via base64 encoded credentials
2. Campaign and contact data synchronization
3. Message history retrieval and local caching
4. Real-time webhook processing for external messages

## External Dependencies

### Core Dependencies
- **React**: 19.1.0 (UI library)
- **Express**: Latest (server framework)
- **Drizzle ORM**: Database abstraction layer
- **PostgreSQL**: Primary database
- **Passport.js**: Authentication middleware
- **TanStack React Query**: Server state management
- **Tailwind CSS**: Styling framework
- **Radix UI**: Accessible component primitives

### API Services
- **RuBOT API**: External chat service integration
- **OpenAI Whisper**: Audio transcription service
- **SendGrid**: Email service for notifications

### Development Tools
- **TypeScript**: Type safety and development experience
- **Vite**: Build tool and development server
- **ESBuild**: Production build optimization

## Deployment Strategy

### Environment Configuration
- Development: Local PostgreSQL with hot-reload
- Production: Environment variables for database and API keys
- Build process: Vite frontend build + ESBuild server bundle

### Replit Configuration
- **Modules**: nodejs-20, web, postgresql-16
- **Development**: `npm run dev` with concurrent frontend/backend
- **Production**: `npm run build` followed by `npm run start`
- **Ports**: 5000 (main), 5001 (secondary), 5002 (WebSocket)

### Database Management
- **Migrations**: Drizzle Kit for schema management
- **Seed Data**: Programmatic user and contact creation
- **Backup**: PostgreSQL dump strategies

## Changelog

Changelog:
- June 26, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.