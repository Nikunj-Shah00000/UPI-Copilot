// Verified preset metrics & representative rows from upi_transactions_500.csv
const PRESET_STATE = {
  totalRows: 500,
  successDebitCount: 494,
  failedCount: 6,
  totalDebitSpend: 162347.25,
  categories: {
    "Merchant / Bills": 60038.0,
    "Food & Dining": 52951.25,
    "P2P Transfer": 27400.0,
    "Micro-Transaction": 11566.0,
    "OTT Subscription": 10392.0,
  },
  duplicates: [
    { date: "2026-06-30", counterparty: "Photocopy & Stationery", upi: "u_81c3a9@okicici", amount: 25.0, note: "2x same-day debit (09:30 & 18:27)" },
    { date: "2026-10-17", counterparty: "Zomato", upi: "u_39f0b2@okaxis", amount: 489.0, note: "2x order 97s apart (20:42 & 20:43)" },
    { date: "2026-10-17", counterparty: "Photocopy & Stationery", upi: "u_81c3a9@okicici", amount: 60.0, note: "2x same-day debit (08:42 & 22:28)" },
    { date: "2026-12-02", counterparty: "Blue Tokai Coffee", upi: "u_52d7e4@okaxis", amount: 260.0, note: "2x same-day debit (16:39 & 21:34)" },
  ],
  ottSubscriptions: [
    { platform: "Netflix India", cycles: 7, latest: 649.0, total: 4543.0 },
    { platform: "Amazon Prime", cycles: 6, latest: 299.0, total: 1794.0 },
    { platform: "Disney+ Hotstar", cycles: 6, latest: 299.0, total: 1794.0 },
    { platform: "YouTube Premium", cycles: 6, latest: 149.0, total: 894.0 },
    { platform: "Spotify India", cycles: 7, latest: 119.0, total: 833.0 },
    { platform: "JioCinema Premium", cycles: 6, latest: 89.0, total: 534.0 },
  ],
  sampleLedger: [
    { id: "UPI202606010001", date: "2026-06-01", cp: "Self Transfer - HDFC Savings", upi: "u_91a4d0@okhdfcbank", cat: "Account Top-up", amt: 25000.0, status: "SUCCESS" },
    { id: "UPI202606050010", date: "2026-06-05", cp: "Netflix India", upi: "u_77e12c@okicici", cat: "OTT Subscription", amt: 649.0, status: "SUCCESS" },
    { id: "UPI202606050011", date: "2026-06-05", cp: "Neha Malhotra", upi: "u_98a1f2@ybl", cat: "P2P Transfer", amt: 650.0, status: "SUCCESS" },
    { id: "UPI202607060112", date: "2026-07-06", cp: "BigBasket", upi: "u_19b8c4@ybl", cat: "Food & Dining", amt: 450.0, status: "FAILED" },
    { id: "UPI202610170355", date: "2026-10-17", cp: "Zomato", upi: "u_39f0b2@okaxis", cat: "Food & Dining", amt: 489.0, status: "SUCCESS" },
    { id: "UPI202610170356", date: "2026-10-17", cp: "Zomato (Duplicate)", upi: "u_39f0b2@okaxis", cat: "Food & Dining", amt: 489.0, status: "SUCCESS" },
    { id: "UPI202612020473", date: "2026-12-02", cp: "Blue Tokai Coffee", upi: "u_52d7e4@okaxis", cat: "Food & Dining", amt: 260.0, status: "SUCCESS" },
    { id: "UPI202612020474", date: "2026-12-02", cp: "Blue Tokai Coffee (Duplicate)", upi: "u_52d7e4@okaxis", cat: "Food & Dining", amt: 260.0, status: "SUCCESS" },
  ],
};

let currentState = JSON.parse(JSON.stringify(PRESET_STATE));
let gate1Resolved = false;
let gate2Resolved = false;

