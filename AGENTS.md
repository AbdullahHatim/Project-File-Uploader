# Project File Uploader - Agent Documentation

## Project Overview

This is a full-stack MVC web application built with Express, Prisma ORM, PostgreSQL, Bcrypt, EJS, and PassportJS. It provides user authentication with registration, login, and a protected dashboard.

## Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Passport.js (Local Strategy)
- **Password Hashing**: Bcryptjs
- **Templating**: EJS
- **Session Management**: Express Session with Prisma Session Store

## Project Structure

```
project-file-uploader/
├── prisma/
│   ├── schema.prisma          # Database schema (User, Session)
│   └── migrations/            # Database migrations
├── src/
│   ├── config/
│   │   ├── db.js              # Prisma client instance
│   │   └── passport.js        # Passport.js configuration
│   ├── controllers/           # Route controllers (currently empty)
│   ├── middleware/
│   │   └── auth.js            # Authentication middleware
│   ├── models/
│   │   └── User.js            # User model
│   ├── public/
│   │   └── styles.css         # Global styles (White background)
│   ├── routes/
│   │   ├── authRoutes.js      # Authentication routes
│   │   └── userRoutes.js      # User routes (dashboard)
│   ├── views/
│   │   ├── partials/          # EJS partials (header, footer)
│   │   ├── login.ejs          # Login page
│   │   ├── register.ejs       # Registration page
│   │   ├── dashboard.ejs      # Protected dashboard
│   │   └── error.ejs          # Error page
│   └── app.js                 # Express app configuration (Prisma Session Store)
├── .env                       # Environment variables
├── .gitignore                 # Git ignore file
├── package.json               # Dependencies and scripts
├── prisma.config.ts           # Prisma configuration
└── server.js                  # Entry point
```

## Database Schema

### User Model
- `id` - Integer, Primary Key, Auto-increment
- `email` - String, Unique
- `password` - String (hashed)
- `name` - String, Optional
- `createdAt` - DateTime, Default now
- `updatedAt` - DateTime, Auto-update

### Session Model
- `id` - String, Primary Key
- `sid` - String, Unique
- `data` - String (JSON)
- `expiresAt` - DateTime

## Environment Variables

```env
DATABASE_URL="postgresql://Admin:Admin@localhost:5432/fileupload?schema=public"
SESSION_SECRET=your-secret-key-change-this
PORT=3000
```

## Available Scripts

- `npm start` - Start the production server
- `npm run dev` - Start development server with node watch mode
- `npx prisma studio` - Open Prisma database GUI
- `npx prisma migrate dev` - Run database migrations

## Routes

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | Redirect to login |
| GET | `/login` | Login page |
| POST | `/login` | Handle login |
| GET | `/register` | Registration page |
| POST | `/register` | Handle registration |
| GET | `/logout` | Logout |
| GET | `/users/dashboard` | Protected dashboard |

## Authentication Flow

1. **Registration**: User submits name, email, password. Input is validated using `express-validator`. Password is hashed with bcrypt (salt 10) before storing in database.

2. **Login**: User submits email/password. Input is validated using `express-validator`. Passport.js local strategy validates credentials against database.

3. **Session**: Express-session manages user sessions using `@quixo3/prisma-session-store` to persist sessions in PostgreSQL. Passport serializes/deserializes user from session.

4. **Protection**: The `ensureAuthenticated` middleware protects routes that require login.

## Common Development Tasks

### Adding a new route
1. Add route handler in appropriate file under `src/routes/`
2. Register route in `src/app.js`

### Adding a new model
1. Add model to `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name model_name`
3. Create model helper in `src/models/`

### Modifying the database schema
1. Update `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name migration_name`
3. Regenerate Prisma client: `npx prisma generate`

## Dependencies

- express - Web framework
- @prisma/client - Prisma database client
- prisma - Database ORM
- passport - Authentication middleware
- passport-local - Username/password strategy
- bcryptjs - Password hashing
- ejs - Template engine
- express-session - Session management
- @quixo3/prisma-session-store - Prisma session store for express-session
- express-validator - Input validation middleware
