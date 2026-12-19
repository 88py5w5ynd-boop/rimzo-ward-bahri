/* ورد بحري — طبقة البيانات المشتركة بين المتجر ولوحة الإدارة */

export const STORE_KEY = 'rimzo.ward.store.v1';
export const CART_KEY  = 'rimzo.ward.cart.v1';
export const PASS_KEY  = 'rimzo.ward.pass.v1';
export const DEFAULT_PASS = 'admin123';
export const DEMO_PHONE = '201000000000'; // 0100 0000 0000

export function uid(prefix='p'){
  return prefix + '-' + Math.random().toString(36).slice(2,8) + Date.now().toString(36).slice(-3);
}

export function defaultData(){
  const cats = [
    {id:'bouquets', name:'بوكيهات ورد', order:1},
    {id:'chocolate', name:'شوكولاتة', order:2},
    {id:'gifts', name:'هدايا صغيرة', order:3},
    {id:'boxes', name:'بوكسات مناسبات', order:4}
  ];
  const products = [
    {id:'p-bahari', catId:'bouquets', name:'بوكيه بحري', desc:'ورد بلدي أحمر مع أوراق يوكا ولفّة كرافت — ١٥ وردة.', price:450, image:'', order:1},
    {id:'p-yasmin', catId:'bouquets', name:'بوكيه ياسمين', desc:'ورد أبيض وبيبي روز وردي مع شريطة حرير — ٢١ وردة.', price:620, image:'', order:2},
    {id:'p-smouha', catId:'bouquets', name:'بوكيه سموحة', desc:'ورد مشمشي وبيج بلمسة جولد — ١٢ وردة.', price:380, image:'', order:3},
    {id:'p-iskandari', catId:'bouquets', name:'بوكيه إسكندراني', desc:'خليط ورد ألوان مع يوكا ولفّة ورق طبيعي — ٣٣ وردة.', price:850, image:'', order:4},
    {id:'p-choco24', catId:'chocolate', name:'علبة شوكولاتة ٢٤ قطعة', desc:'شوكولاتة بالحليب والدارك في علبة كرتون أنيقة.', price:320, image:'', order:1},
    {id:'p-choconame', catId:'chocolate', name:'لوح شوكولاتة بالاسم', desc:'لوح شوكولاتة عليه الاسم بحروف شوكولاتة — بيتكتب حسب الطلب.', price:150, image:'', order:2},
    {id:'p-frame', catId:'gifts', name:'برواز خشب صغير', desc:'برواز خشب زان ١٣×١٨ سم مع كارت إهداء.', price:180, image:'', order:1},
    {id:'p-candle', catId:'gifts', name:'شمعة معطرة', desc:'شمعة صويا برايحة الياسمين في برطمان زجاج.', price:140, image:'', order:2},
    {id:'p-mug', catId:'gifts', name:'مج بوكيه مع وردة', desc:'مج سيراميك + وردة واحدة مغلفة، هدية صغيرة لطيفة.', price:220, image:'', order:3},
    {id:'p-birthday', catId:'boxes', name:'بوكس عيد ميلاد', desc:'ورد + شوكولاتة + بالون + كارت بخط الإيد.', price:750, image:'', order:1},
    {id:'p-engagement', catId:'boxes', name:'بوكس خطوبة', desc:'ورد أحمر + شوكولاتة + كارت تهنئة في بوكس مخملي.', price:950, image:'', order:2}
  ];
  const offers = [
    {id:'o-1', type:'percent_cat', target:'chocolate', value:15, label:'خصم ١٥٪ على كل الشوكولاتة', active:true},
    {id:'o-2', type:'bogo', target:'p-smouha', value:3, label:'بوكيه سموحة: اشتري ٢ والتالت هدية', active:true},
    {id:'o-3', type:'percent_product', target:'p-bahari', value:10, label:'خصم ١٠٪ على بوكيه بحري', active:true}
  ];
  return {
    version:1,
    settings:{
      brand:'ورد بحري',
      tagline:'ورد وهدايا من إسكندرية',
      phone:DEMO_PHONE,
      phoneText:'0100 0000 0000',
      hours:'كل يوم من ١٠ الصبح لـ ١١ بالليل',
      note:'الطلب بيتبعت على واتساب، وبنأكد معاك التفاصيل والسعر قبل التجهيز.'
    },
    categories:cats, products, offers
  };
}

