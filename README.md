# Smart Attendance Tracker

A full-stack attendance management system with face recognition, QR code attendance, and manual marking.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS
- **Backend:** Node.js, Express, MongoDB
- **Face Service:** Python, Flask, OpenCV

## Features

- Student, faculty, and admin dashboards
- Face recognition attendance (requires Python service)
- QR code attendance with auto-rotating 30-second codes
- Manual attendance marking
- PDF/Excel/CSV report downloads
- Email alerts for low attendance

## Local Development

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Python 3.11+ (for face recognition only)

### Setup

1. **Clone and install dependencies**

```bash
npm run install:all
```

2. **Configure environment**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` with your MongoDB URI and JWT secret.

3. **Seed the database (optional)**

```bash
npm run seed
```

4. **Start services**

Terminal 1 — Backend:
```bash
npm run dev:backend
```

Terminal 2 — Frontend:
```bash
npm run dev:frontend
```

Terminal 3 — Python face service (only for face recognition):
```bash
cd python_service
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
python app.py
```

5. **Open the app**

Visit http://localhost:5173

## QR Attendance Flow

1. Faculty creates a session with **QR Code** method
2. Faculty clicks **Start Attendance** — QR generates automatically
3. QR refreshes every 30 seconds automatically
4. Students open **QR Scanner** and use the camera to scan
5. Attendance is marked instantly

## Production Deployment

### Option 1: Docker (recommended)

1. Copy and configure environment:

```bash
cp backend/.env.example backend/.env
```

Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` (e.g. `http://localhost:5000`).

2. Build and run:

```bash
npm run docker:up
```

The app will be available at http://localhost:5000

### Option 2: Manual deployment

1. Build the frontend:

```bash
cd frontend
npm ci
npm run build
```

2. Set production environment:

```bash
# backend/.env
NODE_ENV=production
CLIENT_URL=https://your-domain.com
```

3. Start the backend (serves API + frontend):

```bash
cd backend
npm ci --omit=dev
npm start
```

### Deploy to cloud platforms

| Platform | Service | Notes |
|----------|---------|-------|
| Render / Railway | Backend | Set `NODE_ENV=production`, build frontend first |
| MongoDB Atlas | Database | Use connection string in `MONGODB_URI` |
| Render | Python service | Deploy `python_service/` separately for face recognition |

### Environment variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for JWT tokens (64+ chars) |
| `CLIENT_URL` | Frontend URL(s) for CORS (comma-separated) |
| `PYTHON_SERVICE_URL` | Face recognition service URL |
| `VITE_API_URL` | Frontend API base (`/api` for same-origin) |

## Default Test Accounts

After running `npm run seed`, check `backend/utils/seeder.js` for default login credentials.

## Project Structure

```
├── frontend/          # React SPA
├── backend/           # Express API
├── python_service/    # Face recognition microservice
├── docker-compose.yml # Docker deployment
└── Dockerfile         # Production build
```
