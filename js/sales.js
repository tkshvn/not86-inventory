
let salesCart = [];
let salesMode = "retail";

function salesGetInventory() {
    return DB.get("inventory") || [];
}

function salesGetBrandName(brand) {
    return brand.name || brand.brandName || brand.brand || "Unnamed Brand";
}

function salesGetBrandPrice(brand) {
    return Number(brand.retailPrice ?? brand.retail ?? 0);
}

function salesGetFlavorStock(flavor) {
    return (flavor.batches || []).reduce(
        (total, batch) => total + Number(batch.quantity || 0), 0
    );
}

function salesEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function renderSalesPage() {
    salesCart = [];
    salesMode = "retail";

    const main = document.getElementById("mainContent");
    if (!main) return;

    main.innerHTML = `
        <div class="sales-page">
            <h2>New Sale / Order</h2>
            <p>Create Retail or Wholesale orders.</p>

            <div class="sales-mode-tabs">
                <button type="button" id="salesRetailTab" class="active"
                    onclick="salesSwitchMode('retail')">Retail Order</button>
                <button type="button" id="salesWholesaleTab"
                    onclick="salesSwitchMode('wholesale')">Wholesale Order</button>
            </div>

            <div class="sales-panel">
                <h3>Customer Information</h3>
                <label>Customer Name</label>
                <input id="salesCustomer" type="text"
                    placeholder="Enter customer name">
            </div>

            <div class="sales-panel" id="salesRetailProductPanel">
                <h3>Add Retail Products</h3>

                <label>Brand</label>
                <select id="salesBrand" onchange="salesLoadFlavors()">
                    <option value="">Select Brand</option>
                </select>

                <label>Flavor</label>
                <select id="salesFlavor">
                    <option value="">Select Flavor</option>
                </select>

                <p id="salesAvailable">Available Stock: 0</p>

                <label>Quantity</label>
                <input id="salesQuantity" type="number"
                    min="1" step="1" placeholder="Enter quantity">

                <button type="button" onclick="salesAddToCart()">
                    Add to Order
                </button>
            </div>

            <div class="sales-panel" id="salesWholesaleProductPanel" style="display:none">
                <h3>Add Wholesale Product</h3>

                <label>Wholesale Product</label>
                <select id="wholesaleSalesProduct" onchange="salesWholesaleProductChanged()">
                    <option value="">Select Product</option>
                </select>

                <p id="wholesaleSalesAvailable">Available Stock: 0</p>

                <label>Quantity</label>
                <input id="wholesaleSalesQuantity" type="number"
                    min="1" step="1" placeholder="Enter quantity">

                <label>Price per Piece (₱)</label>
                <input id="wholesaleSalesPrice" type="number"
                    min="0" step="0.01" placeholder="Enter selling price">

                <button type="button" onclick="salesWholesaleAddToCart()">
                    Add to Order
                </button>
            </div>

            <div class="sales-panel">
                <h3>Order Items</h3>
                <div id="salesCartDisplay">
    <p>No items added yet.</p>
</div>

<div class="sales-discount">
    <label>Discount (₱)</label>
    <input
        id="salesDiscount"
        type="number"
        min="0"
        step="0.01"
        value="0"
        placeholder="Enter discount amount"
        oninput="salesDisplayCart()"
    >
</div>

<div class="sales-summary">
    <p>Subtotal: <strong id="salesSubtotal">₱0.00</strong></p>
    <p>Discount: <strong id="salesDiscountDisplay">₱0.00</strong></p>
    <h3 id="salesTotal">Total: ₱0.00</h3>
</div>
            </div>

            <div class="sales-panel">
                <h3>Payment</h3>

                <label>Payment Method</label>
                <select id="salesPaymentMethod">
                    <option value="Cash">Cash</option>
                    <option value="GCash">GCash</option>
                </select>

                <label>Payment Status</label>
                <select id="salesPaymentStatus">
                    <option value="Paid">Paid</option>
                    <option value="Unpaid">Unpaid</option>
                </select>

                <button type="button" onclick="salesSaveOrder()">
                    Save Order
                </button>
            </div>
        </div>
    `;

    salesLoadBrands();
    salesDisplayCart();
}

function salesLoadBrands() {
    const select = document.getElementById("salesBrand");
    if (!select) return;

    const inventory = salesGetInventory();

    select.innerHTML = `<option value="">Select Brand</option>`;

    inventory.forEach((brand, index) => {
        const totalStock = (brand.flavors || []).reduce(
            (sum, flavor) => sum + salesGetFlavorStock(flavor), 0
        );

        if (totalStock > 0) {
            select.innerHTML += `
                <option value="${index}">
                    ${salesEscape(salesGetBrandName(brand))}
                </option>
            `;
        }
    });
}

