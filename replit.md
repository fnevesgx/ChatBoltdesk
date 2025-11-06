# Boltdesk - Integrated Customer Support Platform

## Overview

Boltdesk is a comprehensive customer support platform that integrates multiple communication channels (WhatsApp, Instagram, Telegram, Facebook, and Web Chat) into a unified interface. The application provides real-time messaging, ticket management, contact organization, and multi-language support. It features a modern React-based frontend with a Node.js/Express backend, using PostgreSQL for data persistence and WebSocket for real-time communication.

## System Architecture

### Frontend Architecture
- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite for development and production builds
- **UI Framework**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack React Query for server state, React Context for global state
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS with CSS variables for theming
- **Icons**: Lucide React icons with custom SVG components

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Passport.js with local strategy and session management
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Real-time Communication**: WebSocket server for live messaging
- **External API Integration**: Axios for HTTP requests to RuBOT API
- **File Upload**: Multer for handling media uploads
- **Email Service**: SendGrid for feedback and notifications

### Database Schema Design
- **Users**: User accounts with profile information and RuBOT authentication data
- **Contacts**: Customer contacts with metadata and channel source information
- **Messages**: Chat messages with support for text, media, and file attachments
- **Tags**: Categorization system for contacts and conversations
- **Departments**: Organizational structure for user management
- **Shared Media**: File and media storage references

## Key Components

### Authentication System
- **Local Authentication**: Username/password authentication with bcrypt hashing
- **Session Management**: Express-session with PostgreSQL session store
- **RuBOT Integration**: OAuth integration with external RuBOT platform
- **Session Expiration Handling**: Automatic redirect to login on session expiry

### Real-time Communication
- **WebSocket Service**: Custom WebSocket implementation for real-time messaging
- **Message Broadcasting**: Real-time message delivery between users
- **Connection Management**: Automatic reconnection and heartbeat monitoring
- **Error Handling**: Comprehensive error handling for connection issues

### Multi-channel Support
- **WhatsApp Integration**: Through RuBOT API for message sending/receiving
- **Instagram**: Direct message support via RuBOT platform
- **Telegram**: Bot integration for customer communication
- **Facebook**: Messenger integration through RuBOT
- **Web Chat**: Native web-based chat widget

### Internationalization
- **Multi-language Support**: Portuguese (Brazil), English (US), Spanish (Spain)
- **Dynamic Language Switching**: Real-time language switching without page reload
- **Browser Detection**: Automatic language detection based on browser preferences
- **Persistent Preferences**: Language settings stored in localStorage

## Data Flow

### Message Flow
1. **Incoming Messages**: External channels → RuBOT API → Boltdesk backend → WebSocket → Frontend
2. **Outgoing Messages**: Frontend → Backend API → RuBOT API → External channels
3. **Internal Messages**: Frontend → WebSocket → Backend → Database → Broadcast to connected clients

### Authentication Flow
1. **User Login**: Frontend → Backend authentication → Session creation → RuBOT OAuth (if configured)
2. **Session Validation**: Middleware checks session validity on each protected route
3. **Token Refresh**: Automatic token refresh for RuBOT integration
4. **Logout**: Session destruction and WebSocket disconnection

### Contact Management
1. **Contact Synchronization**: Periodic sync with RuBOT API for contact updates
2. **Local Storage**: Contacts cached locally with metadata
3. **Real-time Updates**: WebSocket broadcasts for contact status changes
4. **Filtering**: Client-side filtering by status, tags, and channels

## External Dependencies

### Core Dependencies
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/react-***: Accessible UI component primitives
- **drizzle-orm**: Type-safe database ORM
- **express**: Web framework for Node.js
- **passport**: Authentication middleware
- **ws**: WebSocket implementation
- **axios**: HTTP client for API requests

