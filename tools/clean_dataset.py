import json
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd
import pycountry
import requests

ROOT = Path(r"D:\Code_yees\IEEE SOU SB Global Connect")
FILES = [
    ROOT / "alumni_for_globe.xlsx",
    ROOT / "data.xlsx",
    ROOT / "fixed_full_dataset.xlsx"
]
OUTPUT_JSON = ROOT / "alumni_clean.json"
FRONTEND_DATA_JSON = ROOT / "ieee-sou-sb-global-connect" / "src" / "data" / "alumni_clean.json"

GEOCODE_CACHE_PATH = ROOT / "scraper" / ".geocode-cache.json"
LINKEDIN_CACHE_PATH = ROOT / "scraper" / ".linkedin-cache.json"

# Manual country mapping for better normalization
COUNTRY_MAP = {
    "USA": "United States",
    "US": "United States",
    "UK": "United Kingdom",
    "UAE": "United Arab Emirates",
    "U.A.E": "United Arab Emirates",
}

# City to Country mapping for "Unknown" cases
CITY_TO_COUNTRY = {
    "ahmedabad": "India",
    "pune": "India",
    "surat": "India",
    "gandhinagar": "India",
    "valsad": "India",
    "noida": "India",
    "gurugram": "India",
    "benguluru": "India",
    "new delhi": "India",
    "mumbai": "India",
    "vadodara": "India",
    "ontario": "Canada",
    "nova scotia": "Canada",
    "toronto": "Canada",
    "greater toronto area": "Canada",
    "newyork": "United States",
    "los angeles": "United States",
    "england": "United Kingdom",
    "kuwait": "Kuwait",
}

def clean_str(v: Any) -> str:
    if v is None or pd.isna(v):
        return ""
    s = str(v).strip()
    return "" if s.lower() in {"nan", "none", "null"} else s

def norm_linkedin(url: str) -> str:
    u = clean_str(url)
    if not u: return ""
    u = u.split("#", 1)[0].split("?", 1)[0]
    return u.rstrip("/").lower()

def load_json(path: Path) -> Dict[str, Any]:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except:
            return {}
    return {}

def save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")

def normalize_country(c_str: str) -> str:
    c_str = clean_str(c_str)
    if not c_str: return "Unknown"
    
    # Check manual map
    if c_str in COUNTRY_MAP:
        return COUNTRY_MAP[c_str]
    
    # Check pycountry
    try:
        # Direct search
        match = pycountry.countries.get(name=c_str)
        if match: return match.name
        # Fuzzy/Common name search
        matches = pycountry.countries.search_fuzzy(c_str)
        if matches: return matches[0].name
    except:
        pass
        
    return c_str

def parse_coords(c_str: str) -> Tuple[float, float]:
    c_str = clean_str(c_str)
    if not c_str: return 0.0, 0.0
    m = re.findall(r"[-+]?\d*\.\d+|\d+", c_str)
    if len(m) >= 2:
        try:
            return float(m[0]), float(m[1])
        except:
            pass
    return 0.0, 0.0

def extract_city_country(loc_str: str) -> Tuple[str, str]:
    loc_str = clean_str(loc_str)
    if not loc_str: return "", ""
    parts = [p.strip() for p in loc_str.split(",")]
    if len(parts) >= 2:
        return parts[0], parts[-1]
    return "", loc_str

def extract_company_role(occ_str: str) -> Tuple[str, str]:
    occ_str = clean_str(occ_str)
    if not occ_str: return "", ""
    # Look for "at" or "@"
    parts = re.split(r"\s+(?:at|@)\s+", occ_str, flags=re.IGNORECASE)
    if len(parts) >= 2:
        # e.g. "Software Engineer at Google"
        role = parts[0]
        company = " ".join(parts[1:])
        return company.strip(), role.strip()
    return "", occ_str

# Geocoding using Nominatim
def geocode(query: str, cache: Dict[str, Any]) -> Tuple[float, float]:
    if not query: return 0.0, 0.0
    key = query.lower().strip()
    if key in cache:
        res = cache[key]
        return res.get("lat") or 0.0, res.get("lng") or 0.0

    print(f"Geocoding: {query}")
    try:
        url = "https://nominatim.openstreetmap.org/search"
        params = {"q": query, "format": "json", "limit": 1}
        headers = {"User-Agent": "IEEE-SOU-SB-Global-Connect/1.1 (data-cleaning)"}
        resp = requests.get(url, params=params, headers=headers, timeout=10)
        data = resp.json()
        if data:
            lat, lng = float(data[0]["lat"]), float(data[0]["lon"])
            cache[key] = {"lat": lat, "lng": lng}
            time.sleep(1) # Respect Nominatim usage policy
            return lat, lng
    except Exception as e:
        print(f"Error geocoding {query}: {e}")
    
    cache[key] = {"lat": 0.0, "lng": 0.0}
    return 0.0, 0.0

