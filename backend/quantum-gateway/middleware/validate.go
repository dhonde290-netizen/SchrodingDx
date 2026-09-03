// middleware/validate.go — Strict Pydantic-equivalent schema validation for all
// inbound QML request bodies.
//
// Why in the gateway?
//   Every request is validated ONCE at the network edge before it is proxied
//   downstream. This means:
//     • The qml-engine and langgraph-engine never see malformed payloads.
//     • Validation errors surface with clear HTTP 422 responses to the caller.
//     • The Python services can trust the data and skip redundant checks.

package middleware

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode"

	"github.com/gofiber/fiber/v2"
)

// ─────────────────────────────────────────────────────────────────────────────
// Request schemas
// ─────────────────────────────────────────────────────────────────────────────

// PredictRequest mirrors the JSON body expected by POST /api/quantum/predict.
type PredictRequest struct {
	// Sequence is a raw DNA sequence string (A/T/C/G only).
	Sequence string `json:"sequence"`
	// GeneSymbol is the HGNC gene name (optional, default: CUSTOM_LOCUS).
	GeneSymbol string `json:"gene_symbol"`
	// GenomeAssembly is the reference genome (default: hg38).
	GenomeAssembly string `json:"genome_assembly"`
	// PAMType selects the PAM pattern used for gRNA spacer extraction.
	PAMType string `json:"pam_type"`
	// TaskID allows idempotent re-submission of an existing task.
	TaskID string `json:"task_id"`
}

// IngestRequest mirrors POST /api/quantum/ingest.
type IngestRequest struct {
	PatientID string                 `json:"patient_id"`
	Features  map[string]interface{} `json:"features"`
	Modality  string                 `json:"modality"` // "clinical" | "rna_seq"
}

// TrainRequest mirrors POST /api/quantum/train.
type TrainRequest struct {
	ModelType  string `json:"model_type"` // "vqc" | "qsvm" | "hqnn"
	DatasetRef string `json:"dataset_ref"` // path on the shared volume
	NumEpochs  int    `json:"num_epochs"`
	NumQubits  int    `json:"num_qubits"` // 4 – 14
}

// CircuitInspectRequest mirrors POST /api/quantum/circuit/inspect.
type CircuitInspectRequest struct {
	QASMString string `json:"qasm_string"`
}

// ExplainRequest mirrors POST /api/quantum/explain (lazy Q-XAI).
type ExplainRequest struct {
	TaskID string `json:"task_id"`
}

// BenchmarkRequest mirrors POST /api/quantum/benchmark/run.
type BenchmarkRequest struct {
	TaskID    string   `json:"task_id"`
	ModelList []string `json:"model_list"` // subset of ["vqc","qsvm","xgboost","rf"]
}

// ─────────────────────────────────────────────────────────────────────────────
// Validator helpers
// ─────────────────────────────────────────────────────────────────────────────

var validNucleotides = map[rune]bool{'A': true, 'T': true, 'C': true, 'G': true}

func validateDNASequence(seq string) error {
	seq = strings.ToUpper(strings.ReplaceAll(seq, " ", ""))
	if len(seq) < 20 {
		return fmt.Errorf("sequence must be at least 20 bp, got %d", len(seq))
	}
	if len(seq) > 100_000 {
		return fmt.Errorf("sequence exceeds maximum of 100,000 bp")
	}
	for i, ch := range seq {
		if !validNucleotides[ch] && !unicode.IsSpace(ch) {
			return fmt.Errorf("invalid nucleotide '%c' at position %d (only A,T,C,G allowed)", ch, i)
		}
	}
	return nil
}

var validPAMTypes = map[string]bool{
	"20bp-NGG": true,
	"20bp-NAG": true,
	"20bp-NG":  true,
	"SpRY":     true,
}

var validGenomeAssemblies = map[string]bool{
	"hg38": true, "hg19": true, "mm10": true, "GRCh38": true,
}

var validModalities = map[string]bool{"clinical": true, "rna_seq": true}
var validModelTypes = map[string]bool{"vqc": true, "qsvm": true, "hqnn": true}
var validBenchmarkModels = map[string]bool{"vqc": true, "qsvm": true, "xgboost": true, "rf": true}

// ValidationErrors collects all field-level errors before returning a 422.
type ValidationErrors struct {
	Fields []FieldError `json:"fields"`
}

type FieldError struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

func (e *ValidationErrors) add(field, msg string) {
	e.Fields = append(e.Fields, FieldError{Field: field, Message: msg})
}

func (e *ValidationErrors) hasErrors() bool { return len(e.Fields) > 0 }

