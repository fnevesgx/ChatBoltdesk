# Boltdesk - Integrated Customer Support Platform

## Overview
Boltdesk is a comprehensive customer support platform designed to unify communication from multiple channels (WhatsApp, Instagram, Telegram, Facebook, and Web Chat) into a single interface. Its primary purpose is to streamline customer interactions, offering real-time messaging, efficient ticket management, contact organization, and multi-language support. The platform aims to enhance customer service operations and improve communication efficiency for businesses.

## Recent Changes (November 2025)

### RuBOT UserIdOut Migration
Completed migration from local numeric user IDs to RuBOT UserIdOut (UUID format) as the canonical user identifier:

**Infrastructure Changes:**
- Extended users table with `rubotUserId` column (unique, nullable)
- Implemented dual-key indexing supporting both legacy numeric IDs and UUIDs
- Created migration script (`server/scripts/migrate-rubot-userids.ts`) to identify users needing backfill
- Provisioned PostgreSQL database with Drizzle ORM

**Authentication Updates:**
- Passport serialization now uses rubotUserId with automatic fallback to numeric ID
- Login flow saves UserIdOut from RuBOT API automatically
- WebSocket authentication accepts both ID formats with strict validation
- API routes support both numeric IDs and rubotUserIds via helper function

**Migration Strategy:**
- Gradual rollout: system supports both ID formats simultaneously
- Users receive rubotUserId on next RuBOT login (automatic)
- Legacy support maintained for backward compatibility
- Clear documentation for administrators

**Security Enhancements:**
- WebSocket authentication validates user existence before connection
- Strict identifier validation prevents undefined/null values
- Invalid tokens/sessions immediately close connections
- Async validation ensures proper error handling

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
-   **Frontend Framework**: React 19 with TypeScript, utilizing Vite for builds.
-   **UI Components**: Tailwind CSS for styling, complemented by shadcn/ui components for a modern and accessible interface.
-   **State Management**: TanStack React Query for server state and React Context for global state management.
-   **Routing**: Lightweight client-side routing handled by Wouter.
-   **Internationalization**: Multi-language support (Portuguese, English, Spanish) with dynamic switching and persistence.

### Technical Implementations
-   **Backend**: Node.js with Express.js, written in TypeScript.
-   **Database**: PostgreSQL managed with Drizzle ORM.
-   **Real-time Communication**: Custom WebSocket server for live messaging and updates.
-   **Authentication**: Passport.js with local strategy and session management, including OAuth integration with RuBOT.
-   **User Identification**: Dual-key system supporting both legacy numeric IDs and RuBOT UserIdOut (UUID format) with automatic migration on login.
-   **API Integration**: Axios for external API interactions, particularly with the RuBOT API.
-   **File Management**: Multer for media uploads and a server-side proxy for secure file downloads.
-   **Email Service**: SendGrid for notifications and feedback.

### Feature Specifications
-   **Multi-channel Integration**: Unified handling of messages from WhatsApp, Instagram, Telegram, Facebook, and a native Web Chat.
-   **Contact Management**: Organization of customer contacts with metadata, tags, and real-time updates.
-   **Message Handling**: Support for various message types including text, media (images, audio, video), and files.
-   **Authentication System**: Secure user authentication with session management and integration with the RuBOT platform for user data synchronization.
-   **Profile Management**: Bidirectional synchronization of user profiles with the RuBOT API, allowing for centralized user data management.

### System Design Choices
-   **Modularity**: Clear separation between frontend and backend concerns.
-   **Scalability**: Designed for potential autoscaling and containerization (Docker support).
-   **Robust Error Handling**: Comprehensive error handling across API integrations and real-time communication.
-   **Data Flow**: Defined data flows for incoming/outgoing messages, authentication, and contact synchronization, ensuring consistency and reliability.

## External Dependencies

-   **RuBOT API**: Primary integration for multi-channel messaging and user data synchronization.
-   **PostgreSQL**: Relational database for data persistence.
-   **SendGrid**: Email service for notifications.
-   **OpenAI Whisper**: (Optional) Audio transcription service.
-   **@tanstack/react-query**: For server state management.
-   **@radix-ui/react-\***: UI component primitives.
-   **drizzle-orm**: Type-safe ORM for database interaction.
-   **express**: Web framework.
-   **passport**: Authentication middleware.
-   **ws**: WebSocket implementation.
-   **axios**: HTTP client.
-   **vite**: Frontend build tool.
-   **tailwindcss**: CSS framework.