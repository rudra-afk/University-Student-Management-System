initAdminPage();
const table = document.getElementById("studentsTable");
const form = document.getElementById("studentEditForm");
const panel = document.getElementById("studentEnrolmentPanel");
const deleteSelectedStudentBtn = document.getElementById("deleteSelectedStudentBtn");
let studentCache = [];

async function loadStudents() {
    const students = await performAction("Loading students", () => adminRequest("/students"));
    studentCache = students || [];
    if (!studentCache.length) {
        table.innerHTML = `<tr><td colspan="6">No registered students yet.</td></tr>`;
        return;
    }
    const rows = await Promise.all(studentCache.map(async student => {
        let count = "—";
        try { count = (await adminRequest(`/students/${student.studentId}/enrolments`)).length; } catch {}
        return `
            <tr>
                <td>${student.studentId}</td>
                <td>${escapeHtml(student.firstName)} ${escapeHtml(student.lastName)}</td>
                <td>${escapeHtml(student.email)}</td>
                <td>${escapeHtml(student.user?.username ?? "")}</td>
                <td>${count}</td>
                <td class="inline-actions">
                    <button class="primary small" data-open-student-id="${student.studentId}" type="button">Open</button>
                    <button class="danger small" data-delete-student-id="${student.studentId}" type="button">Delete</button>
                </td>
            </tr>`;
    }));
    table.innerHTML = rows.join("");
    table.querySelectorAll("[data-open-student-id]").forEach(button => {
        button.addEventListener("click", () => openStudent(Number(button.dataset.openStudentId)));
    });
    table.querySelectorAll("[data-delete-student-id]").forEach(button => {
        button.addEventListener("click", () => deleteStudent(Number(button.dataset.deleteStudentId)));
    });
}

async function openStudent(studentId) {
    const student = studentCache.find(item => item.studentId === studentId) || await adminRequest(`/students/${studentId}`);
    form.studentId.value = student.studentId;
    form.firstName.value = student.firstName ?? "";
    form.lastName.value = student.lastName ?? "";
    form.email.value = student.email ?? "";
    deleteSelectedStudentBtn.disabled = false;
    const [enrolments, graduation] = await Promise.all([
        performAction("Loading student enrolments", () => adminRequest(`/students/${studentId}/enrolments`)),
        apiRequest(`/${studentId}/graduation-eligibility`).catch(() => null)
    ]);
    const graduationText = graduation
        ? `${graduation.eligible ? "Eligible" : "Not eligible"}: ${escapeHtml(graduation.message)}`
        : "Graduation check unavailable.";
    if (!enrolments || !enrolments.length) {
        panel.innerHTML = `<strong>Student #${student.studentId}</strong><br>No enrolments yet.<br><br><strong>Graduation:</strong> ${graduationText}`;
        return;
    }
    panel.innerHTML = `<strong>Student #${student.studentId} enrolments</strong><ul>${enrolments.map(enrolment => `<li>${escapeHtml(enrolment.course?.title ?? "Unknown course")} — ${formatDate(enrolment.enrollmentDate)} — invoice ${escapeHtml(enrolment.invoiceReference ?? "Pending")}</li>`).join("")}</ul><strong>Graduation:</strong> ${graduationText}`;
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    const id = form.studentId.value;
    if (!id) {
        setStatus("Select a student first.", true);
        return;
    }
    const payload = { firstName: form.firstName.value.trim(), lastName: form.lastName.value.trim(), email: form.email.value.trim() };
    const updated = await performAction("Saving student", () => adminRequest(`/students/${id}`, { method: "PATCH", body: payload }));
    if (updated) await loadStudents();
});

deleteSelectedStudentBtn.addEventListener("click", () => {
    const id = Number(form.studentId.value);
    if (!id) {
        setStatus("Select a student first.", true);
        return;
    }
    deleteStudent(id);
});

async function deleteStudent(studentId) {
    const student = studentCache.find(item => item.studentId === studentId);
    const name = student ? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() : `student #${studentId}`;
    if (!confirm(`Delete ${name || `student #${studentId}`} and their enrolments? This cannot be undone.`)) {
        return;
    }

    await performAction("Deleting student", () => adminRequest(`/students/${studentId}`, { method: "DELETE" }));
    if (Number(form.studentId.value) === studentId) {
        form.reset();
        deleteSelectedStudentBtn.disabled = true;
        panel.textContent = "Select a student to view their enrolments.";
    }
    await loadStudents();
}

loadStudents();
