
/* =========================
   NOT 86 INVENTORY
   BRAND + MULTIPLE FLAVORS
   BATCH-BASED STOCK SYSTEM
========================= */

// GET INVENTORY
function getInventory() {
    return DB.get("inventory") || [];
}

// SAVE INVENTORY
function saveInventory(items) {
    return DB.set("inventory", items);
}

// TOTAL QUANTITY OF ALL FLAVORS IN A BRAND
function getItemQuantity(brand) {
    return (brand.flavors || []).reduce((total, flavor) => {
        return total + (flavor.batches || []).reduce(
            (sum, batch) => sum + Number(batch.quantity || 0), 0
        );
    }, 0);
}

// TOTAL STOCK VALUE OF A BRAND
function getItemStockValue(brand) {
    return (brand.flavors || []).reduce((total, flavor) => {
        return total + (flavor.batches || []).reduce(
            (sum, batch) =>
                sum + Number(batch.quantity || 0) *
                Number(batch.unitCost || 0),
            0
        );
    }, 0);
}

// FLAVOR QUANTITY
function getFlavorQuantity(flavor) {
    return (flavor.batches || []).reduce(
        (total, batch) => total + Number(batch.quantity || 0),
        0
    );
}

// GET LATEST BATCH
function getLatestBatch(brand) {
    let batches = [];

    (brand.flavors || []).forEach(flavor => {
        (flavor.batches || []).forEach(batch => {
            batches.push(batch);
        });
    });

    batches.sort((a, b) =>
        String(a.date || "").localeCompare(String(b.date || ""))
    );

    return batches.length ? batches[batches.length - 1] : null;
}

// CURRENT INVENTORY TAB
let inventoryCurrentTab = "retail";

// INVENTORY PAGE
function renderInventoryPage() {
    const main = document.getElementById("mainContent");
    if (!main) return;

    main.innerHTML = `
        <div class="welcome">
            <div>
                <h2>Inventory Management</h2>
                <p>Manage retail and wholesale stock separately.</p>
            </div>
        </div>

        <div class="inventory-tabs" style="display:flex;gap:10px;margin:18px 0;flex-wrap:wrap">
            <button type="button" class="inventory-tab-btn" id="retailInventoryTab">Retail Inventory</button>
            <button type="button" class="inventory-tab-btn" id="wholesaleInventoryTab">Wholesale Inventory</button>
        </div>

        <div id="inventoryViewContent"></div>
        <div id="inventoryModal"></div>
    `;

    document.getElementById("retailInventoryTab").addEventListener("click", () => {
        inventoryCurrentTab = "retail";
        renderInventoryView();
    });

    document.getElementById("wholesaleInventoryTab").addEventListener("click", () => {
        inventoryCurrentTab = "wholesale";
        renderInventoryView();
    });

    renderInventoryView();
}

// RENDER SELECTED INVENTORY TAB
function renderInventoryView() {
    const retailTab = document.getElementById("retailInventoryTab");
    const wholesaleTab = document.getElementById("wholesaleInventoryTab");
    const content = document.getElementById("inventoryViewContent");
    if (!content || !retailTab || !wholesaleTab) return;

    const activeStyle = "background:#d6ad62;color:#111;border:0;padding:10px 16px;border-radius:7px;font-weight:700";
    const inactiveStyle = "background:#202020;color:#ddd;border:1px solid #444;padding:10px 16px;border-radius:7px";

    retailTab.style.cssText = inventoryCurrentTab === "retail" ? activeStyle : inactiveStyle;
    wholesaleTab.style.cssText = inventoryCurrentTab === "wholesale" ? activeStyle : inactiveStyle;

    if (inventoryCurrentTab === "wholesale") {
        renderWholesaleInventoryView();
    } else {
        renderRetailInventoryView();
    }
}

