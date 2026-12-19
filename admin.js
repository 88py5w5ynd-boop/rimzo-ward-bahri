import { load, save, reset, uid, DEFAULT_PASS, PASS_KEY, money, firstLetter, defaultData } from './data.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let d = load();
const getPass = () => localStorage.getItem(PASS_KEY) || DEFAULT_PASS;
const SESSION = 'rimzo.ward.session';

function toast(msg){
  let el = $('.toast');
  if(!el){ el = document.createElement('div'); el.className='toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(()=>el.classList.remove('show'), 2000);
}
function persist(msg){
  if(!save(d)) toast('مساحة التخزين اتملّت — صغّر الصور أو امسح منتجات قديمة');
  else if(msg) toast(msg);
  renderAll();
}

/* ---------- دخول ---------- */
function openApp(){
  $('#gate').style.display = 'none';
  $('#app').hidden = false;
  renderAll();
}
$('#loginForm').addEventListener('submit', e=>{
  e.preventDefault();
  const v = $('#pass').value;
  if(window.CLOUD && window.CLOUD.has()){ sessionStorage.setItem(SESSION,'1'); openApp(); }
  else toast('كلمة السر غلط');
});
$('#logout').addEventListener('click', ()=>{
  sessionStorage.removeItem(SESSION);
  $('#app').hidden = true;
  $('#gate').style.display = 'grid';
  $('#pass').value = '';
});
if(sessionStorage.getItem(SESSION) === '1') openApp();

/* ---------- تابات ---------- */
$('#tabs').addEventListener('click', e=>{
  const b = e.target.closest('[data-tab]'); if(!b) return;
  $$('#tabs button').forEach(x=>x.classList.toggle('on', x===b));
  $$('.panel').forEach(p=>p.classList.toggle('on', p.dataset.panel===b.dataset.tab));
  window.scrollTo({top:0, behavior:'smooth'});
});

/* ---------- مودال ---------- */
const modal = $('#modal'), modalCard = $('#modalCard');
function openModal(html){ modalCard.innerHTML = html; modal.hidden = false; document.body.style.overflow='hidden'; }
function closeModal(){ modal.hidden = true; modalCard.innerHTML=''; document.body.style.overflow=''; }
modal.addEventListener('click', e=>{ if(e.target === modal) closeModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeModal(); });

/* ---------- ترتيب ---------- */
function moveItem(arr, id, dir){
  const list = arr.slice().sort((a,b)=>(+a.order||0)-(+b.order||0));
  const i = list.findIndex(x=>x.id===id);
  const j = i + dir;
  if(i<0 || j<0 || j>=list.length) return false;
  const a = list[i], b = list[j];
  const oa = +a.order||0, ob = +b.order||0;
  a.order = ob; b.order = oa;
  if(oa === ob){ a.order = ob + dir; b.order = oa - dir; }
  return true;
}

/* ---------- المنتجات ---------- */
function renderProducts(){
  const cats = [...d.categories].sort((a,b)=>(+a.order||0)-(+b.order||0));
  const wrap = $('#productList');
  if(!d.products.length){
    wrap.innerHTML = `<div class="emptyState">مفيش منتجات. اضغط «+ منتج» وابدأ.</div>`;
    return;
  }
  wrap.innerHTML = cats.map(c=>{
    const items = d.products.filter(p=>p.catId===c.id).sort((a,b)=>(+a.order||0)-(+b.order||0));
    if(!items.length) return '';
    return `<div style="margin:6px 2px 0; font-weight:900; font-size:.85rem; color:var(--muted)">${esc(c.name)}</div>` +
      items.map((p,idx)=>{
        const thumb = p.image ? `<img src="${esc(p.image)}" alt="">` : esc(firstLetter(p.name));
        return `<div class="row">
          <div class="rowThumb">${thumb}</div>
          <div class="rowMain">
            <strong>${esc(p.name)}</strong>
            <span>${money(p.price)} · ${esc((d.categories.find(x=>x.id===p.catId)||{}).name||'بدون قسم')}</span>
          </div>
          <div class="rowActions">
            <button class="mini" data-up="${esc(p.id)}" ${idx===0?'disabled':''} aria-label="لأعلى">↑</button>
            <button class="mini" data-down="${esc(p.id)}" ${idx===items.length-1?'disabled':''} aria-label="لتحت">↓</button>
            <button class="mini" data-edit="${esc(p.id)}" aria-label="تعديل">✎</button>
            <button class="mini danger" data-del="${esc(p.id)}" aria-label="مسح">🗑</button>
          </div>
        </div>`;
      }).join('');
  }).join('');
  const orphan = d.products.filter(p=>!d.categories.some(c=>c.id===p.catId));
  if(orphan.length){
    wrap.insertAdjacentHTML('beforeend', `<div style="margin:6px 2px 0; font-weight:900; font-size:.85rem; color:var(--muted)">بدون قسم</div>` +
      orphan.map(p=>`<div class="row"><div class="rowThumb">${esc(firstLetter(p.name))}</div><div class="rowMain"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></div>
      <div class="rowActions"><button class="mini" data-edit="${esc(p.id)}">✎</button><button class="mini danger" data-del="${esc(p.id)}">🗑</button></div></div>`).join(''));
  }
}

function productForm(p){
  const cats = [...d.categories].sort((a,b)=>(+a.order||0)-(+b.order||0));
  const isNew = !p;
  const item = p || {id:'', name:'', desc:'', price:'', catId:(cats[0]||{}).id||'', image:'', order:(Math.max(0,...d.products.map(x=>+x.order||0))+1)};
  openModal(`
    <h3>${isNew?'منتج جديد':'تعديل منتج'}</h3>
    <div class="field"><label>اسم المنتج</label><input id="fName" value="${esc(item.name)}" required></div>
    <div class="field"><label>الوصف</label><textarea id="fDesc">${esc(item.desc)}</textarea></div>
    <div class="modalRow">
      <div class="field"><label>السعر (ج.م)</label><input id="fPrice" type="number" min="0" step="1" value="${esc(item.price)}" dir="ltr"></div>
      <div class="field"><label>القسم</label><select id="fCat">${cats.map(c=>`<option value="${esc(c.id)}" ${c.id===item.catId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
    </div>
    <div class="field">
      <label>صورة المنتج</label>
      <div class="thumbPreview" id="thumbPrev">${item.image?`<img src="${esc(item.image)}" alt="">`:'مفيش صورة — هيتحط لون واسم المنتج'}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px">
        <label class="fileBtn">اختار صورة من الجهاز<input type="file" id="fImg" accept="image/*"></label>
        <button class="mini danger" id="fImgClear" type="button" style="width:auto; padding:0 12px">امسح الصورة</button>
      </div>
      <span class="hint">الصورة بتتصغّر تلقائيًا (أقصى ٩٠٠ بكسل) وبتتحفظ مع المنتج.</span>
    </div>
    <div class="modalActions">
      <button class="btn btnPrimary" id="fSave" type="button">حفظ</button>
      <button class="btn" id="fCancel" type="button" style="border:1px solid var(--line); background:#fff">إلغاء</button>
    </div>
  `);
  let image = item.image || '';
  $('#fImg').addEventListener('change', async e=>{
    const file = e.target.files && e.target.files[0];
    if(!file) return;
    try{
      const dataUrl = await shrinkImage(file, 900, 0.72);
      image = dataUrl;
      $('#thumbPrev').innerHTML = `<img src="${esc(dataUrl)}" alt="">`;
      toast('الصورة اتحملت');
    }catch(err){ toast('مش قادر أقرا الصورة دي'); }
  });
  $('#fImgClear').addEventListener('click', ()=>{ image=''; $('#thumbPrev').textContent='مفيش صورة — هيتحط لون واسم المنتج'; });
  $('#fCancel').addEventListener('click', closeModal);
  $('#fSave').addEventListener('click', ()=>{
    const name = $('#fName').value.trim();
    if(!name){ toast('اكتب اسم المنتج'); return; }
    const payload = {
      name,
      desc: $('#fDesc').value.trim(),
      price: Math.max(0, Math.round(+$('#fPrice').value||0)),
      catId: $('#fCat').value,
      image
    };
    if(isNew){
      d.products.push(Object.assign({id:uid('p'), order:item.order}, payload));
    } else {
      Object.assign(item, payload);
    }
    closeModal();
    persist(isNew?'اتضاف المنتج':'اتحفظ التعديل');
  });
}

function shrinkImage(file, max, quality){
  return new Promise((resolve, reject)=>{
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width*scale); c.height = Math.round(img.height*scale);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = ()=>{ URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
}

$('#addProduct').addEventListener('click', ()=>productForm(null));
$('#productList').addEventListener('click', e=>{
  const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]');
  const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if(up && moveItem(d.products, up.dataset.up, -1)) persist();
  if(down && moveItem(d.products, down.dataset.down, 1)) persist();
  if(edit) productForm(d.products.find(p=>p.id===edit.dataset.edit));
  if(del){
    const p = d.products.find(x=>x.id===del.dataset.del);
    if(p && confirm('تمسح «'+p.name+'»؟')){ d.products = d.products.filter(x=>x.id!==p.id); persist('اتمسح'); }
  }
});

/* ---------- الأقسام ---------- */
function renderCats(){
  const cats = [...d.categories].sort((a,b)=>(+a.order||0)-(+b.order||0));
  const wrap = $('#catList');
  if(!cats.length){ wrap.innerHTML = `<div class="emptyState">مفيش أقسام.</div>`; return; }
  wrap.innerHTML = cats.map((c,idx)=>{
    const n = d.products.filter(p=>p.catId===c.id).length;
    return `<div class="row" style="grid-template-columns:1fr auto">
      <div class="rowMain">
        <input value="${esc(c.name)}" data-catname="${esc(c.id)}" style="width:100%; font-weight:800; border:1px solid transparent; background:transparent; padding:6px 4px; border-radius:8px; font-family:inherit; font-size:.95rem">
        <span>${n} منتج</span>
      </div>
      <div class="rowActions">
        <button class="mini" data-cup="${esc(c.id)}" ${idx===0?'disabled':''} aria-label="لأعلى">↑</button>
        <button class="mini" data-cdown="${esc(c.id)}" ${idx===cats.length-1?'disabled':''} aria-label="لتحت">↓</button>
        <button class="mini danger" data-cdel="${esc(c.id)}" aria-label="مسح">🗑</button>
      </div>
    </div>`;
  }).join('');
}

$('#addCat').addEventListener('click', ()=>{
  const name = prompt('اسم القسم الجديد؟');
  if(!name || !name.trim()) return;
  d.categories.push({id:uid('c'), name:name.trim(), order:Math.max(0,...d.categories.map(c=>+c.order||0))+1});
  persist('اتضاف القسم');
});

$('#catList').addEventListener('change', e=>{
  const inp = e.target.closest('[data-catname]'); if(!inp) return;
  const c = d.categories.find(x=>x.id===inp.dataset.catname);
  if(!c) return;
  const v = inp.value.trim();
  if(!v){ inp.value = c.name; return; }
  c.name = v; persist('اتحفظ اسم القسم');
});

$('#catList').addEventListener('click', e=>{
  const up = e.target.closest('[data-cup]'), down = e.target.closest('[data-cdown]'), del = e.target.closest('[data-cdel]');
  if(up && moveItem(d.categories, up.dataset.cup, -1)) persist();
  if(down && moveItem(d.categories, down.dataset.cdown, 1)) persist();
  if(del){
    const c = d.categories.find(x=>x.id===del.dataset.cdel);
    if(!c) return;
    const n = d.products.filter(p=>p.catId===c.id).length;
    if(n){ toast('فيه ' + n + ' منتج في القسم — انقلهم الأول'); return; }
    if(confirm('تمسح قسم «'+c.name+'»؟')){ d.categories = d.categories.filter(x=>x.id!==c.id); persist('اتمسح'); }
  }
});

/* ---------- العروض ---------- */
function offerTargetName(o){
  if(o.type==='percent_cat') return (d.categories.find(c=>c.id===o.target)||{}).name || '—';
  return (d.products.find(p=>p.id===o.target)||{}).name || '—';
}
function renderOffers(){
  const wrap = $('#offerList');
  if(!d.offers.length){ wrap.innerHTML = `<div class="emptyState">مفيش عروض. اضغط «+ عرض».</div>`; return; }
  wrap.innerHTML = d.offers.map(o=>{
    const kind = o.type==='percent_cat' ? 'خصم على قسم' : (o.type==='percent_product' ? 'خصم على منتج' : 'هدية');
    const val = o.type==='bogo' ? ('كل ' + (+o.value||3) + ' واحد فيهم هدية') : ('خصم ' + (+o.value||0) + '٪');
    return `<div class="row" style="grid-template-columns:1fr auto">
      <div class="rowMain">
        <strong>${esc(o.label || kind)}</strong>
        <span>${kind} · ${esc(offerTargetName(o))} · ${esc(val)}</span>
        <span class="pill ${o.active===false?'off':''}" style="margin-top:4px">${o.active===false?'متوقف':'شغال'}</span>
      </div>
      <div class="rowActions">
        <button class="mini" data-otog="${esc(o.id)}" aria-label="تشغيل/إيقاف">${o.active===false?'▶':'⏸'}</button>
        <button class="mini danger" data-odel="${esc(o.id)}" aria-label="مسح">🗑</button>
      </div>
    </div>`;
  }).join('');
}

$('#addOffer').addEventListener('click', ()=>{
  const prods = d.products.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  const cats = d.categories.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  openModal(`
    <h3>عرض جديد</h3>
    <div class="field"><label>نوع العرض</label>
      <select id="oType">
        <option value="percent_product">خصم ٪ على منتج</option>
        <option value="percent_cat">خصم ٪ على قسم كامل</option>
        <option value="bogo">اشترِ ٢ والتالت هدية (على منتج)</option>
      </select>
    </div>
    <div class="field" id="oProdWrap"><label>المنتج</label><select id="oProd">${prods}</select></div>
    <div class="field" id="oCatWrap" hidden><label>القسم</label><select id="oCat">${cats}</select></div>
    <div class="field" id="oValWrap"><label>نسبة الخصم ٪</label><input id="oVal" type="number" min="1" max="90" value="10" dir="ltr"></div>
    <div class="field"><label>نص العرض اللي يظهر للعميل</label><input id="oLabel" placeholder="مثال: خصم ١٥٪ على كل الشوكولاتة"></div>
    <div class="modalActions">
      <button class="btn btnPrimary" id="oSave" type="button">حفظ العرض</button>
      <button class="btn" id="oCancel" type="button" style="border:1px solid var(--line); background:#fff">إلغاء</button>
    </div>
  `);
  const typeSel = $('#oType');
  typeSel.addEventListener('change', ()=>{
    const t = typeSel.value;
    $('#oProdWrap').hidden = t === 'percent_cat';
    $('#oCatWrap').hidden = t !== 'percent_cat';
    $('#oValWrap').hidden = t === 'bogo';
  });
  $('#oCancel').addEventListener('click', closeModal);
  $('#oSave').addEventListener('click', ()=>{
    const type = typeSel.value;
    const target = type === 'percent_cat' ? $('#oCat').value : $('#oProd').value;
    const value = type === 'bogo' ? 3 : Math.max(1, Math.min(90, Math.round(+$('#oVal').value||10)));
    const label = $('#oLabel').value.trim();
    if(!target){ toast('اختار المنتج أو القسم'); return; }
    d.offers.push({id:uid('o'), type, target, value, label, active:true});
    closeModal(); persist('اتضاف العرض');
  });
});

$('#offerList').addEventListener('click', e=>{
  const t = e.target.closest('[data-otog]'), del = e.target.closest('[data-odel]');
  if(t){
    const o = d.offers.find(x=>x.id===t.dataset.otog);
    if(o){ o.active = o.active===false; persist(); }
  }
  if(del && confirm('تمسح العرض ده؟')){
    d.offers = d.offers.filter(x=>x.id!==del.dataset.odel); persist('اتمسح');
  }
});

/* ---------- الإعدادات ---------- */
function fillSettings(){
  const s = d.settings;
  const map = {sBrand:s.brand, sTag:s.tagline, sPhone:s.phone, sPhoneText:s.phoneText, sHours:s.hours, sNote:s.note};
  for(const [id,v] of Object.entries(map)){
    const el = document.getElementById(id);
    if(el && document.activeElement !== el) el.value = v || '';
  }
}
$('#settingsForm').addEventListener('submit', e=>{
  e.preventDefault();
  d.settings.brand = $('#sBrand').value.trim() || 'ورد بحري';
  d.settings.tagline = $('#sTag').value.trim();
  d.settings.phone = ($('#sPhone').value || '').replace(/\D/g,'') || '201000000000';
  d.settings.phoneText = $('#sPhoneText').value.trim() || '0100 0000 0000';
  d.settings.hours = $('#sHours').value.trim();
  d.settings.note = $('#sNote').value.trim();
  persist('اتحفظت الإعدادات');
});
$('#passForm').addEventListener('submit', e=>{
  e.preventDefault();
  const v = $('#pNew').value;
  if(v.length < 4){ toast('٤ حروف على الأقل'); return; }
  localStorage.setItem(PASS_KEY, v);
  $('#pNew').value = '';
  toast('اتغيرت كلمة السر');
});

/* ---------- نسخة احتياطية ---------- */
$('#exportBtn').addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(d, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ward-bahri-backup-' + new Date().toISOString().slice(0,10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  toast('النسخة اتنزلت');
});
$('#importFile').addEventListener('change', e=>{
  const f = e.target.files && e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{
    try{
      const obj = JSON.parse(String(r.result));
      if(!obj || !Array.isArray(obj.products) || !Array.isArray(obj.categories)) throw new Error('bad');
      if(!confirm('هيستبدل كل البيانات الحالية بالملف ده. تكمل؟')) return;
      d = obj;
      d.offers = Array.isArray(d.offers) ? d.offers : [];
      d.settings = Object.assign(defaultData().settings, d.settings||{});
      persist('تم الاستيراد');
    }catch(err){ toast('الملف مش صالح'); }
  };
  r.readAsText(f);
  e.target.value = '';
});
$('#resetBtn').addEventListener('click', ()=>{
  if(!confirm('هيرجع كل حاجة للبيانات الأصلية. متأكد؟')) return;
  reset(); d = load(); persist('رجعت البيانات الأصلية');
});

/* ---------- رسم كل حاجة ---------- */
function renderAll(){
  renderProducts(); renderCats(); renderOffers(); fillSettings();
}
