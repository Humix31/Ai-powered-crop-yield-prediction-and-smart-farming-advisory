# Smart Crop Yield Prediction Platform

A production-oriented full-stack platform for farmers and agriculture officers. It includes a React dashboard, FastAPI backend, SQLite/PostgreSQL persistence, JWT authentication, OpenWeatherMap integration (with Tamil Nadu district coordinates), ESP32 sensor ingestion (temperature, humidity, soil moisture, NPK, pump), multilingual UI, and AI crop yield prediction.

## Project Structure

```text
smart-crop-yield-platform/
  backend/
    app/
      api/                 FastAPI routes (auth, predictions, sensors, weather)
      core/                config and security
      db/                  SQLAlchemy session
      models/              database tables (SensorData has NPK fields)
      schemas/             Pydantic DTOs
      services/            AI prediction and weather integrations (coord-based)
    models/                place crop_model.pkl and encoders here
    requirements.txt
    .env.example
  frontend/
    src/
      context/             AuthContext, ThemeContext (light/dark)
      i18n/locales/        English, Tamil, Hindi, Malayalam, Telugu, Kannada
      services/api.js      uses VITE_API_URL
      App.jsx
    package.json
    .env                   VITE_API_URL=http://localhost:8000
    .env.production        VITE_API_URL=https://your-backend-url.onrender.com
  DEPLOYMENT.md
  render.yaml
```

## AI Model Files

Copy these files into `backend/models/`:

```text
crop_model.pkl
district_encoder.pkl
crop_encoder.pkl
season_encoder.pkl
```

The backend loads them automatically with Joblib at startup. If the files are missing, the API still runs with a deterministic demo estimator so the UI can be tested.

## Run Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

API docs: `http://localhost:8000/docs`

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

---

## ESP32 Sensor API

### POST Endpoint

```http
POST /api/sensors
Content-Type: application/json
```

### JSON Body Example (all fields)

```json
{
  "temperature": 31.5,
  "humidity": 68,
  "soil_moisture": 41,
  "soil_raw": 2850,
  "soil_ph": 6.5,
  "rainfall": 0,
  "nitrogen": 42.0,
  "phosphorus": 18.5,
  "potassium": 205.0,
  "pump_status": "ON",
  "esp32_status": "online",
  "device_id": "ESP32-FARM-01"
}
```

> `nitrogen`, `phosphorus`, `potassium`, `soil_raw`, `device_id` are optional.
> `pump_status` must be `"ON"` or `"OFF"`. `esp32_status` must be `"online"` or `"offline"`.

### Local Testing URL

```text
http://localhost:8000/api/sensors
```

### Deployed Testing URL

```text
https://smart-crop-yield-platform-12.onrender.com/api/sensors
```

### ESP32 from Hardware (LAN)

Find your laptop IP:

```powershell
ipconfig
```

Use that in ESP32 firmware:

```text
http://192.168.x.x:8000/api/sensors
```

Run backend accessible on LAN:

```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Quick curl Test

```bash
curl -X POST http://localhost:8000/api/sensors \
  -H "Content-Type: application/json" \
  -d "{\"temperature\":30,\"humidity\":65,\"soil_moisture\":45,\"soil_ph\":6.5,\"rainfall\":0,\"nitrogen\":40,\"phosphorus\":18,\"potassium\":200,\"pump_status\":\"OFF\",\"esp32_status\":\"online\"}"
```

---

## Single Render Web Service Deployment

Everything — React frontend and FastAPI backend — runs from **one Render Web Service**.
The Vite production build is created during the build step, and FastAPI serves the compiled
`frontend/dist/` directory alongside all API routes.

### How It Works

```
Browser → https://smart-crop-yield-platform-12.onrender.com/
           │
           ├─ /api/*       → FastAPI handlers (auth, weather, sensors, predictions)
           ├─ /docs         → FastAPI Swagger UI
           └─ /login /dashboard /weather … → React index.html (SPA routing)
```

No CORS issues because the frontend and backend share the same origin.

---

### Render Dashboard — New Web Service Settings

| Setting | Value |
|---|---|
| **Environment** | Python |
| **Root Directory** | *(leave blank — project root)* |
| **Build Command** | `cd frontend && npm install && npm run build && cd ../backend && pip install -r requirements.txt` |
| **Start Command** | `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

### Render Environment Variables

Set these in **Render → Service → Environment**:

```text
PYTHON_VERSION=3.11.9
WEATHER_API_KEY=your_openweathermap_key
OPENWEATHER_API_KEY=your_openweathermap_key
WEATHER_UNITS=metric
JWT_SECRET_KEY=your_secure_random_secret_key
```

> **Do NOT set `VITE_API_URL`** on Render. The frontend build uses
> `frontend/.env.production` which has `VITE_API_URL=` (empty), so the
> React app calls `/api/*` on the same domain automatically.

CORS is not needed for same-domain traffic. The `CORS_ORIGINS` variable
only matters if you ever run separate local dev (`http://localhost:5173`).

---

### Local Test (Single-Server Mode)

```powershell
# Step 1 — build the React frontend
cd frontend
npm.cmd install
npm.cmd run build
cd ..

# Step 2 — start the unified FastAPI server
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

Then open:

| URL | Expected Result |
|---|---|
| `http://127.0.0.1:8000/` | React app (redirects to /login or /dashboard) |
| `http://127.0.0.1:8000/login` | React Login page |
| `http://127.0.0.1:8000/register` | React Register page |
| `http://127.0.0.1:8000/dashboard` | React Dashboard (requires login) |
| `http://127.0.0.1:8000/weather` | React Weather page |
| `http://127.0.0.1:8000/sensors` | React Sensors/IoT page |
| `http://127.0.0.1:8000/history` | React History page |
| `http://127.0.0.1:8000/docs` | FastAPI Swagger UI |
| `http://127.0.0.1:8000/api/health` | `{"status":"ok"}` JSON |

**Refresh any SPA route** (`/dashboard`, `/weather`, `/sensors`) — the server
returns `index.html` and React Router handles the path. No 404.

---

### Frontend-Only Dev Mode (unchanged)

You can still run frontend and backend separately during development:

```bash
# Terminal 1 — backend
cd backend
uvicorn app.main:app --reload

# Terminal 2 — frontend (uses http://127.0.0.1:8000 via frontend/.env)
cd frontend
npm run dev
```

`frontend/.env` still has `VITE_API_URL=https://smart-crop-yield-platform-12.onrender.com` for local dev that targets the live backend.

---

## Key Environment Variables

Backend (`backend/.env`):

```text
DATABASE_URL=sqlite:///./smart_crop.db
JWT_SECRET_KEY=change-this-before-production
OPENWEATHER_API_KEY=your_api_key_here
WEATHER_API_KEY=your_api_key_here
MODEL_DIR=./models
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Frontend dev (`frontend/.env`):

```text
VITE_API_URL=http://127.0.0.1:8000
```

Frontend production (`frontend/.env.production`):

```text
VITE_API_URL=https://smart-crop-yield-platform-12.onrender.com
```

---

## Production Notes

- **Database**: SQLite is used by default and persists as `smart_crop.db`.
  For persistent storage on Render Free tier, note that the filesystem is
  ephemeral — use a Render PostgreSQL database for production:
  `DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DB`
- **JWT secret**: Always set `JWT_SECRET_KEY` to a strong random value.
- **Model files**: Place `crop_model.pkl`, `district_encoder.pkl`,
  `crop_encoder.pkl`, `season_encoder.pkl` in `backend/models/`.
  If missing, a demo estimator is used automatically.

