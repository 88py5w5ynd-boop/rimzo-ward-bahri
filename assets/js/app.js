/* app.js — ورد بحري */
window.afterBind = function () {
  var D = window.DATA, m = window.money, wa = window.waLink;

  document.getElementById('features').innerHTML = (D.features || []).map(function (f, i) {
    return '<div class="feat rv" style="transition-delay:' + i * 70 + 'ms"><b>' + f.title + '</b><span>' + f.text + '</span></div>';
  }).join('');

  document.getElementById('prod-rows').innerHTML = (D.products || []).map(function (p, i) {
    return '<article class="row rv" style="transition-delay:' + (i % 3) * 60 + 'ms">' +
      '<div class="row-img">' + (p.badge ? '<span class="badge">' + p.badge + '</span>' : '') +
      '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy" width="900" height="900"></div>' +
      '<div class="row-body"><h3>' + p.name + '</h3><p>' + p.desc + '</p>' +
      '<div class="row-foot"><span class="price">' + m(p.price) + ' <small>ج.م</small></span>' +
      (p.unit ? '<span class="unit">' + p.unit + '</span>' : '') +
      '<a class="btn small" target="_blank" rel="noopener" href="' + wa('عايز أطلب: ' + p.name) + '">اطلب</a></div>' +
      '</div></article>';
  }).join('');

  var sel = document.getElementById('prod-select');
  if (sel) sel.innerHTML = (D.products || []).map(function (p) {
    return '<option>' + p.name + ' — ' + m(p.price) + ' ج.م</option>';
  }).join('');

  document.getElementById('plan-grid').innerHTML = (D.plans || []).map(function (p, i) {
    return '<div class="plan rv" style="transition-delay:' + i * 80 + 'ms"><span class="plan-tag">' + p.tag + '</span>' +
      '<h3>' + p.name + '</h3><p>' + p.desc + '</p>' +
      '<div class="plan-price"><b>' + m(p.price) + '</b> ج.م / الشهر</div>' +
      '<a class="btn line dark" target="_blank" rel="noopener" href="' + wa('عايز أشترك في: ' + p.name) + '">اشترك</a></div>';
  }).join('');

  document.getElementById('zone-list').innerHTML = (D.shipping || []).map(function (z) {
    return '<div class="zone rv"><b>' + z.label + '</b><span>' + (Number(z.price) ? m(z.price) + ' ج.م' : 'مجانًا') + '</span>' +
      '<small>' + (z.note || '') + '</small></div>';
  }).join('');

  document.getElementById('faq-list').innerHTML = (D.faq || []).map(function (f) {
    return '<details class="q rv"><summary>' + f.q + '</summary><p>' + f.a + '</p></details>';
  }).join('');
};
