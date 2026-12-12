# SpendWise — Smart Financial Management System

SpendWise is a full-stack personal financial management web application featuring a dark-purple glassmorphic authentication experience, multi-step onboarding, collapsible navigation, live MongoDB-backed analytics, budget warnings, editable monthly savings targets, real OAuth/OTP security, and an Advisor chatbot.

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router, Recharts, Lucide Icons
- **Backend:** Node.js, Express, Mongoose (MongoDB), Zod, Helmet, CORS, Rate Limiting, bcryptjs, JWT
- **Integrations:** Google OAuth 2.0, GitHub OAuth 2.0, Resend (Email OTP), Twilio / MSG91 (SMS OTP), OpenRouter / Gemini (Advisor)

## Local Setup

1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Configure environment variables:
   - Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, OAuth keys, OTP provider keys, and `OPENROUTER_API_KEY`.
   - Copy `client/.env.example` to `client/.env`.
3. Run development servers:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
4. Run automated backend tests:
   ```bash
   npm run test:server
   ```

## Production Deployment

- **Backend (Render):** Blueprint configured in `render.yaml` (`rootDir: server`, `startCommand: npm start`, `healthCheckPath: /api/health`).
- **Frontend (Vercel):** SPA rewrites configured in `client/vercel.json` (`rootDirectory: client`, `buildCommand: npm run build`, `outputDirectory: dist`, `VITE_API_URL=https://<your-render-service>.onrender.com/api`).
- **OAuth Callbacks:** Configure Google & GitHub callback URLs as `https://<your-render-service>.onrender.com/api/auth/google/callback` and `/api/auth/github/callback`.
