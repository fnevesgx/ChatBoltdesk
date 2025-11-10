# Boltdesk - Integrated Customer Support Platform

## Overview
Boltdesk is a comprehensive customer support platform designed to unify communication from multiple channels (WhatsApp, Instagram, Telegram, Facebook, and Web Chat) into a single interface. Its primary purpose is to streamline customer interactions, offering real-time messaging, efficient ticket management, contact organization, and multi-language support. The platform aims to enhance customer service operations and improve communication efficiency for businesses.

## Recent Changes (November 2025)

### RuBOT UserIdOut Migration
Completed migration from local numeric user IDs to RuBOT UserIdOut (UUID format) as the canonical user identifier:

**Infrastructure Changes:**
- Extended users schema with `rubotUserId` field (unique, nullable)
- Implemented dual-key indexing in MemStorage supporting both legacy numeric IDs and UUIDs
- System uses in-memory storage (MemStorage) - data resets on server restart
- Users receive rubotUserId automatically on RuBOT login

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
-   **Storage**: In-memory storage (MemStorage) - all data resets on server restart.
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
-   **Webhook Notifications**: Production server can send notifications to connected users via webhook endpoint with secure authentication.

### Contact Management API Integration
**Critical API Requirements:**
- Contact search endpoint requires **6 mandatory parameters** in **specific order**
- Parameter names must be in **English** (not Portuguese)
- **All 6 search fields must ALWAYS be sent**, even when empty
- **Parameter Order** (MUST be preserved):
  1. `ContactNumber` - Contact phone number
  2. `ContactName` - Contact name/alias
  3. `ContactOriginService` - Service origin (**SPECIAL RULE: send "0" when empty**)
  4. `ContacServicetNumber` - Service number (note: intentional typo in API)
  5. `ContactLastUser` - Last user/attendant
  6. `ContactTag` - Contact tag
  7. `OrderBy` - Sort order (default: "1")
  8. `Skip` - Pagination offset (default: 0)
  9. `Count` - Items per page (default: 20)

**Implementation Details:**
- Query string constructed manually to preserve parameter order
- URLSearchParams NOT used to avoid alphabetical reordering
- Frontend, backend, and BoltApiService all enforce these rules
- Special handling: `ContactOriginService` sends "0" instead of empty string when no value provided

**Contact Details View/Edit Feature:**
- Implemented separate "Visualizar" and "Editar" buttons in Contacts Management grid
- Desktop view: Two ghost buttons side-by-side in actions column
- Mobile view: Two icon-only ghost buttons
- ContactDetailsDialog supports `initialMode` prop ("view" or "edit")
- View mode: Read-only display with "Editar" button to switch to edit mode
- Edit mode: Editable fields (name, service number, last user, tag) with "Salvar"/"Cancelar" buttons
- Contact number is always read-only (cannot be edited)

**Known Issue: API RuBOT Contact Details 404:**
- **Symptom**: GET `/Contact/{campanhaGuid}/{contactId}` returns HTTP 200 but with empty contact and error message "Contato não localizado com o ID informado"
- **Context**: Same `id_contato` (UUID) appears correctly in list endpoint but fails in details endpoint
- **Current implementation**: 
  - Endpoint: `GET https://desenvolvimento.rubot.com.br/desenvolvimento/Boltapi/chat/v1/Contact/{campanhaGuid}/{contactId}`
  - Using `id_contato` field from list response as `contactId` parameter
- **Error handling**: 
  - Backend logs debug info (contactId, campanhaGuid, userGuid)
  - Backend returns 404 status when Contact is empty
  - Frontend shows user-friendly error message with contact ID for debugging
- **Possible causes**:
  1. API expects different identifier (e.g., `id_atendimento`, `numero_contato`, or another GUID field)
  2. API requires additional context parameters not currently sent
  3. Mismatch between list and detail endpoints' identifier formats
- **Next diagnostic steps**:
  1. Test cURL with each candidate identifier from list response
  2. Verify API documentation or contact RuBOT support for correct identifier
  3. Check if detail endpoint requires campaign context in different format
  4. Confirm if contact must be in specific state/status to be retrieved via details endpoint

### Webhook Notifications System
**Production Server Integration:**
- Endpoint: `POST /api/webhooks/notifications`
- Authentication: Header `X-Webhook-Secret` must match `WEBHOOK_SECRET` environment variable
- Payload Schema:
  ```json
  {
    "userIds": ["uuid1", "uuid2", ...],  // Array of UUIDs (rubotUserId format) - REQUIRED
    "message": "Custom notification message",  // Optional string
    "data": { "key": "value" }  // Optional object with additional data
  }
  ```

**Response Format:**
```json
{
  "success": true,
  "total": 3,
  "notified": 2,
  "offline": 1,
  "invalid": 0,
  "details": {
    "notifiedUsers": ["uuid1", "uuid2"],
    "offlineUsers": ["uuid3"],
    "invalidUsers": []
  }
}
```

**Behavior:**
- Validates webhook secret before processing
- Validates payload schema (userIds must be valid UUIDs)
- Checks each user exists in the system
- Finds active WebSocket connections for each user
- Sends notification to all active connections
- Returns detailed report of delivery status

**WebSocket Notification Format:**
```json
{
  "type": "webhook_notification",
  "message": "Você tem uma nova notificação",
  "data": {},
  "timestamp": "2025-11-09T20:37:00.000Z"
}
```

**Client-Side Handling:**
- WebSocket client receives webhook_notification events
- Automatically invalidates React Query caches:
  - Contact list query: `/api/users/:userId/contacts`
  - All message queries: `["messages"]`
- Chat list and message threads refresh automatically
- Works for both active and inactive contacts

**Status Codes:**
- `200 OK`: Webhook processed successfully (check response for per-user status)
- `400 Bad Request`: Invalid payload schema
- `401 Unauthorized`: Missing or invalid webhook secret
- `500 Internal Server Error`: Server error during processing

### System Design Choices
-   **Modularity**: Clear separation between frontend and backend concerns.
-   **Scalability**: Designed for potential autoscaling and containerization (Docker support).
-   **Robust Error Handling**: Comprehensive error handling across API integrations and real-time communication.
-   **Data Flow**: Defined data flows for incoming/outgoing messages, authentication, and contact synchronization, ensuring consistency and reliability.

## External Dependencies

-   **RuBOT API**: Primary integration for multi-channel messaging and user data synchronization.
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