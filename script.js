const SHEET_CSV_URL = ""; 

const DEMO_PRODUCTS = [
    { id: 1, category: "Муссовые", weight: "110 г", title: "Муссовое пирожное «Банан»", price: 290, desc: "Нежный банановый мусс с карамельной начинкой в корпусе из белого шоколада.", img: "img/cake-1.jpeg" },
    { id: 2, category: "Муссовые", weight: "115 г", title: "Муссовое пирожное «Манго»", price: 320, desc: "Тропический мусс из спелого манго с жидким центром маракуйи.", img: "img/cake-2.jpeg" },
    { id: 3, category: "Классика", weight: "100 г", title: "Пирожное «Кофейное зерно»", price: 280, desc: "Кофейно-сливочный мусс с шоколадным бисквитом и глазурью.", img: "img/cake-3.jpeg" },
    { id: 4, category: "Муссовые", weight: "120 г", title: "Муссовое пирожное «Яблоко»", price: 310, desc: "Лёгкий ванильный мусс с начинкой из печёного яблока и корицы.", img: "img/cake-4.jpeg" },
    { id: 5, category: "Классика", weight: "95 г", title: "Десерт «Шоколадный трюфель»", price: 330, desc: "Насыщенный ганаш из тёмного бельгийского шоколада.", img: "img/cake-5.jpeg" },
    { id: 6, category: "Наборы", weight: "450 г", title: "Авторский набор десертов", price: 1150, desc: "Ассорти из 4 фирменных пирожных ручной работы в подарочной коробке.", img: "img/cake-6.jpeg" }
];

let products = [];
let currentCategory = 'all';
let cart = {};

async function loadProducts() {
    if (!SHEET_CSV_URL) {
        products = DEMO_PRODUCTS;
        renderProducts();
        return;
    }

    try {
        const res = await fetch(SHEET_CSV_URL);
        const text = await res.text();
        const rows = text.split('\n').slice(1);
        
        products = rows.map(row => {
            const cols = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim());
            return {
                id: cols[0],
                title: cols[1],
                price: Number(cols[2]),
                desc: cols[3],
                img: cols[4],
                active: cols[5] ? cols[5].toLowerCase() !== 'нет' : true,
                category: cols[6] || "Классика",
                weight: cols[7] || "110 г"
            };
        }).filter(p => p.title && p.active);

        renderProducts();
    } catch (err) {
        products = DEMO_PRODUCTS;
        renderProducts();
    }
}

function filterProducts(category, btn) {
    currentCategory = category;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts();
}

function renderProducts() {
    const grid = document.getElementById('products-grid');
    const filtered = currentCategory === 'all' 
        ? products 
        : products.filter(p => p.category === currentCategory);

    grid.innerHTML = filtered.map(p => `
        <div class="card">
            <div>
                <div class="card-img-wrap">
                    <img src="${p.img}" alt="${p.title}" onerror="this.src='https://placehold.co'">
                    ${p.weight ? `<span class="weight-tag">${p.weight}</span>` : ''}
                </div>
                <div class="card-body">
                    <div class="card-title">${p.title}</div>
                    <p class="card-desc">${p.desc}</p>
                </div>
            </div>
            <div class="card-footer">
                <span class="price">${p.price} ₽</span>
                <button class="add-btn" onclick="addToCart('${p.id}')">+ В корзину</button>
            </div>
        </div>
    `).join('');
}

function addToCart(id) {
    cart[id] = (cart[id] || 0) + 1;
    updateCartUI();
}

function changeQty(id, delta) {
    if (!cart[id]) return;
    cart[id] += delta;
    if (cart[id] <= 0) delete cart[id];
    updateCartUI();
}

function updateCartUI() {
    const container = document.getElementById('cart-items-container');
    const countEl = document.getElementById('cart-count');
    const totalEl = document.getElementById('cart-total');
    const hiddenInput = document.getElementById('hidden-order-details');
    const submitBtn = document.getElementById('submit-order-btn');

    let totalQty = 0;
    let totalPrice = 0;
    let html = '';
    let orderSummaryText = [];

    for (const [id, qty] of Object.entries(cart)) {
        const product = products.find(p => String(p.id) === String(id));
        if (!product) continue;

        totalQty += qty;
        const sum = product.price * qty;
        totalPrice += sum;

        orderSummaryText.push(`${product.title} — ${qty} шт. (${sum} ₽)`);

        html += `
            <div class="cart-item">
                <div>
                    <strong>${product.title}</strong><br>
                    <span class="item-sub">${product.price} ₽ × ${qty} = ${sum} ₽</span>
                </div>
                <div class="cart-controls">
                    <button type="button" class="qty-btn" onclick="changeQty('${id}', -1)">-</button>
                    <span>${qty}</span>
                    <button type="button" class="qty-btn" onclick="changeQty('${id}', 1)">+</button>
                </div>
            </div>
        `;
    }

    if (totalQty === 0) {
        html = '<p class="empty-cart">Корзина пока пуста</p>';
        submitBtn.disabled = true;
    } else {
        submitBtn.disabled = false;
    }

    container.innerHTML = html;
    countEl.textContent = totalQty;
    totalEl.textContent = `${totalPrice} ₽`;
    hiddenInput.value = orderSummaryText.join('\n') + `\n\nИТОГО: ${totalPrice} ₽`;
}

function toggleCart() {
    document.getElementById('cart-modal').classList.toggle('open');
    updateCartUI();
}

document.getElementById('order-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = document.getElementById('submit-order-btn');
    const originalText = submitBtn.textContent;
    
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправляем заявку...';

    try {
        const response = await fetch(form.action, {
            method: 'POST',
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
            cart = {};
            form.reset();
            updateCartUI();
            
            const container = document.getElementById('cart-items-container');
            container.innerHTML = '<div class="order-success">Заказ успешно отправлен! Мы скоро свяжемся с вами.</div>';
            
            setTimeout(() => {
                toggleCart();
            }, 2500);
        } else {
            throw new Error('Ошибка сервера');
        }
    } catch (error) {
        submitBtn.textContent = 'Ошибка. Попробуйте ещё раз';
        setTimeout(() => {
            submitBtn.textContent = originalText;
        }, 3000);
    } finally {
        submitBtn.disabled = false;
        if (submitBtn.textContent === 'Отправляем заявку...') {
            submitBtn.textContent = originalText;
        }
    }
});

loadProducts();
