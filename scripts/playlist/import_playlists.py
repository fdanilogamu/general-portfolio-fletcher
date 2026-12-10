"""Read the playlist workbook and regenerate public Jekyll data."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "_data/playlists.json"
FIELDS = {
    "general mood": "branch",
    "folder": "group",
    "playlist name": "title",
    "specific vibe explanation": "vibe",
    "average artists": "artists",
    "main language": "language",
    "# of songs": "songs",
    "time length (hours)": "hours",
    "link": "link",
}
SPOTIFY = re.compile(
    r"https://open\.spotify\.com/(?:intl-[a-z-]+/)?playlist/([A-Za-z0-9]{22})/?(?:[?#].*)?"
)


def read_json(path, default):
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else default


def key(value):
    return str(value or "").strip().casefold()


def spotify_id(link):
    match = SPOTIFY.fullmatch(str(link or "").strip())
    return match[1] if match else None


def show_counts(records):
    return dict(Counter(row["branch"] for row in records))


def import_workbook(path, sheet_name):
    headers = read_json(ROOT / "_data/playlist_headers.json", [])
    groups = {(h["branch"], key(h["group"])): h for h in headers if h["group"]}
    previous = read_json(OUTPUT, [])
    legacy = read_json(ROOT / "scripts/playlist/legacy.json", [])
    editorial = read_json(ROOT / "scripts/playlist/editorial.json", {})
    title_ids = {key(title): identifier for title, identifier in editorial.get("title_ids", {}).items()}
    retired_legacy = set(editorial.get("retired_legacy_spotify_ids", []))
    exhibition_exclusions = editorial.get("exhibition_exclusions", [])
    excluded_spotify_ids = {entry["spotify_id"] for entry in exhibition_exclusions if entry.get("spotify_id")}
    excluded_internal_ids = {entry["id"] for entry in exhibition_exclusions if entry.get("id")}
    excluded_titles = {key(entry["title"]) for entry in exhibition_exclusions}
    workbook = load_workbook(path, data_only=True)
    sheet = workbook[sheet_name]
    columns = {key(cell.value): cell.column - 1 for cell in sheet[1] if cell.value}
    missing = FIELDS.keys() - columns.keys()
    if missing:
        raise ValueError(f"Missing workbook columns: {', '.join(sorted(missing))}")

    records = []
    used_legacy = set()
    excluded_legacy = set()
    seen_spotify = {}
    seen_id = set()
    report = []
    workbook_count = 0
    source_titles = Counter(
        key(cells[columns["playlist name"]].value)
        for cells in sheet.iter_rows(min_row=2)
        if cells[columns["playlist name"]].value
    )

    for number, cells in enumerate(sheet.iter_rows(min_row=2), start=2):
        row = {field: cells[columns[label]].value for label, field in FIELDS.items()}
        if all(value is None for value in row.values()):
            continue
        workbook_count += 1
        title_key = key(row["title"])
        row["branch"] = {"mid": "medium"}.get(key(row["branch"]), key(row["branch"]))
        group = groups.get((row["branch"], key(row["group"])))
        link_cell = cells[columns["link"]]
        link = link_cell.hyperlink.target if link_cell.hyperlink else row["link"]
        sid = spotify_id(link)
        candidates = [
            item for item in legacy
            if (item["spotify_id"] == sid if sid else key(item["title"]) == title_key)
        ]
        if len(candidates) > 1 or (candidates and not sid and source_titles[title_key] > 1):
            report.append(f"Row {number}: ambiguous legacy match for {row['title']!r}")
            candidates = []
        old = next(iter(candidates), None)
        explicit = cells[columns["internal id"]].value if "internal id" in columns else None
        explicit = explicit or title_ids.get(title_key)
        if (
            (sid or (old and old["spotify_id"])) in excluded_spotify_ids
            or str(explicit or "").strip() in excluded_internal_ids
            or title_key in excluded_titles
        ):
            report.append(f"Row {number}: withheld exhibition exclusion {row['title']!r}")
            continue
        if link and not sid:
            report.append(f"Row {number}: invalid direct link for {row['title']!r}")
        if (sid or (old and old["spotify_id"])) in retired_legacy:
            report.append(f"Row {number}: withheld retired legacy playlist {row['title']!r}")
            continue
        if key(row["group"]) == "not for listening" or (group and group.get("provisional")):
            report.append(f"Row {number}: withheld ({row['group']})")
            if sid or old:
                excluded_legacy.add(sid or old["spotify_id"])
            continue
        if not title_key or not group:
            raise ValueError(f"Row {number}: review missing title or unknown placement {row['title']!r}, {row['branch']}/{row['group']}")
        row["group"] = group["group"]
        row["route"] = group["placement"]
        if old:
            sid = old["spotify_id"]
            used_legacy.add(sid)
            if not spotify_id(link):
                report.append(f"Row {number}: recovered legacy link for {row['title']!r}")
            if old["route"] != row["route"]:
                report.append(f"Row {number}: placement conflict for {row['title']!r}: {old['route']} → {row['route']} (workbook placement used)")
        if sid and sid in seen_spotify:
            prior = seen_spotify[sid]
            report.append(f"Row {number}: duplicate Spotify ID {sid} for {row['title']!r}; first occurrence {prior['title']!r} at {prior['route']}, duplicate at {row['route']}")
            if prior["route"] != row["route"]:
                report.append(f"Row {number}: conflicting placement for {sid}; first workbook placement used")
            continue
        if not sid:
            report.append(f"Row {number}: missing direct link for {row['title']!r}")
        for field in ("songs", "hours"):
            value = row[field]
            if value is None:
                continue
            try:
                number_value = float(value)
                if not 0 <= number_value < float("inf") or (field == "songs" and not number_value.is_integer()):
                    raise ValueError
                row[field] = int(number_value) if number_value.is_integer() else number_value
            except (TypeError, ValueError):
                report.append(f"Row {number}: invalid {field} value {value!r} for {row['title']!r}")
                row[field] = None
        # Preserve previously published identifiers when a link is added or a group changes.
        matches = [p for p in previous if sid and p.get("spotify_id") == sid]
        if not matches and source_titles[title_key] == 1:
            matches = [
                p for p in previous
                if key(p["title"]) == title_key and (not sid or not p.get("spotify_id"))
            ]
        if len(matches) > 1 or (not sid and source_titles[title_key] > 1):
            report.append(f"Row {number}: ambiguous prior identity for {row['title']!r}; use Internal ID to resolve")
        seed = title_key if source_titles[title_key] == 1 else f"{title_key}/{row['route']}"
        generated = f"spotify-{sid}" if sid else f"playlist-{hashlib.sha256(seed.encode()).hexdigest()[:16]}"
        row["id"] = str(explicit).strip() if explicit else matches[0]["id"] if len(matches) == 1 else generated
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", row["id"]) or row["id"] in seen_id:
            raise ValueError(f"Row {number}: invalid or duplicate internal ID {row['id']!r}; use a unique Internal ID")
        seen_id.add(row["id"])
        row["spotify_id"] = sid
        row["link"] = f"https://open.spotify.com/playlist/{sid}" if sid else None
        row = {field: value for field, value in row.items() if value is not None and str(value).strip()}
        records.append(row)
        if sid:
            seen_spotify[sid] = row

    # Apply exclusions even if the same identity also appeared under a public group.
    records = [row for row in records if row.get("spotify_id") not in excluded_legacy]
    for item in legacy:
        sid = item["spotify_id"]
        if sid in excluded_spotify_ids or f"spotify-{sid}" in excluded_internal_ids or key(item["title"]) in excluded_titles:
            continue
        if sid in retired_legacy:
            report.append(f"Withheld retired legacy playlist {item['title']!r} ({sid})")
            continue
        if sid in used_legacy or sid in excluded_legacy:
            continue
        group = next(h for h in headers if h["placement"] == item["route"])
        records.append({
            "id": f"spotify-{sid}", "title": item["title"], "branch": group["branch"],
            "group": group["group"], "route": item["route"], "spotify_id": sid,
            "link": f"https://open.spotify.com/playlist/{sid}",
        })
        report.append(f"Retained legacy-only playlist {item['title']!r} at {item['route']}")
    workbook.close()
    return records, [
        f"Workbook rows: {workbook_count}",
        f"Published records: {len(records)} {show_counts(records)}",
        f"Public records without direct links: {sum('link' not in row for row in records)}",
        *report,
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--sheet", default="Sheet1")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    records, lines = import_workbook(args.workbook, args.sheet)
    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(records, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    temporary.replace(OUTPUT)
    report = "\n".join(lines) + "\n"
    if args.report:
        args.report.write_text(report, encoding="utf-8")
    print(report, end="")


if __name__ == "__main__":
    main()
