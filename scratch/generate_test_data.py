import json
import csv
import os
import random

OUT_DIR = r"D:\Engineering\SY\EDI\gene-editing\test_data"
os.makedirs(OUT_DIR, exist_ok=True)

# ─── ONCOLOGY ───
oncology_case_a = {
    "patient_id": "ONC-A-101",
    "disease_category": "ONCOLOGY",
    "country_code": "US",
    "features": {
        "area_worst": 0.8,
        "texture_worst": 0.6,
        "smoothness_worst": 0.7,
        "radius_worst": 0.9,
        "symmetry_worst": 0.5,
        "concave_points_worst": 0.9
    }
}

oncology_case_b = {
    "patient_id": "ONC-B-102",
    "disease_category": "ONCOLOGY",
    "country_code": "UK",
    "features": {
        "brca1": 0.95,
        "tp53": 0.88,
        "pik3ca": 0.7,
        "egfr": 0.82,
        "area_worst": 1.2,
        "concave_points_worst": 1.1
    }
}

# ─── CARDIOLOGY ───
cardio_case_a = {
    "patient_id": "CAR-A-201",
    "disease_category": "CARDIOLOGY",
    "country_code": "IN",
    "features": {
        "age": 65,
        "resting_bp": 140,
        "cholesterol": 240,
        "troponin": 0.2,
        "bnp": 80,
        "exercise_angina": 0.0
    }
}

cardio_case_b = {
    "patient_id": "CAR-B-202",
    "disease_category": "CARDIOLOGY",
    "country_code": "JP",
    "features": {
        "age": 72,
        "resting_bp": 160,
        "cholesterol": 280,
        "troponin": 1.2,
        "bnp": 400,
        "exercise_angina": 1.0,
        "ecg_st_depression": 2.5,
        "ecg_rr_interval": 500.0,
        "ecg_qrs_duration": 130.0,
        "ecg_qtc_interval": 480.0,
        "ecg_t_wave_inversion": 1.0
    }
}

# ─── NEUROLOGY ───
neuro_case_a = {
    "patient_id": "NEU-A-301",
    "disease_category": "NEUROLOGY",
    "country_code": "DE",
    "features": {
        "age": 55,
        "apoe": "e3/e3",
        "mmse_score": 28.0,
        "mri_hippocampal_vol": 4200.0
    }
}

neuro_case_b = {
    "patient_id": "NEU-B-302",
    "disease_category": "NEUROLOGY",
    "country_code": "FR",
    "features": {
        "age": 78,
        "apoe": "e4/e4",
        "mmse_score": 18.0,
        "mri_hippocampal_vol": 2100.0,
        "mri_amyloid_beta_pet": 1.8,
        "mri_tau_pet": 1.6,
        "csf_ptau": 1.5,
        "csf_abeta42": 0.4
    }
}

payloads = [
    ("oncology_case_a_simple.json", oncology_case_a),
    ("oncology_case_b_complex.json", oncology_case_b),
    ("cardiology_case_a_simple.json", cardio_case_a),
    ("cardiology_case_b_complex.json", cardio_case_b),
    ("neurology_case_a_simple.json", neuro_case_a),
    ("neurology_case_b_complex.json", neuro_case_b)
]

for filename, data in payloads:
    with open(os.path.join(OUT_DIR, filename), "w") as f:
        json.dump(data, f, indent=4)

# Create a sample CSV with mixed data for bulk testing / upload testing
csv_data = [
    ["patient_id", "disease_category", "age", "brca1", "troponin", "apoe", "mmse_score", "area_worst", "ecg_rr_interval", "mri_hippocampal_vol"],
    ["PT-CSV-001", "ONCOLOGY", 45, 0.9, 0.0, "e3/e3", 30, 1.4, 0, 0],
    ["PT-CSV-002", "CARDIOLOGY", 68, 0.0, 1.1, "e3/e3", 30, 0.0, 480, 0],
    ["PT-CSV-003", "NEUROLOGY", 82, 0.0, 0.0, "e4/e4", 16, 0.0, 0, 1900],
    ["PT-CSV-004", "ONCOLOGY", 30, 0.1, 0.0, "e3/e3", 30, 0.4, 0, 0],
    ["PT-CSV-005", "CARDIOLOGY", 50, 0.0, 0.1, "e3/e3", 30, 0.0, 800, 0],
]

with open(os.path.join(OUT_DIR, "bulk_upload_sample.csv"), "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerows(csv_data)

print(f"Generated {len(payloads)} JSON payloads and 1 CSV file in {OUT_DIR}")