def main():
    geocode_cache = load_json(GEOCODE_CACHE_PATH)
    linkedin_cache = load_json(LINKEDIN_CACHE_PATH)
    
    unified_data = []
    
    # 1. alumni_for_globe.xlsx
    if FILES[0].exists():
        print(f"Loading {FILES[0].name}")
        df = pd.read_excel(FILES[0])
        for _, r in df.iterrows():
            unified_data.append({
                "name": clean_str(r.get("name")),
                "city": clean_str(r.get("city")),
                "country": normalize_country(r.get("country")),
                "lat": float(r.get("lat", 0.0)),
                "lng": float(r.get("lng", 0.0)),
                "company": clean_str(r.get("company")),
                "role": clean_str(r.get("occupation")),
                "linkedin": norm_linkedin(r.get("linkedin"))
            })

    # 2. data.xlsx
    if FILES[1].exists():
        print(f"Loading {FILES[1].name}")
        df = pd.read_excel(FILES[1])
        for _, r in df.iterrows():
            city, country = extract_city_country(r.get("Country"))
            lat, lng = parse_coords(r.get("Coordinates"))
            company, role = extract_company_role(r.get("Occupation"))
            unified_data.append({
                "name": clean_str(r.get("Name")),
                "city": city,
                "country": normalize_country(country),
                "lat": lat,
                "lng": lng,
                "company": company,
                "role": role,
                "linkedin": norm_linkedin(r.get("LinkedIn"))
            })

    # 3. fixed_full_dataset.xlsx
    if FILES[2].exists():
        print(f"Loading {FILES[2].name}")
        df = pd.read_excel(FILES[2])
        for _, r in df.iterrows():
            li = norm_linkedin(r.get("LinkedIn"))
            name = clean_str(r.get("Name"))
            role_occ = clean_str(r.get("Occupation"))
            
            # Try to get location from cache
            city, country = "", ""
            if li in linkedin_cache:
                loc = linkedin_cache[li].get("location", "")
                city, country = extract_city_country(loc)
            
            company, role = extract_company_role(role_occ)
            
            unified_data.append({
                "name": name,
                "city": city,
                "country": normalize_country(country),
                "lat": 0.0,
                "lng": 0.0,
                "company": company,
                "role": role,
                "linkedin": li
            })

    # Deduplication
    print("Deduplicating...")
    clean_map = {}
    for d in unified_data:
        # Use linkedin as key, fallback to name+role
        key = d["linkedin"] if d["linkedin"] else f"{d['name'].lower()}|{d['role'].lower()}"
        if not key.strip("|"): continue
        
        if key not in clean_map:
            clean_map[key] = d
        else:
            # Merge: Keep the one with better data
            existing = clean_map[key]
            if (not existing["lat"] or not existing["city"]) and (d["lat"] or d["city"]):
                # Update missing fields
                for k in d:
                    if not existing[k] and d[k]:
                        existing[k] = d[k]

    final_list = list(clean_map.values())
    
    # Final geocoding pass and country fix
    print("Final geocoding & country pass...")
    for d in final_list:
        # Fix country from city if unknown
        if d["country"] == "Unknown" and d["city"]:
            city_low = d["city"].lower()
            if city_low in CITY_TO_COUNTRY:
                d["country"] = CITY_TO_COUNTRY[city_low]

        if not d["lat"] or not d["lng"]:
            query = f"{d['city']}, {d['country']}" if (d["city"] and d["country"] != "Unknown") else d["country"]
            if query and query != "Unknown":
                d["lat"], d["lng"] = geocode(query, geocode_cache)

    print(f"Total unified records: {len(final_list)}")
    
    # Save output
    save_json(OUTPUT_JSON, final_list)
    save_json(FRONTEND_DATA_JSON, final_list)
    save_json(GEOCODE_CACHE_PATH, geocode_cache)
    
    print(f"Success! Saved to {OUTPUT_JSON} and {FRONTEND_DATA_JSON}")

if __name__ == "__main__":
    main()
