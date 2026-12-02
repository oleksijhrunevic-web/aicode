// Стан додатка (State)
const state = {
    balance: 42500,
    monthlyBudget: 20000,
    totalExpenses: 12000,
    isBalanceHidden: false,
    selectedCategory: 'Продукти',
    theme: 'light',
    categoriesData: {
        'Продукти': 650,
        'Кафе': 190,
        'Транспорт': 120,
        'Розваги': 300
    },
    transactions: [
        { id: 1, title: 'Кафе', category: 'Кафе', amount: -190, date: 'Сьогодні, 14:20', type: 'expense' },
        { id: 2, title: 'Продукти', category: 'Продукти', amount: -650, date: 'Сьогодні, 11:00', type: 'expense' },
        { id: 3, title: 'Зарплата', category: 'Дохід', amount: 25000, date: 'Вчора', type: 'income' }
    ]
};

// DOM Елементи
const balanceValue = document.getElementById('balanceValue');
const toggleBalanceBtn = document.getElementById('toggleBalanceBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const txForm = document.getElementById('txForm');
const amountInput = document.getElementById('amountInput');
const typeSelect = document.getElementById('typeSelect');
const categoryList = document.getElementById('categoryList');
const txList = document.getElementById('txList');
const budgetText = document.getElementById('budgetText');
const progressBar = document.getElementById('progressBar');

// Допоміжна функція безпечного відображення тексту (Захист від XSS)
function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, match => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[match]));
}

// 1. Приховування / показ балансу
toggleBalanceBtn.addEventListener('click', () => {
    state.isBalanceHidden = !state.isBalanceHidden;
    balanceValue.textContent = state.isBalanceHidden ? '•••••• ₴' : `${state.balance.toLocaleString()} ₴`;
    toggleBalanceBtn.textContent = state.isBalanceHidden ? '🙈' : '👁️';
});

// 2. Перемикач теми
themeToggleBtn.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    themeToggleBtn.textContent = state.theme === 'light' ? '🌙' : '☀️';
});

// 3. Блокування категорій при виборі "Дохід"
typeSelect.addEventListener('change', () => {
    if (typeSelect.value === 'income') {
        categoryList.classList.add('disabled');
    } else {
        categoryList.classList.remove('disabled');
    }
});

// 4. Вибір категорії
categoryList.addEventListener('click', (e) => {
    const btn = e.target.closest('.category-btn');
    if (!btn || categoryList.classList.contains('disabled')) return;
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedCategory = btn.dataset.cat;
});

// 5. Безпечний парсер математичних виразів (Заміна eval/Function)
function parseAmount(input) {
    if (!input) return null;
    const cleanInput = input.replace(/\s+/g, '');
    if (!/^[0-9+*/.-]+$/.test(cleanInput)) return null;

    try {
        const tokens = cleanInput.match(/(\d+(\.\d+)?|[+\-*/])/g);
        if (!tokens) return null;

        let total = parseFloat(tokens[0]);
        for (let i = 1; i < tokens.length; i += 2) {
            const operator = tokens[i];
            const nextValue = parseFloat(tokens[i + 1]);

            if (isNaN(nextValue)) return null;

            switch (operator) {
                case '+': total += nextValue; break;
                case '-': total -= nextValue; break;
                case '*': total *= nextValue; break;
                case '/':
                    if (nextValue === 0) return null; // Захист від ділення на нуль
                    total /= nextValue;
                    break;
                default: return null;
            }
        }
        return isNaN(total) || total <= 0 ? null : total;
    } catch {
        return null;
    }
}

// 6. Рендер транзакцій
function renderTransactions() {
    txList.innerHTML = '';
    state.transactions.slice(0, 10).forEach(tx => {
        const li = document.createElement('li');
        li.className = 'transaction-item';
        const isExpense = tx.type === 'expense';
        li.innerHTML = `
            <div>
                <strong>${escapeHTML(tx.title)}</strong>
                <div style="font-size: 12px; color: var(--text-muted);">${escapeHTML(tx.date)}</div>
            </div>
            <span class="tx-amount ${tx.type}">
                ${isExpense ? '' : '+'}${tx.amount.toLocaleString()} ₴
            </span>
        `;
        txList.appendChild(li);
    });
}

// 7. Оновлення бюджетного блоку
function updateBudgetUI() {
    budgetText.textContent = `${state.totalExpenses.toLocaleString()} / ${state.monthlyBudget.toLocaleString()} ₴`;
    const percentage = Math.min((state.totalExpenses / state.monthlyBudget) * 100, 100);
    progressBar.style.width = `${percentage}%`;

    if (percentage >= 100) {
        progressBar.style.backgroundColor = 'var(--danger)';
    } else if (percentage >= 75) {
        progressBar.style.backgroundColor = 'var(--warning)';
    } else {
        progressBar.style.backgroundColor = 'var(--success)';
    }
}

// 8. Обробка додавання транзакції
txForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const calculatedAmount = parseAmount(amountInput.value);

    if (!calculatedAmount) {
        alert('Будь ласка, введіть коректний вираз або додатне число!');
        return;
    }

    const isExpense = typeSelect.value === 'expense';

    // Контроль від'ємного балансу
    if (isExpense && calculatedAmount > state.balance) {
        alert(`Недостатньо коштів! Доступний баланс: ${state.balance.toLocaleString()} ₴`);
        return;
    }

    const finalAmount = isExpense ? -calculatedAmount : calculatedAmount;
    const catTitle = isExpense ? state.selectedCategory : 'Дохід';

    state.balance += finalAmount;

    if (isExpense) {
        state.totalExpenses += calculatedAmount;
        state.categoriesData[catTitle] = (state.categoriesData[catTitle] || 0) + calculatedAmount;
    }

    state.transactions.unshift({
        id: Date.now(),
        title: catTitle,
        category: catTitle,
        amount: finalAmount,
        date: 'Щойно',
        type: typeSelect.value
    });

    balanceValue.textContent = state.isBalanceHidden ? '•••••• ₴' : `${state.balance.toLocaleString()} ₴`;
    renderTransactions();
    updateBudgetUI();
    updateChart();

    amountInput.value = '';
});

// 9. Інтеграція Chart.js
let chart;
const defaultColors = ['#198754', '#ffc107', '#0d6efd', '#dc3545', '#6f42c1', '#fd7e14'];

function initChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(state.categoriesData),
            datasets: [{
                data: Object.values(state.categoriesData),
                backgroundColor: defaultColors
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function updateChart() {
    chart.data.labels = Object.keys(state.categoriesData);
    chart.data.datasets[0].data = Object.values(state.categoriesData);
    chart.update();
}

// Запуск
renderTransactions();
updateBudgetUI();
initChart();