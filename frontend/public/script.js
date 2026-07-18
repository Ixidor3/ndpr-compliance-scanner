
const API_BASE = 'https://ndpr-compliance-scanner-1.onrender.com';

const form = document.getElementById('scanForm');
const urlInput = document.getElementById('urlInput');
const scanBtn = document.getElementById('scanBtn');
const scanLogEl = document.getElementById('scanLog');
const statusErrorEl = document.getElementById('statusError');
const summaryCard = document.getElementById('summaryCard');
const resultsEl = document.getElementById('results');
const emptyHint = document.getElementById('emptyHint');

const statusColors = {
    pass: 'var(--pass)',
    partial: 'var(--partial)',
    fail: 'var(--fail)',
    unknown: 'var(--unknown)'
};
const statusBg = {
    pass: 'rgba(52, 199, 128, 0.15)',
    partial: 'rgba(240, 180, 41, 0.15)',
    fail: 'rgba(242, 73, 92, 0.15)',
    unknown: 'rgba(107, 122, 153, 0.15)'
};

function gradeColor(grade) {
    if (grade === 'A' || grade === 'B') return 'var(--pass)';
    if (grade === 'C' || grade === 'D') return 'var(--partial)';
    return 'var(--fail)';
}

const LOG_STEPS = [
    'resolving target host',
    'inspecting TLS certificate',
    'reading response headers',
    'parsing document structure',
    'evaluating NDPR/NDPA checks',
    'compiling report'
];

let logTimer = null;

function runScanLog() {
    scanLogEl.innerHTML = '';
    let i = 0;
    logTimer = setInterval(() => {
        if (i >= LOG_STEPS.length) {
            clearInterval(logTimer);
            return;
        }
        const line = document.createElement('div');
        line.className = 'log-line';
        line.textContent = LOG_STEPS[i];
        scanLogEl.appendChild(line);
        i++;
    }, 260);
}

