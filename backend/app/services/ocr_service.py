
import re
import cv2
import easyocr
import numpy as np

from functools import lru_cache
from datetime import datetime


@lru_cache(maxsize=1)
def get_reader():
    return easyocr.Reader(["en"], gpu=False)


MONTHS = {
    "JAN": 1, "FEB": 2, "MAR": 3, "APR": 4,
    "MAY": 5, "JUN": 6, "JUL": 7, "AUG": 8,
    "SEP": 9, "OCT": 10, "NOV": 11, "DEC": 12
}

MONTH_FIXES = {
    "RUG": "AUG",
    "AUC": "AUG",
    "AU6": "AUG",
    "0CT": "OCT",
    "0EC": "DEC",
    "N0V": "NOV"
}


def preprocess_image(image_bytes):

    array = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)

    if image is None:
        raise ValueError("Invalid image file.")

    height, width = image.shape[:2]

    scale = max(2.0, 1800 / width)

    image = cv2.resize(
        image,
        None,
        fx=scale,
        fy=scale,
        interpolation=cv2.INTER_CUBIC
    )

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    clahe = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    )

    return clahe.apply(gray)


def fix_month(month):

    month = month.upper().strip(".,:;")

    month = MONTH_FIXES.get(month, month)

    return month[:3] if month[:3] in MONTHS else None


def extract_dates(text):

    text = text.upper()

    # Correct common OCR errors in month names
    for wrong, correct in MONTH_FIXES.items():
        text = text.replace(wrong, correct)

    candidates = []

    patterns = [
        # 10 AUG 23 / 08 AUG. 2026
        r"\b(\d{1,2})\s+([A-Z]{3})[.,]?\s*['`]?\s*(\d{2,4})\b",

        # 10-08-2023 / 08/08/26
        r"\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b"
    ]

    for match in re.finditer(patterns[0], text):

        day = int(match.group(1))
        month = fix_month(match.group(2))
        year = int(match.group(3))

        if year < 100:
            year += 2000

        if month:
            try:
                date = datetime(year, MONTHS[month], day)

                candidates.append({
                    "raw_date": match.group(0),
                    "normalized_date": date.strftime("%Y-%m-%d")
                })
            except ValueError:
                pass

    for match in re.finditer(patterns[1], text):

        day = int(match.group(1))
        month = int(match.group(2))
        year = int(match.group(3))

        if year < 100:
            year += 2000

        try:
            date = datetime(year, month, day)

            candidates.append({
                "raw_date": match.group(0),
                "normalized_date": date.strftime("%Y-%m-%d")
            })
        except ValueError:
            pass

    unique = {}

    for candidate in candidates:
        unique[candidate["normalized_date"]] = candidate

    return list(unique.values())



def classify_date(text, date_text):

    text = text.upper()
    date_text = date_text.upper()

    date_position = text.find(date_text)

    if date_position == -1:
        return "unknown"

    preceding_text = text[:date_position]

    mfg_matches = list(re.finditer(
        r"\b(MFG|MFD|MANUFACTURED|PKD|PACKED)\b",
        preceding_text
    ))

    exp_matches = list(re.finditer(
        r"\b(EXP|EXPIRY|EXPIRES|USE\s*BY|BEST\s*BEFORE)\b",
        preceding_text
    ))

    last_mfg = mfg_matches[-1].start() if mfg_matches else -1
    last_exp = exp_matches[-1].start() if exp_matches else -1

    if last_mfg == -1 and last_exp == -1:
        return "unknown"

    if last_mfg > last_exp:
        return "manufacturing_date"

    return "expiry_date"



def scan_grocery_package(image_bytes):

    image = preprocess_image(image_bytes)
    reader = get_reader()

    # Paragraph mode attempts to combine nearby words
    results = reader.readtext(
        image,
        detail=1,
        paragraph=True
    )

    extracted_lines = []

    for result in results:

        box, text = result

        text = text.strip()

        if text:
            extracted_lines.append(text)

    full_text = "\n".join(extracted_lines)

    candidates = extract_dates(full_text)

    final_candidates = []

    for candidate in candidates:

        raw_date = candidate["raw_date"]

        matching_line = ""

        for index, line in enumerate(extracted_lines):

            if raw_date.lower() in line.lower():

                nearby = extracted_lines[
                    max(0, index - 1):min(len(extracted_lines), index + 2)
                ]

                matching_line = " ".join(nearby)
                break

        final_candidates.append({
            **candidate,
            "nearby_text": matching_line,
            "suggested_field": classify_date(full_text, raw_date),
            "verification_required": True
        })

    return {
        "extracted_text": extracted_lines,
        "date_candidates": final_candidates,
        "verification_required": True,
        "message": "Please verify extracted dates before saving."
    }
