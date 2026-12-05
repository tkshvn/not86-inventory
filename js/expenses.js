
const EXPENSE_CATEGORIES = [
    "Customer Delivery",
    "GCash Fee",
    "Transaction Fee",
    "Packaging",
    "Advertising",
    "Electricity / Internet",
    "Refund",
    "Other Expenses"
];

function expensesGetAll() {
    return DB.get("expenses") || [];
}

function expensesEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function expensesMoney(value) {
    return formatMoney(Number(value || 0));
}

function renderExpensesPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    main.innerHTML = `
        <div class="expenses-page">

            <div class="expenses-heading">
                <h2>Expenses</h2>
                <p>Track and manage your business expenses.</p>
            </div>

            <div class="expenses-summary">
                <div class="expense-summary-card">
                    <span>Total Expenses</span>
                    <strong id="expensesTotal">₱0.00</strong>
                </div>

                <div class="expense-summary-card">
                    <span>This Month</span>
                    <strong id="expensesMonthly">₱0.00</strong>
                </div>

                <div class="expense-summary-card">
                    <span>Total Records</span>
                    <strong id="expensesCount">0</strong>
                </div>
            </div>

            <div class="expenses-panel">
                <h3 id="expenseFormTitle">Add New Expense</h3>

                <input type="hidden" id="expenseEditId">

                <label>Expense Category</label>
                <select id="expenseCategory">
                    ${EXPENSE_CATEGORIES.map(category => `
                        <option value="${expensesEscape(category)}">
                            ${expensesEscape(category)}
                        </option>
                    `).join("")}
                </select>

                <label>Amount (₱)</label>
                <input type="number" id="expenseAmount"
                    min="0.01" step="0.01"
                    placeholder="Enter amount">

                <label>Date</label>
                <input type="date" id="expenseDate"
                    value="${getTodayDate()}">

                <label>Description</label>
                <input type="text" id="expenseDescription"
                    placeholder="Enter expense details">

                <button type="button" onclick="expensesSave()"
                    id="expenseSaveButton">
                    Save Expense
                </button>

                <button type="button" class="expense-cancel-btn"
                    id="expenseCancelButton"
                    onclick="expensesCancelEdit()"
                    style="display:none">
                    Cancel Edit
                </button>
            </div>

            <div class="expenses-panel">
                <h3>Expense History</h3>

                <input type="search" id="expenseSearch"
                    placeholder="Search expenses..."
                    oninput="expensesDisplay()">

                <div class="expenses-table-wrapper">
                    <table class="expenses-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th>Amount</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody id="expensesTableBody"></tbody>
                    </table>
                </div>
            </div>

        </div>
    `;

    expensesDisplaySummary();
    expensesDisplay();
}

function expensesDisplaySummary() {
    const expenses = expensesGetAll();

    const total = expenses.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
    );

    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    const monthly = expenses.reduce((sum, item) => {
        const date = new Date(item.date + "T00:00:00");

        if (
            date.getMonth() === month &&
            date.getFullYear() === year
        ) {
            return sum + Number(item.amount || 0);
        }

        return sum;
    }, 0);

    document.getElementById("expensesTotal").textContent =
        expensesMoney(total);

    document.getElementById("expensesMonthly").textContent =
        expensesMoney(monthly);

    document.getElementById("expensesCount").textContent =
        expenses.length;
}

function expensesDisplay() {
    const body = document.getElementById("expensesTableBody");
    if (!body) return;

    const search = (
        document.getElementById("expenseSearch")?.value || ""
    ).toLowerCase();

    const expenses = expensesGetAll()
        .filter(item => {
            const text = [
                item.category,
                item.description,
                item.date
            ].join(" ").toLowerCase();

            return text.includes(search);
        })
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    if (expenses.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="5">No expenses found.</td>
            </tr>
        `;
        return;
    }

    body.innerHTML = expenses.map(item => `
        <tr>
            <td>${expensesEscape(item.date)}</td>
            <td>${expensesEscape(item.category)}</td>
            <td>${expensesEscape(item.description || "-")}</td>
            <td class="expense-amount">
                ${expensesMoney(item.amount)}
            </td>
            <td>
                <button class="expense-edit-btn"
                    onclick="expensesEdit('${item.id}')">
                    Edit
                </button>

                <button class="expense-delete-btn"
                    onclick="expensesDelete('${item.id}')">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

function expensesSave() {
    const editId = document.getElementById("expenseEditId").value;
    const category = document.getElementById("expenseCategory").value;
    const amount = Number(document.getElementById("expenseAmount").value);
    const date = document.getElementById("expenseDate").value;
    const description = document.getElementById("expenseDescription")
        .value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid expense amount.");
        return;
    }

    if (!date) {
        alert("Please select an expense date.");
        return;
    }

    const expenses = expensesGetAll();

    if (editId) {
        const index = expenses.findIndex(item =>
            String(item.id) === String(editId)
        );

        if (index === -1) {
            alert("Expense record not found.");
            return;
        }

        expenses[index] = {
            ...expenses[index],
            category,
            amount,
            date,
            description
        };
    } else {
        expenses.push({
            id: DB.createId(),
            category,
            amount,
            date,
            description,
            createdAt: new Date().toISOString()
        });
    }

    DB.set("expenses", expenses);

    alert(editId ? "Expense updated!" : "Expense saved!");

    expensesResetForm();
    expensesDisplaySummary();
    expensesDisplay();
}

function expensesEdit(id) {
    const expense = expensesGetAll().find(item =>
        String(item.id) === String(id)
    );

    if (!expense) return;

    document.getElementById("expenseEditId").value = expense.id;
    document.getElementById("expenseCategory").value = expense.category;
    document.getElementById("expenseAmount").value = expense.amount;
    document.getElementById("expenseDate").value = expense.date;
    document.getElementById("expenseDescription").value =
        expense.description || "";

    document.getElementById("expenseFormTitle").textContent =
        "Edit Expense";

    document.getElementById("expenseSaveButton").textContent =
        "Update Expense";

    document.getElementById("expenseCancelButton").style.display =
        "block";

    document.getElementById("expenseFormTitle")
        .scrollIntoView({ behavior: "smooth", block: "center" });
}

function expensesDelete(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    const expenses = expensesGetAll().filter(item =>
        String(item.id) !== String(id)
    );

    DB.set("expenses", expenses);

    expensesDisplaySummary();
    expensesDisplay();

    alert("Expense deleted.");
}

function expensesResetForm() {
    document.getElementById("expenseEditId").value = "";
    document.getElementById("expenseCategory").selectedIndex = 0;
    document.getElementById("expenseAmount").value = "";
    document.getElementById("expenseDate").value = getTodayDate();
    document.getElementById("expenseDescription").value = "";

    document.getElementById("expenseFormTitle").textContent =
        "Add New Expense";

    document.getElementById("expenseSaveButton").textContent =
        "Save Expense";

    document.getElementById("expenseCancelButton").style.display =
        "none";
}

function expensesCancelEdit() {
    expensesResetForm();
}

console.log("NOT 86 Expenses module loaded successfully.");
