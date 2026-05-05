# Central Service Frontend

React-based admin console for the Central Service backend API.

## Features

- User authentication (login)
- Client management
- Plan creation and management
- Subscription management
- Payment submission and approval workflows
- License generation and creation
- Project management
- User account creation
- Role-based UI (admin, operator, viewer)

## Setup

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the frontend directory:

```
VITE_API_BASE_URL=http://localhost:8000
```

Adjust `VITE_API_BASE_URL` if your backend API runs on a different host/port.

## Running the App

### Development Server

```bash
npm run dev
```

The app will start at `http://localhost:4173` by default (configured in `vite.config.ts`).

### Build for Production

```bash
npm run build
```

The production build is created in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## App Structure

- `src/main.tsx` — React app entry point
- `src/App.tsx` — Main app component with auth provider
- `src/routes/AppRoutes.tsx` — Route definitions
- `src/auth/AuthContext.tsx` — Authentication state management
- `src/api/` — API service modules for backend communication
- `src/pages/` — Page components for each route
- `src/components/` — Reusable UI components
- `src/utils/` — Utility functions (validators, helpers)

## Pages and Routes

| Path | Component | Description |
|------|-----------|-------------|
| `/login` | LoginPage | User authentication |
| `/` | DashboardPage | Main dashboard (protected) |
| `/client-create` | ClientCreatePage | Create a new client |
| `/plan-create` | PlanCreatePage | Create a new plan |
| `/subscription-create` | SubscriptionCreatePage | Create subscription |
| `/payment-submit` | PaymentSubmitPage | Submit payment for approval |
| `/payment-approve` | PaymentApprovePage | Approve pending payments (admin only) |
| `/license-generate` | LicenseGeneratePage | View generated license |
| `/license-create` | LicenseCreatePage | Manually create a license |
| `/project-create` | ProjectCreatePage | Create a new project |
| `/user-create` | UserCreatePage | Create a new user (admin only) |

## Authentication

The app uses session-based authentication via the `/user/login` endpoint. Upon successful login, the user's `user_id`, `client_id`, and `role` are stored in browser localStorage and React context.

**Roles:**
- `admin` — Full access to all pages, including payment approval and user creation
- `operator` — Limited access to create resources and submit payments
- `viewer` — Read-only access (can view dashboard)

Protected routes automatically redirect to `/login` if the user is not authenticated.

## Backend Integration

The frontend communicates with the FastAPI backend via REST API. All API endpoints are organized in `src/api/`:

- `userApi.ts` — Login and user creation
- `clientApi.ts` — Client management
- `planApi.ts` — Plan creation
- `subscriptionApi.ts` — Subscription management
- `paymentApi.ts` — Payment workflows
- `licenseApi.ts` — License generation and creation
- `projectApi.ts` — Project management

## Important Notes

### Backend Requirements

Before using the frontend, ensure the backend is properly configured:

1. **User Routes**: The backend must include the user router in `app/main.py`:
   ```python
   app.include_router(user.router, prefix="/user")
   ```
   Currently, this is not included, and login/user creation will fail.

2. **CORS**: The backend must have CORS enabled for the frontend origin (e.g., `http://localhost:4173`).

3. **List Endpoints**: The frontend currently uses manual ID input for many operations because the backend lacks list/read endpoints for clients, plans, subscriptions, and projects. To improve the UX, consider adding:
   - `GET /client/list`
   - `GET /plan/list`
   - `GET /subscription/list`
   - `GET /payment_request/list`
   - `GET /project/list`

### Date Format

License creation requires dates in `MM/DD/YYYY` format (e.g., `12/31/2025`).

### Form Validation

All forms include client-side validation for required fields and data types. Backend validation should also be implemented.

## TypeScript

The app is fully typed with TypeScript. Run `npm run build` to check for type errors.

## Styling

Basic inline styles are provided for rapid development. Consider integrating Tailwind CSS or Chakra UI for a more polished UI in the future.

## Error Handling

The app includes basic error handling with user-friendly feedback messages. Network errors and validation failures are displayed to the user.

## Future Enhancements

- Add list/read endpoints to backend for better UX (dropdowns instead of manual IDs)
- Implement JWT token-based auth in backend
- Add delete/update endpoints
- Enhance UI with design system (Tailwind, Chakra UI, Material-UI)
- Add role-specific page restrictions
- Improve error messages with backend error details
- Add loading spinners and optimistic UI updates
- Add breadcrumb navigation
- Implement pagination for list views

## Development Tips

- Use browser DevTools to inspect network requests to the backend API
- Check browser localStorage for stored auth state: `central-service-auth`
- Clear localStorage to simulate logout: `localStorage.clear()`
- Use `npm run build` to catch TypeScript errors early

## Support

For issues or questions about the frontend, check:
1. Backend API is running and CORS is enabled
2. `.env` file is configured correctly
3. User roles and permissions in backend
4. Browser console for JavaScript errors
