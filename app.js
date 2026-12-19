import { load, saveCart, loadCart, cartTotals, unitPrice, bestPercent, bogoOf, money, waLink, orderMessage, firstLetter, activeOffers } from './data.js';

const d = load();
let cart = loadCart().filter(i => d.products.some(p => p.id === i.id));

const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- روابط واتساب ---------- */
function setWa(el, text){
  if(!el) return;
  el.href = waLink(d.settings.phone, text);
  el.target = '_blank'; el.rel = 'noopener';
}
const helloMsg = 'سلام، جاي من موقع ' + (d.settings.brand||'ورد بحري') + ' — عايز أستفسر عن بوكيه.';
setWa($('#heroWa'), helloMsg);
setWa($('#contactWa'), helloMsg);
setWa($('#ctaWa'), helloMsg);
setWa($('#fab'), helloMsg);
const phoneEl = $('#phoneText');
if (phoneEl) phoneEl.textContent = d.settings.phoneText || '';
$('#year').textContent = new Date().getFullYear();
document.title = (d.settings.brand||'ورد بحري') + ' — ' + (d.settings.tagline||'ورد وهدايا من إسكندرية');

/* ---------- الأقسام ---------- */
const cats = [...d.categories].sort((a,b)=>(+a.order||0)-(+b.order||0));
const chipsEl = $('#catChips');
chipsEl.innerHTML = ['<button class="chip" role="tab" data-cat="all" aria-selected="true">كل حاجة</button>']
  .concat(cats.map(c=>`<button class="chip" role="tab" data-cat="${esc(c.id)}" aria-selected="false">${esc(c.name)}</button>`)).join('');

chipsEl.addEventListener('click', e=>{
  const b = e.target.closest('.chip'); if(!b) return;
  chipsEl.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-selected','false'));
  b.setAttribute('aria-selected','true');
  const cat = b.dataset.cat;
  document.querySelectorAll('.catBlock').forEach(el=>{
    el.style.display = (cat==='all' || el.dataset.cat===cat) ? '' : 'none';
  });
  if(cat!=='all') document.getElementById('shop').scrollIntoView({behavior:'smooth', block:'start'});
});