function salesLoadFlavors() {
    const brandIndex = document.getElementById("salesBrand").value;
    const flavorSelect = document.getElementById("salesFlavor");
    const availableText = document.getElementById("salesAvailable");

    flavorSelect.innerHTML = `<option value="">Select Flavor</option>`;
    availableText.textContent = "Available Stock: 0";

    if (brandIndex === "") return;

    const brand = salesGetInventory()[Number(brandIndex)];

    (brand.flavors || []).forEach((flavor, index) => {
        const stock = salesGetFlavorStock(flavor);

        if (stock > 0) {
            flavorSelect.innerHTML += `
                <option value="${index}">
                    ${salesEscape(flavor.name)} (${stock} pcs)
                </option>
            `;
        }
    });
}

function salesGetCartQuantity(brandId, flavorId) {
    return salesCart
        .filter(item =>
            item.brandId === brandId &&
            item.flavorId === flavorId
        )
        .reduce((sum, item) => sum + item.quantity, 0);
}

function salesUpdateAvailable() {
    const brandIndex = document.getElementById("salesBrand").value;
    const flavorIndex = document.getElementById("salesFlavor").value;
    const availableText = document.getElementById("salesAvailable");

    if (brandIndex === "" || flavorIndex === "") {
        availableText.textContent = "Available Stock: 0";
        return;
    }

    const brand = salesGetInventory()[Number(brandIndex)];
    const flavor = brand.flavors[Number(flavorIndex)];

    const stock = salesGetFlavorStock(flavor);
    const inCart = salesGetCartQuantity(
        brand.id ?? brandIndex,
        flavor.id ?? flavorIndex
    );

    availableText.textContent =
        "Available Stock: " + Math.max(0, stock - inCart) + " pcs";
}

function salesAddToCart() {
    const inventory = salesGetInventory();

    const brandIndex = document.getElementById("salesBrand").value;
    const flavorIndex = document.getElementById("salesFlavor").value;
    const quantity = Number(document.getElementById("salesQuantity").value);

    if (brandIndex === "" || flavorIndex === "") {
        alert("Please select a brand and flavor.");
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Please enter a valid quantity.");
        return;
    }

    const brand = inventory[Number(brandIndex)];
    const flavor = brand.flavors[Number(flavorIndex)];

    const brandId = brand.id ?? brandIndex;
    const flavorId = flavor.id ?? flavorIndex;

    const available = salesGetFlavorStock(flavor);
    const alreadyAdded = salesGetCartQuantity(brandId, flavorId);
    const remaining = available - alreadyAdded;

    if (quantity > remaining) {
        alert("Not enough stock. Available: " + remaining);
        return;
    }

    const price = salesGetBrandPrice(brand);

    if (price <= 0) {
        alert("Please set the retail price for this brand first.");
        return;
    }

    salesCart.push({
        type: "retail",
        brandId,
        flavorId,
        brandName: salesGetBrandName(brand),
        flavorName: flavor.name,
        quantity,
        unitPrice: price,
        lineTotal: price * quantity
    });

    document.getElementById("salesQuantity").value = "";

    salesDisplayCart();
    salesUpdateAvailable();
}

function salesRemoveCartItem(index) {
    salesCart.splice(index, 1);
    salesDisplayCart();
    salesUpdateAvailable();
}


function salesDisplayCart() {
    const display = document.getElementById("salesCartDisplay");
    const totalDisplay = document.getElementById("salesTotal");
    const subtotalDisplay = document.getElementById("salesSubtotal");
    const discountDisplay = document.getElementById("salesDiscountDisplay");

    if (!display || !totalDisplay) return;

    const subtotal = salesCart.reduce(
        (sum, item) => sum + item.lineTotal, 0
    );

    const discountInput = document.getElementById("salesDiscount");
    const discount = Math.max(0, Number(discountInput?.value || 0));
    const total = Math.max(0, subtotal - discount);

    if (salesCart.length === 0) {
        display.innerHTML = "<p>No items added yet.</p>";
    } else {
        display.innerHTML = salesCart.map((item, index) => `
            <div class="sales-cart-item">
                <strong>${salesEscape(item.type === "wholesale" ? item.productName : item.brandName)}</strong>
                <p>${item.type === "wholesale" ? "Wholesale Product" : salesEscape(item.flavorName)}</p>
                <p>${item.quantity} pcs × ${formatMoney(item.unitPrice)}</p>
                <strong>${formatMoney(item.lineTotal)}</strong>
                <button type="button"
                    onclick="salesRemoveCartItem(${index})">
                    Remove
                </button>
            </div>
        `).join("");
    }

    if (subtotalDisplay) {
        subtotalDisplay.textContent = formatMoney(subtotal);
    }

    if (discountDisplay) {
        discountDisplay.textContent = formatMoney(discount);
    }

    totalDisplay.textContent = "Total: " + formatMoney(total);
}