// EXISTING RETAIL INVENTORY VIEW
function renderRetailInventoryView() {
    const content = document.getElementById("inventoryViewContent");
    if (!content) return;

    content.innerHTML = `
        <div class="welcome">
            <div>
                <h2>Retail Inventory</h2>
                <p>Manage brands, flavors and retail stock.</p>
            </div>
            <button class="inventory-add-btn" id="addProductBtn">+ Add Brand</button>
        </div>

        <div class="inventory-summary">
            <div class="stat-card"><p>Total Brands</p><h2 id="inventoryProducts">0</h2></div>
            <div class="stat-card"><p>Total Stock</p><h2 id="inventoryStock">0</h2></div>
            <div class="stat-card"><p>Inventory Capital</p><h2 id="inventoryCapital">₱0.00</h2></div>
        </div>

        <div class="panel inventory-panel">
            <h3>Brand List</h3>
            <div class="inventory-table-wrapper">
                <table class="inventory-table">
                    <thead><tr>
                        <th>Brand / Flavors</th><th>Total Stock</th><th>Purchase Cost*</th>
                        <th>Retail Price</th><th>Latest Supplier</th><th>Actions</th>
                    </tr></thead>
                    <tbody id="inventoryList"></tbody>
                </table>
            </div>
            <p class="empty-message" id="inventoryEmpty">No brands added yet.</p>
            <small style="color:#999">*Purchase Cost shows the latest restock's cost per piece, including allocated supplier shipping.</small>
        </div>
    `;

    document.getElementById("addProductBtn").addEventListener("click", showAddProductModal);
    displayInventory();
}

