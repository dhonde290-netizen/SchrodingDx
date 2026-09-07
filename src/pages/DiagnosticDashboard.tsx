import React, { useState } from 'react';
import { preprocessPatientData } from '../lib/quantumPreprocess';

export default function DiagnosticDashboard() {
    const [patientData, setPatientData] = useState<Record<string, any>>({
        name: "John Doe",
        age: 45,
        bmi: 25.4,
        ecg_st_depression: 1.2
    });
    const [status, setStatus] = useState<string>("idle");

    const handleRunDiagnosis = async () => {
        try {
            setStatus("preprocessing");
            
            // 1. Client-Side Zero-Trust Preprocessing
            const { cleaned_features, angular_features } = preprocessPatientData(patientData, "US");
            
            // 2. Generate random UUID
            const patient_id = crypto.randomUUID();

            setStatus("submitting");

            // 3. POST the anonymous mathematical payload to the backend
            const response = await fetch("http://localhost:8000/api/quantum/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patient_id,
                    angular_features,
                    cleaned_features
                })
            });

            if (!response.ok) {
                throw new Error("Failed to start quantum diagnostic pipeline.");
            }

            const data = await response.json();
            setStatus(`running (Task ID: ${data.task_id})`);
            
            // Here we would typically connect to the SSE endpoint /api/quantum/stream/:task_id

        } catch (error) {
            console.error(error);
            setStatus("error");
        }
    };

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-4">SchrodingDx Diagnostic Dashboard</h1>
            <div className="bg-gray-100 p-4 rounded mb-4">
                <h2 className="font-semibold mb-2">Raw Patient Data (Contains PII)</h2>
                <pre>{JSON.stringify(patientData, null, 2)}</pre>
            </div>
            <button 
                onClick={handleRunDiagnosis}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
                Run Diagnosis (Zero-Trust)
            </button>
            <p className="mt-4 text-gray-600">Status: {status}</p>
        </div>
    );
}