function stopScanLog() {
    if (logTimer) clearInterval(logTimer);
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return;

    scanBtn.disabled = true;
    scanBtn.textContent = 'Scanning...';
    statusErrorEl.style.display = 'none';
    summaryCard.style.display = 'none';
    resultsEl.style.display = 'none';
    resultsEl.innerHTML = '';
    emptyHint.style.display = 'none';
    runScanLog();

    try {
        const res = await fetch(`${API_BASE}/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });

        const data = await res.json();
        stopScanLog();
        scanLogEl.innerHTML = '';

        if (!res.ok) {
            statusErrorEl.style.display = 'block';
            statusErrorEl.textContent = 'error: ' + (data.error || 'scan failed');
            return;
        }

        renderReport(data);
    } catch (err) {
        stopScanLog();
        scanLogEl.innerHTML = '';
        statusErrorEl.style.display = 'block';
        statusErrorEl.textContent = 'error: could not reach scanner API — ' + err.message;
    } finally {
        scanBtn.disabled = false;
        scanBtn.textContent = 'Run scan';
    }
});

function renderReport(report) {
    const color = gradeColor(report.grade);
    const circumference = 2 * Math.PI * 46;
    const offset = circumference - (report.overallPercentage / 100) * circumference;

    summaryCard.style.display = 'flex';
    summaryCard.innerHTML = `
    <div class="gauge-wrap">
        <svg width="108" height="108" viewBox="0 0 108 108">
            <circle class="gauge-track" cx="54" cy="54" r="46"></circle>
            <circle class="gauge-fill" cx="54" cy="54" r="46"
                stroke="${color}"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${circumference}"></circle>
        </svg>
        <div class="gauge-label">
            <div class="gauge-grade" style="color:${color}">${report.grade}</div>
            <div class="gauge-pct">${report.overallPercentage}%</div>
        </div>
    </div>
    <div class="summary-details">
        <h2>${escapeHtml(report.complianceLabel)}</h2>
        <p class="summary-meta">${escapeHtml(report.scannedUrl)}</p>
        <p class="summary-meta">scanned ${new Date(report.scannedAt).toLocaleString()}</p>
        <p class="summary-meta">${report.scoredChecks}/${report.totalChecks} checks scored · ${report.unknownChecks} excluded</p>
        <button type="button" class="pdf-btn" id="pdfBtn">Download PDF report</button>
    </div>
    `;

    document.getElementById('pdfBtn').addEventListener('click', () => downloadPdfReport(report));

    requestAnimationFrame(() => {
        const fillCircle = summaryCard.querySelector('.gauge-fill');
        if (fillCircle) fillCircle.style.strokeDashoffset = String(offset);
    });

    resultsEl.style.display = 'block';
    resultsEl.innerHTML = '<div class="results-label">Category breakdown</div>';

    report.categoryScores.forEach((cat, idx) => {
        const catEl = document.createElement('div');
        catEl.className = 'category';

        const pctVal = cat.percentage;
        const pctText = pctVal === null ? 'N/A' : `${pctVal}%`;
        const pctColor = pctVal === null ? 'var(--unknown)' : gradeColor(
            pctVal >= 90 ? 'A' : pctVal >= 80 ? 'B' : pctVal >= 70 ? 'C' : pctVal >= 60 ? 'D' : 'F'
        );
        catEl.style.borderLeftColor = pctColor;

        const header = document.createElement('button');
        header.type = 'button';
        header.className = 'category-header';
        header.innerHTML = `
    <span class="category-header-left">
        <span class="chevron">&#9656;</span>
        <span>${escapeHtml(cat.category)}</span>
    </span>
    <span class="category-pct" style="color:${pctColor}">${pctText}</span>
    `;

        const checksEl = document.createElement('div');
        checksEl.className = 'checks';

        cat.checks.forEach(check => {
            const row = document.createElement('div');
            row.className = 'check-row';
            row.innerHTML = `
    <div class="check-top">
        <span class="check-status" style="color:${statusColors[check.status]};background:${statusBg[check.status]}">${check.status}</span>
        <span class="check-id">${escapeHtml(check.id)}</span>
    </div>
    <div class="check-evidence">${escapeHtml(check.evidence)}</div>
    <div class="check-recommendation">${escapeHtml(check.recommendation)}</div>
    `;
            checksEl.appendChild(row);
        });

        header.addEventListener('click', () => {
            const isOpen = checksEl.classList.toggle('open');
            header.querySelector('.chevron').classList.toggle('open', isOpen);
            checksEl.style.maxHeight = isOpen ? checksEl.scrollHeight + 'px' : '0';
        });

        catEl.appendChild(header);
        catEl.appendChild(checksEl);
        resultsEl.appendChild(catEl);
    });

    // Open the first category by default
    const firstHeader = resultsEl.querySelector('.category-header');
    if (firstHeader) firstHeader.click();
}

function downloadPdfReport(report) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 40;
    let y = 50;

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('NDPR/NDPA Compliance Audit Report', margin, y);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(`Target: ${report.scannedUrl}`, margin, y); y += 14;
    doc.text(`Scanned: ${new Date(report.scannedAt).toLocaleString()}`, margin, y); y += 14;
    doc.text('Generated by NDPR//SCAN — technical compliance screening tool', margin, y);
    y += 26;

    // Score summary box
    doc.setDrawColor(200);
    doc.setLineWidth(1);
    doc.rect(margin, y, pageWidth - margin * 2, 50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(20, 20, 20);
    doc.text(`${report.overallPercentage}%  (Grade ${report.grade})`, margin + 12, y + 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(report.complianceLabel, pageWidth - margin - 12, y + 30, { align: 'right' });
    y += 70;

    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(`${report.scoredChecks}/${report.totalChecks} checks scored — ${report.unknownChecks} excluded as not applicable/undetermined`, margin, y);
    y += 24;

    // Category breakdown table
    const categoryRows = report.categoryScores.map(c => [
        c.category,
        c.percentage === null ? 'N/A' : `${c.percentage}%`
    ]);

    doc.autoTable({
        startY: y,
        head: [['Category', 'Score']],
        body: categoryRows,
        margin: { left: margin, right: margin },
        styles: { fontSize: 9, cellPadding: 6 },
        headStyles: { fillColor: [20, 30, 50] }
    });

    y = doc.lastAutoTable.finalY + 24;

    // Detailed findings table
    const statusColorsMap = { pass: [52, 199, 128], partial: [240, 180, 41], fail: [242, 73, 92], unknown: [140, 140, 140] };
    const findingRows = report.checkResults.map(r => [
        r.status.toUpperCase(),
        r.category,
        r.evidence,
        r.recommendation
    ]);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(20, 20, 20);
    doc.text('Detailed Findings', margin, y);
    y += 10;

    doc.autoTable({
        startY: y + 6,
        head: [['Status', 'Category', 'Evidence', 'Recommendation']],
        body: findingRows,
        margin: { left: margin, right: margin },
        styles: { fontSize: 8, cellPadding: 5, overflow: 'linebreak' },
        headStyles: { fillColor: [20, 30, 50] },
        columnStyles: {
            0: { cellWidth: 45 },
            1: { cellWidth: 85 },
            2: { cellWidth: 190 },
            3: { cellWidth: 145 }
        },
        didParseCell: (data) => {
            if (data.section === 'body' && data.column.index === 0) {
                const statusKey = data.cell.raw.toLowerCase();
                const color = statusColorsMap[statusKey] || [140, 140, 140];
                data.cell.styles.textColor = color;
                data.cell.styles.fontStyle = 'bold';
            }
        }
    });

    const filename = `ndpr-scan-${report.scannedUrl.replace(/https?:\/\//, '').replace(/[^\w.-]/g, '_')}.pdf`;
    doc.save(filename);
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
}

// ---- Mode toggle ----
const singleModeBtn = document.getElementById('singleModeBtn');
const batchModeBtn = document.getElementById('batchModeBtn');
const batchForm = document.getElementById('batchForm');
const batchInput = document.getElementById('batchInput');
const batchBtn = document.getElementById('batchBtn');
const batchTableEl = document.getElementById('batchTable');

function resetOutputs() {
    statusErrorEl.style.display = 'none';
    summaryCard.style.display = 'none';
    resultsEl.style.display = 'none';
    resultsEl.innerHTML = '';
    batchTableEl.style.display = 'none';
    batchTableEl.innerHTML = '';
    scanLogEl.innerHTML = '';
    emptyHint.style.display = 'none';
}

singleModeBtn.addEventListener('click', () => {
    singleModeBtn.classList.add('active');
    batchModeBtn.classList.remove('active');
    form.style.display = 'flex';
    batchForm.style.display = 'none';
    resetOutputs();
});

batchModeBtn.addEventListener('click', () => {
    batchModeBtn.classList.add('active');
    singleModeBtn.classList.remove('active');
    batchForm.style.display = 'flex';
    form.style.display = 'none';
    resetOutputs();
});

batchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = batchInput.value.trim();
    if (!raw) return;

    const urls = raw.split(',').map(u => u.trim()).filter(Boolean);
    if (urls.length === 0) return;

    batchBtn.disabled = true;
    batchBtn.textContent = 'Comparing...';
    resetOutputs();
    scanLogEl.innerHTML = `<div class="log-line" style="opacity:1">scanning ${urls.length} target(s) sequentially — this may take a minute</div>`;

    try {
        const res = await fetch(`${API_BASE}/scan/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ urls })
        });
        const data = await res.json();
        scanLogEl.innerHTML = '';

        if (!res.ok) {
            statusErrorEl.style.display = 'block';
            statusErrorEl.textContent = 'error: ' + (data.error || 'batch scan failed');
            return;
        }

        renderBatchTable(data);
    } catch (err) {
        scanLogEl.innerHTML = '';
        statusErrorEl.style.display = 'block';
        statusErrorEl.textContent = 'error: could not reach scanner API — ' + err.message;
    } finally {
        batchBtn.disabled = false;
        batchBtn.textContent = 'Compare';
    }
});

function renderBatchTable(data) {
    batchTableEl.style.display = 'block';

    const failedResults = data.results.filter(r => !r.ok);

    let rows = data.comparison.map((c, idx) => `
    <tr>
        <td class="rank">#${idx + 1}</td>
        <td class="url">${escapeHtml(c.scannedUrl)}</td>
        <td class="grade-cell" style="color:${gradeColor(c.grade)}">${c.grade}</td>
        <td>${c.overallPercentage}%</td>
        <td>${escapeHtml(c.complianceLabel)}</td>
    </tr>
    `).join('');

    let failedRows = failedResults.map(r => `
    <tr>
        <td class="rank">—</td>
        <td class="url batch-error-row">${escapeHtml(r.requestedUrl)}</td>
        <td colspan="3" class="batch-error-row">failed: ${escapeHtml(r.error)}</td>
    </tr>
    `).join('');

    batchTableEl.innerHTML = `
    <div class="results-label">Comparison — ${data.totalSucceeded}/${data.totalRequested} scanned successfully</div>
    <div class="batch-table-wrap">
        <table>
            <thead>
                <tr><th>Rank</th><th>Site</th><th>Grade</th><th>Score</th><th>Status</th></tr>
            </thead>
            <tbody>${rows}${failedRows}</tbody>
        </table>
    </div>
    `;
}