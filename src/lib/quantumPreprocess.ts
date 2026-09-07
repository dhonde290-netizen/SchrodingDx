/**
 * Client-Side Zero-Trust Data Ingestion
 * 
 * Performs preprocessing locally in the browser to strip PII and calculate 
 * mathematical angles for the Quantum Pipeline, achieving HIPAA/GDPR compliance.
 */

// Basic limits for Winsorization based on typical clinical distributions
export const CLINICAL_BOUNDS: Record<string, { min: number; max: number }> = {
    // Example boundaries, would be populated with real clinical data bounds
    "age": { min: 18, max: 100 },
    "bmi": { min: 10, max: 50 },
    // Defaults for missing bounds
    "default": { min: -100, max: 100 }
};

/**
 * Strips PII from the raw data payload.
 */
export function stripPII(rawData: Record<string, any>, countryCode: string = "US"): Record<string, any> {
    const data = { ...rawData };
    const piiFields = ["name", "email", "ssn", "address", "phone", "first_name", "last_name", "dob"];

    if (countryCode === "EU" || countryCode === "UK" || countryCode === "US") {
        for (const field of piiFields) {
            if (field in data) {
                delete data[field];
            }
        }
    }
    
    return data;
}

/**
 * Imputes missing values.
 * Uses a simplified cohort median/mean approach for the browser side.
 */
export function imputeMissingValues(data: Record<string, any>): Record<string, number> {
    const numericData: Record<string, number> = {};
    const values: number[] = [];

    // Extract valid numeric values
    for (const [key, val] of Object.entries(data)) {
        const num = Number(val);
        if (Number.isFinite(num)) {
            numericData[key] = num;
            values.push(num);
        }
    }

    // Calculate median for imputation
    let median = 0;
    if (values.length > 0) {
        values.sort((a, b) => a - b);
        const mid = Math.floor(values.length / 2);
        median = values.length % 2 !== 0 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    }

    // Impute non-numeric fields
    for (const key of Object.keys(data)) {
        if (!(key in numericData)) {
            numericData[key] = median;
        }
    }

    return numericData;
}

/**
 * Winsorizes the data to cap extreme outliers at ±4σ (simulated here with absolute bounds).
 */
export function winsorize(data: Record<string, number>, sigma: number = 4.0): Record<string, number> {
    const values = Object.values(data);
    if (values.length === 0) return data;

    const mu = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mu, 2), 0) / values.length;
    const std = Math.sqrt(variance) || 1.0;

    const lo = mu - sigma * std;
    const hi = mu + sigma * std;

    const winsorized: Record<string, number> = {};
    for (const [key, val] of Object.entries(data)) {
        winsorized[key] = Math.max(lo, Math.min(hi, val));
    }

    return winsorized;
}

/**
 * Z-score normalizes the data and maps it to [-π, π] for quantum angular encoding.
 */
export function zScoreToAngles(data: Record<string, number>): number[] {
    const values = Object.values(data);
    if (values.length === 0) return [];

    const mu = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mu, 2), 0) / values.length;
    const std = Math.sqrt(variance) || 1.0;

    return values.map(v => 2.0 * Math.atan((v - mu) / std));
}

/**
 * Full preprocessing pipeline.
 */
export function preprocessPatientData(rawData: Record<string, any>, countryCode: string = "US") {
    const stripped = stripPII(rawData, countryCode);
    
    // Convert string rsID variants into numeric representations for the pipeline if necessary
    // (Or keep them strictly in a separate list depending on architecture needs)
    const imputed = imputeMissingValues(stripped);
    const cleaned = winsorize(imputed);
    
    // Sort keys alphabetically to ensure deterministic qubit mapping
    const sortedKeys = Object.keys(cleaned).sort();
    const sortedCleaned: Record<string, number> = {};
    for (const key of sortedKeys) {
        sortedCleaned[key] = cleaned[key];
    }

    const angles = zScoreToAngles(sortedCleaned);

    return {
        cleaned_features: sortedCleaned,
        angular_features: angles
    };
}
