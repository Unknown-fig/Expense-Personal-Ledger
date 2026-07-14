// --- Personal Ledger Application Logic ---

// Default Initial State
const DEFAULT_USER = "Utsab Mukharjee";
const DEFAULT_BUDGET = 15000.00;
const DEFAULT_TRANSACTIONS = [
    { id: "1", date: "2026-07-10", description: "Coffee (Blue Tokai)", amount: 220.00, category: "food" },
    { id: "2", date: "2026-07-11", description: "Metro smart card recharge", amount: 200.00, category: "transport" },
    { id: "3", date: "2026-07-12", description: "Keychron keyboard (Amazon)", amount: 4500.00, category: "shopping" },
    { id: "4", date: "2026-07-13", description: "GitHub Copilot subscription", amount: 850.00, category: "bills" },
    { id: "5", date: "2026-07-14", description: "Uber to work", amount: 320.00, category: "transport" }
];

// Keywords for auto-categorization
const CATEGORY_KEYWORDS = {
    food: ["swiggy", "zomato", "restaurant", "food", "cafe", "dinner", "lunch", "breakfast", "starbucks", "pizza", "coffee", "tokai", "grocery"],
    transport: ["metro", "uber", "ola", "taxi", "cab", "fuel", "petrol", "diesel", "auto", "train", "flight", "bus", "travel"],
    shopping: ["amazon", "flipkart", "myntra", "clothing", "store", "mall", "shoes", "wear", "buy", "gift", "purchase", "keyboard", "ssd"],
    bills: ["electricity", "wifi", "recharge", "rent", "subscription", "netflix", "spotify", "water", "gas", "copilot", "github", "vercel", "bill"]
};

// State Store
let state = {
    userName: localStorage.getItem("ledger_userName") || DEFAULT_USER,
    monthlyBudget: parseFloat(localStorage.getItem("ledger_monthlyBudget")) || DEFAULT_BUDGET,
    transactions: JSON.parse(localStorage.getItem("ledger_transactions")) || DEFAULT_TRANSACTIONS
};

// Global chart instances
let categoryChartInstance = null;
let trendChartInstance = null;
let activeChartTab = "category"; // "category" or "trend"

// Currency Formatter (INR)
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2
    }).format(amount);
};

// Save state to Local Storage
const saveState = () => {
    localStorage.setItem("ledger_userName", state.userName);
    localStorage.setItem("ledger_monthlyBudget", state.monthlyBudget.toString());
    localStorage.setItem("ledger_transactions", JSON.stringify(state.transactions));
};

// Auto-categorize based on description text
const autoCategorize = (description) => {
    const desc = description.toLowerCase();
    for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
        for (const keyword of keywords) {
            if (desc.includes(keyword)) {
                return category;
            }
        }
    }
    return "others";
};

// Calculate analytics & totals
const getTotals = () => {
    const totalSpent = state.transactions.reduce((sum, t) => sum + t.amount, 0);
    const remainingAmount = state.monthlyBudget - totalSpent;
    const remainingPercentage = Math.max(0, Math.round((remainingAmount / state.monthlyBudget) * 100));
    const spentPercentage = Math.round((totalSpent / state.monthlyBudget) * 100);
    
    // Group transactions by category
    const categoryTotals = { food: 0, transport: 0, shopping: 0, bills: 0, others: 0 };
    state.transactions.forEach(t => {
        const cat = t.category || "others";
        if (categoryTotals[cat] !== undefined) {
            categoryTotals[cat] += t.amount;
        } else {
            categoryTotals.others += t.amount;
        }
    });

    // Daily average spending calculation
    let dailyAvg = 0;
    if (state.transactions.length > 0) {
        const dates = state.transactions.map(t => t.date);
        const uniqueDates = [...new Set(dates)];
        dailyAvg = totalSpent / Math.max(1, uniqueDates.length);
    }

    return {
        totalSpent,
        remainingAmount,
        remainingPercentage,
        spentPercentage,
        categoryTotals,
        dailyAvg
    };
};