function salesCloneData(data) {
    if (typeof structuredClone === "function") {
        return structuredClone(data);
    }

    return JSON.parse(JSON.stringify(data));
}

function salesDeductFIFO(flavor, quantity) {
    const batches = (flavor.batches || []).slice().sort((a, b) => {
        return String(a.date || "").localeCompare(String(b.date || ""));
    });

    let remaining = quantity;
    let totalCost = 0;
    const costDetails = [];

    for (const batch of batches) {
        if (remaining <= 0) break;

        const available = Number(batch.quantity || 0);
        if (available <= 0) continue;

        const take = Math.min(available, remaining);
        const unitCost = Number(
            batch.unitCost ??
            (Number(batch.purchaseCost || 0) +
             Number(batch.shippingAllocated || 0))
        );

        batch.quantity = available - take;

        totalCost += take * unitCost;

        costDetails.push({
            batchId: batch.id || null,
            quantity: take,
            unitCost,
            totalCost: take * unitCost
        });

        remaining -= take;
    }

    if (remaining > 0) {
        throw new Error("Not enough stock to complete this order.");
    }

    return { totalCost, costDetails };
}

function salesSaveOrder() {
    if (salesMode === "wholesale") {
        salesSaveWholesaleOrder();
        return;
    }

    if (salesCart.length === 0) {
        alert("Please add at least one product.");
        return;
    }

    const customerName = document.getElementById("salesCustomer")
        .value.trim();

    if (!customerName) {
        alert("Please enter the customer name.");
        return;
    }

    const paymentMethod =
        document.getElementById("salesPaymentMethod").value;

    const paymentStatus =
        document.getElementById("salesPaymentStatus").value;

    const subtotal = salesCart.reduce(
    (sum, item) => sum + item.lineTotal, 0
);

const discount = Number(
    document.getElementById("salesDiscount").value || 0
);

if (!Number.isFinite(discount) || discount < 0) {
    alert("Please enter a valid discount.");
    return;
}

if (discount > subtotal) {
    alert("Discount cannot be higher than the subtotal.");
    return;
}

const total = subtotal - discount;

const amountPaid = paymentStatus === "Paid" ? total : 0;
const balance = total - amountPaid;

    try {
        const allData = DB.getAll();
        const updatedData = salesCloneData(allData);
        const inventory = updatedData.inventory || [];

        const savedItems = [];
        let totalCOGS = 0;

        // Validate and deduct from a copy before saving.
        for (const cartItem of salesCart) {
            const brand = inventory.find((item, index) =>
                String(item.id ?? index) === String(cartItem.brandId)
            );

            if (!brand) {
                throw new Error("A selected brand could not be found.");
            }

            const flavor = (brand.flavors || []).find((item, index) =>
                String(item.id ?? index) === String(cartItem.flavorId)
            );

            if (!flavor) {
                throw new Error("A selected flavor could not be found.");
            }

            const deduction = salesDeductFIFO(
                flavor, cartItem.quantity
            );

            totalCOGS += deduction.totalCost;

            savedItems.push({
                brandId: cartItem.brandId,
                brandName: cartItem.brandName,
                flavorId: cartItem.flavorId,
                flavorName: cartItem.flavorName,
                quantity: cartItem.quantity,
                unitPrice: cartItem.unitPrice,
                lineTotal: cartItem.lineTotal,
                totalCost: deduction.totalCost,
                costDetails: deduction.costDetails
            });
        }

        const now = new Date();

        const order = {
            id: DB.createId(),
            orderNumber: "N86-" + now.getTime(),
            date: now.toISOString(),
            customerName,
            items: savedItems,
            subtotal,
discount,
deliveryFee: 0,
total,
totalCOGS,
grossProfit: total - totalCOGS,
            paymentMethod,
            paymentStatus,
            amountPaid,
            balance
        };

        updatedData.inventory = inventory;
        updatedData.sales = updatedData.sales || [];
        updatedData.sales.push(order);

        updatedData.stockHistory = updatedData.stockHistory || [];
        updatedData.stockHistory.push({
            id: DB.createId(),
            type: "sale",
            orderId: order.id,
            date: order.date,
            items: savedItems.map(item => ({
                brandName: item.brandName,
                flavorName: item.flavorName,
                quantity: item.quantity
            }))
        });

        DB.save(updatedData);

        salesCart = [];

        alert(
            "Order saved successfully!\n" +
            "Order Number: " + order.orderNumber +
            "\nTotal: " + formatMoney(total) +
            "\nPayment: " + paymentStatus
        );

        renderSalesPage();

    } catch (error) {
        alert("Unable to save order: " + error.message);
        console.error(error);
    }
}