function formatINR(val) {
  return "₹" + Number(val).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function maskUpi(rawUpi) {
  if (!rawUpi || !rawUpi.includes("@")) return "masked@upi";
  const [handle, provider] = rawUpi.split("@");
  let hash = 0;
  for (let i = 0; i < handle.length; i++) {
    hash = (hash << 5) - hash + handle.charCodeAt(i);
    hash |= 0;
  }
  return `u_${Math.abs(hash).toString(16).slice(0, 6)}@${provider}`;
}

function addAuditLog(message) {
  const ul = document.getElementById("auditLogList");
  const li = document.createElement("li");
  const ts = new Date().toLocaleTimeString("en-IN", { hour12: false });
  li.textContent = `[${ts}] ${message}`;
  ul.prepend(li);
}

function renderDashboard() {
  document.getElementById("kpiTotalDebit").textContent = formatINR(currentState.totalDebitSpend);
  document.getElementById("kpiFoodSpend").textContent = formatINR(currentState.categories["Food & Dining"] || 0);
  document.getElementById("kpiOttSpend").textContent = formatINR(currentState.categories["OTT Subscription"] || 0);
  document.getElementById("kpiDuplicates").textContent = `${currentState.duplicates.length} Pairs Flagged`;

  // Render category bars
  const barContainer = document.getElementById("categoryBars");
  barContainer.innerHTML = "";
  const entries = Object.entries(currentState.categories).sort((a, b) => b[1] - a[1]);
  const maxVal = entries.length ? entries[0][1] : 1;

  entries.forEach(([cat, amt]) => {
    const pct = Math.min(100, Math.round((amt / maxVal) * 100));
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <div class="bar-meta"><span>${cat}</span><strong>${formatINR(amt)}</strong></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    `;
    barContainer.appendChild(row);
  });

  // Render duplicates
  const dupBody = document.getElementById("duplicateTableBody");
  dupBody.innerHTML = currentState.duplicates
    .map(
      (d) => `
      <tr>
        <td>${d.date}</td>
        <td>${d.counterparty}</td>
        <td><code>${d.upi}</code></td>
        <td><strong>${formatINR(d.amount)}</strong></td>
        <td>${d.note}</td>
      </tr>`
    )
    .join("");

  // Render OTT subscriptions
  const ottBody = document.getElementById("ottTableBody");
  ottBody.innerHTML = currentState.ottSubscriptions
    .map(
      (o) => `
      <tr>
        <td>${o.platform}</td>
        <td>${o.cycles}x</td>
        <td>${formatINR(o.latest)}</td>
        <td><strong>${formatINR(o.total)}</strong></td>
      </tr>`
    )
    .join("");

  renderLedgerTable();
}

function renderLedgerTable(filterText = "") {
  const q = filterText.trim().toLowerCase();
  const rows = currentState.sampleLedger.filter(
    (r) =>
      !q ||
      r.cp.toLowerCase().includes(q) ||
      r.cat.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
  );
  const tbody = document.getElementById("ledgerTableBody");
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td><code>${r.id}</code></td>
        <td>${r.date}</td>
        <td>${r.cp}</td>
        <td><code>${r.upi}</code></td>
        <td>${r.cat}</td>
        <td>${formatINR(r.amt)}</td>
        <td class="${r.status === "SUCCESS" ? "tag-ok" : "tag-fail"}">${r.status}</td>
      </tr>`
    )
    .join("");
}

function handleQuery(queryText) {
  const q = queryText.toLowerCase();
  const box = document.getElementById("copilotResponseBox");
  let reply = "";

  if (q.includes("food")) {
    reply = `<strong>Analytics Agent:</strong> Across 127 successful debit entries, your <strong>Food &amp; Dining</strong> spend is <strong>${formatINR(
      currentState.categories["Food & Dining"] || 0
    )}</strong>. Note: 3 failed food/grocery attempts (BigBasket ₹450, Third Wave Coffee ₹420, Bikanervala ₹410.75) were excluded.`;
  } else if (q.includes("duplicate")) {
    reply = `<strong>Anomaly Agent:</strong> Found <strong>${currentState.duplicates.length} same-day duplicate debit pairs</strong>, including <strong>Zomato (₹489.00 on 2026-10-17, 97 seconds apart)</strong> and <strong>Blue Tokai Coffee (₹260.00 on 2026-12-02)</strong>.`;
  } else if (q.includes("ott") || q.includes("subscription")) {
    reply = `<strong>Subscription Agent:</strong> Detected <strong>6 recurring OTT mandates</strong> totaling <strong>${formatINR(
      currentState.categories["OTT Subscription"] || 0
    )}</strong>: Netflix India (₹649/mo), Amazon Prime (₹299/mo), Disney+ Hotstar (₹299/mo), YouTube Premium (₹149/mo), Spotify India (₹119/mo), and JioCinema (₹89/mo).`;
  } else if (q.includes("fail")) {
    reply = `<strong>Ingestion Agent:</strong> <strong>6 transactions</strong> have status <code>FAILED</code> (BigBasket ₹450, Third Wave Coffee ₹420, DMRC Metro ₹100, Bikanervala ₹410.75, Gupta Kirana ₹95, Blinkit ₹145) and are excluded from spend totals.`;
  } else {
    reply = `<strong>Supervisor Agent:</strong> Total successful debit spend is <strong>${formatINR(
      currentState.totalDebitSpend
    )}</strong>. Food &amp; Dining accounts for <strong>${formatINR(
      currentState.categories["Food & Dining"] || 0
    )}</strong>, and <strong>${currentState.duplicates.length} duplicate pairs</strong> are flagged for review.`;
  }

  box.innerHTML = reply;
  addAuditLog(`Tool query executed: "${queryText}"`);
}

// HITL Gate 1 Handler
document.getElementById("approveGate1Btn").addEventListener("click", () => {
  if (gate1Resolved) return;
  const chosenBucket = document.getElementById("p2pBucketSelect").value;
  const p2pAmt = currentState.categories["P2P Transfer"] || 0;
  delete currentState.categories["P2P Transfer"];
  currentState.categories[chosenBucket] = (currentState.categories[chosenBucket] || 0) + p2pAmt;

  currentState.sampleLedger = currentState.sampleLedger.map((r) =>
    r.cat === "P2P Transfer" ? { ...r, cat: chosenBucket } : r
  );

  gate1Resolved = true;
  document.getElementById("gate1Box").classList.remove("warning");
  document.getElementById("gate1Box").classList.add("resolved");
  document.getElementById("approveGate1Btn").disabled = true;

  // Unlock Gate 2
  const gate2Box = document.getElementById("gate2Box");
  gate2Box.classList.remove("locked");
  document.getElementById("approveGate2Btn").disabled = false;
  document.getElementById("declineGate2Btn").disabled = false;

  // Update pipeline steps
  document.querySelector('[data-step="gate1"]').className = "step done";
  document.querySelector('[data-step="analytics"]').className = "step done";
  document.querySelector('[data-step="gate2"]').className = "step active";
  document.getElementById("agentStatusBadge").textContent = "Awaiting Gate 2: Action Approval";

  addAuditLog(`Gate 1 resolved: Vague P2P mapped to "${chosenBucket}" & saved to VPA memory.`);
  renderDashboard();
});

// HITL Gate 2 Handlers
function completeGate2(approved) {
  if (gate2Resolved) return;
  gate2Resolved = true;

  const gate2Box = document.getElementById("gate2Box");
  gate2Box.classList.remove("info");
  gate2Box.classList.add("resolved");
  document.getElementById("approveGate2Btn").disabled = true;
  document.getElementById("declineGate2Btn").disabled = true;

  document.querySelector('[data-step="gate2"]').className = "step done";
  document.querySelector('[data-step="complete"]').className = "step done";

  const pill = document.getElementById("agentStatusBadge");
  pill.className = "status-pill status-done";
  pill.textContent = approved ? "Completed: Reminder & Sandbox Logged" : "Completed: Action Declined";

  const msg = approved
    ? "Gate 2 APPROVED: Monthly calendar reminder queued for Netflix (₹649) & Hotstar (₹299). Zero live payment executed."
    : "Gate 2 DECLINED: No reminder or sandbox action scheduled.";
  document.getElementById("copilotResponseBox").innerHTML = `<strong>Verified Action Plan:</strong> ${msg}`;
  addAuditLog(msg);
}

document.getElementById("approveGate2Btn").addEventListener("click", () => completeGate2(true));
document.getElementById("declineGate2Btn").addEventListener("click", () => completeGate2(false));

// Query & Quick Prompts
document.getElementById("askCopilotBtn").addEventListener("click", () => {
  handleQuery(document.getElementById("copilotQueryInput").value);
});

document.querySelectorAll(".chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.getAttribute("data-q");
    document.getElementById("copilotQueryInput").value = q;
    handleQuery(q);
  });
});

