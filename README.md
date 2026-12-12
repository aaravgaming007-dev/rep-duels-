# REPDUEL

**One Opponent. One Challenge. Push Beyond Your Limits.**

REPDUEL is a global 1v1 fitness PvP platform where two players compete head-to-head in real-time Push-Up Duels using live WebRTC camera feeds and browser-based MediaPipe AI pose detection.

## Architecture

- `apps/web` — Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion, MediaPipe Pose Landmarker, WebRTC, Socket.IO Client)
- `apps/server` — Node.js, Express, Socket.IO, Prisma ORM (PostgreSQL), JWT Auth, Server-Authoritative Rep Validator
- `packages/shared` — Shared TypeScript types, Zod validation schemas, and Socket.IO event contracts

## Local Development

1. **Copy environment variables**:
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to a running PostgreSQL instance and set a strong `JWT_SECRET`.

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build shared package, generate Prisma Client, push schema, and seed achievements**:
   ```bash
   npm run build --workspace=@repduel/shared
   npm run db:generate
   npm run db:push
   npm run db:seed --workspace=@repduel/server
   ```

4. **Start frontend & backend**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API & Socket.IO: `http://localhost:4000`

## Testing

Run unit & integration tests across workspaces:
```bash
npm run test --workspace=@repduel/server
npm run test --workspace=@repduel/web
```

## Deployment

- **Frontend (`apps/web`)**: Deploy to Vercel with `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, and `NEXT_PUBLIC_STUN_URLS` (plus optional TURN credentials).
- **Backend (`apps/server`)**: Deploy to Railway, Render, Fly.io, or AWS ECS with `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` pointing to your Vercel domain.
- **Database**: Managed PostgreSQL (Neon, Supabase, RDS, or Railway Postgres). Run `npx prisma migrate deploy` and `npm run db:seed --workspace=@repduel/server`.
