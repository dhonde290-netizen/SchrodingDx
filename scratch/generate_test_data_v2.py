import json
import csv
import os

OUT_DIR = r"D:\Engineering\SY\EDI\gene-editing\testing_v2"
os.makedirs(OUT_DIR, exist_ok=True)

# ─── ONCOLOGY ───
oncology_case_a = {
    "patient_id": "ONC-NEW-101",
    "disease_category": "ONCOLOGY",
    "country_code": "CA",
    "features": {
        "area_worst": 1.4,
        "texture_worst": 0.8,
        "smoothness_worst": 0.5,
        "radius_worst": 1.1,
        "symmetry_worst": 0.7,
        "concave_points_worst": 1.3
    }
}

oncology_case_b = {
    "patient_id": "ONC-NEW-102",
    "disease_category": "ONCOLOGY",
    "country_code": "AU",
    "features": {
        "brca2": 0.92,
        "tp53": 0.85,
        "myc": 0.78,
        "alk": 0.81,
        "area_worst": 1.5,
        "concave_points_worst": 1.4
    }
}

# ─── CARDIOLOGY ───
cardio_case_a = {
    "patient_id": "CAR-NEW-201",
    "disease_category": "CARDIOLOGY",
    "country_code": "BR",
    "features": {
        "age": 55,
        "resting_bp": 135,
        "cholesterol": 220,
        "troponin": 0.1,
        "bnp": 60,
        "exercise_angina": 0.0
    }
}

cardio_case_b = {
    "patient_id": "CAR-NEW-202",
    "disease_category": "CARDIOLOGY",
    "country_code": "MX",
    "features": {
        "age": 68,
        "resting_bp": 170,
        "cholesterol": 300,
        "troponin": 1.8,
        "bnp": 500,
        "exercise_angina": 1.0,
        "ecg_st_depression": 3.0,
        "ecg_rr_interval": 520.0,
        "ecg_qrs_duration": 140.0,
        "ecg_qtc_interval": 490.0,
        "ecg_t_wave_inversion": 1.0
    }
}

# ─── NEUROLOGY ───
neuro_case_a = {
    "patient_id": "NEU-NEW-301",
    "disease_category": "NEUROLOGY",
    "country_code": "SE",
    "features": {
        "age": 62,
        "apoe": "e3/e4",
        "mmse_score": 25.0,
        "mri_hippocampal_vol": 3900.0
    }
}

neuro_case_b = {
    "patient_id": "NEU-NEW-302",
    "disease_category": "NEUROLOGY",
    "country_code": "NO",
    "features": {
        "age": 82,
        "apoe": "e4/e4",
        "mmse_score": 14.0,
        "mri_hippocampal_vol": 1800.0,
        "mri_amyloid_beta_pet": 2.1,
        "mri_tau_pet": 1.9,
        "csf_ptau": 1.8,
        "csf_abeta42": 0.2
    }
}

payloads = [
    ("oncology_case_a_v2.json", oncology_case_a),
    ("oncology_case_b_v2.json", oncology_case_b),
    ("cardiology_case_a_v2.json", cardio_case_a),
    ("cardiology_case_b_v2.json", cardio_case_b),
    ("neurology_case_a_v2.json", neuro_case_a),
    ("neurology_case_b_v2.json", neuro_case_b)
]

for filename, data in payloads:
    with open(os.path.join(OUT_DIR, filename), "w") as f:
        json.dump(data, f, indent=4)

# Create a sample CSV with mixed data for bulk testing / upload testing
csv_data = [
    ["patient_id", "disease_category", "age", "brca2", "troponin", "apoe", "mmse_score", "area_worst", "ecg_rr_interval", "mri_hippocampal_vol"],
    ["PT-CSV-NEW-01", "ONCOLOGY", 50, 0.95, 0.0, "e3/e3", 30, 1.6, 0, 0],
    ["PT-CSV-NEW-02", "CARDIOLOGY", 71, 0.0, 1.4, "e3/e3", 30, 0.0, 490, 0],
    ["PT-CSV-NEW-03", "NEUROLOGY", 88, 0.0, 0.0, "e4/e4", 12, 0.0, 0, 1750],
    ["PT-CSV-NEW-04", "ONCOLOGY", 35, 0.1, 0.0, "e3/e3", 30, 0.5, 0, 0],
    ["PT-CSV-NEW-05", "CARDIOLOGY", 52, 0.0, 0.1, "e3/e3", 30, 0.0, 810, 0],
]

with open(os.path.join(OUT_DIR, "bulk_upload_sample_v2.csv"), "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerows(csv_data)

print(f"Generated {len(payloads)} JSON payloads and 1 CSV file in {OUT_DIR}")
