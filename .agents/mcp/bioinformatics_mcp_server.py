"""
bioinformatics_mcp_server.py
-----------------------------
MCP Server: Bioinformatics Tools for Antigravity
-------------------------------------------------
Uses the mcp lowlevel Server API with add_request_handler.

Tools:
  1. find_pam_sites          - Scan DNA for PAM sites on both strands
  2. fetch_gene_sequence     - NCBI lookup by gene symbol -> FASTA
  3. encode_dna_sequence     - DNA string -> integer array (PyTorch input)
  4. calculate_gc_content    - GC% with optimal range flag
  5. check_poly_t            - Detect Pol3 termination signals (TTTT)
  6. generate_grna_candidates - Full pipeline: PAM + GC filter + ranking
"""

import asyncio
import json
import re

from mcp.server.lowlevel import Server
from mcp.server.stdio import stdio_server
import mcp.types as types

try:
    from Bio import Entrez, SeqIO
    BIO_AVAILABLE = True
except ImportError:
    BIO_AVAILABLE = False


# ──────────────────────────────────────────────
# Core Bioinformatics Functions (pure Python)
# ──────────────────────────────────────────────

def _find_pam_sites(sequence: str, pam_pattern: str = "NGG") -> list:
    seq = sequence.upper()
    pam_regex = pam_pattern.upper().replace('N', '[ACGT]').replace('R', '[AG]')
    complement = {'A': 'T', 'T': 'A', 'C': 'G', 'G': 'C'}
    candidates = []
    for match in re.finditer(pam_regex, seq):
        pam_start = match.start()
        guide_start = pam_start - 20
        if guide_start >= 0:
            candidates.append({
                "position": guide_start, "strand": "+",
                "pam_found": match.group(),
                "grna_20bp": seq[guide_start:pam_start],
                "full_23bp": seq[guide_start:pam_start] + match.group()
            })
    rev_comp = ''.join(complement.get(b, 'N') for b in reversed(seq))
    for match in re.finditer(pam_regex, rev_comp):
        pam_start = match.start()
        guide_start = pam_start - 20
        if guide_start >= 0:
            guide = rev_comp[guide_start:pam_start]
            candidates.append({
                "position": len(seq) - pam_start - len(match.group()),
                "strand": "-", "pam_found": match.group(),
                "grna_20bp": guide, "full_23bp": guide + match.group()
            })
    return candidates


def _calculate_gc_content(sequence: str) -> float:
    seq = sequence.upper()
    if not seq:
        return 0.0
    return round((seq.count('G') + seq.count('C')) / len(seq), 4)


def _check_poly_t(sequence: str, run_length: int = 4) -> dict:
    pattern = 'T' * run_length
    seq = sequence.upper()
    positions = [m.start() for m in re.finditer(f'(?={pattern})', seq)]
    return {
        "has_poly_t_run": len(positions) > 0,
        "run_length_checked": run_length,
        "positions": positions,
        "warning": "Poly-T run detected — may cause Pol III termination" if positions else None
    }


def _encode_dna_sequence(sequence: str, max_len: int = 23) -> list:
    char2int = {'A': 1, 'C': 2, 'G': 3, 'T': 4, 'N': 0}
    seq = sequence.upper()[:max_len]
    encoded = [char2int.get(nuc, 0) for nuc in seq]
    encoded += [0] * (max_len - len(encoded))
    return encoded


def _fetch_gene_sequence_ncbi(gene_symbol: str, organism: str = "Homo sapiens") -> dict:
    if not BIO_AVAILABLE:
        return {"error": "biopython not installed"}
    try:
        Entrez.email = "crispr_platform@research.org"
        handle = Entrez.esearch(
            db="nucleotide",
            term=f"{gene_symbol}[Gene Name] AND {organism}[Organism] AND mRNA[Filter]",
            retmax=1
        )
        record = Entrez.read(handle)
        handle.close()
        ids = record.get("IdList", [])
        if not ids:
            return {"error": f"No records found for '{gene_symbol}' in {organism}"}
        fetch_handle = Entrez.efetch(db="nucleotide", id=ids[0], rettype="fasta", retmode="text")
        fasta_text = fetch_handle.read()
        fetch_handle.close()
        from io import StringIO
        rec = SeqIO.read(StringIO(fasta_text), "fasta")
        seq = str(rec.seq)
        return {
            "gene_symbol": gene_symbol, "organism": organism,
            "ncbi_id": ids[0], "accession": rec.id,
            "description": rec.description, "length_bp": len(seq),
            "sequence_fasta": fasta_text.strip(),
            "sequence_preview": seq[:200] + "..." if len(seq) > 200 else seq
        }
    except Exception as e:
        return {"error": str(e)}


def _generate_grna_candidates(sequence: str, pam_pattern: str = "NGG", max_candidates: int = 10) -> dict:
    candidates = _find_pam_sites(sequence, pam_pattern)
    scored = []
    for c in candidates:
        gc = _calculate_gc_content(c["grna_20bp"])
        poly_t = _check_poly_t(c["grna_20bp"])
        c["gc_content"] = gc
        c["gc_optimal"] = 0.40 <= gc <= 0.70
        c["poly_t_warning"] = poly_t["has_poly_t_run"]
        c["priority_score"] = round(
            (1.0 if c["gc_optimal"] else 0.5) * (0.5 if c["poly_t_warning"] else 1.0), 2
        )
        scored.append(c)
    scored.sort(key=lambda x: x["priority_score"], reverse=True)
    return {
        "total_pam_sites_found": len(scored),
        "candidates_returned": min(len(scored), max_candidates),
        "candidates": scored[:max_candidates]
    }


