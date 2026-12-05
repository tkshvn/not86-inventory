
/* =========================
   NOT 86 INVENTORY
   LOCAL DATABASE SYSTEM
========================= */

const DB = {
    key: "not86_inventory_database_v1",

    // DEFAULT DATABASE
    defaultData: {
    inventory: [],
    sales: [],
    customers: [],
    expenses: [],
    stockHistory: [],
    
    // WHOLESALE DATA
    wholesaleInventory: [],
    wholesaleSales: [],
    wholesaleStockHistory: [],
    
    settings: {
        shopName: "NOT 86 Inventory",
        currency: "PHP"
    }
},

    // LOAD DATABASE
    load() {
        try {
            const saved = localStorage.getItem(this.key);

            if (!saved) {
                this.save(this.defaultData);
                return structuredClone(this.defaultData);
            }

            const data = JSON.parse(saved);

            return {
                ...structuredClone(this.defaultData),
                ...data
            };

        } catch (error) {
            console.error("Database loading error:", error);
            return structuredClone(this.defaultData);
        }
    },

    // SAVE DATABASE
    save(data) {
        try {
            localStorage.setItem(this.key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Database saving error:", error);
            alert("Unable to save data. Check your browser storage.");
            return false;
        }
    },

    // GET ALL DATA
    getAll() {
        return this.load();
    },

    // GET SPECIFIC DATA
    get(section) {
        const data = this.load();
        return data[section] ?? null;
    },

    // UPDATE SPECIFIC DATA
    set(section, value) {
        const data = this.load();

        if (!(section in data)) {
            console.error("Unknown database section:", section);
            return false;
        }

        data[section] = value;
        return this.save(data);
    },

    // GENERATE UNIQUE ID
    createId() {
        return Date.now().toString(36) +
            Math.random().toString(36).substring(2, 9);
    },

    // RESET DATABASE
    reset() {
        const confirmed = confirm(
            "Are you sure? This will permanently delete all NOT 86 data."
        );

        if (confirmed) {
            localStorage.removeItem(this.key);
            location.reload();
        }
    }
};

// MONEY FORMAT
function formatMoney(amount) {
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP"
    }).format(Number(amount) || 0);
}

// DATE FORMAT
function getTodayDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// INITIALIZE DATABASE
const initialDatabase = DB.load();

console.log("NOT 86 Database initialized successfully.");
