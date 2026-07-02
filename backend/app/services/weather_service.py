import logging
from datetime import datetime, timezone

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# District → (lat, lon) mapping for Tamil Nadu
DISTRICT_COORDS = {
    "Ariyalur": (11.14, 79.08),
    "Chengalpattu": (12.69, 79.98),
    "Chennai": (13.08, 80.27),
    "Coimbatore": (11.00, 76.96),
    "Cuddalore": (11.75, 79.77),
    "Dharmapuri": (12.12, 78.16),
    "Dindigul": (10.37, 77.97),
    "Erode": (11.34, 77.72),
    "Kallakurichi": (11.74, 78.96),
    "Kancheepuram": (12.84, 79.70),
    "Kanniyakumari": (8.08, 77.54),
    "Karur": (10.96, 78.08),
    "Krishnagiri": (12.52, 78.21),
    "Madurai": (9.92, 78.12),
    "Mayiladuthurai": (11.10, 79.65),
    "Nagapattinam": (10.76, 79.84),
    "Namakkal": (11.22, 78.17),
    "Nilgiris": (11.40, 76.73),
    "Perambalur": (11.23, 78.88),
    "Pudukkottai": (10.38, 78.82),
    "Ramanathapuram": (9.37, 78.83),
    "Ranipet": (12.92, 79.33),
    "Salem": (11.65, 78.16),
    "Sivaganga": (9.84, 78.48),
    "Tenkasi": (8.96, 77.31),
    "Thanjavur": (10.79, 79.14),
    "Theni": (10.01, 77.48),
    "Thoothukudi": (8.76, 78.13),
    "Tiruchirappalli": (10.79, 78.70),
    "Tirunelveli": (8.73, 77.70),
    "Tirupathur": (12.50, 78.57),
    "Tiruppur": (11.10, 77.34),
    "Tiruvallur": (13.14, 79.91),
    "Tiruvannamalai": (12.23, 79.07),
    "Tiruvarur": (10.77, 79.64),
    "Vellore": (12.92, 79.13),
    "Viluppuram": (11.94, 79.49),
    "Virudhunagar": (9.57, 77.95),
}


def _get_district_coords(district: str) -> tuple[float, float] | None:
    """Return (lat, lon) for a district name, case-insensitive partial match."""
    district_clean = district.strip()
    if district_clean in DISTRICT_COORDS:
        return DISTRICT_COORDS[district_clean]
    dl = district_clean.lower()
    for key, coords in DISTRICT_COORDS.items():
        if key.lower() == dl:
            return coords
    for key, coords in DISTRICT_COORDS.items():
        if dl in key.lower() or key.lower() in dl:
            return coords
    return None


def _demo_weather(district: str, message: str, reason: str) -> dict:
    return {
        "district": district,
        "temperature": 29.5,
        "humidity": 68,
        "wind_speed": 12.0,
        "wind": 12.0,
        "rainfall": 2.4,
        "condition": "Partly cloudy",
        "alert": "Weather is normal for planning.",
        "location_note": "Demo data — configure OpenWeatherMap API key for live data.",
        "location_used": district,
        "location_level": "district",
        "latitude": None,
        "longitude": None,
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "forecast": [
            {"time": "Today", "temperature": 29.5, "rainfall": 2.4, "summary": "Partly cloudy"},
            {"time": "Tomorrow", "temperature": 30.2, "rainfall": 5.0, "summary": "Light rain possible"},
        ],
        "source": "demo",
        "message": message,
        "error_reason": reason,
    }


def _weather_alert(rainfall: float) -> str:
    if rainfall > 20:
        return "Heavy rain risk. Check drainage before irrigation."
    return "Weather is normal for planning."


def _clean_error(status_code: int | None, response_text: str = "") -> tuple[str, str]:
    if status_code == 401:
        return "api_key_invalid", "OpenWeather API key is invalid. Demo weather data is shown."
    if status_code == 404:
        return "district_not_found", "Location was not found by OpenWeather. Demo weather data is shown."
    if status_code:
        return "openweather_error", f"OpenWeather returned status {status_code}. Demo weather data is shown."
    return "network_error", "OpenWeather network error. Demo weather data is shown."


async def _geocode(query: str, api_key: str) -> tuple[float, float] | None:
    """Use OpenWeatherMap Geocoding API to get lat/lon for a location query."""
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            resp = await client.get(
                "http://api.openweathermap.org/geo/1.0/direct",
                params={"q": query, "limit": 1, "appid": api_key},
            )
            resp.raise_for_status()
            results = resp.json()
            if results and len(results) > 0:
                return float(results[0]["lat"]), float(results[0]["lon"])
    except Exception as exc:
        logger.warning("Geocoding failed for '%s': %s", query, exc)
    return None


async def _fetch_weather_at(lat: float, lon: float, api_key: str, base_url: str) -> dict:
    """Fetch current weather + forecast using lat/lon."""
    params = {"lat": lat, "lon": lon, "appid": api_key, "units": "metric"}
    async with httpx.AsyncClient(timeout=12) as client:
        current_response = await client.get(f"{base_url}/weather", params=params)
        current_response.raise_for_status()
        forecast_response = await client.get(f"{base_url}/forecast", params=params)
        forecast_response.raise_for_status()
    return current_response.json(), forecast_response.json()


