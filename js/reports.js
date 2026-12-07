
function reportsGetSales() {
    const retail = DB.get("sales") || [];
    const wholesale = DB.get("wholesaleSales") || [];
    
    return [
        ...retail,
        ...wholesale
    ];
}

function reportsGetExpenses() {
    return DB.get("expenses") || [];
}

function reportsMoney(value) {
    return formatMoney(Number(value || 0));
}

function reportsDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function reportsGetRange(period) {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);

    if (period === "daily") {
        // Today
    } else if (period === "weekly") {
        const day = start.getDay();
        const difference = day === 0 ? 6 : day - 1;
        start.setDate(start.getDate() - difference);
    } else if (period === "monthly") {
        start.setDate(1);
    } else if (period === "yearly") {
        start.setMonth(0, 1);
    }

    return {
        start: reportsDateString(start),
        end: reportsDateString(end)
    };
}

function reportsFilterByDate(items, range) {
    return items.filter(item => {
        const date = String(item.date || "").slice(0, 10);
        return date >= range.start && date <= range.end;
    });
}

function renderReportsPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    main.innerHTML = `
        <div class="reports-page">
            <div class="reports-heading">
                <h2>Business Reports</h2>
                <p>View your sales, profit and business performance.</p>
            </div>

            <div class="reports-filter">
                <label>Report Period</label>
                <select id="reportPeriod" onchange="reportsRefresh()">
                    <option value="daily">Today</option>
                    <option value="weekly">This Week</option>
                    <option value="monthly" selected>This Month</option>
                    <option value="yearly">This Year</option>
                    <option value="all">All Time</option>
                </select>
            </div>

            <div class="reports-summary">
                <div class="report-card">
                    <span>Total Sales</span>
                    <strong id="reportSales">₱0.00</strong>
                </div>

                <div class="report-card">
                    <span>Product Cost (COGS)</span>
                    <strong id="reportCOGS">₱0.00</strong>
                </div>

                <div class="report-card">
                    <span>Total Expenses</span>
                    <strong id="reportExpenses">₱0.00</strong>
                </div>

                <div class="report-card">
                    <span>Net Profit</span>
                    <strong id="reportProfit">₱0.00</strong>
                </div>

                <div class="report-card">
                    <span>Paid Sales</span>
                    <strong id="reportPaid">₱0.00</strong>
                </div>

                <div class="report-card">
                    <span>Unpaid Balance</span>
                    <strong id="reportUnpaid">₱0.00</strong>
                </div>
            </div>

            <div class="reports-panel">
                <h3>Sales and Profit Overview</h3>
                <div id="reportChart"></div>
            </div>

            <div class="reports-panel">
                <h3>Best-selling Brands</h3>
                <div id="reportBrands"></div>
            </div>

            <div class="reports-panel">
                <h3>Best-selling Flavors</h3>
                <div id="reportFlavors"></div>
            </div>

            <div class="reports-panel">
                <h3>Inventory Summary</h3>
                <div id="reportInventory"></div>
            </div>

            <div class="reports-panel">
                <h3>Unpaid Orders</h3>
                <div id="reportUnpaidOrders"></div>
            </div>

            <div class="reports-panel">
                <h3>Sales History</h3>
                <div class="reports-table-wrapper">
                    <table class="reports-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Order Number</th>
                                <th>Customer</th>
                                <th>Total</th>
                                <th>Payment</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody id="reportSalesHistory"></tbody>
                    </table>
                </div>
            </div>

            <div class="reports-actions">
                <button onclick="reportsExportCSV()">
                    Export CSV
                </button>
                <button onclick="window.print()">
                    Print Report
                </button>
            </div>
        </div>
    `;

    reportsRefresh();
}