export function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return defaultData();
    const d = JSON.parse(raw);
    if(!d || !Array.isArray(d.products) || !Array.isArray(d.categories)) return defaultData();
    d.offers = Array.isArray(d.offers) ? d.offers : [];
    d.settings = Object.assign(defaultData().settings, d.settings||{});
    return d;
  }catch(e){ return defaultData(); }
}

export function save(d){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(d)); return true; }
  catch(e){ console.warn('save failed', e); return false; }
}

export function reset(){ localStorage.removeItem(STORE_KEY); }

export function loadCart(){
  try{ const c = JSON.parse(localStorage.getItem(CART_KEY)||'[]'); return Array.isArray(c)?c:[]; }catch(e){ return []; }
}
export function saveCart(c){ try{ localStorage.setItem(CART_KEY, JSON.stringify(c)); }catch(e){} }

/* ---------- العروض والحساب ---------- */
export function activeOffers(d){ return (d.offers||[]).filter(o=>o.active!==false); }

export function bestPercent(p, d){
  let best = 0, label = '';
  for(const o of activeOffers(d)){
    if(o.type==='percent_product' && o.target===p.id && +o.value>best){ best=+o.value; label=o.label||('خصم '+o.value+'٪'); }
    if(o.type==='percent_cat' && o.target===p.catId && +o.value>best){ best=+o.value; label=o.label||('خصم '+o.value+'٪'); }
  }
  return {value:best, label};
}

export function bogoOf(p, d){
  return activeOffers(d).find(o=>o.type==='bogo' && o.target===p.id && +o.value>=2) || null;
}

export function unitPrice(p, d){
  const base = Math.max(0, Math.round(+p.price||0));
  const {value} = bestPercent(p, d);
  return value>0 ? Math.round(base*(100-value)/100) : base;
}

export function productById(d, id){ return d.products.find(p=>p.id===id); }

export function cartTotals(cart, d){
  const lines = [];
  let subtotal = 0, discount = 0;
  for(const item of cart){
    const p = productById(d, item.id);
    if(!p) continue;
    const qty = Math.max(1, Math.round(+item.qty||1));
    const base = Math.max(0, Math.round(+p.price||0));
    const unit = unitPrice(p, d);
    const bogo = bogoOf(p, d);
    const free = bogo ? Math.floor(qty / Math.max(2, +bogo.value)) : 0;
    const lineTotal = (qty - free) * unit;
    subtotal += base * qty;
    discount += (base - unit) * qty + free * unit;
    lines.push({id:p.id, name:p.name, qty, unit, base, free, lineTotal, image:p.image||'', bogo: bogo ? bogo.label : ''});
  }
  const total = lines.reduce((s,l)=>s+l.lineTotal,0);
  const count = lines.reduce((s,l)=>s+l.qty,0);
  return {lines, subtotal, discount, total, count};
}

export function money(n){ return (Math.round(n)||0).toLocaleString('en-US') + ' ج.م'; }

export function waLink(phone, text){
  const p = String(phone||DEMO_PHONE).replace(/\D/g,'');
  return 'https://wa.me/' + p + '?text=' + encodeURIComponent(text);
}

export function orderMessage(totals, d){
  const L = [];
  L.push('سلام، عايز أطلب من ' + (d.settings.brand||'ورد بحري') + ':');
  totals.lines.forEach((l,i)=>{
    let s = (i+1) + ') ' + l.name + ' × ' + l.qty + ' — ' + money(l.lineTotal);
    if(l.free) s += ' (فيه ' + l.free + ' هدية)';
    L.push(s);
  });
  if(totals.discount>0) L.push('الخصم: ' + money(totals.discount));
  L.push('الإجمالي: ' + money(totals.total));
  L.push('الاسم:');
  L.push('العنوان في إسكندرية:');
  L.push('ميعاد التوصيل المناسب:');
  return L.join('\n');
}

export function firstLetter(name){ return (String(name||'و').trim()[0]||'و'); }