// Update header text based on active tab view (en-IN locale aligned)
const updateHeader = (viewName) => {
    const greetingEl = document.getElementById("header-greeting");
    const dateEl = document.getElementById("header-date");

    if (viewName === "dashboard") {
        greetingEl.textContent = "Overview";
        const today = new Date();
        const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = today.toLocaleDateString('en-IN', dateOptions);
    } else if (viewName === "transactions") {
        greetingEl.textContent = "Transactions";
        dateEl.textContent = "Complete history and logging";
    } else if (viewName === "analytics") {
        greetingEl.textContent = "Analytics";
        dateEl.textContent = "Category breakdown & monthly trend";
    }
};

// Render Dashboard UI
const renderUI = () => {
    const totals = getTotals();

    // 1. Update Profile & Initials
    document.getElementById("display-user-name").textContent = state.userName;
    const initials = state.userName.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
    document.getElementById("user-avatar-initials").textContent = initials || "U";

    // Update dynamic view header
    const activeNav = document.querySelector(".nav-item.active") || document.querySelector(".bottom-nav-item.active");
    const activeView = activeNav ? activeNav.id.replace("nav-", "").replace("mobile-", "") : "dashboard";
    updateHeader(activeView);

    // 2. Update KPI Cards
    document.getElementById("val-monthly-budget").textContent = formatCurrency(state.monthlyBudget);
    document.getElementById("val-remaining-percentage").textContent = `${totals.remainingPercentage}% remaining`;
    document.getElementById("val-budget-progress-bar").style.width = `${Math.min(100, totals.spentPercentage)}%`;

    document.getElementById("val-total-spent").textContent = formatCurrency(totals.totalSpent);
    
    // Budget warning levels
    const spentStatusEl = document.getElementById("val-spent-status");
    const budgetCardEl = document.getElementById("kpi-budget-card");
    const spentFillBarEl = document.getElementById("val-spent-progress-bar");
    
    spentFillBarEl.style.width = `${Math.min(100, totals.spentPercentage)}%`;

    if (totals.totalSpent > state.monthlyBudget) {
        spentStatusEl.textContent = "Over budget";
        spentStatusEl.style.color = "var(--color-danger)";
        budgetCardEl.style.borderColor = "var(--color-danger)";
    } else if (totals.spentPercentage >= 85) {
        spentStatusEl.textContent = "Approaching budget limit";
        spentStatusEl.style.color = "var(--color-warning)";
        budgetCardEl.style.borderColor = "var(--color-warning)";
    } else {
        spentStatusEl.textContent = "Within budget limits";
        spentStatusEl.style.color = "var(--text-muted)";
        budgetCardEl.style.borderColor = "var(--border-color)";
    }

    document.getElementById("val-remaining-amount").textContent = formatCurrency(totals.remainingAmount);
    document.getElementById("val-avg-daily").textContent = `${formatCurrency(totals.dailyAvg)} / day average`;
    document.getElementById("val-remaining-progress-bar").style.width = `${totals.remainingPercentage}%`;

    // 3. Render Transactions List
    renderTransactionsList();

    // 4. Update Charts
    updateCharts(totals.categoryTotals);

    // Lucide Icons Render
    lucide.createIcons();
};

