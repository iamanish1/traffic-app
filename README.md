## IntelliFlow AI – Smart Traffic Management System

This repository hosts the IntelliFlow AI platform, a MERN-based smart city solution for real-time traffic monitoring, adaptive signal control, emergency prioritization, and analytics.

### Workspaces

- `server`: Express + TypeScript backend with MongoDB, Socket.IO, AI engine, and REST APIs.
- `client`: React + Vite + Tailwind frontend delivering dashboards, signal control UI, and analytics.

### Getting Started

1. Install dependencies
   ```bash
   npm install
   npm install --workspace server
   npm install --workspace client
   ```
2. Configure environment
   - Copy `server/env.example` to `server/.env` (or the appropriate environment-specific file) and adjust values.
   - Copy `client/env.example` to `client/.env` and update API/socket endpoints as needed.
3. Run development servers
   ```bash
   npm run dev --workspace server
   npm run dev --workspace client
   ```

Backend runs on http://localhost:5000, frontend on http://localhost:5173 by default.