// Tabs
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

// Ledger search
document.getElementById("ledgerSearch").addEventListener("input", (e) => {
  renderLedgerTable(e.target.value);
});

// Live CSV Upload Parser (works directly with upi_transactions_500.csv)
document.getElementById("csvFileInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const lines = e.target.result.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return;

    const headers = lines[0].split(",").map((h) => h.trim());
    const idx = (name) => headers.indexOf(name);

    let totalDebit = 0;
    let successDebitCount = 0;
    let failedCount = 0;
    const catMap = {};
    const seenExact = new Set();
    const dups = [];
    const ledger = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < headers.length) continue;

      const txnId = cols[idx("Transaction_ID")];
      const date = cols[idx("Date")];
      const time = cols[idx("Time")];
      const type = cols[idx("Type")];
      const cp = cols[idx("Counterparty_Name")];
      const masked = maskUpi(cols[idx("UPI_ID")]);
      const cat = cols[idx("Category")];
      const amt = parseFloat(cols[idx("Amount_INR")]) || 0;
      const status = cols[idx("Status")];

      if (status === "FAILED") failedCount++;

      if (status === "SUCCESS" && type === "DEBIT") {
        successDebitCount++;
        totalDebit += amt;
        catMap[cat] = (catMap[cat] || 0) + amt;

        const key = `${date}|${masked}|${amt.toFixed(2)}|${cp}`;
        if (seenExact.has(key)) {
          dups.push({ date, counterparty: cp, upi: masked, amount: amt, note: `Repeated debit at ${time}` });
        } else {
          seenExact.add(key);
        }
      }

      if (ledger.length < 40) {
        ledger.push({ id: txnId, date, cp, upi: masked, cat, amt, status });
      }
    }

    currentState = {
      ...currentState,
      totalRows: lines.length - 1,
      successDebitCount,
      failedCount,
      totalDebitSpend: totalDebit,
      categories: catMap,
      duplicates: dups,
      sampleLedger: ledger,
    };

    addAuditLog(`Uploaded & parsed "${file.name}" (${lines.length - 1} rows) with client-side PII masking.`);
    renderDashboard();
  };
  reader.readAsText(file);
});

// Reset button
document.getElementById("resetDemoBtn").addEventListener("click", () => {
  currentState = JSON.parse(JSON.stringify(PRESET_STATE));
  gate1Resolved = false;
  gate2Resolved = false;
  document.getElementById("gate1Box").className = "hitl-box warning";
  document.getElementById("approveGate1Btn").disabled = false;
  document.getElementById("gate2Box").className = "hitl-box info locked";
  document.getElementById("approveGate2Btn").disabled = true;
  document.getElementById("declineGate2Btn").disabled = true;
  document.getElementById("agentStatusBadge").className = "status-pill status-paused";
  document.getElementById("agentStatusBadge").textContent = "Awaiting Gate 1: P2P Clarification";
  addAuditLog("Reset demo state to 500-row UPI dataset preset.");
  renderDashboard();
});

// Initialize
addAuditLog("Ingestion Agent loaded 500 rows & redacted UPI handles/ref numbers.");
addAuditLog("Paused at Decision Point 1: 66 P2P transactions awaiting category confirmation.");
renderDashboard();