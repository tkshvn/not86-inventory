// =========================
// NOT 86 INVENTORY - DASHBOARD
// =========================

function dashboardMoney(value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function dashboardDate(value) {
    if (!value) return null;

    const date = new Date(value);
    if (isNaN(date.getTime())) return null;

    return date;
}

function dashboardIsToday(value) {
    const date = dashboardDate(value);
    if (!date) return false;

    const today = new Date();

    return date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate();
}

function dashboardIsThisMonth(value) {
    const date = dashboardDate(value);
    if (!date) return false;

    const today = new Date();

    return date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth();
}

function dashboardEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderDashboardPage() {
    const data = DB.getAll();

    const retailSales = data.sales || [];
const wholesaleSales = data.wholesaleSales || [];
const sales = [...retailSales, ...wholesaleSales];

const expenses = data.expenses || [];
const inventory = data.inventory || [];

    const totalSales = sales.reduce(
        (sum, order) => sum + Number(order.total || 0), 0
    );

    const totalCOGS = sales.reduce(
        (sum, order) => sum + Number(order.totalCOGS || 0), 0
    );

    const totalExpenses = expenses.reduce(
        (sum, expense) => sum + Number(expense.amount || 0), 0
    );

    const netProfit = totalSales - totalCOGS - totalExpenses;

    const todaySales = sales
        .filter(order => dashboardIsToday(order.date))
        .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const monthlySales = sales.filter(order =>
        dashboardIsThisMonth(order.date)
    );

    const monthlyExpenses = expenses.filter(expense =>
        dashboardIsThisMonth(expense.date)
    );

    const monthlyProfit =
        monthlySales.reduce((sum, order) =>
            sum + Number(order.total || 0) - Number(order.totalCOGS || 0), 0
        ) -
        monthlyExpenses.reduce((sum, expense) =>
            sum + Number(expense.amount || 0), 0
        );

    let availableStock = 0;
    let totalCapital = 0;

    inventory.forEach(brand => {
        (brand.flavors || []).forEach(flavor => {
            (flavor.batches || []).forEach(batch => {
                const quantity = Number(batch.quantity || 0);
                availableStock += quantity;
                totalCapital += quantity * Number(batch.unitCost || 0);
            });
        });
    });

    const unpaidOrders = sales.filter(order =>
        String(order.paymentStatus || "").toLowerCase() === "unpaid"
    );

    const unpaidBalance = unpaidOrders.reduce(
        (sum, order) => sum + Number(order.balance || 0), 0
    );

    const bestBrands = dashboardGetBestSellers(sales, "brand");
    const bestFlavors = dashboardGetBestSellers(retailSales, "flavor");

    const recentSales = [...sales]
        .sort((a, b) =>
            new Date(b.date || 0) - new Date(a.date || 0)
        )
        .slice(0, 5);

    const mainContent = document.getElementById("mainContent");

    mainContent.innerHTML = `
        <div class="dashboard-page">

            <div class="dashboard-heading">
                <div>
                    <h2>Dashboard</h2>
                    <p>Welcome to NOT 86 Inventory</p>
                </div>
                <span>${new Date().toLocaleDateString("en-PH", {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                })}</span>
            </div>

            <div class="dashboard-cards">

                <div class="dashboard-card">
                    <span>Total Sales</span>
                    <strong>${dashboardMoney(totalSales)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Net Profit</span>
                    <strong>${dashboardMoney(netProfit)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Total Expenses</span>
                    <strong>${dashboardMoney(totalExpenses)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Available Stock</span>
                    <strong>${availableStock.toLocaleString()} pcs</strong>
                </div>

                <div class="dashboard-card">
                    <span>Total Capital</span>
                    <strong>${dashboardMoney(totalCapital)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Today's Sales</span>
                    <strong>${dashboardMoney(todaySales)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Monthly Profit</span>
                    <strong>${dashboardMoney(monthlyProfit)}</strong>
                </div>

                <div class="dashboard-card">
                    <span>Unpaid Orders</span>
                    <strong>${unpaidOrders.length}</strong>
                    <small>${dashboardMoney(unpaidBalance)} balance</small>
                </div>

            </div>

            <div class="dashboard-columns">

                <section class="dashboard-panel">
                    <h3>Best-selling Brand</h3>
                    ${dashboardRankingHTML(bestBrands)}
                </section>

                <section class="dashboard-panel">
                    <h3>Best-selling Flavor</h3>
                    ${dashboardRankingHTML(bestFlavors)}
                </section>

            </div>

            <section class="dashboard-panel dashboard-recent">
                <h3>Recent Transactions</h3>

                <div class="dashboard-table-wrap">
                    <table class="dashboard-table">
                        <thead>
                            <tr>
                                <th>Order</th>
                                <th>Customer</th>
                                <th>Date</th>
                                <th>Total</th>
                                <th>Payment</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${
                                recentSales.length
                                ? recentSales.map(order => `
                                    <tr>
                                        <td>${dashboardEscape(order.orderNumber || "-")}</td>
                                        <td>${dashboardEscape(order.customerName || "Walk-in")}</td>
                                        <td>${dashboardDate(order.date)?.toLocaleDateString("en-PH") || "-"}</td>
                                        <td>${dashboardMoney(order.total)}</td>
                                        <td>
                                            <span class="dashboard-status ${
                                                String(order.paymentStatus).toLowerCase() === "paid"
                                                ? "paid" : "unpaid"
                                            }">
                                                ${dashboardEscape(order.paymentStatus || "Unpaid")}
                                            </span>
                                        </td>
                                    </tr>
                                `).join("")
                                : `<tr><td colspan="5">No transactions yet.</td></tr>`
                            }
                        </tbody>
                    </table>
                </div>
            </section>

        </div>
    `;
}

function dashboardGetBestSellers(sales, type) {
    const totals = {};
    
    sales.forEach(order => {
        (order.items || []).forEach(item => {
            const name = type === "brand" ?
                (
                    item.brandName ||
                    item.brand ||
                    item.productName ||
                    "Unknown"
                ) :
                (
                    item.flavorName ||
                    item.flavor ||
                    item.productName ||
                    "Unknown"
                );
            
            const quantity = Number(item.quantity || 0);
            
            totals[name] = (totals[name] || 0) + quantity;
        });
    });
    
    return Object.entries(totals)
        .map(([name, quantity]) => ({ name, quantity }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
}

function dashboardRankingHTML(items) {
    if (!items.length) {
        return `<p class="dashboard-empty">No sales data yet.</p>`;
    }

    return items.map((item, index) => `
        <div class="dashboard-ranking-item">
            <span class="dashboard-rank">${index + 1}</span>
            <strong>${dashboardEscape(item.name)}</strong>
            <span>${item.quantity} pcs</span>
        </div>
    `).join("");
}