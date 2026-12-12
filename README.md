# UPI-Copilot

# UPI Spend Copilot

An agentic AI personal expense management demo built on **LangGraph**, **FastAPI**, **Pydantic**, and **Pandas** for analyzing UPI transaction records (`upi_transactions_500.csv`). It masks sensitive UPI identifiers before processing, flags same-day duplicate debit candidates, tracks recurring OTT subscriptions, pauses for human clarification on ambiguous `P2P Transfer` remarks, and enforces human approval before scheduling reminders or simulated sandbox actions.

## Features

* **PII Masking & Schema Validation:** Hashes UPI handles (`UPI_ID`), masks reference numbers (`UPI_Ref_No`), and validates normalized transaction records with `Pydantic`.
* **Deterministic Spend & Leak Detection:** Computes `SUCCESS` `DEBIT` totals (including `Food & Dining` and `OTT Subscription` spend), detects same-day repeated debit charges, and groups recurring OTT mandates.
* **Human-in-the-Loop (HITL) Gates:** Uses LangGraph `interrupt()` checkpoints to:
  1. Ask for a category bucket on vague `P2P Transfer` remarks (`split`, `stuff`, `idk`, `bhai`, `half`, `return`, `weekend`, or blank).
  2. Require explicit approval before proposing a subscription reminder or simulated sandbox action (no real bank or UPI transfers).
* **REST API Endpoints:** Exposes `/start` and `/resume` via FastAPI with thread-based checkpointing.

## Project Structure

```text
upi_copilot_csv/
├── README.md
├── requirements.txt
├── schemas.py
├── privacy_and_loader.py
├── copilot_graph.py
├── api.py
└── upi_transactions_500.csv
```

## Setup & Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-folder>
   ```
2. Create and activate a virtual environment (recommended):
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the Demo

Start the FastAPI server:

```bash
uvicorn api:app --reload
```

Interactive Swagger docs will be available at `http://127.0.0.1:8000/docs`.

### Step-by-Step API Walkthrough

1. **Start a workflow run (`POST /start`):**
   ```bash
   curl -X POST [http://127.0.0.1:8000/start](http://127.0.0.1:8000/start) \
     -H "Content-Type: application/json" \
     -d '{
       "thread_id": "upi-500-session-1",
       "query": "Analyze my Food & Dining spend, OTT subscriptions, and duplicate charges."
     }'
   ```
   The graph loads and masks `upi_transactions_500.csv`, flags duplicate debit candidates, and pauses at `p2p_category_clarification`.

2. **Resolve ambiguous P2P transactions (`POST /resume`):**
   ```bash
   curl -X POST [http://127.0.0.1:8000/resume](http://127.0.0.1:8000/resume) \
     -H "Content-Type: application/json" \
     -d '{
       "thread_id": "upi-500-session-1",
       "payload": {"chosen_bucket": "Shared & Social"}
     }'
   ```
   The graph updates ambiguous `P2P Transfer` items, computes deterministic spend summaries, and pauses at `reminder_and_sandbox_approval`.

3. **Approve or decline the reminder/sandbox preview (`POST /resume`):**
   ```bash
   curl -X POST [http://127.0.0.1:8000/resume](http://127.0.0.1:8000/resume) \
     -H "Content-Type: application/json" \
     -d '{
       "thread_id": "upi-500-session-1",
       "payload": {"approved": true}
     }'
   ```
   The run completes and returns the final spend metrics and summary text.

## Safety & Prototype Notes

* **No Live Payments or Credentials:** The demo never asks for bank passwords or UPI PINs and only simulates sandbox/reminder previews.
* **Prototype Scope:** Uses `InMemorySaver` and rule/deterministic checks for local execution; swap in Gemini structured outputs, PostgreSQL + `pgvector`, and Docker when extending to production.

## Team

* **Team:** UPI Copilot — Nikunj Shah
