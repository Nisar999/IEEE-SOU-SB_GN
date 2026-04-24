import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = ROOT / "fixed_full_dataset_enriched.xlsx"
DEFAULT_OUTPUT = ROOT / "ieee-sou-sb-global-connect" / "src" / "data" / "alumni.json"


def clean_str(v: Any) -> str:
    if v is None:
        return ""
    s = str(v).strip()
    if s.lower() == "nan":
        return ""
    return s


def parse_coords(s: str) -> Tuple[Optional[float], Optional[float]]:
    s = clean_str(s)
    if not s:
        return None, None
    m = re.match(r"^\s*([-0-9.]+)\s*,\s*([-0-9.]+)\s*$", s)
    if not m:
        return None, None
    try:
        return float(m.group(1)), float(m.group(2))
    except ValueError:
        return None, None


def parse_company_from_occupation(occupation: str) -> str:
    occ = clean_str(occupation)
    if not occ:
        return ""
    parts = re.split(r"\s+(?:at|@)\s+", occ, maxsplit=1, flags=re.IGNORECASE)
    if len(parts) == 2:
        return clean_str(parts[1])
    return ""


def to_alumni_rows(df: pd.DataFrame) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for _, r in df.iterrows():
        sr = clean_str(r.get("Sr.no"))
        name = clean_str(r.get("Name"))
        linkedin = clean_str(r.get("LinkedIn"))
        occupation = clean_str(r.get("Occupation"))
        country = clean_str(r.get("Country"))
        coords = clean_str(r.get("Coordinates"))

        if not (sr or name or linkedin):
            continue

        lat, lng = parse_coords(coords)
        if lat is None or lng is None:
            lat, lng = 0.0, 0.0

        out.append(
            {
                "id": sr or name or linkedin,
                "name": name,
                "profilePhoto": "",
                "company": parse_company_from_occupation(occupation),
                "occupation": occupation,
                "graduationYear": None,
                "branch": "Unknown",
                "country": country,
                "city": "",
                "lat": lat,
                "lng": lng,
                "linkedin": linkedin,
                "skills": [],
                "mentorAvailable": False,
            }
        )
    return out


def main() -> None:
    input_path = DEFAULT_INPUT
    output_path = DEFAULT_OUTPUT

    if not input_path.exists():
        raise SystemExit(f"Missing input Excel: {input_path}")

    df = pd.read_excel(input_path)
    df.columns = [str(c).strip() for c in df.columns]

    alumni = to_alumni_rows(df)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(alumni, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Wrote {len(alumni)} alumni to {output_path}")


if __name__ == "__main__":
    main()