// Render the Transactions List with current search/filter
const renderTransactionsList = () => {
    const listContainer = document.getElementById("transactions-container");
    const emptyState = document.getElementById("transactions-empty-state");
    const searchQuery = document.getElementById("input-search").value.toLowerCase();
    const categoryFilter = document.getElementById("filter-category").value;

    listContainer.innerHTML = "";

    // Filter transactions
    const filtered = state.transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchQuery);
        const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    // Sort by date descending (newest first)
    const sorted = [...filtered].sort((a, b) => {
        const dateCompare = new Date(b.date) - new Date(a.date);
        if (dateCompare !== 0) return dateCompare;
        return parseInt(b.id) - parseInt(a.id);
    });

    if (sorted.length === 0) {
        emptyState.classList.remove("hidden");
        listContainer.classList.add("hidden");
    } else {
        emptyState.classList.add("hidden");
        listContainer.classList.remove("hidden");

        sorted.forEach(t => {
            const item = document.createElement("div");
            item.className = "transaction-item";
            item.setAttribute("data-id", t.id);

            // Icon selection
            let iconName = "help-circle";
            let catClass = "cat-others";
            if (t.category === "food") { iconName = "coffee"; catClass = "cat-food"; }
            else if (t.category === "transport") { iconName = "car"; catClass = "cat-transport"; }
            else if (t.category === "shopping") { iconName = "shopping-bag"; catClass = "cat-shopping"; }
            else if (t.category === "bills") { iconName = "file-text"; catClass = "cat-bills"; }

            // Date format
            const formattedDate = new Date(t.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short'
            });

            // HTML injection safely escaped
            const safeDescription = escapeHTML(t.description);
            const safeCategory = escapeHTML(t.category);

            item.innerHTML = `
                <div class="transaction-icon">
                    <i data-lucide="${iconName}" class="${catClass}"></i>
                </div>
                <div class="transaction-details">
                    <span class="transaction-desc" title="${safeDescription}">${safeDescription}</span>
                    <div class="transaction-date-cat">
                        <span class="transaction-date">${formattedDate}</span>
                        <span class="cat-badge">${safeCategory}</span>
                    </div>
                </div>
                <span class="transaction-amount">-${formatCurrency(t.amount)}</span>
                <button class="btn-action btn-delete-trx" aria-label="Delete transaction">
                    <i data-lucide="trash"></i>
                </button>
            `;

            // Delete event handler
            item.querySelector(".btn-delete-trx").addEventListener("click", () => {
                deleteTransaction(t.id);
            });

            listContainer.appendChild(item);
        });
    }
};

// Safely escape HTML helper
const escapeHTML = (str) => {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
};

// Delete transaction helper
const deleteTransaction = (id) => {
    state.transactions = state.transactions.filter(t => t.id !== id);
    saveState();
    renderUI();
};

// Update/render charts
const updateCharts = (categoryTotals) => {
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    const trendCtx = document.getElementById('trendChart').getContext('2d');

    // 1. Update Category Doughnut Chart (Monochromatic Zinc/Gray Theme)
    const categories = Object.keys(categoryTotals);
    const amounts = Object.values(categoryTotals);
    const hasData = amounts.some(val => val > 0);

    const doughnutData = {
        labels: categories.map(c => c.charAt(0).toUpperCase() + c.slice(1)),
        datasets: [{
            data: hasData ? amounts : [1],
            backgroundColor: hasData ? [
                '#f4f4f5', // zinc 100 (food)
                '#d4d4d8', // zinc 300 (transport)
                '#a1a1aa', // zinc 400 (shopping)
                '#71717a', // zinc 500 (bills)
                '#3f3f46'  // zinc 700 (others)
            ] : ['#18181b'],
            borderWidth: 1,
            borderColor: '#18181b'
        }]
    };

    if (categoryChartInstance) {
        categoryChartInstance.data = doughnutData;
        categoryChartInstance.options.plugins.tooltip.enabled = hasData;
        categoryChartInstance.update();
    } else {
        categoryChartInstance = new Chart(categoryCtx, {
            type: 'doughnut',
            data: doughnutData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '80%', // Sleek, thin ring
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: '#a1a1aa',
                            font: { family: 'Outfit', size: 11, weight: '400' },
                            padding: 12,
                            boxWidth: 8,
                            boxHeight: 8,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        enabled: hasData,
                        callbacks: {
                            label: function(context) {
                                if (!hasData) return " No transactions";
                                return ` ${context.label}: ${formatCurrency(context.raw)}`;
                            }
                        }
                    }
                }
            }
        });
    }

    // 2. Update Trend Chart (spending grouped by date)
    const trendDataGrouped = {};
    
    // Sort transactions by date ascending for line plot
    const sortedTrxs = [...state.transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sortedTrxs.forEach(t => {
        trendDataGrouped[t.date] = (trendDataGrouped[t.date] || 0) + t.amount;
    });

    const dates = Object.keys(trendDataGrouped);
    const dailyTotals = Object.values(trendDataGrouped);

    const trendChartData = {
        labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
        datasets: [{
            label: 'Daily Spending',
            data: dailyTotals,
            borderColor: '#fafafa',
            backgroundColor: 'rgba(250, 250, 250, 0.03)',
            borderWidth: 1.5,
            fill: true,
            tension: 0.15,
            pointBackgroundColor: '#fafafa',
            pointBorderColor: '#09090b',
            pointBorderWidth: 1.5,
            pointRadius: 3,
            pointHoverRadius: 5
        }]
    };

    if (trendChartInstance) {
        trendChartInstance.data = trendChartData;
        trendChartInstance.update();
    } else {
        trendChartInstance = new Chart(trendCtx, {
            type: 'line',
            data: trendChartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { color: '#27272a', drawBorder: false },
                        ticks: { color: '#71717a', font: { family: 'Outfit', size: 10 } }
                    },
                    y: {
                        grid: { color: '#27272a', drawBorder: false },
                        ticks: { 
                            color: '#71717a', 
                            font: { family: 'Outfit', size: 10 },
                            callback: function(value) {
                                return '₹' + value;
                            }
                        }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return ` Spent: ${formatCurrency(context.raw)}`;
                            }
                        }
                    }
                }
            }
        });
    }
};