function reportsRefresh() {
    const period = document.getElementById("reportPeriod")?.value || "monthly";

    const range = period === "all"
        ? { start: "0000-01-01", end: "9999-12-31" }
        : reportsGetRange(period);

    const sales = reportsFilterByDate(reportsGetSales(), range);
    const expenses = reportsFilterByDate(reportsGetExpenses(), range);

    const totalSales = sales.reduce(
        (sum, order) => sum + Number(order.total || 0), 0
    );

    const totalCOGS = sales.reduce(
        (sum, order) => sum + Number(
            order.totalCOGS ??
            (order.items || []).reduce(
                (itemSum, item) => itemSum + Number(item.totalCost || 0), 0
            )
        ), 0
    );

    const totalExpenses = expenses.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
    );

    const paidSales = sales.reduce(
        (sum, order) => sum + Number(order.amountPaid || 0), 0
    );

    const unpaid = sales.reduce(
        (sum, order) => sum + Number(
            order.balance ?? (Number(order.total || 0) - Number(order.amountPaid || 0))
        ), 0
    );

    const netProfit = totalSales - totalCOGS - totalExpenses;

    document.getElementById("reportSales").textContent =
        reportsMoney(totalSales);

    document.getElementById("reportCOGS").textContent =
        reportsMoney(totalCOGS);

    document.getElementById("reportExpenses").textContent =
        reportsMoney(totalExpenses);

    document.getElementById("reportProfit").textContent =
        reportsMoney(netProfit);

    document.getElementById("reportProfit").style.color =
        netProfit < 0 ? "#ff7777" : "#70d69a";

    document.getElementById("reportPaid").textContent =
        reportsMoney(paidSales);

    document.getElementById("reportUnpaid").textContent =
        reportsMoney(unpaid);

    reportsDisplayChart(sales);
    reportsDisplayBestSellers(sales);
    reportsDisplayInventory();
    reportsDisplayUnpaid(sales);
    reportsDisplayHistory(sales);
}

function reportsDisplayChart(sales) {
    const container = document.getElementById("reportChart");
    if (!container) return;

    if (sales.length === 0) {
        container.innerHTML = "<p>No sales data available.</p>";
        return;
    }

    const totalSales = sales.reduce(
        (sum, item) => sum + Number(item.total || 0), 0
    );

    const totalCOGS = sales.reduce(
        (sum, order) => sum + Number(
            order.totalCOGS ??
            (order.items || []).reduce(
                (s, item) => s + Number(item.totalCost || 0), 0
            )
        ), 0
    );

    const profit = totalSales - totalCOGS;

    const max = Math.max(totalSales, totalCOGS, Math.abs(profit), 1);

    const bars = [
        { name: "Sales", value: totalSales },
        { name: "Product Cost", value: totalCOGS },
        { name: "Gross Profit", value: profit }
    ];

    container.innerHTML = bars.map(bar => {
        const width = Math.max(0, bar.value) / max * 100;

        return `
            <div class="report-chart-item">
                <div class="report-chart-label">
                    <span>${bar.name}</span>
                    <strong>${reportsMoney(bar.value)}</strong>
                </div>
                <div class="report-chart-track">
                    <div class="report-chart-bar"
                        style="width:${width}%"></div>
                </div>
            </div>
        `;
    }).join("");
}


function reportsDisplayBestSellers(sales) {
    const brands = {};
    const flavors = {};

    const retailSales = DB.get("sales") || [];

    // BEST-SELLING BRANDS: RETAIL + WHOLESALE
    sales.forEach(order => {
        (order.items || []).forEach(item => {
            const brand = item.brandName || item.brand || item.productName || "Unknown Brand";
            const quantity = Number(item.quantity || 0);

            brands[brand] = (brands[brand] || 0) + quantity;
        });
    });

    // BEST-SELLING FLAVORS: RETAIL ONLY
    retailSales.forEach(order => {
        (order.items || []).forEach(item => {
            const brand = item.brandName || item.brand || item.productName || "Unknown Brand";
            const flavor = item.flavorName || item.flavor || item.productName || "Unknown Flavor";
            const quantity = Number(item.quantity || 0);

            const flavorKey = brand + " - " + flavor;
            flavors[flavorKey] = (flavors[flavorKey] || 0) + quantity;
        });
    });

    const sortEntries = object => Object.entries(object)
        .sort((a, b) => b[1] - a[1]);

    const brandList = sortEntries(brands);
    const flavorList = sortEntries(flavors);

    document.getElementById("reportBrands").innerHTML =
        reportsCreateRanking(brandList);

    document.getElementById("reportFlavors").innerHTML =
        reportsCreateRanking(flavorList);
}