// ─────────────────────────────────────────────────────────────────────────────
// Middleware factories
// ─────────────────────────────────────────────────────────────────────────────

// ValidatePredictRequest parses and validates the /api/quantum/predict body.
func ValidatePredictRequest() fiber.Handler {
	return func(c *fiber.Ctx) error {
		var req PredictRequest
		if err := json.Unmarshal(c.Body(), &req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error":   "invalid_json",
				"message": err.Error(),
			})
		}

		errs := &ValidationErrors{}

		if err := validateDNASequence(req.Sequence); err != nil {
			errs.add("sequence", err.Error())
		}

		if req.PAMType != "" && !validPAMTypes[req.PAMType] {
			errs.add("pam_type", fmt.Sprintf("must be one of: %v", keys(validPAMTypes)))
		}
		if req.GenomeAssembly != "" && !validGenomeAssemblies[req.GenomeAssembly] {
			errs.add("genome_assembly", fmt.Sprintf("must be one of: %v", keys(validGenomeAssemblies)))
		}

		if errs.hasErrors() {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
				"error":  "validation_failed",
				"detail": errs.Fields,
			})
		}

		// Apply defaults and store clean body for the proxy.
		if req.GeneSymbol == "" {
			req.GeneSymbol = "CUSTOM_LOCUS"
		}
		if req.GenomeAssembly == "" {
			req.GenomeAssembly = "hg38"
		}
		if req.PAMType == "" {
			req.PAMType = "20bp-NGG"
		}
		req.Sequence = strings.ToUpper(strings.ReplaceAll(req.Sequence, " ", ""))

		cleaned, _ := json.Marshal(req)
		c.Locals("validated_body", cleaned)
		return c.Next()
	}
}

// ValidateIngestRequest validates POST /api/quantum/ingest.
func ValidateIngestRequest() fiber.Handler {
	return func(c *fiber.Ctx) error {
		var req IngestRequest
		if err := json.Unmarshal(c.Body(), &req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid_json", "message": err.Error()})
		}
		errs := &ValidationErrors{}
		if req.PatientID == "" {
			errs.add("patient_id", "required field is missing")
		}
		if len(req.Features) == 0 {
			errs.add("features", "must contain at least one feature")
		}
		if req.Modality != "" && !validModalities[req.Modality] {
			errs.add("modality", fmt.Sprintf("must be one of: %v", keys(validModalities)))
		}
		if errs.hasErrors() {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"error": "validation_failed", "detail": errs.Fields})
		}
		cleaned, _ := json.Marshal(req)
		c.Locals("validated_body", cleaned)
		return c.Next()
	}
}

// ValidateTrainRequest validates POST /api/quantum/train.
func ValidateTrainRequest() fiber.Handler {
	return func(c *fiber.Ctx) error {
		var req TrainRequest
		if err := json.Unmarshal(c.Body(), &req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid_json", "message": err.Error()})
		}
		errs := &ValidationErrors{}
		if !validModelTypes[req.ModelType] {
			errs.add("model_type", fmt.Sprintf("must be one of: %v", keys(validModelTypes)))
		}
		if req.DatasetRef == "" {
			errs.add("dataset_ref", "required: path to dataset on the shared volume")
		}
		if req.NumQubits != 0 && (req.NumQubits < 4 || req.NumQubits > 14) {
			errs.add("num_qubits", "must be between 4 and 14 (memory cap)")
		}
		if req.NumEpochs < 0 {
			errs.add("num_epochs", "must be non-negative")
		}
		if errs.hasErrors() {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"error": "validation_failed", "detail": errs.Fields})
		}
		cleaned, _ := json.Marshal(req)
		c.Locals("validated_body", cleaned)
		return c.Next()
	}
}

// ValidateBenchmarkRequest validates POST /api/quantum/benchmark/run.
func ValidateBenchmarkRequest() fiber.Handler {
	return func(c *fiber.Ctx) error {
		var req BenchmarkRequest
		if err := json.Unmarshal(c.Body(), &req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid_json", "message": err.Error()})
		}
		errs := &ValidationErrors{}
		if req.TaskID == "" {
			errs.add("task_id", "required field is missing")
		}
		for _, m := range req.ModelList {
			if !validBenchmarkModels[m] {
				errs.add("model_list", fmt.Sprintf("unknown model '%s'", m))
			}
		}
		if errs.hasErrors() {
			return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{"error": "validation_failed", "detail": errs.Fields})
		}
		cleaned, _ := json.Marshal(req)
		c.Locals("validated_body", cleaned)
		return c.Next()
	}
}

// keys extracts the keys from a bool map for error messages.
func keys(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	return out
}