// Handle Form Submission (Add Transaction)
document.getElementById("form-transaction").addEventListener("submit", (e) => {
    e.preventDefault();

    const descInput = document.getElementById("input-description");
    const amountInput = document.getElementById("input-amount");
    const catSelect = document.getElementById("select-category");
    const dateInput = document.getElementById("input-date");

    const description = descInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const category = catSelect.value;
    const date = dateInput.value;

    if (!description || isNaN(amount) || amount <= 0 || !category || !date) {
        alert("Please provide valid transaction details.");
        return;
    }

    const newTrx = {
        id: Date.now().toString(),
        date,
        description,
        amount,
        category
    };

    state.transactions.push(newTrx);
    saveState();
    renderUI();

    // Clear form inputs
    descInput.value = "";
    amountInput.value = "";
    document.getElementById("category-suggestion-hint").textContent = "";
    // Re-set date input to today
    dateInput.value = new Date().toISOString().substring(0, 10);
});

// Auto-categorization hint triggered on keyup/input
document.getElementById("input-description").addEventListener("input", (e) => {
    const text = e.target.value.trim();
    const hintEl = document.getElementById("category-suggestion-hint");
    const selectEl = document.getElementById("select-category");

    if (text.length > 2) {
        const predicted = autoCategorize(text);
        if (predicted !== "others") {
            selectEl.value = predicted;
            hintEl.textContent = `Auto-categorized: ${predicted}`;
        } else {
            hintEl.textContent = "";
        }
    } else {
        hintEl.textContent = "";
    }
});

// Filters: Search & Category Filter Change
document.getElementById("input-search").addEventListener("input", renderTransactionsList);
document.getElementById("filter-category").addEventListener("change", renderTransactionsList);

// Settings Form: Open, Close & Submit
const settingsModal = document.getElementById("modal-budget");
const btnEditSettings = document.getElementById("btn-edit-budget");
const btnCloseModal = document.getElementById("btn-close-modal");
const btnCancelSettings = document.getElementById("btn-cancel-settings");
const formSettings = document.getElementById("form-settings");

const openSettings = () => {
    document.getElementById("input-username-settings").value = state.userName;
    document.getElementById("input-budget-settings").value = Math.round(state.monthlyBudget);
    settingsModal.classList.remove("hidden");
};

const closeSettings = () => {
    settingsModal.classList.add("hidden");
};

btnEditSettings.addEventListener("click", openSettings);
btnCloseModal.addEventListener("click", closeSettings);
btnCancelSettings.addEventListener("click", closeSettings);

