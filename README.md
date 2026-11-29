# SQL Riddle Quest

A full-stack application where users can solve and create SQL riddles. The project consists of a React frontend and a Node.js/Express backend using Prisma and PostgreSQL.

## Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL (installed and running)

## Project Structure
- `/client`: React frontend built with Vite and TailwindCSS.
- `/server`: Node.js backend using Express and Prisma ORM.

## Setup Instructions

### 1. Database Setup
Make sure you have PostgreSQL running. Create a new database for the project (e.g., using `psql` or pgAdmin):
```sql
CREATE DATABASE sql_riddle_quest;
```

### 2. Backend Setup (Server)
Open a terminal and navigate to the `server` directory:
```bash
cd server
```

Install the dependencies:
```bash
npm install
```

Set up environment variables:
Create a `.env` file in the `server` folder (you can copy `.env.example`). Update the `DATABASE_URL` with your local PostgreSQL credentials:
```env
DATABASE_URL="postgresql://<user>:<password>@localhost:5432/sql_riddle_quest?schema=public"
JWT_SECRET="your_super_secret_jwt_key"
PORT=3000
```
*(Replace `<user>` and `<password>` with your actual Postgres username and password. The default user is usually `postgres`.)*

Initialize the database schema:
```bash
npx prisma migrate dev
```

Seed the database with initial data (optional but recommended):
```bash
npm run build # or npx prisma db seed if configured directly
# Note: The seed command is configured in package.json as "npx prisma db seed" or "node prisma/seed.js"
npx prisma db seed
```

Start the backend server:
```bash
npm run dev
```
*The server will start running at `http://localhost:3000`.*

### 3. Frontend Setup (Client)
Open a **new** terminal window and navigate to the `client` directory:
```bash
cd client
```

Install the dependencies:
```bash
npm install
```

Start the Vite development server:
```bash
npm run dev
```
*The frontend application will start (usually at `http://localhost:5173`) and you can open it in your browser.*

## Default Credentials
If you seeded the database, you can log in using the accounts created in `server/prisma/seed.js`, or simply register a new account on the frontend.