/* =====================================================
   WHOLESALE SALES
   Separate stock, sales records, and FIFO batch costing
===================================================== */

function salesSwitchMode(mode) {
    salesMode = mode === "wholesale" ? "wholesale" : "retail";

    const retailPanel = document.getElementById("salesRetailProductPanel");
    const wholesalePanel = document.getElementById("salesWholesaleProductPanel");
    const retailTab = document.getElementById("salesRetailTab");
    const wholesaleTab = document.getElementById("salesWholesaleTab");

    if (retailPanel) retailPanel.style.display = salesMode === "retail" ? "" : "none";
    if (wholesalePanel) wholesalePanel.style.display = salesMode === "wholesale" ? "" : "none";

    if (retailTab) retailTab.classList.toggle("active", salesMode === "retail");
    if (wholesaleTab) wholesaleTab.classList.toggle("active", salesMode === "wholesale");

    salesCart = [];
    salesDisplayCart();

    if (salesMode === "wholesale") {
        salesLoadWholesaleProducts();
    } else {
        salesLoadBrands();
        salesUpdateAvailable();
    }
}

function salesGetWholesaleInventory() {
    return DB.get("wholesaleInventory") || [];
}

function salesGetWholesaleStock(product) {
    return (product.batches || []).reduce(
        (total, batch) => total + Number(batch.quantity || 0), 0
    );
}

function salesLoadWholesaleProducts() {
    const select = document.getElementById("wholesaleSalesProduct");
    if (!select) return;

    const products = salesGetWholesaleInventory();
    select.innerHTML = `<option value="">Select Product</option>`;

    products.forEach((product, index) => {
        const stock = salesGetWholesaleStock(product);
        if (stock > 0) {
            select.innerHTML += `
                <option value="${index}">
                    ${salesEscape(product.name)} (${stock} pcs)
                </option>
            `;
        }
    });

    salesWholesaleProductChanged();
}

function salesWholesaleProductChanged() {
    const select = document.getElementById("wholesaleSalesProduct");
    const available = document.getElementById("wholesaleSalesAvailable");
    const priceInput = document.getElementById("wholesaleSalesPrice");
    if (!select || !available || !priceInput) return;

    if (select.value === "") {
        available.textContent = "Available Stock: 0";
        priceInput.value = "";
        return;
    }

    const product = salesGetWholesaleInventory()[Number(select.value)];
    if (!product) {
        available.textContent = "Available Stock: 0";
        priceInput.value = "";
        return;
    }

    const stock = salesGetWholesaleStock(product);
    const productId = String(product.id ?? select.value);
    const inCart = salesCart
        .filter(item => item.type === "wholesale" && String(item.productId) === productId)
        .reduce((sum, item) => sum + item.quantity, 0);

    available.textContent = "Available Stock: " + Math.max(0, stock - inCart) + " pcs";
    priceInput.value = Number(product.wholesalePrice || 0);
}

function salesWholesaleAddToCart() {
    const select = document.getElementById("wholesaleSalesProduct");
    const quantityInput = document.getElementById("wholesaleSalesQuantity");
    const priceInput = document.getElementById("wholesaleSalesPrice");

    if (!select || select.value === "") {
        alert("Please select a wholesale product.");
        return;
    }

    const quantity = Number(quantityInput.value);
    const unitPrice = Number(priceInput.value);

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Please enter a valid quantity.");
        return;
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        alert("Please enter a valid wholesale selling price.");
        return;
    }

    const products = salesGetWholesaleInventory();
    const product = products[Number(select.value)];
    if (!product) {
        alert("The selected wholesale product could not be found.");
        return;
    }

    const productId = product.id ?? select.value;
    const available = salesGetWholesaleStock(product);
    const alreadyAdded = salesCart
        .filter(item => item.type === "wholesale" && String(item.productId) === String(productId))
        .reduce((sum, item) => sum + item.quantity, 0);
    const remaining = available - alreadyAdded;

    if (quantity > remaining) {
        alert("Not enough wholesale stock. Available: " + remaining);
        return;
    }

    salesCart.push({
        type: "wholesale",
        productId,
        productName: product.name,
        quantity,
        unitPrice,
        lineTotal: quantity * unitPrice
    });

    quantityInput.value = "";
    salesDisplayCart();
    salesWholesaleProductChanged();
}

