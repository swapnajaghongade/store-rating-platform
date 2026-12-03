# StoreRate — FullStack Store Rating Platform

A role-based full-stack web application where users can discover registered stores and submit/modify 1–5 star ratings, store owners can monitor their ratings and raters, and system administrators can manage users, stores, and platform metrics.

## Tech Stack
- **Backend:** Express.js (Node.js ES Modules), JWT authentication, `bcryptjs`, `helmet`, `cors`, `pg`
- **Database:** PostgreSQL
- **Frontend:** React 18, Vite, React Router v6, Lucide Icons

## Project Structure
```text
store-rating-platform/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment & PostgreSQL pool/transaction helpers
│   │   ├── db/            # schema.sql, migrate.js, seed.js
│   │   ├── middleware/    # JWT auth, role guard, asyncHandler, errorHandler
│   │   ├── routes/        # authRoutes, adminRoutes, storeRoutes, ownerRoutes
│   │   ├── services/      # authService, adminService, storeService, ownerService
│   │   ├── utils/         # validators, queryHelpers, custom AppError classes
│   │   ├── app.js         # Express app configuration
│   │   └── server.js      # HTTP server & graceful shutdown
│   └── tests/             # Unit tests (node --test)
└── frontend/
    └── src/
        ├── api/           # Fetch API client with Bearer token handling
        ├── components/    # AppLayout, ProtectedRoute, SortableTable, StarRating, Modal, FormField
        ├── context/       # AuthContext
        ├── pages/         # Login, Signup, AdminDashboard, UserStores, OwnerDashboard, UpdatePassword
        ├── styles/        # Design system CSS
        └── utils/         # Shared form validation rules & role helpers
```

## Database Setup & Migrations
1. Create a PostgreSQL database (e.g., `store_rating_db`).
2. Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`.
3. Install dependencies and initialize the database:
   ```bash
   cd backend
   npm install
   npm run db:setup
   npm run dev
   ```
4. Start the React frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Seeded Demo Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| System Administrator | `admin@storerate.com` | `Admin@1234` |
| Normal User | `alex.user@storerate.com` | `User@1234` |
| Store Owner | `elena.owner@storerate.com` | `Owner@1234` |

## Validation Rules
- **Name:** 20 to 60 characters
- **Address:** Required, max 400 characters
- **Password:** 8 to 16 characters, at least 1 uppercase letter and 1 special character
- **Email:** Valid email address
- **Rating:** Integer between 1 and 5
