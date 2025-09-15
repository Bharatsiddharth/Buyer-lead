# Buyer Lead Intake CRM

A professional real estate buyer lead management system built with Next.js, Supabase, and TypeScript.

## Features

- **Lead Management**: Create, view, edit, and track buyer leads
- **Advanced Search & Filtering**: Real-time search with multiple filter options
- **CSV Import/Export**: Bulk import leads and export filtered data
- **History Tracking**: Complete audit trail of all lead changes
- **Authentication**: Secure user authentication with Supabase
- **Rate Limiting**: Built-in protection against abuse
- **Responsive Design**: Works seamlessly on desktop and mobile

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL), Row Level Security (RLS)
- **Validation**: Zod for client and server-side validation
- **UI Components**: shadcn/ui components
- **Authentication**: Supabase Auth

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- A Supabase project

### Environment Variables

Create a `.env.local` file with the following variables:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/buyers
\`\`\`

### Installation

1. Clone the repository
2. Install dependencies: `npm install`
3. Run database migrations (execute SQL scripts in `/scripts` folder in Supabase)
4. Start development server: `npm run dev`

## Database Schema

### Core Tables

- **buyers**: Main lead data with comprehensive validation
- **buyer_history**: Audit trail for all changes
- **profiles**: User profile information
- **rate_limits**: Rate limiting for API protection

### Key Features

- **Row Level Security (RLS)**: All tables protected with appropriate policies
- **Data Validation**: Database-level constraints match application validation
- **Audit Trail**: Complete history of all lead modifications
- **Ownership Model**: Users can read all leads but only modify their own

## Design Decisions

### Validation Strategy
- **Client-side**: Zod schemas for immediate feedback
- **Server-side**: Same Zod schemas for security
- **Database-level**: Constraints as final safety net

### SSR vs Client Rendering
- **List pages**: Server-side rendering for SEO and performance
- **Forms**: Client-side for rich interactivity
- **Search/Filters**: URL-synced state for bookmarkable results

### Ownership Enforcement
- **Read access**: All authenticated users can view all leads
- **Write access**: Users can only modify leads they created
- **Admin override**: Can be easily added by modifying RLS policies

## API Endpoints

- `GET /buyers` - List leads with filtering and pagination
- `POST /api/buyers` - Create new lead (with rate limiting)
- `GET /api/export` - Export filtered leads as CSV
- `POST /buyers/import` - Import leads from CSV

## Security Features

- **Authentication**: Required for all operations
- **Rate Limiting**: 10 requests per minute per user/IP
- **Input Validation**: Comprehensive validation on all inputs
- **SQL Injection Protection**: Parameterized queries via Supabase
- **XSS Protection**: React's built-in escaping + CSP headers

## Testing

The application includes:
- Input validation tests for the Zod schemas
- CSV parsing and validation logic
- Error boundary for graceful error handling

## Deployment

The app is designed for deployment on Vercel with Supabase:

1. Push to GitHub
2. Connect to Vercel
3. Add environment variables
4. Deploy

## What's Implemented vs Skipped

### ✅ Implemented
- Complete CRUD operations for leads
- Advanced search and filtering with URL sync
- CSV import/export with validation
- History tracking and audit trail
- Rate limiting and security measures
- Responsive design with professional UI
- Error handling and validation
- Authentication and authorization

### ⚠️ Partially Implemented
- Admin role (infrastructure ready, UI not implemented)
- Full-text search (basic search implemented)
- File attachments (infrastructure ready)

### ❌ Skipped
- Email notifications
- Advanced reporting/analytics
- Mobile app
- Third-party integrations

## Performance Considerations

- **Database Indexing**: Optimized indexes for common queries
- **Pagination**: Server-side pagination to handle large datasets
- **Debounced Search**: Reduces API calls during typing
- **Batch Operations**: CSV import processes in batches
- **Caching**: Supabase handles query caching automatically

## Accessibility

- Semantic HTML structure
- ARIA labels and roles
- Keyboard navigation support
- Screen reader announcements for form errors
- High contrast color scheme
- Focus management