def _build_response(
    current_json: dict,
    forecast_json: dict,
    district: str,
    location_used: str,
    location_level: str,
    location_note: str,
    lat: float,
    lon: float,
) -> dict:
    rainfall = float(current_json.get("rain", {}).get("1h", 0))
    condition = current_json["weather"][0]["description"].capitalize()
    wind_speed = round(float(current_json["wind"].get("speed", 0)) * 3.6, 1)  # m/s → km/h
    return {
        "district": district,
        "temperature": round(float(current_json["main"]["temp"]), 1),
        "humidity": int(current_json["main"]["humidity"]),
        "wind_speed": wind_speed,
        "wind": wind_speed,  # backward-compat alias
        "rainfall": rainfall,
        "condition": condition,
        "alert": _weather_alert(rainfall),
        "location_used": location_used,
        "location_level": location_level,
        "location_note": location_note,
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "forecast": [
            {
                "time": item["dt_txt"],
                "temperature": round(float(item["main"]["temp"]), 1),
                "rainfall": float(item.get("rain", {}).get("3h", 0)),
                "summary": item["weather"][0]["description"].capitalize(),
            }
            for item in forecast_json.get("list", [])[:8]
        ],
        "source": "openweathermap",
        "message": "Live weather updated.",
        "error_reason": None,
    }


async def fetch_weather(
    district: str,
    taluk: str | None = None,
    village: str | None = None,
) -> dict:
    """
    Fetch weather with location priority:
      village (geocoded) → taluk (geocoded) → district (coord map or geocoded)

    WEATHER_API_KEY never leaves the backend.
    """
    settings = get_settings()
    api_key = settings.openweather_api_key.strip()
    api_key_configured = bool(api_key and api_key != "your_api_key_here")

    logger.info(
        "Weather request — district=%s taluk=%s village=%s api_key_configured=%s",
        district, taluk, village, api_key_configured,
    )

    if not api_key_configured:
        return _demo_weather(district, "API key missing. Demo weather data is shown.", "api_key_missing")

    base_url = settings.openweather_base_url

    # ── 1. Try village ──────────────────────────────────────────────────────
    if village and taluk:
        query = f"{village}, {taluk}, {district}, Tamil Nadu, India"
        logger.info("Attempting village geocode: %s", query)
        coords = await _geocode(query, api_key)
        if coords:
            lat, lon = coords
            try:
                cur, fc = await _fetch_weather_at(lat, lon, api_key, base_url)
                location_used = f"{village}, {taluk}, {district}"
                return _build_response(
                    cur, fc, district,
                    location_used=location_used,
                    location_level="village",
                    location_note="Using village weather data",
                    lat=lat, lon=lon,
                )
            except Exception as exc:
                logger.warning("Weather fetch failed after village geocode: %s", exc)
        else:
            logger.info("Village geocode returned no results, falling back to taluk")

    # ── 2. Try taluk ────────────────────────────────────────────────────────
    if taluk:
        query = f"{taluk}, {district}, Tamil Nadu, India"
        logger.info("Attempting taluk geocode: %s", query)
        coords = await _geocode(query, api_key)
        if coords:
            lat, lon = coords
            try:
                cur, fc = await _fetch_weather_at(lat, lon, api_key, base_url)
                location_used = f"{taluk}, {district}"
                return _build_response(
                    cur, fc, district,
                    location_used=location_used,
                    location_level="taluk",
                    location_note="Using taluk weather data",
                    lat=lat, lon=lon,
                )
            except Exception as exc:
                logger.warning("Weather fetch failed after taluk geocode: %s", exc)
        else:
            logger.info("Taluk geocode returned no results, falling back to district")

    # ── 3. District (coord map first, then geocode) ──────────────────────────
    district_coords = _get_district_coords(district)
    if district_coords:
        lat, lon = district_coords
        logger.info("Using district coord map for %s: lat=%s lon=%s", district, lat, lon)
    else:
        # Try geocoding the district
        query = f"{district}, Tamil Nadu, India"
        logger.info("Attempting district geocode: %s", query)
        result = await _geocode(query, api_key)
        if result:
            lat, lon = result
        else:
            logger.warning("All geocoding attempts failed for district: %s", district)
            return _demo_weather(
                district,
                "Weather data is not available for this location right now.",
                "all_geocoding_failed",
            )

    try:
        cur, fc = await _fetch_weather_at(lat, lon, api_key, base_url)
        return _build_response(
            cur, fc, district,
            location_used=district,
            location_level="district",
            location_note="Using district weather data",
            lat=lat, lon=lon,
        )
    except httpx.TimeoutException:
        logger.info("Weather API timed out for %s", district)
        return _demo_weather(district, "OpenWeather request timed out. Demo weather data is shown.", "network_error")
    except httpx.HTTPStatusError as exc:
        status_code = exc.response.status_code if exc.response else None
        reason, message = _clean_error(status_code, exc.response.text if exc.response else "")
        return _demo_weather(district, message, reason)
    except httpx.HTTPError as exc:
        logger.warning("Weather network error for %s: %s", district, exc)
        return _demo_weather(district, "OpenWeather network error. Demo weather data is shown.", "network_error")
    except Exception as exc:
        logger.exception("Unexpected error fetching weather for %s", district)
        return _demo_weather(district, "OpenWeather error. Demo weather data is shown.", "openweather_error")
