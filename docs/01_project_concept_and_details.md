# 01 — Project Concept & Complete Details

> **What is this project?**
> An AI-powered desktop and web platform that automates the full workflow of designing a CRISPR gene-editing experiment — from loading a raw DNA sequence all the way to predicting how the cell will repair itself after the cut.

---

## Table of Contents

1. [What Problem Are We Solving?](#1-what-problem-are-we-solving)
2. [Biology 101 — What You Need to Know](#2-biology-101--what-you-need-to-know)
3. [What is CRISPR?](#3-what-is-crispr)
4. [Why is Designing CRISPR Edits Hard?](#4-why-is-designing-crispr-edits-hard)
5. [How AI Fixes These Problems](#5-how-ai-fixes-these-problems)
6. [The Full Project Vision](#6-the-full-project-vision)
7. [What the Platform Does (Feature List)](#7-what-the-platform-does-feature-list)
8. [Technology Stack](#8-technology-stack)
9. [How We Compare to Existing Tools](#9-how-we-compare-to-existing-tools)
10. [Academic Foundation (Key Papers)](#10-academic-foundation-key-papers)
11. [Intellectual Property & Compliance](#11-intellectual-property--compliance)
12. [Glossary of Terms](#12-glossary-of-terms)

---

## 1. What Problem Are We Solving?

Imagine you are a scientist who wants to fix a broken gene that causes cancer. You need to:

1. Find the right spot in the DNA to cut
2. Design a small "guide molecule" (gRNA) that tells the cutting tool exactly where to go
3. Check that the guide molecule won't accidentally cut the wrong place in the entire genome (which has 3 billion letters!)
4. Predict how the cell will repair itself after the cut (because the *type* of repair determines whether you actually fixed the gene or made it worse)
5. Do all of this before touching a single test tube

**Today, scientists do this using 4–6 different separate software tools, manually copy-pasting data between them, and it takes days.**

**Our platform does all of this in one place, automatically, in seconds.**

---

## 2. Biology 101 — What You Need to Know

You don't need a biology degree to understand this project, but you need to know 4 key concepts:

### DNA — The Blueprint of Life
- DNA is a long string of 4 letters: **A** (Adenine), **T** (Thymine), **C** (Cytosine), **G** (Guanine)
- Humans have about **3 billion** of these letters in every cell
- Genes are specific sections of this long string that act as instructions for making proteins
- Example: the BRCA1 gene has instructions for a protein that repairs DNA damage. When BRCA1 is broken, it causes breast cancer.

### Proteins — The Workers of the Cell
- Genes are "read" by the cell to produce proteins
- Proteins do almost everything in the body: build structures, carry oxygen, fight infection, repair damage
- A broken gene produces a broken protein → disease

### RNA — The Messenger
- RNA is a temporary copy of a gene. Think of it like a photocopy of a blueprint.
- **Guide RNA (gRNA)** is a specially designed RNA molecule we use to tell the Cas9 enzyme exactly where to cut the DNA

### DNA Repair Pathways — How Cells Fix Cuts
When DNA is cut, the cell tries to repair it. There are 3 main ways:
- **NHEJ** (Non-Homologous End Joining): Fast, sloppy. Like taping two wires together — creates small mutations (insertions/deletions = "indels"). This is how we **knock out** (destroy) a gene.
- **HDR** (Homology-Directed Repair): Precise. Uses a template to repair perfectly. This is how we **fix** a gene with the correct sequence.
- **MMEJ** (Micro-Homology-Mediated End Joining): Medium precision. Creates predictable deletions based on short matching sequences near the cut.

---

## 3. What is CRISPR?

**CRISPR-Cas9** stands for "Clustered Regularly Interspaced Short Palindromic Repeats" + Cas9 protein.

In simple terms:
- **CRISPR** is a natural system bacteria evolved to defend against viruses
- **Cas9** is a molecular "scissors" protein that cuts DNA
- **gRNA** is the GPS — a 20-letter RNA sequence that guides Cas9 to exactly the right spot

**How it works:**
```
DNA:  ...ATCG [TARGET: 20 letters] [PAM: NGG] GCTA...
                    ↑
           gRNA matches here → Cas9 cuts here
```

The **PAM sequence** (Protospacer Adjacent Motif) is a 3-letter sequence right next to the target that Cas9 requires to land and cut. For SpCas9, this is **NGG** (any letter, then G, then G).

**Landmark Papers:**
- Barrangou et al. (2007, *Science*) — First proof CRISPR is a bacterial immune system
- Jinek et al. (2012, *Science*) — Showed Cas9 can be guided by a single synthetic gRNA

---

## 4. Why is Designing CRISPR Edits Hard?

There are 3 major challenges:

### Challenge 1: Finding the Right Target (On-Target Efficiency)
- Not every matching site is equally efficient — some DNA regions are physically inaccessible (wrapped around histones)
- Simple algorithmic scores are imperfect; **deep learning is 30–40% more accurate**

### Challenge 2: Off-Target Cutting (Safety)
- Your 20-letter gRNA might accidentally match similar-looking sequences elsewhere in 3 billion letters
- If Cas9 cuts the wrong gene, it could cause cancer or cell death
- You need a model that screens all candidates in milliseconds

### Challenge 3: Predicting Repair Outcome
- Cas9 only cuts — **the cell does the actual editing** through its own repair pathways
- For decades, scientists thought repairs were random
- InDelphi (Nature, 2018) proved they are **deterministic and sequence-dependent**
- Without predicting repair, a perfect cut might result in a biologically useless mutation

---

## 5. How AI Fixes These Problems

| Problem | Our AI Solution |
|---------|----------------|
| Finding efficient targets | 6 algorithmic scores: MIT, Doench, CFD, Lindel, Moreno, OOF |
| Off-target screening | OffTargetPredictorV3 — Hybrid CNN-BiLSTM-Transformer, ROC-AUC 0.94 |
| Repair outcome prediction | RepairOutcomePredictor — CNN-BiGRU (NHEJ/HDR/MMEJ probabilities) |
| Pipeline orchestration | LangGraph 5-node State Machine |
| Literature context | LitAgent queries NCBI databases |
| Developer tooling | Bioinformatics MCP Server — 6 reusable tools |

---

## 6. The Full Project Vision

```
User Input: Gene name (e.g. BRCA1) OR raw DNA sequence
                    ↓
System automatically:
  Node 1 → LitAgent: Fetches sequence from NCBI + literature context
  Node 2 → DesignAgent: Scans for PAM sites, designs up to 6 candidate gRNAs
  Node 3 → SafetyAgent: Scores each gRNA with 6 algorithms + v3 deep learning
  Node 4 → RepairPredictor: Predicts NHEJ/HDR/MMEJ probability per gRNA
  Node 5 → Orchestrator: Routes to success, retry, or human review
                    ↓
User Gets:
  - Ranked gRNA candidates with all scores
  - Off-target risk levels (HIGH / MEDIUM / LOW)
  - Repair outcome predictions (frameshift probability, dominant pathway)
  - 3D visualization of the DNA double helix
  - Export to XLS / FASTA
```

---

## 7. What the Platform Does (Feature List)

### Frontend (Next.js / Tauri Desktop App)
| Feature | Description |
|---------|-------------|
| Animated Hero | Landing section with CRISPR branding and animated elements |
| Sequence Input | Paste any DNA string or load presets (BRCA1, EGFR, TP53) |
| Live Nucleotide Analytics | Real-time GC%, A/T/C/G counts as you type |
| Gene Search | Type a gene name → backend fetches sequence from NCBI |
| Genome Selector | hg38, hg19, mm10 (mouse), danRer11 (zebrafish) |
| PAM Selector | SpCas9 (NGG), SaCas9 (NNGRRT), Cas12a (TTTV) |
| Variant Overlay | 1000 Genomes, ExAC, ClinVar variant database |
| 2D Sequence Map | Visual track showing gRNA positions on the DNA string |
| 3D Biomolecular Viewer | WebGPU/WebGL double helix, toggle between 2D and 3D |
| Guide RNA Table | Sortable, scored gRNA table with all 6 metrics |
| Primer Designer | Generates PCR primers for lab validation |
| AI Assistant | Floating FAQ chat assistant with tabbed knowledge base |
| Dark / Light Mode | Persistent theme toggle |
| Backend Status Badge | Live indicator if FastAPI is online |

### Backend API Endpoints (FastAPI)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/analyze` | POST | Run full pipeline synchronously, return scored gRNAs |
| `/api/pipeline/start` | POST | Start async pipeline, return task_id immediately |
| `/api/pipeline/status/{task_id}` | GET | Poll task state for async jobs |
| `/api/pipeline/human-review` | POST | Human override when retries exceed limit |
| `/api/parse-file` | POST | Upload GenBank/VCF/FASTA, extract clean DNA sequence |
| `/predict/activity` | POST | On-target efficiency score via CRISPRActivityModel |

### AI Models (PyTorch)
| Model | Purpose | Architecture |
|-------|---------|--------------|
| CRISPRActivityModel | On-target cleavage efficiency (0.0–1.0) | CNN + embedding |
| OffTargetPredictorV3 | Off-target cleavage probability per variant | CNN-BiLSTM-Transformer ensemble |
| RepairOutcomePredictor | DNA repair pathway prediction | CNN-BiGRU multi-head |

### MCP Server Tools
| Tool | Description |
|------|-------------|
| `find_pam_sites` | Scan both strands for valid PAM sites |
| `fetch_gene_sequence` | NCBI FASTA lookup by gene name |
| `encode_dna_sequence` | DNA → integer array for PyTorch |
| `calculate_gc_content` | GC% with optimal range (40–70%) flag |
| `check_poly_t` | Detect Pol III termination signals (TTTT) |
| `generate_grna_candidates` | Full mini-pipeline: PAM + GC filter + ranking |

---

## 8. Technology Stack

| Layer | Technology | Why We Chose It |
|-------|-----------|----------------|
| Frontend UI | Next.js 14 + TypeScript | Modern React, server/client components, App Router |
| Desktop Shell | Tauri v2 (Rust) | Native desktop app, much smaller than Electron |
| Styling | Tailwind CSS + CSS variables | Glassmorphism UI, easy dark/light theming |
| Animations | Framer Motion | Smooth, production-quality UI transitions |
| 3D Viewer | WebGPU / WebGL via GeneViewer component | GPU-accelerated molecular visualization in browser |
| UI Primitives | Radix UI | Accessible, headless components (dialogs, tabs) |
| Icons | Lucide React | Consistent, clean icon set |
| Backend API | FastAPI (Python 3.14) | Fast async REST API, auto OpenAPI docs |
| AI Orchestration | LangGraph | State machine for multi-agent AI workflows |
| Deep Learning | PyTorch + PyTorch Lightning | Industry standard; Lightning adds training boilerplate |
| Bioinformatics | Biopython | NCBI queries, FASTA/GenBank parsing |
| MCP Protocol | `mcp` Python package | Exposes tools to AI agents following the MCP standard |
| Data | SITE-Seq, Elevation (published benchmarks) | Real experimental off-target cleavage datasets |

---

## 9. How We Compare to Existing Tools

| Feature | CRISPOR / CHOPCHOP | Benchling | Basic LLM | **Our System** |
|---------|-------------------|-----------|-----------|----------------|
| End-to-end automation | ❌ Manual steps | ⚠️ Semi-manual | ❌ Chat-only | ✅ Fully autonomous |
| Off-target (deep learning) | ❌ MIT score only | ❌ MIT score only | ❌ Hallucinated | ✅ ROC-AUC 0.94 model |
| Repair outcome prediction | ❌ Needs InDelphi separately | ❌ Not integrated | ❌ None | ✅ Built-in predictor |
| Literature integration | ❌ Manual PubMed | ❌ Manual | ⚠️ May hallucinate | ✅ NCBI API via LitAgent |
| Data privacy | ⚠️ Cloud upload | ⚠️ Cloud upload | ❌ Sends to vendor | ✅ Local-first |
| 3D visualization | ❌ None | ⚠️ Basic | ❌ None | ✅ WebGPU helix viewer |
| Desktop app | ❌ Web only | ❌ Web only | ❌ Web only | ✅ Tauri desktop app |
| Legal compliance | ❌ None | ❌ None | ⚠️ Generic | 🔜 Planned agent |
| Open source | ✅ | ❌ | ❌ | ✅ |

---

## 10. Academic Foundation (Key Papers)

| Paper | Year | Journal | What It Means for Our System |
|-------|------|---------|------------------------------|
| Barrangou et al. — CRISPR immunity | 2007 | Science | Biological foundation |
| Jinek et al. — Cas9 + single gRNA | 2012 | Science | The original editing paper |
| Chuai et al. — DeepCRISPR | 2018 | Genome Biology | Blueprint for our v3 off-target model |
| Shen et al. — InDelphi | 2018 | Nature | Inspiration for RepairOutcomePredictor |
| Jumper et al. — AlphaFold | 2021 | Nature | Planned protein folding integration |
| CRISPR-GPT (Preprint) | 2024 | bioRxiv | Validates LangGraph + LLM agent approach |

---

## 11. Intellectual Property & Compliance

- **Cas9 patents**: Contested between Broad Institute and UC Berkeley; commercial use requires licensing
- **Engineered nucleases**: Covered by Editas Medicine, Intellia Therapeutics portfolios
- **Human germline editing**: Illegal or restricted in most countries
- **Agricultural CRISPR**: More permissive in many jurisdictions
- **Our planned Compliance Agent**: Will query jurisdiction-specific laws before generating any gRNA design

---

## 12. Glossary of Terms

| Term | Simple Definition |
|------|------------------|
| CRISPR | Natural bacterial immune system repurposed as a gene editing tool |
| Cas9 | The molecular scissors protein that cuts DNA |
| gRNA (guide RNA) | A 20-letter molecule that guides Cas9 to the right spot |
| PAM | A 3-letter DNA sequence (usually NGG) that Cas9 requires to bind |
| Protospacer | The 20-letter DNA target sequence that matches your gRNA |
| Off-target effect | When Cas9 accidentally cuts the wrong location in the genome |
| NHEJ | Fast, error-prone repair → creates indels → used for gene knockout |
| HDR | Precise repair using a template → used for gene correction |
| MMEJ | Predictable deletions based on microhomology near the cut site |
| Indel | Insertion or deletion of DNA letters — the most common CRISPR outcome |
| Frameshift | An indel not divisible by 3, which disrupts the protein-coding sequence |
| MIT Score | 0–100 on-target efficiency score; higher = better |
| CFD Score | Cutting Frequency Determination; measures off-target risk |
| Doench Score | Deep learning-based guide RNA activity score |
| Lindel Score | Predicts frameshift probability after NHEJ repair |
| ROC-AUC | Model accuracy metric: 1.0 = perfect, 0.5 = random guessing |
| LangGraph | AI framework for building stateful multi-step agent workflows |
| PyTorch | Deep learning library used to build our prediction models |
| MCP | Model Context Protocol — standard for exposing tools to AI agents |
| FASTA | Simple text format for biological sequences |
| NCBI | National Center for Biotechnology Information — public gene database |