function salesDeductWholesaleFIFO(product, quantity) {
    const batches = (product.batches || []).slice().sort((a, b) =>
        String(a.date || "").localeCompare(String(b.date || ""))
    );

    let remaining = quantity;
    let totalCost = 0;
    const costDetails = [];

    for (const batch of batches) {
        if (remaining <= 0) break;

        const available = Number(batch.quantity || 0);
        if (available <= 0) continue;

        const take = Math.min(available, remaining);
        const unitCost = Number(batch.unitCost || 0);

        batch.quantity = available - take;
        const batchCost = take * unitCost;
        totalCost += batchCost;

        costDetails.push({
            batchId: batch.id || null,
            quantity: take,
            unitCost,
            totalCost: batchCost
        });

        remaining -= take;
    }

    if (remaining > 0) {
        throw new Error("Not enough wholesale stock to complete this order.");
    }

    return { totalCost, costDetails };
}

function salesSaveWholesaleOrder() {
    if (salesCart.length === 0) {
        alert("Please add at least one wholesale product.");
        return;
    }

    const customerName = document.getElementById("salesCustomer").value.trim();
    if (!customerName) {
        alert("Please enter the customer name.");
        return;
    }

    const paymentMethod = document.getElementById("salesPaymentMethod").value;
    const paymentStatus = document.getElementById("salesPaymentStatus").value;

    const subtotal = salesCart.reduce((sum, item) => sum + item.lineTotal, 0);
    const discount = Number(document.getElementById("salesDiscount").value || 0);

    if (!Number.isFinite(discount) || discount < 0) {
        alert("Please enter a valid discount.");
        return;
    }
    if (discount > subtotal) {
        alert("Discount cannot be higher than the subtotal.");
        return;
    }

    const total = subtotal - discount;
    const amountPaid = paymentStatus === "Paid" ? total : 0;
    const balance = total - amountPaid;

    try {
        const updatedData = salesCloneData(DB.getAll());
        const products = updatedData.wholesaleInventory || [];
        const savedItems = [];
        let totalCOGS = 0;

        for (const cartItem of salesCart) {
            const product = products.find((item, index) =>
                String(item.id ?? index) === String(cartItem.productId)
            );

            if (!product) {
                throw new Error("A selected wholesale product could not be found.");
            }

            const deduction = salesDeductWholesaleFIFO(product, cartItem.quantity);
            totalCOGS += deduction.totalCost;

            savedItems.push({
                productId: cartItem.productId,
                productName: cartItem.productName,
                quantity: cartItem.quantity,
                unitPrice: cartItem.unitPrice,
                lineTotal: cartItem.lineTotal,
                totalCost: deduction.totalCost,
                costDetails: deduction.costDetails
            });
        }

        const now = new Date();
        const order = {
            id: DB.createId(),
            orderNumber: "N86-W-" + now.getTime(),
            type: "wholesale",
            date: now.toISOString(),
            customerName,
            items: savedItems,
            subtotal,
            discount,
            deliveryFee: 0,
            total,
            totalCOGS,
            grossProfit: total - totalCOGS,
            paymentMethod,
            paymentStatus,
            amountPaid,
            balance
        };

        updatedData.wholesaleInventory = products;
        updatedData.wholesaleSales = updatedData.wholesaleSales || [];
        updatedData.wholesaleSales.push(order);

        updatedData.wholesaleStockHistory = updatedData.wholesaleStockHistory || [];
        updatedData.wholesaleStockHistory.push({
            id: DB.createId(),
            type: "wholesale-sale",
            orderId: order.id,
            date: order.date,
            items: savedItems.map(item => ({
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity
            }))
        });

        DB.save(updatedData);

        salesCart = [];
        alert(
            "Wholesale order saved successfully!\n" +
            "Order Number: " + order.orderNumber +
            "\nTotal: " + formatMoney(total) +
            "\nPayment: " + paymentStatus
        );
        renderSalesPage();
        salesSwitchMode("wholesale");
    } catch (error) {
        alert("Unable to save wholesale order: " + error.message);
        console.error(error);
    }
}

document.addEventListener("change", function(event) {
    if (event.target.id === "salesFlavor") {
        salesUpdateAvailable();
    }
    if (event.target.id === "wholesaleSalesProduct") {
        salesWholesaleProductChanged();
    }
});

console.log("NOT 86 Sales module loaded successfully.");