function reportsCreateRanking(entries) {
    if (!entries.length) return "<p>No sales data available.</p>";

    return entries.slice(0, 10).map((item, index) => `
        <div class="report-ranking-item">
            <strong>${index + 1}. ${reportsEscape(item[0])}</strong>
            <span>${item[1]} pcs sold</span>
        </div>
    `).join("");
}

function reportsDisplayInventory() {
    const container = document.getElementById("reportInventory");
    if (!container) return;

    const inventory = DB.get("inventory") || [];

    let totalQuantity = 0;
    let totalCapital = 0;

    inventory.forEach(brand => {
        (brand.flavors || []).forEach(flavor => {
            (flavor.batches || []).forEach(batch => {
                const quantity = Number(batch.quantity || 0);
                const unitCost = Number(
                    batch.unitCost ??
                    (Number(batch.purchaseCost || 0) +
                     Number(batch.shippingAllocated || 0))
                );

                totalQuantity += quantity;
                totalCapital += quantity * unitCost;
            });
        });
    });

    container.innerHTML = `
        <div class="report-inventory-item">
            <span>Available Stock</span>
            <strong>${totalQuantity} pcs</strong>
        </div>
        <div class="report-inventory-item">
            <span>Inventory Capital</span>
            <strong>${reportsMoney(totalCapital)}</strong>
        </div>
    `;
}

function reportsDisplayUnpaid(sales) {
    const container = document.getElementById("reportUnpaidOrders");
    if (!container) return;

    const unpaidOrders = sales.filter(order =>
        Number(order.balance ?? 0) > 0
    );

    if (!unpaidOrders.length) {
        container.innerHTML = "<p>No unpaid orders.</p>";
        return;
    }

    container.innerHTML = unpaidOrders.map(order => `
        <div class="report-ranking-item">
            <div>
                <strong>${reportsEscape(order.customerName || "Unknown")}</strong>
                <p>${reportsEscape(order.orderNumber || order.id)}</p>
            </div>
            <strong class="report-unpaid-value">
                ${reportsMoney(order.balance)}
            </strong>
        </div>
    `).join("");
}

function reportsDisplayHistory(sales) {
    const body = document.getElementById("reportSalesHistory");
    if (!body) return;

    if (!sales.length) {
        body.innerHTML = `
            <tr><td colspan="6">No sales records found.</td></tr>
        `;
        return;
    }

    body.innerHTML = sales.slice().reverse().map(order => `
        <tr>
            <td>${reportsEscape(String(order.date || "").slice(0, 10))}</td>
            <td>${reportsEscape(order.orderNumber || order.id)}</td>
            <td>${reportsEscape(order.customerName || "Unknown")}</td>
            <td>${reportsMoney(order.total)}</td>
            <td>${reportsEscape(order.paymentMethod || "-")}</td>
            <td>${reportsEscape(order.paymentStatus || "-")}</td>
        </tr>
    `).join("");
}

function reportsEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function reportsExportCSV() {
    const period = document.getElementById("reportPeriod")?.value || "all";

    const range = period === "all"
        ? { start: "0000-01-01", end: "9999-12-31" }
        : reportsGetRange(period);

    const sales = reportsFilterByDate(reportsGetSales(), range);

    const rows = [
        ["Date", "Order Number", "Customer", "Total", "COGS", "Profit", "Payment Method", "Payment Status", "Balance"]
    ];

    sales.forEach(order => {
        const cogs = Number(
            order.totalCOGS ??
            (order.items || []).reduce(
                (sum, item) => sum + Number(item.totalCost || 0), 0
            )
        );

        rows.push([
            String(order.date || "").slice(0, 10),
            order.orderNumber || order.id,
            order.customerName || "",
            Number(order.total || 0),
            cogs,
            Number(order.total || 0) - cogs,
            order.paymentMethod || "",
            order.paymentStatus || "",
            Number(order.balance || 0)
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value ?? "").replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "NOT86-Sales-Report-" + period + ".csv";
    link.click();

    URL.revokeObjectURL(url);
}

console.log("NOT 86 Reports module loaded successfully.");
