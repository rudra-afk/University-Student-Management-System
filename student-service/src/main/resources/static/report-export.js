const REPORTS = [
    {
        key: "students",
        title: "All Students",
        url: "/api/v1/admin/students",
        columns: [
            ["studentId", "Student ID"],
            ["firstName", "First Name"],
            ["lastName", "Last Name"],
            ["email", "Email"],
            ["user.username", "Username"],
        ],
    },
    {
        key: "courses",
        title: "All Courses",
        url: "/api/v1/admin/courses",
        columns: [
            ["courseId", "Course ID"],
            ["title", "Course Title"],
            ["price", "Price"],
        ],
    },
    {
        key: "enrolments",
        title: "All Enrolments",
        url: "/api/v1/admin/enrolments",
        columns: [
            ["enrollmentId", "Enrolment ID"],
            ["student.studentId", "Student ID"],
            ["student.firstName", "First Name"],
            ["student.lastName", "Last Name"],
            ["course.title", "Course"],
            ["enrollmentDate", "Enrolment Date"],
            ["invoiceReference", "Invoice"],
        ],
    },
    {
        key: "accounts",
        title: "Finance Accounts",
        url: "/api/finance/accounts",
        columns: [
            ["id", "Account ID"],
            ["studentId", "Student ID"],
            ["balance", "Balance"],
            ["dateCreated", "Date Created"],
        ],
    },
    {
        key: "invoices",
        title: "Finance Invoices",
        url: "/api/finance/invoices",
        columns: [
            ["id", "Invoice ID"],
            ["studentId", "Student ID"],
            ["description", "Description"],
            ["amount", "Amount"],
            ["dateCreated", "Date Created"],
            ["status", "Status"],
        ],
    },
    {
        key: "books",
        title: "Library Books",
        url: "/api/books",
        columns: [
            ["id", "Book ID"],
            ["isbn", "ISBN"],
            ["title", "Title"],
            ["author", "Author"],
            ["category", "Category"],
            ["publishedYear", "Year"],
            ["totalCopies", "Total Copies"],
            ["availableCopies", "Available Copies"],
        ],
    },
    {
        key: "members",
        title: "Library Members",
        url: "/api/members",
        columns: [
            ["id", "Member ID"],
            ["memberCode", "Member Code"],
            ["fullName", "Name"],
            ["email", "Email"],
            ["status", "Status"],
        ],
    },
    {
        key: "borrowed-books",
        title: "Borrowed Book List",
        url: "/api/borrow/all",
        columns: [
            ["id", "Borrow ID"],
            ["bookId", "Book ID"],
            ["bookTitle", "Book"],
            ["memberId", "Member ID"],
            ["memberName", "Member"],
            ["borrowedAt", "Borrowed At"],
            ["dueAt", "Due At"],
            ["returnedAt", "Returned At"],
            ["status", "Status"],
        ],
    },
];

function initReportExports() {
    const panel = document.getElementById("exportPanel");
    if (!panel) return;

    panel.innerHTML = REPORTS.map(report => `
        <div class="export-item">
            <strong>${escapeHtml(report.title)}</strong>
            <div class="inline-actions">
                <button class="ghost small" type="button" data-export="${report.key}" data-format="pdf">PDF</button>
                <button class="ghost small" type="button" data-export="${report.key}" data-format="xls">XLS</button>
            </div>
        </div>
    `).join("") + `
        <div class="export-item">
            <strong>Complete Export</strong>
            <div class="inline-actions">
                <button class="primary small" type="button" data-export-all="xls">All XLS</button>
            </div>
        </div>
    `;

    panel.querySelectorAll("[data-export]").forEach(button => {
        button.addEventListener("click", () => exportReport(button.dataset.export, button.dataset.format));
    });
    panel.querySelector("[data-export-all]")?.addEventListener("click", exportAllReportsXls);
}

