import json
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import pandas as pd
import pycountry
import requests
from bs4 import BeautifulSoup


ROOT = Path(__file__).resolve().parent.parent
INPUT_XLSX = ROOT / "fixed_full_dataset.xlsx"
OUTPUT_XLSX = ROOT / "fixed_full_dataset_enriched.xlsx"

GEOCODE_CACHE = ROOT / "scraper" / ".geocode-cache.json"
LINKEDIN_CACHE = ROOT / "scraper" / ".linkedin-cache.json"


def _clean_str(v: Any) -> str:
    if v is None:
        return ""
    s = str(v).strip()
    return "" if s.lower() in {"nan", "none"} else s


def _norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", _clean_str(s).lower())


def _canonical_linkedin(url: str) -> str:
    u = _clean_str(url)
    if not u:
        return ""
    u = u.split("#", 1)[0]
    u = u.split("?", 1)[0]
    return u.rstrip("/")


def _load_json(path: Path) -> Dict[str, Any]:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {}


def _save_json(path: Path, data: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def _maybe_country_from_text(text: str) -> str:
    if not text:
        return ""

    t = re.sub(r"\s+", " ", text).strip()
    candidates = []
    for c in pycountry.countries:
        name = c.name
        if name and re.search(rf"\b{re.escape(name)}\b", t, flags=re.IGNORECASE):
            candidates.append(name)

    if not candidates:
        return ""

    lower = t.lower()
    end_matches = [c for c in candidates if lower.endswith(c.lower())]
    return sorted(end_matches or candidates, key=len, reverse=True)[0]


def _extract_location_from_linkedin_html(html: str) -> str:
    """
    Best-effort extraction from LinkedIn profile HTML.
    LinkedIn often requires authentication and may change markup at any time.
    """
    soup = BeautifulSoup(html, "html.parser")

    # JSON-LD (when present)
    for tag in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            data = json.loads(tag.get_text(strip=True) or "{}")
        except Exception:
            continue

        items = data if isinstance(data, list) else [data]
        for item in items:
            if not isinstance(item, dict):
                continue
            addr = item.get("address")
            if isinstance(addr, dict):
                loc = addr.get("addressLocality") or ""
                region = addr.get("addressRegion") or ""
                ctry = addr.get("addressCountry") or ""
                joined = ", ".join([p for p in [loc, region, ctry] if p])
                if joined:
                    return joined

    # meta description heuristic (sometimes includes "Location: ...")
    meta = soup.find("meta", attrs={"name": "description"})
    if meta and meta.get("content"):
        content = meta["content"]
        m = re.search(r"Location\s*[:\-]\s*([^·|]+)", content, flags=re.IGNORECASE)
        if m:
            return m.group(1).strip()

    return ""


def _fetch_linkedin_location(url: str, cache: Dict[str, Any]) -> str:
    url = _canonical_linkedin(url)
    if not url:
        return ""

    if url in cache and isinstance(cache[url], dict) and "location" in cache[url]:
        return cache[url]["location"] or ""

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
    }

    # Optional: logged-in cookie (if you provide it)
    li_at = os.environ.get("LINKEDIN_LI_AT", "").strip()
    cookies = {"li_at": li_at} if li_at else None

    try:
        resp = requests.get(url, headers=headers, cookies=cookies, timeout=25)
        html = resp.text or ""
        loc = _extract_location_from_linkedin_html(html)
        cache[url] = {"location": loc, "status": resp.status_code}
        return loc
    except Exception as e:
        cache[url] = {"location": "", "error": str(e)}
        return ""


def _country_from_location(location: str) -> str:
    loc = _clean_str(location)
    if not loc:
        return ""
    parts = [p.strip() for p in loc.split(",") if p.strip()]
    if not parts:
        return ""
    tail = parts[-1]
    for c in pycountry.countries:
        if c.name.lower() == tail.lower():
            return c.name
    return _maybe_country_from_text(loc)


def _geocode_location(location: str, country: str, cache: Dict[str, Dict[str, Any]]) -> Tuple[Optional[float], Optional[float]]:
    """
    Geocode using OpenStreetMap Nominatim:
    - primary query: location (full string)
    - fallback query: country
    """
    location = _clean_str(location)
    country = _clean_str(country)
    query = location or country
    if not query:
        return None, None

    key = query.lower()
    if key in cache:
        return cache[key].get("lat"), cache[key].get("lng")

    url = "https://nominatim.openstreetmap.org/search"
    params = {"q": query, "format": "json", "limit": 1}
    headers = {"User-Agent": "IEEE-SOU-SB-Global-Connect/1.0 (data enrichment)"}
    resp = requests.get(url, params=params, headers=headers, timeout=20)
    resp.raise_for_status()
    data = resp.json()
    if not data:
        cache[key] = {"lat": None, "lng": None}
        return None, None

    lat = float(data[0]["lat"])
    lng = float(data[0]["lon"])
    cache[key] = {"lat": lat, "lng": lng}
    return lat, lng


def main() -> None:
    if not INPUT_XLSX.exists():
        raise SystemExit(f"Input file not found: {INPUT_XLSX}")

    df = pd.read_excel(INPUT_XLSX)
    df.columns = [str(c).strip() for c in df.columns]

    linkedin_cache = _load_json(LINKEDIN_CACHE)
    geocode_cache = _load_json(GEOCODE_CACHE)

    out_rows = []
    seen: set[str] = set()

    for _, row in df.iterrows():
        sr = _clean_str(row.get("Sr.no"))
        name = _clean_str(row.get("Name"))
        linkedin = _canonical_linkedin(row.get("LinkedIn"))
        occupation = _clean_str(row.get("Occupation"))

        if not sr and not name and not linkedin:
            continue

        # Remove duplicates (keep first)
        dedupe_key = f"li:{_norm_key(linkedin)}" if linkedin else f"nm:{_norm_key(name)}|oc:{_norm_key(occupation)}"
        if dedupe_key in seen:
            continue
        seen.add(dedupe_key)

        # 1) fetch location from LinkedIn
        location = ""
        if linkedin:
            location = _fetch_linkedin_location(linkedin, linkedin_cache)
            time.sleep(1.0)  # be gentle to LinkedIn

        # 2) derive country from location string
        country = _country_from_location(location) or "Unknown"

        # 3) geocode to coordinates
        lat = None
        lng = None
        if location or (country and country != "Unknown"):
            try:
                lat, lng = _geocode_location(location, country, geocode_cache)
                time.sleep(1.0)  # be gentle to Nominatim
            except Exception:
                lat, lng = None, None

        if lat is None or lng is None:
            lat, lng = 0.0, 0.0
        coords = f"{lat},{lng}"

        out_rows.append(
            {
                "Sr.no": sr,
                "Name": name,
                "LinkedIn": linkedin,
                "Occupation": occupation,
                "Country": country,
                "Coordinates": coords,
            }
        )

    _save_json(LINKEDIN_CACHE, linkedin_cache)
    _save_json(GEOCODE_CACHE, geocode_cache)

    out_df = pd.DataFrame(out_rows)
    out_df.to_excel(OUTPUT_XLSX, index=False)
    print(f"Wrote {len(out_df)} rows to {OUTPUT_XLSX}")


if __name__ == "__main__":
    main()