def _dispatch(name: str, arguments: dict) -> dict:
    if name == "find_pam_sites":
        return {"result": _find_pam_sites(arguments["sequence"], arguments.get("pam_pattern", "NGG"))}
    elif name == "fetch_gene_sequence":
        return _fetch_gene_sequence_ncbi(arguments["gene_symbol"], arguments.get("organism", "Homo sapiens"))
    elif name == "encode_dna_sequence":
        enc = _encode_dna_sequence(arguments["sequence"], arguments.get("max_len", 23))
        return {"encoded": enc, "length": len(enc)}
    elif name == "calculate_gc_content":
        gc = _calculate_gc_content(arguments["sequence"])
        return {
            "gc_content": gc, "gc_percent": f"{gc*100:.1f}%",
            "is_optimal": 0.40 <= gc <= 0.70,
            "recommendation": (
                "Optimal GC (40-70%)" if 0.40 <= gc <= 0.70 else
                "GC too high (>70%)" if gc > 0.70 else "GC too low (<40%)"
            )
        }
    elif name == "check_poly_t":
        return _check_poly_t(arguments["sequence"], arguments.get("run_length", 4))
    elif name == "generate_grna_candidates":
        return _generate_grna_candidates(
            arguments["sequence"],
            arguments.get("pam_pattern", "NGG"),
            arguments.get("max_candidates", 10)
        )
    return {"error": f"Unknown tool: {name}"}


# ──────────────────────────────────────────────
# MCP Server (lowlevel add_request_handler API)
# ──────────────────────────────────────────────

TOOLS = [
    types.Tool(
        name="find_pam_sites",
        description="Scan a DNA sequence for CRISPR PAM sites on both strands. Returns candidate 20bp gRNA sequences with positions. Supports NGG (SpCas9), NAG, NNGRRT (SaCas9), TTN (Cpf1). N=any base, R=A/G.",
        inputSchema={"type": "object", "properties": {"sequence": {"type": "string"}, "pam_pattern": {"type": "string", "default": "NGG"}}, "required": ["sequence"]}
    ),
    types.Tool(
        name="fetch_gene_sequence",
        description="Fetch mRNA sequence for a gene from NCBI by symbol (e.g. BCL11A, BRCA1, TP53, HBB, EGFR). Returns FASTA, accession, length.",
        inputSchema={"type": "object", "properties": {"gene_symbol": {"type": "string"}, "organism": {"type": "string", "default": "Homo sapiens"}}, "required": ["gene_symbol"]}
    ),
    types.Tool(
        name="encode_dna_sequence",
        description="Convert DNA string to integer array for PyTorch model input. Vocabulary: N=0, A=1, C=2, G=3, T=4. Pads to max_len.",
        inputSchema={"type": "object", "properties": {"sequence": {"type": "string"}, "max_len": {"type": "integer", "default": 23}}, "required": ["sequence"]}
    ),
    types.Tool(
        name="calculate_gc_content",
        description="Calculate GC content [0.0-1.0] of a DNA sequence. Optimal gRNA range is 0.40-0.70. High GC (>0.70) reduces activity.",
        inputSchema={"type": "object", "properties": {"sequence": {"type": "string"}}, "required": ["sequence"]}
    ),
    types.Tool(
        name="check_poly_t",
        description="Check for poly-T runs (TTTT+) that cause Pol III early termination. Any gRNA with TTTT should be deprioritised.",
        inputSchema={"type": "object", "properties": {"sequence": {"type": "string"}, "run_length": {"type": "integer", "default": 4}}, "required": ["sequence"]}
    ),
    types.Tool(
        name="generate_grna_candidates",
        description="Full gRNA design pipeline: find PAM sites, filter by GC (40-70%), flag poly-T, return ranked candidates ready for model scoring.",
        inputSchema={"type": "object", "properties": {"sequence": {"type": "string"}, "pam_pattern": {"type": "string", "default": "NGG"}, "max_candidates": {"type": "integer", "default": 10}}, "required": ["sequence"]}
    ),
]


app = Server("bioinformatics")


async def main():
    async with stdio_server() as (read_stream, write_stream):

        async def handle_list_tools(request):
            return types.ListToolsResult(tools=TOOLS)

        async def handle_call_tool(request):
            name = request.params.name
            arguments = dict(request.params.arguments or {})
            try:
                result = _dispatch(name, arguments)
                return types.CallToolResult(
                    content=[types.TextContent(type="text", text=json.dumps(result, indent=2))]
                )
            except Exception as e:
                return types.CallToolResult(
                    content=[types.TextContent(type="text", text=json.dumps({"error": str(e)}))]
                )

        app.add_request_handler("tools/list", types.ListToolsRequest, handle_list_tools)
        app.add_request_handler("tools/call", types.CallToolRequest, handle_call_tool)

        await app.run(read_stream, write_stream, app.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