/* ---------- المنتجات ---------- */
function cardHTML(p){
  const unit = unitPrice(p, d);
  const base = Math.max(0, Math.round(+p.price||0));
  const pct = bestPercent(p, d);
  const bogo = bogoOf(p, d);
  const badge = bogo ? 'هدية' : (pct.value>0 ? 'خصم ' + pct.value + '٪' : '');
  const media = p.image
    ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`
    : `<div class="ph" aria-hidden="true">${esc(firstLetter(p.name))}</div>`;
  return `<article class="card">
    <div class="cardMedia">${media}${badge?`<span class="badge">${esc(badge)}</span>`:''}</div>
    <div class="cardBody">
      <h4>${esc(p.name)}</h4>
      <p class="desc">${esc(p.desc)}</p>
      <div class="priceRow">
        <span class="price">${money(unit)}</span>
        ${base>unit?`<span class="priceOld">${money(base)}</span>`:''}
      </div>
      <button class="addBtn" type="button" data-add="${esc(p.id)}">ضيف للسلة</button>
    </div>
  </article>`;
}

const body = $('#shopBody');
body.innerHTML = cats.map(c=>{
  const items = d.products.filter(p=>p.catId===c.id).sort((a,b)=>(+a.order||0)-(+b.order||0));
  if(!items.length) return '';
  return `<div class="catBlock" data-cat="${esc(c.id)}">
    <div class="catTitle"><h3>${esc(c.name)}</h3><span>${items.length} قطعة</span></div>
    <div class="grid">${items.map(cardHTML).join('')}</div>
  </div>`;
}).join('');

body.addEventListener('click', e=>{
  const b = e.target.closest('[data-add]'); if(!b) return;
  addToCart(b.dataset.add);
});

/* ---------- العروض ---------- */
const offers = activeOffers(d);
$('#offersList').innerHTML = offers.length ? offers.map(o=>{
  const target = o.type==='percent_cat' ? (d.categories.find(c=>c.id===o.target)||{}).name
    : (d.products.find(p=>p.id===o.target)||{}).name;
  return `<div class="offerCard"><strong>${esc(o.label||'عرض')}</strong><span>${esc(target||'')}</span></div>`;
}).join('') : '<div class="offerCard"><strong>مفيش عروض دلوقتي</strong><span>تابعنا، بنعمل عروض كل شهر.</span></div>';

/* ---------- المناسبات ---------- */
$('#occasions').innerHTML = ['عيد ميلاد','خطوبة','زفاف','تخرج','عيد الأم','سبوع','اعتذار','ترقية في الشغل']
  .map(t=>`<span>${t}</span>`).join('');

/* ---------- السلة ---------- */
const drawer = $('#cart'), overlay = $('#overlay');
function openCart(){ document.querySelectorAll('.toast').forEach(t=>t.classList.remove('show')); drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); overlay.hidden=false; document.body.style.overflow='hidden'; }
function closeCart(){ drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); overlay.hidden=true; document.body.style.overflow=''; }
$('#cartOpen').addEventListener('click', openCart);
$('#cartClose').addEventListener('click', closeCart);
overlay.addEventListener('click', closeCart);
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeCart(); });

function addToCart(id){
  const item = cart.find(i=>i.id===id);
  if(item) item.qty += 1; else cart.push({id, qty:1});
  saveCart(cart); renderCart();
  const p = d.products.find(x=>x.id===id);
  toast('اتضاف: ' + (p?p.name:'المنتج'));
}
function setQty(id, delta){
  const item = cart.find(i=>i.id===id); if(!item) return;
  item.qty += delta;
  if(item.qty<=0) cart = cart.filter(i=>i.id!==id);
  saveCart(cart); renderCart();
}
function removeItem(id){ cart = cart.filter(i=>i.id!==id); saveCart(cart); renderCart(); }

function renderCart(){
  const t = cartTotals(cart, d);
  $('#cartCount').textContent = t.count;
  const cb = $('#cartBody'), cf = $('#cartFoot');
  if(!t.lines.length){
    cb.innerHTML = `<div class="empty"><strong>السلة فاضية</strong><span>اختار بوكيه من اللي فوق وابدأ الطلب.</span></div>`;
    cf.innerHTML = `<a class="btn btnPrimary" href="#shop" id="goShop">شوف البوكيهات</a>`;
    const gs = $('#goShop'); if(gs) gs.addEventListener('click', e=>{ e.preventDefault(); closeCart(); document.getElementById('shop').scrollIntoView({behavior:'smooth'}); });
    return;
  }
  cb.innerHTML = t.lines.map(l=>`
    <div class="cartItem">
      <div class="cartThumb">${l.image?`<img src="${esc(l.image)}" alt="">`:esc(firstLetter(l.name))}</div>
      <div>
        <h5>${esc(l.name)}</h5>
        <div class="meta">${money(l.unit)}${l.free?` · ${l.free} هدية`:''}</div>
        <div class="qty">
          <button type="button" data-dec="${esc(l.id)}" aria-label="أقل">−</button>
          <span>${l.qty}</span>
          <button type="button" data-inc="${esc(l.id)}" aria-label="أكتر">+</button>
        </div>
      </div>
      <div style="text-align:center; display:grid; gap:6px; justify-items:center">
        <strong style="font-size:.9rem">${money(l.lineTotal)}</strong>
        <button class="removeBtn" type="button" data-del="${esc(l.id)}">امسح</button>
      </div>
    </div>`).join('');

  cf.innerHTML = `<div class="totals">
      <div class="row"><span>الإجمالي قبل الخصم</span><span>${money(t.subtotal)}</span></div>
      ${t.discount>0?`<div class="row save"><span>الخصم</span><span>− ${money(t.discount)}</span></div>`:''}
      <div class="row total"><span>الإجمالي</span><span>${money(t.total)}</span></div>
    </div>
    <a class="btn btnPrimary" id="waOrder" href="#" target="_blank" rel="noopener">ابعت الطلب على واتساب</a>
    <p class="smallNote">${esc(d.settings.note||'')}</p>`;
  setWa($('#waOrder'), orderMessage(t, d));
}

$('#cartBody').addEventListener('click', e=>{
  const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'), del = e.target.closest('[data-del]');
  if(inc) setQty(inc.dataset.inc, 1);
  if(dec) setQty(dec.dataset.dec, -1);
  if(del) removeItem(del.dataset.del);
});
$('#cartFoot').addEventListener('click', e=>{ /* روابط واتساب بس */ });

renderCart();

/* ---------- توست ---------- */
let toastEl;
function toast(msg){
  if(!toastEl){ toastEl = document.createElement('div'); toastEl.className='toast'; document.body.appendChild(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(()=>toastEl.classList.remove('show'), 1800);
}

/* ---------- هيدر عند السكرول ---------- */
const topbar = $('#topbar');
const onScroll = ()=> topbar.classList.toggle('scrolled', window.scrollY > window.innerHeight*0.72);
window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
