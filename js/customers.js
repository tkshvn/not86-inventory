
function customersGetSales() {
    const retail = DB.get("sales") || [];
    const wholesale = DB.get("wholesaleSales") || [];

    return [
        ...retail,
        ...wholesale
    ];
}

function customersEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function customersMoney(value) {
    return formatMoney(Number(value || 0));
}

function customersGetRecords() {
    const sales = customersGetSales();
    const records = {};

    sales.forEach(order => {
        const name = String(order.customerName || "Unknown Customer").trim();
        const key = name.toLowerCase();

        if (!records[key]) {
            records[key] = {
                name,
                orders: 0,
                purchases: 0,
                payments: 0,
                unpaid: 0,
                history: []
            };
        }

        const customer = records[key];
        const total = Number(order.total || 0);
        const paid = Number(order.amountPaid || 0);
        const balance = Number(order.balance ?? (total - paid));

        customer.orders++;
        customer.purchases += total;
        customer.payments += paid;
        customer.unpaid += balance;
        customer.history.push(order);
    });

    return Object.values(records).sort((a, b) =>
        a.name.localeCompare(b.name)
    );
}

function renderCustomersPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    main.innerHTML = `
        <div class="customers-page">
            <div class="customers-heading">
                <div>
                    <h2>Customer Records</h2>
                    <p>Manage customer purchases and payments.</p>
                </div>
            </div>

            <div class="customers-stats">
                <div class="customer-stat-card">
                    <span>Total Customers</span>
                    <strong id="customerTotal">0</strong>
                </div>

                <div class="customer-stat-card">
                    <span>Total Purchases</span>
                    <strong id="customerPurchases">₱0.00</strong>
                </div>

                <div class="customer-stat-card">
                    <span>Total Payments</span>
                    <strong id="customerPayments">₱0.00</strong>
                </div>

                <div class="customer-stat-card">
                    <span>Unpaid Balance</span>
                    <strong id="customerUnpaid">₱0.00</strong>
                </div>
            </div>

            <div class="customers-panel">
                <h3>Customer List</h3>

                <input
                    type="search"
                    id="customerSearch"
                    placeholder="Search customer..."
                    oninput="customersDisplayList()"
                >

                <div class="customers-table-wrapper">
                    <table class="customers-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>Orders</th>
                                <th>Purchases</th>
                                <th>Payments</th>
                                <th>Unpaid</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody id="customersTableBody"></tbody>
                    </table>
                </div>
            </div>

            <div id="customerDetails"></div>
        </div>
    `;

    customersDisplayStats();
    customersDisplayList();
}

function customersDisplayStats() {
    const records = customersGetRecords();

    const purchases = records.reduce((sum, c) => sum + c.purchases, 0);
    const payments = records.reduce((sum, c) => sum + c.payments, 0);
    const unpaid = records.reduce((sum, c) => sum + c.unpaid, 0);

    document.getElementById("customerTotal").textContent = records.length;
    document.getElementById("customerPurchases").textContent =
        customersMoney(purchases);
    document.getElementById("customerPayments").textContent =
        customersMoney(payments);
    document.getElementById("customerUnpaid").textContent =
        customersMoney(unpaid);
}