### Development Dependencies
- **typescript**: Type checking and compilation
- **vite**: Build tool and development server
- **tailwindcss**: Utility-first CSS framework
- **@types/***: TypeScript type definitions

### External APIs
- **RuBOT API**: Primary integration for multi-channel messaging
- **SendGrid**: Email service for notifications and feedback
- **OpenAI Whisper**: Audio transcription service (optional)

## Deployment Strategy

### Production Build
- **Frontend**: Vite builds optimized static assets to `dist/public`
- **Backend**: ESBuild compiles TypeScript server code to `dist/index.js`
- **Database**: Drizzle migrations manage schema changes
- **Static Files**: Served from `server/public` directory

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string
- **SESSION_SECRET**: Express session encryption key
- **OPENAI_API_KEY**: OpenAI API key for transcription (optional)
- **SENDGRID_API_KEY**: SendGrid API key for email services
- **WEBHOOK_TOKEN**: Security token for webhook authentication

### Deployment Targets
- **Replit**: Configured for automatic deployment with autoscaling
- **Docker**: Containerization support for cloud deployment
- **Traditional Hosting**: Standard Node.js hosting compatible

## Changelog

- November 6, 2025: Added UserIdOld field to profile management
  - Added UserIdOld field to RubotUserData interface for complete user identification
  - Updated BoltApiService.getUserById to retrieve and return UserIdOld from RuBOT API
  - Added UserIdOld as last field in Edit Profile dialog (read-only, small font)
  - Replaced local database id with UserIdOld in ServerSidebar avatar menu
  - UserIdOld now displayed consistently across profile views (Edit Profile form and avatar menu)
  - Field styling: small font (text-xs), gray color, read-only access
  - Data flow: RuBOT API → clientSettings.rubotUserData → UI components

- November 5, 2025: Implemented ReturnUserbyId API integration in login flow
  - Added automatic call to GET /User/{UserId} after successful aprLoginRubot authentication
  - User data from RuBOT API now fetched and stored in clientSettings.rubotUserData
  - Local user fields (fullName, nickname, email, phone, countryCode, avatar) automatically synced with RuBOT data
  - Created useRubotUserData hook for easy access to RuBOT user data in frontend components
  - Complete user context available after login with fields:
    - UserName: Full name from RuBOT
    - UserNickName: Nickname from RuBOT
    - UserEmail: Email address
    - UserCountryPhone: Country phone code (numeric)
    - UserNumberWhatsapp: WhatsApp number
    - URLAvatar: Avatar URL (from AWS S3 via RuBOT)
    - UserAdministrator: Administrator status
    - UserDepartment: Department name
    - UserProfileName: Profile/role name
  - Login flow: aprLoginRubot → ReturnUserbyId → Update local user → Create session
  - Graceful error handling: login continues even if ReturnUserbyId fails

- November 5, 2025: Implemented complete avatar upload system with RuBOT integration
  - Created POST /api/upload/avatar endpoint with Multer for file handling
  - Configured disk storage in server/public/uploads/avatars/ directory
  - Added express.static middleware to serve uploaded avatars publicly
  - File validation: max 5MB, accepts JPEG, PNG, GIF formats
  - Frontend shows preview immediately on file selection but doesn't upload yet
  - Upload only happens when user clicks "Save" button (not on file selection)
  - Public URL sent to RuBOT API (URLAvatar field) which downloads and uploads to AWS S3
  - Safe cleanup mechanism: old avatar files deleted only after successful update
  - User-friendly upload info message: "Formatos aceitos: JPEG, PNG, GIF (máx. 5MB)"
  - Complete flow: File selection → Preview → Save button → Upload → Public URL → RuBOT API → AWS S3 → Profile updated
  - Error handling at all stages with user notifications
  - No toast notification on file selection (only on save success/error)

- November 5, 2025: Improved profile form UX with field reordering and toggle switch
  - Reorganized form fields: Country Code and WhatsApp now positioned directly below Email field
  - Transformed Administrator field from read-only input to toggle switch (on/off button)
  - New field order: Avatar → Full Name → Nickname → Email → Country Code → WhatsApp → Administrator (toggle) → Department → Profile Name
  - Administrator toggle is disabled (read-only) but provides better visual feedback
  - Updated skeleton loader to match new field layout with toggle switch placeholder
  - Implemented robust `isAdministrator` helper function that handles multiple value types:
    - Boolean: true/false (primary type from RuBOT API)
    - Number: 1 or 2 considered as true
    - String: Normalizes and checks against Set of truthy values ('s', 'sim', 'yes', 'y', 'true', 't', '1', '2', 'on', 'ativo', 'active')
    - Case-insensitive with trim() for reliable value parsing
  - Updated TypeScript types for administrator field to support `boolean | number | string` for type safety

- November 4, 2025: Enhanced profile management with additional read-only RuBOT fields
  - Added 3 new read-only fields to profile display: UserAdministrator, UserDepartment, UserProfileName
  - Updated BoltApiService.getUserById to fetch and return new fields
  - Enhanced EditProfileDialogReact19 to display these fields as non-editable inputs
  - Added translations for new fields (administrator, department, profileName) in PT-BR, EN-US, ES-ES
  - Updated skeleton loader to include placeholders for new fields
  - Fixed phone mask application to ensure proper formatting when loading data from RuBOT API
  - Profile data now shows complete user access information from RuBOT system

- November 3, 2025: Integrated RuBOT User API endpoints for bidirectional profile synchronization
  - Added getUserById and updateUserById methods to BoltApiService
  - Created GET /api/users/:id/rubot endpoint to fetch latest user data from RuBOT API
  - EditProfileDialog now loads fresh data from RuBOT API when opened
  - Profile updates sync automatically with RuBOT API when user has integration enabled
  - Maps Boltdesk fields to RuBOT API format:
    - fullName ↔ UserName
    - nickname ↔ UserNickName
    - countryCode ↔ UserCountryPhone (converts "+55" to 55)
    - phone ↔ UserNumberWhatsapp
    - avatar ↔ URLAvatar
    - administrator ↔ UserAdministrator (read-only)
    - department ↔ UserDepartment (read-only)
    - profileName ↔ UserProfileName (read-only)
  - API endpoints used:
    - GET /Boltapi/chat/v1/User/{UserId} - Retrieve user data
    - POST /Boltapi/chat/v1/User/{UserId}/Update - Update user data
  - Error handling ensures local updates succeed even if RuBOT sync fails
  - Graceful fallback to local data when RuBOT API is unavailable
  - Global authentication error handling for RuBOT API:
    - BoltApiService now treats both 401 and 403 as authentication errors
    - Detects "acesso negado" and "access denied" messages
    - handleApiError middleware returns 401 with SESSION_EXPIRED error
    - All RuBOT API endpoints use consistent error handling
    - Clear error messages guide users to re-login when session expires
  - User notifications for authentication errors:
    - EditProfileDialog displays toast notification when RuBOT API returns access denied (403/401)
    - Toast message uses translated strings (accessDenied.title and accessDenied.description)
    - User informed that token lacks permission to access the API resource
    - Profile editing continues with local data when RuBOT sync fails
  - Loading state management:
    - Skeleton loader displays while fetching fresh data from RuBOT API
    - Prevents flash of stale data when dialog opens
    - Smooth transition from loading to populated form
    - Loading state properly resets when dialog closes

- November 2, 2025: Fixed profile edit dialog to properly reload user data
  - Added useEffect hook to reset form values when dialog opens or user data changes
  - This ensures saved values are displayed correctly when reopening the profile dialog
  - Country selector, nickname, and WhatsApp phone fields now persist correctly across dialog sessions
  - Fixed Popover modal conflict that was closing the dialog when clicking country selector

- August 21, 2025: Enhanced media handling and download functionality
  - Fixed message type mapping for RuBOT API with "file" type support in tipo_midia_mensagem
  - Improved MessageBubble component to display different media types distinctly
  - Added visual components for images, audio, video, and file messages
  - Fixed file name display for PDF and document attachments
  - Enhanced media URL handling with fallback to texto_mensagem field
  - Implemented MediaModal for expanded viewing without opening new tabs
  - Added download functionality with proxy endpoint to handle CORS issues
  - Created /api/download endpoint for secure file downloads through server
  - Added download buttons with hover effects for all media types
  - Multiple fallback strategies for download: proxy → direct fetch → new tab

- June 26, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.