formSettings.addEventListener("submit", (e) => {
    e.preventDefault();
    const newName = document.getElementById("input-username-settings").value.trim();
    const newBudget = parseFloat(document.getElementById("input-budget-settings").value);

    if (!newName || isNaN(newBudget) || newBudget <= 0) {
        alert("Please specify a valid name and budget.");
        return;
    }

    state.userName = newName;
    state.monthlyBudget = newBudget;
    saveState();
    closeSettings();
    renderUI();
});

// Switch analytics tabs
const btnChartCat = document.getElementById("btn-chart-category");
const btnChartTrend = document.getElementById("btn-chart-trend");
const chartCatContainer = document.getElementById("chart-cat-container");
const chartTrendContainer = document.getElementById("chart-trend-container");

btnChartCat.addEventListener("click", () => {
    activeChartTab = "category";
    btnChartCat.classList.add("active");
    btnChartTrend.classList.remove("active");
    chartCatContainer.classList.remove("hidden");
    chartTrendContainer.classList.add("hidden");
    if (categoryChartInstance) categoryChartInstance.resize();
});

btnChartTrend.addEventListener("click", () => {
    activeChartTab = "trend";
    btnChartTrend.classList.add("active");
    btnChartCat.classList.remove("active");
    chartTrendContainer.classList.remove("hidden");
    chartCatContainer.classList.add("hidden");
    if (trendChartInstance) trendChartInstance.resize();
});

