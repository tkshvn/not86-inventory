
/* =========================
   NOT 86 INVENTORY
   MAIN APP
========================= */

// GET ELEMENTS
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const pageTitle = document.getElementById("pageTitle");
const mainContent = document.getElementById("mainContent");
const menuItems = document.querySelectorAll(".menu-item");

// CURRENT DATE
function displayCurrentDate() {
    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        const today = new Date();

        dateElement.textContent = today.toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }
}

// SIDEBAR TOGGLE
if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", function () {
        sidebar.classList.toggle("show");
    });
}

// PAGE CONTENTS
const pages = {
    dashboard: `
        <div class="welcome">
            <div>
                <h2>Dashboard Overview</h2>
                <p>Monitor your business performance.</p>
            </div>
            <span id="currentDate"></span>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <p>Total Sales</p>
                <h2 id="totalSales">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Net Profit</p>
                <h2 id="netProfit">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Total Expenses</p>
                <h2 id="totalExpenses">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Available Stock</p>
                <h2 id="availableStock">0</h2>
            </div>

            <div class="stat-card">
                <p>Today's Sales</p>
                <h2 id="todaySales">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Monthly Profit</p>
                <h2 id="monthlyProfit">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Total Capital</p>
                <h2 id="totalCapital">₱0.00</h2>
            </div>

            <div class="stat-card">
                <p>Unpaid Orders</p>
                <h2 id="unpaidOrders">0</h2>
            </div>
        </div>

        <div class="dashboard-bottom">
            <div class="panel">
                <h3>Best-selling Brand</h3>
                <p id="bestBrand">No sales yet</p>
            </div>

            <div class="panel">
                <h3>Best-selling Flavor</h3>
                <p id="bestFlavor">No sales yet</p>
            </div>
        </div>

        <div class="panel recent-panel">
            <h3>Recent Transactions</h3>
            <p class="empty-message">No transactions available.</p>
        </div>
    `,

    inventory: `
        <div class="welcome">
            <div>
                <h2>Inventory</h2>
                <p>Manage your brands, flavors and stock.</p>
            </div>
        </div>
        <div class="panel">
            <h3>Product Inventory</h3>
            <p>Inventory management will be added next.</p>
        </div>
    `,

    sales: `
        <div class="welcome">
            <div>
                <h2>New Sale / Order</h2>
                <p>Create customer orders and record payments.</p>
            </div>
        </div>
        <div class="panel">
            <h3>Sales Management</h3>
            <p>Sales form will be added next.</p>
        </div>
    `,

    customers: `
        <div class="welcome">
            <div>
                <h2>Customers</h2>
                <p>Manage customer records and unpaid balances.</p>
            </div>
        </div>
        <div class="panel">
            <h3>Customer Records</h3>
            <p>Customer records will be added next.</p>
        </div>
    `,

    expenses: `
        <div class="welcome">
            <div>
                <h2>Expenses</h2>
                <p>Track your business expenses.</p>
            </div>
        </div>
        <div class="panel">
            <h3>Expense Records</h3>
            <p>Expense management will be added next.</p>
        </div>
    `,

    reports: `
        <div class="welcome">
            <div>
                <h2>Reports</h2>
                <p>Review your business performance.</p>
            </div>
        </div>
        <div class="panel">
            <h3>Business Reports</h3>
            <p>Reports will be added next.</p>
        </div>
    `,

    
settings: `
    <div class="welcome">
        <div>
            <h2>Settings</h2>
            <p>Manage your inventory system settings.</p>
        </div>
    </div>

    <div class="panel settings-panel">
        <h3>Clear Data</h3>
        <p>Select which records you want to permanently delete.</p>

        <div class="clear-options">
            <label>
                <input type="checkbox" class="clear-data-option"
                    value="inventory">
                Inventory / Products
            </label>

            <label>
                <input type="checkbox" class="clear-data-option"
                    value="sales">
                Sales / Order History
            </label>

            <label>
                <input type="checkbox" class="clear-data-option"
                    value="customers">
                Customers
            </label>

            <label>
                <input type="checkbox" class="clear-data-option"
                    value="expenses">
                Expenses
            </label>

            <label>
                <input type="checkbox" class="clear-data-option"
                    value="stockHistory">
                Stock History
            </label>
        </div>

        <button type="button" class="clear-selected-btn"
            onclick="clearSelectedData()">
            Clear Selected Data
        </button>

        <hr>

        <h3>Clear All Data</h3>
        <p>Delete all inventory, sales, customers, expenses and stock history.</p>

        <button type="button" class="clear-all-btn"
            onclick="clearAllData()">
            Clear All Data
        </button>
    </div>
`,

};


function clearSelectedData() {
    const selected = Array.from(
        document.querySelectorAll(".clear-data-option:checked")
    ).map(input => input.value);

    if (selected.length === 0) {
        alert("Please select at least one data category.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete the selected data?\n\n" +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    const data = DB.getAll();

    selected.forEach(section => {
        data[section] = [];
    });

    DB.save(data);

    alert("Selected data cleared successfully!");

    openPage("settings");
}

function clearAllData() {
    const firstConfirm = confirm(
        "WARNING!\n\n" +
        "You are about to delete ALL business records.\n" +
        "Do you want to continue?"
    );

    if (!firstConfirm) return;

    const secondConfirm = confirm(
        "FINAL CONFIRMATION!\n\n" +
        "All inventory, sales, customers, expenses and stock history will be deleted.\n\n" +
        "Are you absolutely sure?"
    );

    if (!secondConfirm) return;

    const data = DB.getAll();

    data.inventory = [];
    data.sales = [];
    data.customers = [];
    data.expenses = [];
    data.stockHistory = [];

    DB.save(data);

    alert("All business data has been cleared!");

    openPage("dashboard");
}


// OPEN PAGE
function openPage(page) {
    if (!pages[page]) return;

    mainContent.innerHTML = pages[page];

    if (page === "dashboard") {
        renderDashboardPage();
    } else if (page === "inventory") {
        renderInventoryPage();
    } else if (page === "sales") {
        renderSalesPage();
    } else if (page === "customers") {
        renderCustomersPage();
    } else if (page === "expenses") {
        renderExpensesPage();
    } else if (page === "reports") {
        renderReportsPage();
    }
    else if (page === "settings") {
    // Settings page is already displayed.
}

    pageTitle.textContent =
        page === "sales" ? "New Sale / Order" :
        page.charAt(0).toUpperCase() + page.slice(1);

    menuItems.forEach(function (item) {
        item.classList.toggle(
            "active",
            item.dataset.page === page
        );
    });

    if (sidebar) {
        sidebar.classList.remove("show");
    }

    displayCurrentDate();
}

// MENU CLICK EVENTS
menuItems.forEach(function (item) {
    item.addEventListener("click", function () {
        openPage(item.dataset.page);
    });
});

// INITIALIZE APP
// INITIALIZE APP
openPage("dashboard");