function customersDisplayList() {
    const body = document.getElementById("customersTableBody");
    if (!body) return;

    const search = (
        document.getElementById("customerSearch")?.value || ""
    ).toLowerCase();

    const records = customersGetRecords().filter(customer =>
        customer.name.toLowerCase().includes(search)
    );

    if (records.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="6">No customer records found.</td>
            </tr>
        `;
        return;
    }

    body.innerHTML = records.map(customer => `
        <tr>
            <td><strong>${customersEscape(customer.name)}</strong></td>
            <td>${customer.orders}</td>
            <td>${customersMoney(customer.purchases)}</td>
            <td>${customersMoney(customer.payments)}</td>
            <td class="${customer.unpaid > 0 ? "customer-unpaid" : ""}">
                ${customersMoney(customer.unpaid)}
            </td>
            <td>
                <button class="customer-view-btn"
                    onclick="customersViewDetails('${encodeURIComponent(customer.name)}')">
                    View
                </button>
            </td>
        </tr>
    `).join("");
}

function customersViewDetails(encodedName) {
    const name = decodeURIComponent(encodedName);
    const records = customersGetRecords();

    const customer = records.find(c =>
        c.name.toLowerCase() === name.toLowerCase()
    );

    if (!customer) return;

    const details = document.getElementById("customerDetails");

    details.innerHTML = `
        <div class="customers-panel">
            <div class="customer-detail-heading">
                <div>
                    <h3>${customersEscape(customer.name)}</h3>
                    <p>Customer Order History</p>
                </div>
                <button class="customer-close-btn"
                    onclick="document.getElementById('customerDetails').innerHTML=''">
                    Close
                </button>
            </div>

            <div class="customer-detail-stats">
                <p>Total Orders: <strong>${customer.orders}</strong></p>
                <p>Total Purchases: <strong>${customersMoney(customer.purchases)}</strong></p>
                <p>Total Payments: <strong>${customersMoney(customer.payments)}</strong></p>
                <p>Unpaid Balance: <strong class="customer-unpaid">${customersMoney(customer.unpaid)}</strong></p>
            </div>

            <h3>Order History</h3>

            <div class="customer-order-list">
                ${customer.history.slice().reverse().map(order => {
                    const total = Number(order.total || 0);
                    const paid = Number(order.amountPaid || 0);
                    const balance = Math.max(0, total - paid);

                    const status = paid <= 0
                        ? "Unpaid"
                        : paid >= total
                            ? "Paid"
                            : "Partial";

                    return `
                        <div class="customer-order-card">
                            <strong>${customersEscape(order.orderNumber || order.id)}</strong>
                            <p>${new Date(order.date).toLocaleString()}</p>
                            <p>Total: ${customersMoney(total)}</p>
                            <p>Amount Paid: <strong>${customersMoney(paid)}</strong></p>
                            <p>Payment: ${customersEscape(order.paymentMethod || "Cash")}</p>
                            <p>Status:
                                <strong class="${status === "Paid" ? "customer-paid" : "customer-unpaid"}">
                                    ${status}
                                </strong>
                            </p>
                            <p>Balance: <strong>${customersMoney(balance)}</strong></p>

                            <button class="customer-paid-btn"
                                onclick="customersEditPayment('${order.id}')">
                                Edit Amount Paid
                            </button>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>
    `;

    details.scrollIntoView({ behavior: "smooth", block: "start" });
}

function customersEditPayment(orderId) {
    const retailSales = DB.get("sales") || [];
    const wholesaleSales = DB.get("wholesaleSales") || [];
    
    let order = retailSales.find(item =>
        String(item.id) === String(orderId)
    );
    
    let sourceKey = "sales";
    
    if (!order) {
        order = wholesaleSales.find(item =>
            String(item.id) === String(orderId)
        );
        
        sourceKey = "wholesaleSales";
    }
    
    if (!order) {
        alert("Order not found.");
        return;
    }
    
    const total = Number(order.total || 0);
    const currentPaid = Number(order.amountPaid || 0);
    
    const newAmount = prompt(
        "EDIT AMOUNT PAID\n\n" +
        "Order: " + (order.orderNumber || order.id) +
        "\nTotal: " + customersMoney(total) +
        "\nCurrent Amount Paid: " + customersMoney(currentPaid) +
        "\nRemaining Balance: " + customersMoney(total - currentPaid) +
        "\n\nEnter the new total amount paid:"
    );
    
    if (newAmount === null) return;
    
    const amount = Number(newAmount);
    
    if (!Number.isFinite(amount) || amount < 0) {
        alert("Please enter a valid payment amount.");
        return;
    }
    
    if (amount > total) {
        alert("Amount paid cannot be higher than the order total.");
        return;
    }
    
    const confirmed = confirm(
        "Save payment changes?\n\n" +
        "New Amount Paid: " + customersMoney(amount) +
        "\nNew Balance: " + customersMoney(total - amount)
    );
    
    if (!confirmed) return;
    
    order.amountPaid = amount;
    order.balance = total - amount;
    
    order.paymentStatus = amount <= 0 ?
        "Unpaid" :
        amount >= total ?
        "Paid" :
        "Partial";
    
    DB.set(sourceKey, sourceKey === "sales" ?
        retailSales :
        wholesaleSales
    );
    
    alert("Payment updated successfully!");
    
    customersDisplayStats();
    customersDisplayList();
    customersViewDetails(encodeURIComponent(order.customerName));
}
