initAppPage();

const FINANCE_API = "/api/finance/invoices";
const invoiceRows = document.getElementById("invoiceRows");

async function financeRequest(path, options = {}) {
    return apiRequest(path, options, FINANCE_API);
}

async function loadInvoices() {
    const student = getSession();
    if (!student?.studentId) {
        setStatus("Please log in again. Student session is missing.", true);
        return;
    }

    try {
        setStatus("Loading invoices...");
        const invoices = await financeRequest(`/student/${encodeURIComponent(student.studentId)}`);
        if (!Array.isArray(invoices) || invoices.length === 0) {
            invoiceRows.innerHTML = `<tr><td colspan="6" class="muted">No invoices found for your student account.</td></tr>`;
            setStatus("No invoices found.");
            return;
        }

        invoiceRows.innerHTML = invoices.map(invoice => `
            <tr>
                <td>#${invoice.id}</td>
                <td>${escapeHtml(invoice.description || "Course invoice")}</td>
                <td>${formatDate(invoice.dateCreated)}</td>
                <td>${formatCurrency(invoice.amount)}</td>
                <td><span class="badge">${escapeHtml(invoice.status || "UNKNOWN")}</span></td>
                <td>${invoice.status === "UNPAID"
                    ? `<button class="primary small" data-pay-id="${invoice.id}" type="button">Pay</button>`
                    : `<span class="muted">No action</span>`}
                </td>
            </tr>
        `).join("");

        invoiceRows.querySelectorAll("button[data-pay-id]").forEach(button => {
            button.addEventListener("click", async () => {
                await performAction("Paying invoice", () => financeRequest(`/${button.dataset.payId}/pay`, { method: "PUT" }));
                await loadInvoices();
            });
        });
        setStatus("Invoices loaded.", false, true);
    } catch (error) {
        invoiceRows.innerHTML = `<tr><td colspan="6">${escapeHtml(error.message)}</td></tr>`;
        setStatus(error.message || "Invoices could not be loaded.", true);
    }
}

loadInvoices();
