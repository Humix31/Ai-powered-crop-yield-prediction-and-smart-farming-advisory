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

### Deployed Testing URL (replace with your Render URL)

```text
https://your-backend-url.onrender.com/api/sensors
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

## Cloudflare Pages Frontend Deployment

### Build Settings

| Setting | Value |
|---|---|
| Framework | React / Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js version | 18 or higher |

### Environment Variable in Cloudflare Pages Dashboard

```text
VITE_API_URL=https://your-backend-url.onrender.com
```

**Do NOT add `/api` at the end** — the app appends it automatically.

### Backend CORS for Cloudflare Pages

In `backend/.env`, add your Cloudflare Pages URL:

```text
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://your-app.pages.dev
```

The backend also auto-allows all `*.pages.dev` and `*.vercel.app` subdomains via regex.

### Build Verification

```bash
cd frontend
npm run build
# Should produce dist/ folder with no errors
```

---

## Key Environment Variables

Backend (`backend/.env`):

```text
DATABASE_URL=sqlite:///./smart_crop.db
JWT_SECRET_KEY=change-this-before-production
OPENWEATHER_API_KEY=your_api_key_here
MODEL_DIR=./models
CORS_ORIGINS=http://localhost:5173,https://your-app.pages.dev
```

Frontend (`frontend/.env`):

```text
VITE_API_URL=http://localhost:8000
```

Frontend production (`frontend/.env.production` or Cloudflare env variable):

```text
VITE_API_URL=https://your-backend-url.onrender.com
```

---

## Weather API

Weather is fetched using Tamil Nadu district latitude/longitude coordinates (no city name ambiguity). If coordinates are not found for a district, falls back to city name search. Wind speed is converted from m/s to km/h.

1. Set `OPENWEATHER_API_KEY` in `backend/.env`
2. Restart backend
3. Test:

```bash
curl http://127.0.0.1:8000/api/weather/Madurai
curl http://127.0.0.1:8000/api/weather/debug/Madurai
```

---

## Light / Dark Theme

- Theme toggle is in the sidebar (sun/moon icon).
- Selected theme is saved in `localStorage` under `smartCropTheme`.
- On page refresh, the saved theme is restored before React renders (no flash).

---

## Production Notes

- Use PostgreSQL in production: `DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DB`
- Replace `JWT_SECRET_KEY` with a strong secret.
- Configure CORS to your deployed frontend domain.
- Mount or upload the four `.pkl` files to `backend/models/`.