// CSV Export logic
document.getElementById("btn-export-csv").addEventListener("click", () => {
    if (state.transactions.length === 0) {
        alert("No transaction data available to export.");
        return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Description,Amount,Category\n";

    state.transactions.forEach(t => {
        const desc = t.description.includes(",") ? `"${t.description.replace(/"/g, '""')}"` : t.description;
        csvContent += `${t.date},${desc},${t.amount},${t.category}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ledger_expenses_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// CSV Import trigger & handlers
const importFileInput = document.getElementById("input-import-csv");
document.getElementById("btn-import-trigger").addEventListener("click", () => {
    importFileInput.click();
});

importFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        const text = evt.target.result;
        parseAndLoadCSV(text);
        importFileInput.value = ""; // Clear file selector
    };
    reader.onerror = function() {
        alert("Failed to read the imported CSV file.");
    };
    reader.readAsText(file);
});

// Parse custom CSV formats
const parseAndLoadCSV = (csvText) => {
    const lines = csvText.split(/\r?\n/);
    if (lines.length < 2) {
        alert("CSV file seems empty or invalid.");
        return;
    }

    const headerParts = lines[0].toLowerCase().split(",");
    
    let dateIdx = -1;
    let descIdx = -1;
    let amountIdx = -1;
    let catIdx = -1;

    headerParts.forEach((header, index) => {
        const name = header.trim();
        if (name.includes("date")) dateIdx = index;
        else if (name.includes("desc") || name.includes("detail")) descIdx = index;
        else if (name.includes("amt") || name.includes("amount") || name.includes("spent")) amountIdx = index;
        else if (name.includes("cat") || name.includes("type")) catIdx = index;
    });

    if (dateIdx === -1) dateIdx = 0;
    if (descIdx === -1) descIdx = 1;
    if (amountIdx === -1) amountIdx = 2;

    const importedTrxs = [];
    let errorCount = 0;
    let successCount = 0;

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        let parts = [];
        let currentPart = "";
        let insideQuotes = false;

        for (let charIdx = 0; charIdx < line.length; charIdx++) {
            const char = line[charIdx];
            if (char === '"') {
                insideQuotes = !insideQuotes;
            } else if (char === ',' && !insideQuotes) {
                parts.push(currentPart);
                currentPart = "";
            } else {
                currentPart += char;
            }
        }
        parts.push(currentPart);

        try {
            const rawDate = parts[dateIdx]?.trim();
            const rawDesc = parts[descIdx]?.trim() || "Imported transaction";
            const rawAmount = parseFloat(parts[amountIdx]?.trim().replace(/[₹$,]/g, ""));
            const rawCat = catIdx !== -1 && parts[catIdx] ? parts[catIdx].trim().toLowerCase() : autoCategorize(rawDesc);

            let formattedDate = new Date().toISOString().substring(0, 10);
            if (rawDate) {
                const parsedDate = new Date(rawDate);
                if (!isNaN(parsedDate.getTime())) {
                    formattedDate = parsedDate.toISOString().substring(0, 10);
                }
            }

            if (isNaN(rawAmount) || rawAmount <= 0) {
                errorCount++;
                continue;
            }

            importedTrxs.push({
                id: (Date.now() + i).toString(),
                date: formattedDate,
                description: rawDesc,
                amount: rawAmount,
                category: ["food", "transport", "shopping", "bills", "others"].includes(rawCat) ? rawCat : "others"
            });
            successCount++;
        } catch (err) {
            errorCount++;
        }
    }

    if (importedTrxs.length > 0) {
        state.transactions = [...state.transactions, ...importedTrxs];
        saveState();
        renderUI();
        alert(`Successfully imported ${successCount} transactions. ${errorCount > 0 ? `Failed to parse ${errorCount} rows.` : ''}`);
    } else {
        alert("Failed to import any transactions.");
    }
};

// Reset Application Data
document.getElementById("btn-clear-data").addEventListener("click", () => {
    if (confirm("Reset all ledger transactions and configuration?")) {
        state.userName = DEFAULT_USER;
        state.monthlyBudget = DEFAULT_BUDGET;
        state.transactions = [];
        saveState();
        renderUI();
    }
});

// Sidebar & Mobile Navigation View Switching Logic
const switchView = (viewName) => {
    const mainContent = document.querySelector(".main-content");
    const navItems = document.querySelectorAll(".nav-item");
    const mobileNavItems = document.querySelectorAll(".bottom-nav-item");
    
    mainContent.classList.remove("view-dashboard", "view-transactions", "view-analytics");
    mainContent.classList.add(`view-${viewName}`);
    
    // Update desktop sidebar active styling
    navItems.forEach(item => {
        item.classList.remove("active");
        if (item.id === `nav-${viewName}`) {
            item.classList.add("active");
        }
    });

    // Update mobile bottom nav active styling
    mobileNavItems.forEach(item => {
        item.classList.remove("active");
        if (item.id === `mobile-nav-${viewName}`) {
            item.classList.add("active");
        }
    });

    // Update header greetings
    updateHeader(viewName);

    // Ensure charts redraw nicely when tabs toggle
    if (viewName === "analytics" || viewName === "dashboard") {
        setTimeout(() => {
            if (categoryChartInstance) categoryChartInstance.resize();
            if (trendChartInstance) trendChartInstance.resize();
        }, 50);
    }
};

// Navigation Click Handlers (Sidebar)
document.getElementById("nav-dashboard").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("dashboard");
});
document.getElementById("nav-transactions").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("transactions");
});
document.getElementById("nav-analytics").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("analytics");
});

// Navigation Click Handlers (Mobile Bottom Nav)
document.getElementById("mobile-nav-dashboard").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("dashboard");
});
document.getElementById("mobile-nav-transactions").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("transactions");
});
document.getElementById("mobile-nav-analytics").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("analytics");
});

// App Startup Initializer
window.addEventListener("DOMContentLoaded", () => {
    const dateInput = document.getElementById("input-date");
    if (dateInput) {
        dateInput.value = new Date().toISOString().substring(0, 10);
    }
    
    document.getElementById("btn-quick-add").addEventListener("click", () => {
        // Switch to dashboard view first so form is visible
        switchView("dashboard");
        setTimeout(() => {
            document.getElementById("input-description").focus();
            document.getElementById("card-add-transaction").scrollIntoView({ behavior: 'smooth' });
        }, 50);
    });

    // Initialize default view
    switchView("dashboard");
    renderUI();
});

