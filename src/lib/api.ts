/**
 * API Client Interface connecting Next.js Frontend with Python FastAPI + LangGraph Backend
 */

export interface AnalysisResponse {
  task_id: string;
  gene_symbol: string;
  sequence: string;
  length: number;
  gc_content_percent: number;
  status: string;
  candidates: Array<{
    id: string;
    position: number;
    strand: '+' | 'rev';
    sequence: string;
    pam: string;
    mitScore: number;
    cfdScore: number;
    doenchScore: number;
    morenoScore: number;
    oofScore: number;
    lindelScore: number;
    gcContent: number;
    pol3Warning?: boolean;
    enzymes: string[];
    offTargetCount: [number, number, number, number, number];
    offTargetsSeed: [number, number, number, number, number];
    variants: Array<{ pos: number; ref: string; alt: string; rsid: string; freq: number }>;
  }>;
  safety_evaluations: Record<string, any>;
  literature_context: string;
  errors: string[];
  processed_at: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000';

export async function checkBackendHealth(): Promise<{ online: boolean; system?: string; engine?: string }> {
  try {
    const res = await fetch(`${BACKEND_URL}/`, { cache: 'no-store' });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: true, system: data.system, engine: data.engine };
  } catch (err) {
    return { online: false };
  }
}

export async function analyzeGeneSequence(
  sequence: string,
  geneSymbol = 'CUSTOM_LOCUS',
  genomeAssembly = 'hg38',
  pamType = '20bp-NGG'
): Promise<AnalysisResponse | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sequence,
        gene_symbol: geneSymbol,
        genome_assembly: genomeAssembly,
        pam_type: pamType
      })
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("Backend API offline, falling back to local client calculation.");
    return null;
  }
}

export async function uploadAndParseBioFile(file: File): Promise<{ extracted_fasta: string; gc_content_percent: number } | null> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BACKEND_URL}/api/parse-file`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}