async function exportReport(key, format) {
    const report = REPORTS.find(item => item.key === key);
    if (!report) return;
    setStatus(`Preparing ${report.title} ${format.toUpperCase()}...`);
    try {
        const rows = await fetchReportRows(report);
        if (format === "pdf") {
            downloadPdf(report.title, report.columns, rows, `${report.key}.pdf`);
        } else {
            downloadXls([{ ...report, rows }], `${report.key}.xls`);
        }
        setStatus(`${report.title} ${format.toUpperCase()} downloaded.`, false, true);
    } catch (error) {
        setStatus(error.message, true);
    }
}

async function exportAllReportsXls() {
    setStatus("Preparing complete XLS export...");
    try {
        const sheets = await Promise.all(REPORTS.map(async report => ({ ...report, rows: await fetchReportRows(report) })));
        downloadXls(sheets, "admin-complete-export.xls");
        setStatus("Complete XLS export downloaded.", false, true);
    } catch (error) {
        setStatus(error.message, true);
    }
}

async function fetchReportRows(report) {
    const response = await fetch(report.url);
    const data = await response.json().catch(() => []);
    if (!response.ok) {
        throw new Error(`Could not load ${report.title}.`);
    }
    return Array.isArray(data) ? data : [];
}

function downloadXls(sheets, filename) {
    const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8"></head>
        <body>
        ${sheets.map(sheet => `
            <h2>${escapeHtml(sheet.title)}</h2>
            <table border="1">
                <thead><tr>${sheet.columns.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join("")}</tr></thead>
                <tbody>${sheet.rows.map(row => `<tr>${sheet.columns.map(([path]) => `<td>${escapeHtml(formatExportValue(getValue(row, path)))}</td>`).join("")}</tr>`).join("")}</tbody>
            </table>
            <br>
        `).join("")}
        </body></html>`;
    downloadBlob(new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" }), filename);
}

function downloadPdf(title, columns, rows, filename) {
    const lines = [
        title,
        `Generated: ${new Date().toLocaleString("en-GB")}`,
        `Rows: ${rows.length}`,
        "",
        columns.map(([, label]) => label).join(" | "),
        ...rows.map(row => columns.map(([path]) => formatExportValue(getValue(row, path))).join(" | ")),
    ];
    const pdf = buildTextPdf(lines);
    downloadBlob(new Blob([pdf], { type: "application/pdf" }), filename);
}

function buildTextPdf(lines) {
    const objects = [];
    const pages = [];
    const pageLines = [];
    const maxLineLength = 105;

    lines.forEach(line => {
        const text = String(line || "");
        if (text.length <= maxLineLength) {
            pageLines.push(text);
            return;
        }
        for (let index = 0; index < text.length; index += maxLineLength) {
            pageLines.push(text.slice(index, index + maxLineLength));
        }
    });

    const chunks = [];
    for (let index = 0; index < pageLines.length; index += 38) {
        chunks.push(pageLines.slice(index, index + 38));
    }
    if (!chunks.length) chunks.push(["No records found."]);

    objects.push("<< /Type /Catalog /Pages 2 0 R >>");
    objects.push("");

    chunks.forEach((chunk, pageIndex) => {
        const contentNumber = 3 + chunks.length + pageIndex;
        pages.push(`${3 + pageIndex} 0 R`);
        objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 ${3 + chunks.length * 2} 0 R >> >> /Contents ${contentNumber} 0 R >>`);
    });

    chunks.forEach(chunk => {
        const body = ["BT", "/F1 9 Tf", "40 555 Td", "12 TL", ...chunk.map(line => `(${escapePdf(line)}) Tj T*`), "ET"].join("\n");
        objects.push(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    });

    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    objects[1] = `<< /Type /Pages /Kids [${pages.join(" ")}] /Count ${pages.length} >>`;

    let output = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
        offsets.push(output.length);
        output += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefStart = output.length;
    output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach(offset => {
        output += `${String(offset).padStart(10, "0")} 00000 n \n`;
    });
    output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    return output;
}

function getValue(row, path) {
    return path.split(".").reduce((value, key) => value?.[key], row);
}

function formatExportValue(value) {
    if (value === null || value === undefined || value === "") return "";
    if (typeof value === "number") return String(value);
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return String(value);
}

function downloadBlob(blob, filename) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function escapePdf(value) {
    return String(value ?? "").replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7E]/g, "?");
}
