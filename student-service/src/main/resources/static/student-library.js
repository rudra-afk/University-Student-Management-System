initAppPage();

const booksGrid = document.getElementById("booksGrid");
const borrowRows = document.getElementById("borrowRows");
let member = null;

async function libraryRequest(path, options = {}) {
    return apiRequest(path, options, "/api");
}

async function loadMember() {
    const student = getSession();
    const memberCode = `STU-${student.studentId}`;
    member = await libraryRequest(`/members/code/${encodeURIComponent(memberCode)}`);
}

async function loadBooks() {
    try {
        setStatus("Loading books...");
        await loadMember();
        const [books, history] = await Promise.all([
            libraryRequest("/books"),
            libraryRequest(`/members/${member.id}/history`)
        ]);
        if (!Array.isArray(books) || books.length === 0) {
            booksGrid.innerHTML = `<section class="card"><p class="muted">No library books are available.</p></section>`;
        } else {
            booksGrid.innerHTML = books.map(book => `
                <article class="card course-card">
                    <span class="badge">${escapeHtml(book.category || "Library")}</span>
                    <h3>${escapeHtml(book.title || "Untitled book")}</h3>
                    <p class="muted">${escapeHtml(book.author || "Unknown author")} ${book.publishedYear ? `(${book.publishedYear})` : ""}</p>
                    <p><strong>${book.availableCopies}</strong> of ${book.totalCopies} copies available</p>
                    <button class="primary" data-book-id="${book.id}" type="button" ${book.availableCopies < 1 ? "disabled" : ""}>
                        Borrow book
                    </button>
                </article>
            `).join("");

            booksGrid.querySelectorAll("button[data-book-id]").forEach(button => {
                button.addEventListener("click", async () => {
                    await performAction("Borrowing book", () => libraryRequest("/borrow", {
                        method: "POST",
                        body: { bookId: Number(button.dataset.bookId), memberId: member.id }
                    }));
                    await loadBooks();
                });
            });
        }

        renderBorrowedBooks(history);
        setStatus("Books loaded.", false, true);
    } catch (error) {
        booksGrid.innerHTML = `<section class="card"><p>${escapeHtml(error.message)}</p></section>`;
        borrowRows.innerHTML = `<tr><td colspan="5">${escapeHtml(error.message)}</td></tr>`;
        setStatus(error.message || "Books could not be loaded.", true);
    }
}

function renderBorrowedBooks(history) {
    if (!Array.isArray(history) || history.length === 0) {
        borrowRows.innerHTML = `<tr><td colspan="5" class="muted">No borrowed books found.</td></tr>`;
        return;
    }

    borrowRows.innerHTML = history.map(record => `
        <tr>
            <td>${escapeHtml(record.bookTitle || `Book #${record.bookId}`)}</td>
            <td>${formatDate(record.borrowedAt)}</td>
            <td>${formatDate(record.dueAt)}</td>
            <td><span class="badge">${escapeHtml(record.status || "UNKNOWN")}</span></td>
            <td>${record.status === "BORROWED"
                ? `<button class="primary small" data-return-id="${record.id}" type="button">Return</button>`
                : `<span class="muted">No action</span>`}
            </td>
        </tr>
    `).join("");

    borrowRows.querySelectorAll("button[data-return-id]").forEach(button => {
        button.addEventListener("click", async () => {
            await performAction("Returning book", () => libraryRequest("/return", {
                method: "POST",
                body: { borrowRecordId: Number(button.dataset.returnId) }
            }));
            await loadBooks();
        });
    });
}

loadBooks();
