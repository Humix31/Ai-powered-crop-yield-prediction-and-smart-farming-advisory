import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.tables import Weather
from app.schemas.dto import WeatherOut
from app.core.config import get_settings
from app.services.weather_service import fetch_weather

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/weather", tags=["weather"])


# ── Primary endpoint: district + optional taluk + village ─────────────────────
@router.get("/current", response_model=WeatherOut)
async def current_weather(
    district: str = Query(..., min_length=1, max_length=120),
    taluk: str | None = Query(default=None, max_length=120),
    village: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
):
    """
    Fetch live weather for district / taluk / village.

    Priority: village geocode → taluk geocode → district coord map.
    WEATHER_API_KEY never leaves the backend.
    """
    district_name = district.strip()
    taluk_name = taluk.strip() if taluk else None
    village_name = village.strip() if village else None

    logger.info(
        "Weather request — district=%s taluk=%s village=%s",
        district_name, taluk_name, village_name,
    )

    try:
        data = await fetch_weather(district_name, taluk_name, village_name)

        # Persist summary to DB (best-effort, not required for response)
        try:
            weather_record = Weather(
                district=district_name,
                temperature=data["temperature"],
                humidity=data["humidity"],
                wind=data.get("wind_speed") or data.get("wind") or 0,
                rainfall=data["rainfall"],
                forecast=json.dumps(data.get("forecast", [])),
            )
            db.add(weather_record)
            db.commit()
        except Exception:
            db.rollback()
            logger.warning("Failed to persist weather record (non-fatal)")

        return data

    except Exception as exc:
        db.rollback()
        logger.exception("Unexpected error in current_weather endpoint")
        raise HTTPException(status_code=500, detail="Weather service error") from exc


# ── Legacy endpoint: GET /weather/{district} ───────────────────────────────────
@router.get("/{district}", response_model=WeatherOut)
async def district_weather(district: str, db: Session = Depends(get_db)):
    """
    Backward-compatible district-only weather endpoint.
    Delegates to fetch_weather (district-level only).
    """
    district_name = district.strip()

    if not district_name:
        raise HTTPException(status_code=400, detail="District name cannot be empty")

    if len(district_name) > 120:
        raise HTTPException(status_code=400, detail="District name too long")

    try:
        logger.info("Legacy weather request for district: %s", district_name)
        data = await fetch_weather(district_name)

        try:
            weather_record = Weather(
                district=district_name,
                temperature=data["temperature"],
                humidity=data["humidity"],
                wind=data.get("wind_speed") or data.get("wind") or 0,
                rainfall=data["rainfall"],
                forecast=json.dumps(data.get("forecast", [])),
            )
            db.add(weather_record)
            db.commit()
        except Exception:
            db.rollback()

        return data

    except Exception:
        db.rollback()
        logger.exception("Error fetching weather for %s", district_name)
        raise HTTPException(
            status_code=503,
            detail="Weather data is not available for this location right now.",
        )


@router.get("/debug/{district}")
async def weather_debug(district: str):
    """Debug-safe weather check. Never returns or logs the API key."""
    settings = get_settings()
    district_name = district.strip()
    if not district_name:
        raise HTTPException(status_code=400, detail="District name cannot be empty")
    data = await fetch_weather(district_name)
    return {
        "api_key_configured": bool(
            settings.openweather_api_key.strip()
            and settings.openweather_api_key.strip() != "your_api_key_here"
        ),
        "requested_district": district_name,
        "openweather_url_without_key": (
            f"{settings.openweather_base_url}/weather?q={district_name},IN&units=metric"
        ),
        "source": data.get("source"),
        "message": data.get("message"),
        "error_reason": data.get("error_reason"),
    }
