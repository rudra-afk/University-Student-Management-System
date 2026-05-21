initAppPage();

const grid = document.getElementById("coursesGrid");

async function loadCourses() {
    try {
        setStatus("Loading courses...");

        const student = getSession();
        const [coursesResponse, enrolmentsResponse] = await Promise.all([
            fetch("/api/v1/students/courses"),
            student?.studentId ? fetch(`/api/v1/students/${encodeURIComponent(student.studentId)}/enrolments`) : Promise.resolve(null)
        ]);

        if (!coursesResponse.ok) {
            throw new Error(`Courses API failed with status ${coursesResponse.status}`);
        }
        if (enrolmentsResponse && !enrolmentsResponse.ok) {
            throw new Error(`Enrolments API failed with status ${enrolmentsResponse.status}`);
        }

        const courses = await coursesResponse.json();
        const enrolments = enrolmentsResponse ? await enrolmentsResponse.json() : [];
        const alreadyEnrolled = Array.isArray(enrolments) && enrolments.length > 0;


        console.log("Courses loaded:", courses);

        if (!Array.isArray(courses) || courses.length === 0) {
            grid.innerHTML = `
                <section class="card">
                    <p class="muted">No courses available. Login as admin and add courses.</p>
                </section>
            `;
            setStatus("No courses found.", false, false);
            return;
        }

        grid.innerHTML = courses.map(course => `
            <article class="card course-card">
                <span class="badge">Course #${course.courseId}</span>
                <h3>${escapeHtml(course.title || course.name || course.courseName || "Untitled course")}</h3>
                <p class="muted">
                    Enrol to add this course to your student record and generate the required Finance invoice.
                </p>
                <div class="price">${formatCurrency(course.price || course.fee || course.amount || 0)}</div>
                <button class="primary" data-course-id="${course.courseId}" type="button" ${alreadyEnrolled ? "disabled" : ""}>
                    ${alreadyEnrolled ? "Already enrolled" : "Enrol in course"}
                </button>
            </article>
        `).join("");

        setStatus(alreadyEnrolled ? "You are already enrolled in one course. Only one course is allowed." : "Courses loaded successfully.", false, !alreadyEnrolled);

        grid.querySelectorAll("button[data-course-id]").forEach(button => {
            button.addEventListener("click", async () => {
                const student = getSession();

                if (!student || !student.studentId) {
                    setStatus("Please login again. Student session is missing.", true);
                    return;
                }

                try {
                    setStatus("Enrolling...");

                    const enrolResponse = await fetch(
                        `/api/v1/students/enrol?studentId=${encodeURIComponent(student.studentId)}&courseId=${encodeURIComponent(button.dataset.courseId)}`,
                        { method: "POST" }
                    );

                    const result = await enrolResponse.json();

                    if (!enrolResponse.ok) {
                        throw new Error(result.message || result.errorMessage || "Enrolment failed.");
                    }

                    setHasEnrolments(true);

                    setStatus(
                        `Enrolled successfully. Invoice reference: ${result.invoiceReference || result.invoiceId || "created"}`,
                        false,
                        true
                    );

                    setTimeout(() => {
                        window.location.href = "enrolments.html";
                    }, 1200);

                } catch (error) {
                    console.error("Enrolment error:", error);
                    setStatus(error.message || "Enrolment failed.", true);
                }
            });
        });

    } catch (error) {
        console.error("Course loading error:", error);

        grid.innerHTML = `
            <section class="card">
                <p class="muted">Courses could not be loaded.</p>
                <p>${escapeHtml(error.message || "Unknown error")}</p>
            </section>
        `;

        setStatus(error.message || "Courses could not be loaded.", true);
    }
}

loadCourses();