// DISPLAY INVENTORY
function displayInventory() {
    const items = getInventory();
    const list = document.getElementById("inventoryList");
    const empty = document.getElementById("inventoryEmpty");

    if (!list) return;

    let totalStock = 0;
    let totalCapital = 0;

    list.innerHTML = "";

    items.forEach((brand, index) => {
        const quantity = getItemQuantity(brand);
        const capital = getItemStockValue(brand);
        const latest = getLatestBatch(brand);

        totalStock += quantity;
        totalCapital += capital;

        const flavorHTML = (brand.flavors || []).map(flavor => {
            const stock = getFlavorQuantity(flavor);

            return `
                <div style="font-size:12px;color:#aaa;margin-top:4px">
                    ${escapeHTML(flavor.name)}:
                    <strong>${stock}</strong>
                </div>
            `;
        }).join("");

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <strong>${escapeHTML(brand.brand)}</strong>
                ${flavorHTML}
            </td>

            <td>${quantity}</td>

            <td>${formatMoney(latest?.unitCost || 0)}</td>

            <td>${formatMoney(brand.retailPrice)}</td>

            <td>${escapeHTML(latest?.supplier || "-")}</td>

            <td>
                <button class="inventory-action"
                    data-action="stock" data-index="${index}">
                    + Restock
                </button>

                <button class="inventory-action"
                    data-action="edit" data-index="${index}">
                    Edit
                </button>

                <button class="inventory-action delete-action"
                    data-action="delete" data-index="${index}">
                    Delete
                </button>
            </td>
        `;

        list.appendChild(row);
    });

    document.getElementById("inventoryProducts").textContent =
        items.length;

    document.getElementById("inventoryStock").textContent =
        totalStock;

    document.getElementById("inventoryCapital").textContent =
        formatMoney(totalCapital);

    empty.style.display = items.length ? "none" : "block";

    list.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.index);
            const action = button.dataset.action;

            if (action === "stock") showAddStockModal(index);
            if (action === "edit") showEditProductModal(index);
            if (action === "delete") deleteProduct(index);
        });
    });
}

// HTML TEXT PROTECTION
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ADD A FLAVOR INPUT ROW
function addFlavorRow(containerId, flavorName = "", quantity = "") {
    const container = document.getElementById(containerId);
    if (!container) return;

    const row = document.createElement("div");
    row.className = "inventory-flavor-row";

    row.style.cssText =
        "display:grid;grid-template-columns:1fr 90px 38px;gap:8px;margin:8px 0;";

    row.innerHTML = `
        <input type="text" class="flavor-name"
            placeholder="Flavor name"
            value="${escapeHTML(flavorName)}">

        <input type="number" class="flavor-quantity"
            placeholder="Qty" min="1" step="1"
            value="${quantity}">

        <button type="button" class="remove-flavor"
            style="background:#8b2929;color:white;border:0;border-radius:6px">
            X
        </button>
    `;

    container.appendChild(row);

    row.querySelector(".remove-flavor").addEventListener("click", () => {
        row.remove();
        updateFlavorTotal();
    });

    row.querySelectorAll("input").forEach(input => {
        input.addEventListener("input", updateFlavorTotal);
    });

    updateFlavorTotal();
}

// UPDATE TOTAL FLAVOR QUANTITY
function updateFlavorTotal() {
    let total = 0;

    document.querySelectorAll(
        "#flavorRows .flavor-quantity, #stockFlavorRows .flavor-quantity"
    ).forEach(input => {
        total += Math.max(0, Number(input.value) || 0);
    });

    const addTotal = document.getElementById("flavorTotal");
    const stockTotal = document.getElementById("stockFlavorTotal");

    if (addTotal) addTotal.textContent = total;
    if (stockTotal) stockTotal.textContent = total;
}

// GET FLAVOR ROW DATA
function getFlavorRows(containerId) {
    const rows = document.querySelectorAll(
        `#${containerId} .inventory-flavor-row`
    );

    return Array.from(rows).map(row => ({
        name: row.querySelector(".flavor-name").value.trim(),
        quantity: Number(row.querySelector(".flavor-quantity").value)
    }));
}

// CHECK FLAVOR INPUTS
function validateFlavorRows(rows) {
    if (!rows.length) {
        alert("Please add at least one flavor.");
        return false;
    }

    const names = new Set();

    for (const flavor of rows) {
        const key = flavor.name.toLowerCase();

        if (!flavor.name || !Number.isInteger(flavor.quantity) ||
            flavor.quantity < 1) {
            alert("Please enter a valid flavor name and quantity.");
            return false;
        }

        if (names.has(key)) {
            alert("Duplicate flavor name: " + flavor.name);
            return false;
        }

        names.add(key);
    }

    return true;
}

// ADD BRAND MODAL
function showAddProductModal() {
    const modal = document.getElementById("inventoryModal");

    modal.innerHTML = `
        <div class="inventory-modal-overlay">
            <div class="inventory-modal">
                <h2>Add Brand</h2>
                <p>Add one brand with multiple flavors.</p>

                <form id="addProductForm">

                    <label>Brand Name</label>
                    <input name="brand" required
                        placeholder="Example: Black Clear Pro">

                    <label>Purchase Cost per Piece (₱)</label>
                    <input name="purchaseCost" type="number"
                        min="0" step="0.01" required>

                    <label>Retail Selling Price (₱)</label>
                    <input name="retailPrice" type="number"
                        min="0" step="0.01" required>

                    <label>Flavors and Quantities</label>

                    <div id="flavorRows"></div>

                    <button type="button" class="inventory-add-btn"
                        id="addFlavorBtn">
                        + Add Flavor
                    </button>

                    <p>Total pieces received:
                        <strong id="flavorTotal">0</strong>
                    </p>

                    <label>Supplier Shipping Fee (₱)</label>
                    <input name="shipping" type="number"
                        min="0" step="0.01" value="0" required>

                    <label>Supplier Name</label>
                    <input name="supplier" placeholder="Supplier name">

                    <label>Date Purchased</label>
                    <input name="date" type="date"
                        value="${getTodayDate()}" required>

                    <div class="modal-actions">
                        <button type="button"
                            class="modal-cancel" id="cancelProduct">
                            Cancel
                        </button>

                        <button type="submit" class="modal-save">
                            Save Brand
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;

    addFlavorRow("flavorRows");

    document.getElementById("addFlavorBtn")
        .addEventListener("click", () => addFlavorRow("flavorRows"));

    document.getElementById("cancelProduct")
        .addEventListener("click", closeInventoryModal);

    document.getElementById("addProductForm")
        .addEventListener("submit", saveNewProduct);
}

// SAVE NEW BRAND
async function saveNewProduct(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const brandName = String(data.get("brand") || "").trim();
    const purchaseCost = Number(data.get("purchaseCost"));
    const retailPrice = Number(data.get("retailPrice"));
    const shipping = Number(data.get("shipping"));
    const supplier = String(data.get("supplier") || "").trim();
    const date = data.get("date");

    const flavors = getFlavorRows("flavorRows");

    if (!brandName || !date ||
        !Number.isFinite(purchaseCost) || purchaseCost < 0 ||
        !Number.isFinite(retailPrice) || retailPrice < 0 ||
        !Number.isFinite(shipping) || shipping < 0 ||
        !validateFlavorRows(flavors)) {
        return;
    }

    const items = getInventory();

    const existing = items.some(item =>
        item.brand.toLowerCase() === brandName.toLowerCase()
    );

    if (existing) {
        alert("This brand already exists. Use Restock instead.");
        return;
    }

    const totalQuantity = flavors.reduce(
        (sum, flavor) => sum + flavor.quantity, 0
    );

    const shippingPerPiece = shipping / totalQuantity;
    const unitCost = purchaseCost + shippingPerPiece;
    const batchId = DB.createId();

    const newBrand = {
        id: DB.createId(),
        brand: brandName,
        retailPrice: retailPrice,
        flavors: flavors.map(flavor => ({
            id: DB.createId(),
            name: flavor.name,
            batches: [{
                id: batchId,
                quantity: flavor.quantity,
                purchaseCost: purchaseCost,
                shippingAllocated: shippingPerPiece * flavor.quantity,
                unitCost: unitCost,
                supplier: supplier,
                date: date
            }]
        }))
    };

    const history = DB.get("stockHistory") || [];

    flavors.forEach(flavor => {
        history.push({
            id: DB.createId(),
            brand: brandName,
            flavor: flavor.name,
            quantityAdded: flavor.quantity,
            date: date,
            type: "New Brand",
            unitCost: unitCost,
            batchId: batchId
        });
    });

    items.push(newBrand);

    if (!saveInventory(items) || !DB.set("stockHistory", history)) {
        alert("Unable to save brand. Please check storage.");
        return;
    }

    closeInventoryModal();
    displayInventory();

    alert("Brand added successfully!");
}

// ADD STOCK / RESTOCK MODAL
function showAddStockModal(index) {
    const brand = getInventory()[index];
    if (!brand) return;

    const modal = document.getElementById("inventoryModal");

    modal.innerHTML = `
        <div class="inventory-modal-overlay">
            <div class="inventory-modal">
                <h2>Restock Brand</h2>
                <p>${escapeHTML(brand.brand)}</p>

                <form id="addStockForm">

                    <label>New Purchase Cost per Piece (₱)</label>
                    <input name="purchaseCost" type="number"
                        min="0" step="0.01" required>

                    <label>Flavors and Quantities</label>

                    <div id="stockFlavorRows"></div>

                    <button type="button" class="inventory-add-btn"
                        id="addStockFlavorBtn">
                        + Add Flavor
                    </button>

                    <p>Total new pieces:
                        <strong id="stockFlavorTotal">0</strong>
                    </p>

                    <label>Supplier Shipping Fee (₱)</label>
                    <input name="shipping" type="number"
                        min="0" step="0.01" value="0" required>

                    <label>Supplier Name</label>
                    <input name="supplier">

                    <label>Date Purchased</label>
                    <input name="date" type="date"
                        value="${getTodayDate()}" required>

                    <div class="modal-actions">
                        <button type="button"
                            class="modal-cancel" id="cancelStock">
                            Cancel
                        </button>

                        <button type="submit" class="modal-save">
                            Save Restock
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;

    addFlavorRow("stockFlavorRows");

    document.getElementById("addStockFlavorBtn")
        .addEventListener("click", () => addFlavorRow("stockFlavorRows"));

    document.getElementById("cancelStock")
        .addEventListener("click", closeInventoryModal);

    document.getElementById("addStockForm")
        .addEventListener("submit", event => {
            event.preventDefault();
            saveRestock(index, event.currentTarget);
        });
}

// SAVE RESTOCK
function saveRestock(index, form) {
    const items = getInventory();
    const brand = items[index];

    if (!brand) return;

    const data = new FormData(form);

    const purchaseCost = Number(data.get("purchaseCost"));
    const shipping = Number(data.get("shipping"));
    const supplier = String(data.get("supplier") || "").trim();
    const date = data.get("date");

    const flavors = getFlavorRows("stockFlavorRows");

    if (!Number.isFinite(purchaseCost) || purchaseCost < 0 ||
        !Number.isFinite(shipping) || shipping < 0 ||
        !date || !validateFlavorRows(flavors)) {
        return;
    }

    const totalQuantity = flavors.reduce(
        (sum, flavor) => sum + flavor.quantity, 0
    );

    const shippingPerPiece = shipping / totalQuantity;
    const unitCost = purchaseCost + shippingPerPiece;
    const batchId = DB.createId();

    flavors.forEach(newFlavor => {
        let existingFlavor = brand.flavors.find(flavor =>
            flavor.name.toLowerCase() === newFlavor.name.toLowerCase()
        );

        if (!existingFlavor) {
            existingFlavor = {
                id: DB.createId(),
                name: newFlavor.name,
                batches: []
            };

            brand.flavors.push(existingFlavor);
        }

        existingFlavor.batches.push({
            id: batchId,
            quantity: newFlavor.quantity,
            purchaseCost: purchaseCost,
            shippingAllocated: shippingPerPiece * newFlavor.quantity,
            unitCost: unitCost,
            supplier: supplier,
            date: date
        });
    });

    brand.purchaseCost = purchaseCost;

    const history = DB.get("stockHistory") || [];

    flavors.forEach(flavor => {
        history.push({
            id: DB.createId(),
            brand: brand.brand,
            flavor: flavor.name,
            quantityAdded: flavor.quantity,
            date: date,
            type: "Restock",
            unitCost: unitCost,
            batchId: batchId
        });
    });

    if (!saveInventory(items) || !DB.set("stockHistory", history)) {
        alert("Unable to save restock.");
        return;
    }

    closeInventoryModal();
    displayInventory();

    alert("Restock saved successfully!");
}

// EDIT BRAND
function showEditProductModal(index) {
    const brand = getInventory()[index];
    if (!brand) return;

    const modal = document.getElementById("inventoryModal");

    modal.innerHTML = `
        <div class="inventory-modal-overlay">
            <div class="inventory-modal">
                <h2>Edit Brand</h2>
                <p>${escapeHTML(brand.brand)}</p>

                <form id="editProductForm">

                    <label>Brand Name</label>
                    <input name="brand"
                        value="${escapeHTML(brand.brand)}" required>

                    <label>Retail Selling Price (₱)</label>
                    <input name="retailPrice" type="number"
                        min="0" step="0.01"
                        value="${Number(brand.retailPrice)}" required>

                    <div class="modal-actions">
                        <button type="button"
                            class="modal-cancel" id="cancelEdit">
                            Cancel
                        </button>

                        <button type="submit" class="modal-save">
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.getElementById("cancelEdit")
        .addEventListener("click",
        closeInventoryModal);

    document.getElementById("editProductForm")
        .addEventListener("submit", event => {
            event.preventDefault();

            const data = new FormData(event.currentTarget);
            const newName = String(data.get("brand") || "").trim();
            const price = Number(data.get("retailPrice"));

            if (!newName || !Number.isFinite(price) || price < 0) {
            
            alert("Enter valid brand information.");
                return;
            }

            const items = getInventory();

            const duplicate = items.some((item, i) =>
                i !== index &&
                item.brand.toLowerCase() === newName.toLowerCase()
            );

            if (duplicate) {
                alert("Another brand already uses this name.");
                return;
            }
            items[index].brand = newName;
            items[index].retailPrice = price;

            if (!saveInventory(items)) {
                alert("Unable to update brand.");
                return;
            }

            closeInventoryModal();
            displayInventory();

            alert("Brand updated successfully!");
        });
}
//delete 
function deleteProduct(index) {
    const items = getInventory();
    const brand = items[index];

    if (!brand) return;

    const confirmed = confirm(
        `Are you sure you want to delete ${brand.brand}?\n\n` +
        "All its remaining inventory stock will be removed. " +
        "Historical sales records will not be deleted."
    );
if (!confirmed) return;

    items.splice(index, 1);

    if (!saveInventory(items)) {
        alert("Unable to delete brand.");
        return;
    }

    displayInventory();

    alert("Brand deleted from inventory.");
}

// READ IMAGE FILE (kept for future use)
function readImageFile(file) {
    return new Promise((resolve, reject) => {
    const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;

        reader.readAsDataURL(file);
    });
}

// CLOSE MODAL
function closeInventoryModal() {
    const modal = document.getElementById("inventoryModal");

    if (modal) modal.innerHTML = "";
}


/* =====================================================
   WHOLESALE INVENTORY
   SEPARATE PRODUCTS + BATCH-BASED COSTING
   Does not modify Retail Inventory data or functions.
===================================================== */

function wholesaleGetInventory() {
    return DB.get("wholesaleInventory") || [];
}

function wholesaleSaveInventory(items) {
    return DB.set("wholesaleInventory", items);
}

function wholesaleGetQuantity(product) {
    return (product.batches || []).reduce(
        (total, batch) => total + Number(batch.quantity || 0), 0
    );
}

function wholesaleGetCapital(product) {
    return (product.batches || []).reduce(
        (total, batch) => total + Number(batch.quantity || 0) * Number(batch.unitCost || 0), 0
    );
}

function wholesaleGetLatestBatch(product) {
    const batches = [...(product.batches || [])];
    batches.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    return batches.length ? batches[batches.length - 1] : null;
}

function renderWholesaleInventoryView() {
    const content = document.getElementById("inventoryViewContent");
    if (!content) return;

    content.innerHTML = `
        <div class="welcome">
            <div><h2>Wholesale Inventory</h2><p>Separate stock for wholesale orders. No flavor selection required.</p></div>
            <button class="inventory-add-btn" id="addWholesaleProductBtn">+ Add Wholesale Product</button>
        </div>

        <div class="inventory-summary">
            <div class="stat-card"><p>Total Products</p><h2 id="wholesaleProductsCount">0</h2></div>
            <div class="stat-card"><p>Total Stock</p><h2 id="wholesaleStockCount">0</h2></div>
            <div class="stat-card"><p>Wholesale Capital</p><h2 id="wholesaleCapital">₱0.00</h2></div>
        </div>

        <div class="panel inventory-panel">
            <h3>Wholesale Product List</h3>
            <div class="inventory-table-wrapper">
                <table class="inventory-table">
                    <thead><tr><th>Product</th><th>Stock</th><th>Latest Unit Cost</th><th>Wholesale Price</th><th>Latest Supplier</th><th>Actions</th></tr></thead>
                    <tbody id="wholesaleInventoryList"></tbody>
                </table>
            </div>
            <p class="empty-message" id="wholesaleInventoryEmpty">No wholesale products added yet.</p>
            <small style="color:#999">Unit cost includes allocated shipping and other expenses for each purchase batch.</small>
        </div>
    `;

    document.getElementById("addWholesaleProductBtn").addEventListener("click", wholesaleShowAddModal);
    wholesaleDisplayInventory();
}

function wholesaleDisplayInventory() {
    const items = wholesaleGetInventory();
    const list = document.getElementById("wholesaleInventoryList");
    const empty = document.getElementById("wholesaleInventoryEmpty");
    if (!list || !empty) return;

    let totalStock = 0;
    let totalCapital = 0;
    list.innerHTML = "";

    items.forEach((product, index) => {
        const quantity = wholesaleGetQuantity(product);
        const capital = wholesaleGetCapital(product);
        const latest = wholesaleGetLatestBatch(product);
        totalStock += quantity;
        totalCapital += capital;

        const row = document.createElement("tr");
        row.innerHTML = `
            <td><strong>${escapeHTML(product.name)}</strong></td>
            <td>${quantity}</td>
            <td>${formatMoney(latest?.unitCost || 0)}</td>
            <td>${formatMoney(product.wholesalePrice || 0)}</td>
            <td>${escapeHTML(latest?.supplier || "-")}</td>
            <td>
                <button class="inventory-action" data-wholesale-action="restock" data-index="${index}">+ Restock</button>
                <button class="inventory-action" data-wholesale-action="edit" data-index="${index}">Edit</button>
                <button class="inventory-action delete-action" data-wholesale-action="delete" data-index="${index}">Delete</button>
            </td>
        `;
        list.appendChild(row);
    });

    document.getElementById("wholesaleProductsCount").textContent = items.length;
    document.getElementById("wholesaleStockCount").textContent = totalStock;
    document.getElementById("wholesaleCapital").textContent = formatMoney(totalCapital);
    empty.style.display = items.length ? "none" : "block";

    list.querySelectorAll("[data-wholesale-action]").forEach(button => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.index);
            const action = button.dataset.wholesaleAction;
            if (action === "restock") wholesaleShowRestockModal(index);
            if (action === "edit") wholesaleShowEditModal(index);
            if (action === "delete") wholesaleDeleteProduct(index);
        });
    });
}

function wholesaleBuildBatch(quantity, purchaseCost, shipping, otherExpenses, supplier, date) {
    const totalCost = purchaseCost + shipping + otherExpenses;
    return {
        id: DB.createId(),
        quantity,
        purchaseCost,
        shippingFee: shipping,
        otherExpenses,
        totalBatchCost: totalCost,
        unitCost: totalCost / quantity,
        supplier,
        date
    };
}

function wholesaleShowAddModal() {
    const modal = document.getElementById("inventoryModal");
    if (!modal) return;

    modal.innerHTML = `
        <div class="inventory-modal-overlay"><div class="inventory-modal">
            <h2>Add Wholesale Product</h2>
            <p>Initial stock will be saved as its own purchase batch.</p>
            <form id="wholesaleAddForm">
                <label>Product Name</label><input name="name" required placeholder="Example: V2 30K">
                <label>Purchase Cost for This Batch (₱)</label><input name="purchaseCost" type="number" min="0" step="0.01" required>
                <label>Wholesale Selling Price per Piece (₱)</label><input name="wholesalePrice" type="number" min="0" step="0.01" required>
                <label>Quantity Received</label><input name="quantity" type="number" min="1" step="1" required>
                <label>Supplier Shipping Fee (₱)</label><input name="shipping" type="number" min="0" step="0.01" value="0" required>
                <label>Other Expenses (₱)</label><input name="otherExpenses" type="number" min="0" step="0.01" value="0" required>
                <label>Supplier</label><input name="supplier" placeholder="Supplier name">
                <label>Purchase Date</label><input name="date" type="date" value="${getTodayDate()}" required>
                <div class="modal-actions">
                    <button type="button" class="modal-cancel" id="cancelWholesaleAdd">Cancel</button>
                    <button type="submit" class="modal-save">Save Product</button>
                </div>
            </form>
        </div></div>
    `;

    document.getElementById("cancelWholesaleAdd").addEventListener("click", closeInventoryModal);
    document.getElementById("wholesaleAddForm").addEventListener("submit", wholesaleSaveNewProduct);
}

function wholesaleSaveNewProduct(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const purchaseCost = Number(data.get("purchaseCost"));
    const wholesalePrice = Number(data.get("wholesalePrice"));
    const quantity = Number(data.get("quantity"));
    const shipping = Number(data.get("shipping"));
    const otherExpenses = Number(data.get("otherExpenses"));
    const supplier = String(data.get("supplier") || "").trim();
    const date = data.get("date");

    if (!name || !date || !Number.isFinite(purchaseCost) || purchaseCost < 0 ||
        !Number.isFinite(wholesalePrice) || wholesalePrice < 0 ||
        !Number.isInteger(quantity) || quantity < 1 ||
        !Number.isFinite(shipping) || shipping < 0 ||
        !Number.isFinite(otherExpenses) || otherExpenses < 0) {
        alert("Please enter valid wholesale product details.");
        return;
    }

    const items = wholesaleGetInventory();
    if (items.some(item => String(item.name).toLowerCase() === name.toLowerCase())) {
        alert("This wholesale product already exists. Use Restock instead.");
        return;
    }

    const batch = wholesaleBuildBatch(quantity, purchaseCost, shipping, otherExpenses, supplier, date);
    items.push({ id: DB.createId(), name, wholesalePrice, batches: [batch] });

    if (!wholesaleSaveInventory(items)) {
        alert("Unable to save wholesale product. Please check storage.");
        return;
    }

    closeInventoryModal();
    wholesaleDisplayInventory();
    alert("Wholesale product added successfully!");
}

function wholesaleShowRestockModal(index) {
    const product = wholesaleGetInventory()[index];
    if (!product) return;
    const modal = document.getElementById("inventoryModal");
    if (!modal) return;

    modal.innerHTML = `
        <div class="inventory-modal-overlay"><div class="inventory-modal">
            <h2>Restock Wholesale Product</h2><p>${escapeHTML(product.name)}</p>
            <form id="wholesaleRestockForm">
                <label>Purchase Cost for This Batch (₱)</label><input name="purchaseCost" type="number" min="0" step="0.01" required>
                <label>Quantity Received</label><input name="quantity" type="number" min="1" step="1" required>
                <label>Supplier Shipping Fee (₱)</label><input name="shipping" type="number" min="0" step="0.01" value="0" required>
                <label>Other Expenses (₱)</label><input name="otherExpenses" type="number" min="0" step="0.01" value="0" required>
                <label>Supplier</label><input name="supplier" placeholder="Supplier name">
                <label>Purchase Date</label><input name="date" type="date" value="${getTodayDate()}" required>
                <div class="modal-actions">
                    <button type="button" class="modal-cancel" id="cancelWholesaleRestock">Cancel</button>
                    <button type="submit" class="modal-save">Save Restock</button>
                </div>
            </form>
        </div></div>
    `;

    document.getElementById("cancelWholesaleRestock").addEventListener("click", closeInventoryModal);
    document.getElementById("wholesaleRestockForm").addEventListener("submit", event => {
        event.preventDefault();
        wholesaleSaveRestock(index, event.currentTarget);
    });
}

function wholesaleSaveRestock(index, form) {
    const items = wholesaleGetInventory();
    const product = items[index];
    if (!product) return;
    const data = new FormData(form);
    const purchaseCost = Number(data.get("purchaseCost"));
    const quantity = Number(data.get("quantity"));
    const shipping = Number(data.get("shipping"));
    const otherExpenses = Number(data.get("otherExpenses"));
    const supplier = String(data.get("supplier") || "").trim();
    const date = data.get("date");

    if (!date || !Number.isFinite(purchaseCost) || purchaseCost < 0 ||
        !Number.isInteger(quantity) || quantity < 1 ||
        !Number.isFinite(shipping) || shipping < 0 ||
        !Number.isFinite(otherExpenses) || otherExpenses < 0) {
        alert("Please enter valid restock details.");
        return;
    }

    product.batches = product.batches || [];
    product.batches.push(wholesaleBuildBatch(quantity, purchaseCost, shipping, otherExpenses, supplier, date));
    if (!wholesaleSaveInventory(items)) {
        alert("Unable to save wholesale restock.");
        return;
    }

    closeInventoryModal();
    wholesaleDisplayInventory();
    alert("Wholesale restock saved successfully!");
}

function wholesaleShowEditModal(index) {
    const product = wholesaleGetInventory()[index];
    if (!product) return;
    const modal = document.getElementById("inventoryModal");
    if (!modal) return;

    modal.innerHTML = `
        <div class="inventory-modal-overlay"><div class="inventory-modal">
            <h2>Edit Wholesale Product</h2>
            <form id="wholesaleEditForm">
                <label>Product Name</label><input name="name" value="${escapeHTML(product.name)}" required>
                <label>Wholesale Selling Price per Piece (₱)</label><input name="wholesalePrice" type="number" min="0" step="0.01" value="${Number(product.wholesalePrice || 0)}" required>
                <div class="modal-actions">
                    <button type="button" class="modal-cancel" id="cancelWholesaleEdit">Cancel</button>
                    <button type="submit" class="modal-save">Save Changes</button>
                </div>
            </form>
        </div></div>
    `;

    document.getElementById("cancelWholesaleEdit").addEventListener("click", closeInventoryModal);
    document.getElementById("wholesaleEditForm").addEventListener("submit", event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        const price = Number(data.get("wholesalePrice"));
        if (!name || !Number.isFinite(price) || price < 0) {
            alert("Please enter valid product information.");
            return;
        }
        const all = wholesaleGetInventory();
        const duplicate = all.some((item, i) => i !== index && String(item.name).toLowerCase() === name.toLowerCase());
        if (duplicate) {
            alert("Another wholesale product already uses this name.");
            return;
        }
        all[index].name = name;
        all[index].wholesalePrice = price;
        if (!wholesaleSaveInventory(all)) {
            alert("Unable to update wholesale product.");
            return;
        }
        closeInventoryModal();
        wholesaleDisplayInventory();
        alert("Wholesale product updated successfully!");
    });
}

function wholesaleDeleteProduct(index) {
    const items = wholesaleGetInventory();
    const product = items[index];
    if (!product) return;
    if (!confirm(`Are you sure you want to delete ${product.name}?\n\nIts remaining wholesale stock will be removed. Historical wholesale sales will not be deleted.`)) return;
    items.splice(index, 1);
    if (!wholesaleSaveInventory(items)) {
        alert("Unable to delete wholesale product.");
        return;
    }
    wholesaleDisplayInventory();
    alert("Wholesale product deleted from inventory.");
}