/* ============================================================
   MAH PAY — بوابة الدفع (ملف مستقل)
   الاستخدام: <script src="mahpay-gate.js"></script> قبل </body>
   والموقع يحتاج سطرين بس (مكتوبين في التقرير).
   ============================================================ */
(function () {
  'use strict';

  var API = 'https://mahpay-api.mahmoud11ashraf2.workers.dev';
  var PKEY = 'ms_pay_v1';        // توكن الفتح
  var PHKEY = 'ms_pay_phone';    // رقم الطالب المحفوظ
  var PRICES = { single: 30, bundle: 100, count: 4 };
  var pollTimer = null;

  /* ---------- تخزين ---------- */
  function token() {
    try { var o = JSON.parse(localStorage.getItem(PKEY) || 'null'); return o && o.t ? String(o.t) : ''; } catch (e) { return ''; }
  }
  function saveToken(t, name) {
    try { localStorage.setItem(PKEY, JSON.stringify({ t: t, n: name || '', d: new Date().toISOString() })); } catch (e) {}
  }
  function clearToken() { try { localStorage.removeItem(PKEY); } catch (e) {} }
  function savedPhone() { try { return localStorage.getItem(PHKEY) || ''; } catch (e) { return ''; } }
  function savePhone(p) { try { localStorage.setItem(PHKEY, p); } catch (e) {} }

  /* ---------- أدوات ---------- */
  function $(sel) { return document.querySelector(sel); }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function api(path, body, method) {
    return fetch(API + path, {
      method: method || 'POST',
      headers: { 'content-type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body || {})
    }).then(function (r) { return r.json(); });
  }
  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('0020') === 0) d = '0' + d.slice(4);
    else if (d.indexOf('20') === 0 && d.length === 12) d = '0' + d.slice(2);
    if (/^1[0125]\d{8}$/.test(d)) d = '0' + d;
    return /^01[0125]\d{8}$/.test(d) ? d : '';
  }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function toast(msg) {
    var t = document.getElementById('toast');
    if (t) { t.textContent = msg; t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 2600); }
  }
  function err(node, msg) {
    if (!node) return;
    if (!msg) { node.hidden = true; node.textContent = ''; return; }
    node.textContent = msg; node.hidden = false;
  }

  /* ---------- الحالة ---------- */
  function hasAccess() { return !!token(); }

  /* ---------- الواجهة ---------- */
  var CSS = ''
    + '.mp-price{display:flex;gap:8px;margin:0 0 12px}'
    + '.mp-price>div{flex:1;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.09);border-radius:14px;padding:10px 12px;text-align:center}'
    + '.mp-price small{display:block;color:#a79f8f;font-size:10.5px;margin-bottom:4px}'
    + '.mp-price b{font-size:16px;color:#f3dca0}'
    + '.mp-price .mp-bundle{border-color:rgba(217,180,91,.45);background:rgba(217,180,91,.08)}'
    + '.mp-steps{background:rgba(0,0,0,.25);border:1px solid rgba(217,180,91,.2);border-radius:14px;padding:12px 14px;margin-bottom:14px;font-size:13px;line-height:2;text-align:right;color:#f4efe4}'
    + '.mp-steps small{display:block;color:#a79f8f;font-size:11.5px;line-height:1.8;margin-top:4px}'
    + '.mp-num{display:flex;align-items:center;gap:8px;margin:6px 0;justify-content:center}'
    + '.mp-num span{font-weight:900;font-size:20px;letter-spacing:1px;color:#f3dca0}'
    + '.mp-copy{border:1px solid rgba(217,180,91,.2);background:rgba(217,180,91,.12);color:#f3dca0;border-radius:9px;padding:5px 10px;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer}'
    + '.mp-form{display:grid;gap:10px}'
    + '.mp-form label{display:grid;gap:5px;font-size:12px;font-weight:700;color:#a79f8f;text-align:right}'
    + '.mp-form input{width:100%;padding:12px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(0,0,0,.35);color:#f4efe4;font-family:inherit;font-size:14px;outline:none}'
    + '.mp-form input:focus{border-color:rgba(217,180,91,.5);box-shadow:0 0 0 3px rgba(217,180,91,.1)}'
    + '.mp-btn{width:100%;border:0;border-radius:14px;padding:13px;font-family:inherit;font-size:15px;font-weight:800;cursor:pointer;color:#1b1304;background:linear-gradient(160deg,#f3dca0,#c99c3c);box-shadow:0 12px 28px rgba(217,180,91,.28)}'
    + '.mp-btn:disabled{opacity:.5;box-shadow:none}'
    + '.mp-btn:active{transform:translateY(1px)}'
    + '.mp-btn.ghost{background:rgba(217,180,91,.08);color:#f3dca0;border:1px solid rgba(217,180,91,.22);box-shadow:none}'
    + '.mp-err{margin:10px 0 0;font-size:13px;color:#f0a08f;background:rgba(224,102,79,.1);border:1px solid rgba(224,102,79,.35);border-radius:12px;padding:10px 12px}'
    + '.mp-done{text-align:center;padding:12px 4px;color:#f4efe4}'
    + '.mp-done .mp-num-badge{display:inline-block;margin:8px 0;padding:8px 16px;border-radius:12px;background:rgba(217,180,91,.14);border:1px solid rgba(217,180,91,.2);color:#f3dca0;font-weight:900;font-size:18px}'
    + '.mp-done p{color:#a79f8f;font-size:12.5px;line-height:1.9;margin:6px 0 14px}'
    + '.mp-unlock{margin-top:16px;border-top:1px solid rgba(255,255,255,.09);padding-top:14px}'
    + '.mp-unlock h3{font-size:14px;margin:0 0 10px;color:#f3dca0}'
    + '.mp-link{display:block;margin:12px auto 0;background:none;border:0;color:#d9b45b;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;text-decoration:underline}'
    + '.mp-status{margin:10px 0 0;font-size:12.5px;color:#a79f8f;text-align:center;line-height:1.9}';

  var UI = ''
    + '<div class="mp-price">'
    +   '<div><small>سعر المشروع</small><b id="mpPriceSingle">٣٠ جنيه</b></div>'
    +   '<div class="mp-bundle"><small>عرض</small><b id="mpBundleText">٤ بحوث بـ ١٠٠ جنيه</b></div>'
    + '</div>'
    + '<div class="mp-steps">'
    +   '<b>١) حوّل المبلغ على <span style="color:#e8412f">فودافون كاش</span></b>'
    +   '<div class="mp-num"><span>٠١٥٥٨٢٨٨١٤٣</span><button class="mp-copy" id="mpCopy" type="button">نسخ الرقم</button></div>'
    +   '<small>الرقم باللاتيني للتحويل: <b dir="ltr">01558288143</b></small>'
    +   '<small>من محفظتك: تحويل → اكتب الرقم → اكتب المبلغ → تأكيد. هتوصلك رسالة فيها رقم العملية — اكتبه تحت.</small>'
    +   '<b>٢) املأ البيانات واكتب رقم العملية</b>'
    + '</div>'
    + '<form class="mp-form" id="mpOrderForm" novalidate>'
    +   '<label>الاسم بالكامل<input id="mpName" type="text" autocomplete="name" placeholder="مثال: محمد أحمد علي"></label>'
    +   '<label>رقم التليفون اللي هتفتح بيه<input id="mpPhone" type="tel" dir="ltr" inputmode="numeric" autocomplete="tel" placeholder="01xxxxxxxxx"></label>'
    +   '<label>المدرسة<input id="mpSchool" type="text" placeholder="مثال: مدرسة أسيوط الثانوية"></label>'
    +   '<label>رقم عملية التحويل<input id="mpTransfer" type="text" dir="ltr" placeholder="الرقم اللي في رسالة فودافون كاش"></label>'
    +   '<label>المبلغ اللي حوّلته<input id="mpAmount" type="tel" dir="ltr" inputmode="numeric" placeholder="30"></label>'
    +   '<label>ملاحظة (اختياري)<input id="mpNote" type="text" placeholder="أي حاجة تحب تقولها"></label>'
    +   '<button class="mp-btn" id="mpSend" type="submit">إرسال الطلب</button>'
    + '</form>'
    + '<p class="mp-err" id="mpOrderErr" hidden></p>'
    + '<div class="mp-done" id="mpOrderDone" hidden></div>'
    + '<div class="mp-unlock">'
    +   '<h3>دفعت خلاص؟ افتح المشروع</h3>'
    +   '<form class="mp-form" id="mpUnlockForm" novalidate>'
    +     '<label>رقم التليفون<input id="mpUnlockPhone" type="tel" dir="ltr" inputmode="numeric" placeholder="01xxxxxxxxx"></label>'
    +     '<label>رقم التحويل أو كود التفعيل (اختياري — لو رقمك اتفعّل سيبه فاضي)<input id="mpUnlockCode" type="text" dir="ltr" placeholder="رقم العملية أو BAC-XXXX-XXXX"></label>'
    +     '<button class="mp-btn" id="mpUnlockBtn" type="submit">افتح المشروع</button>'
    +   '</form>'
    +   '<p class="mp-err" id="mpUnlockErr" hidden></p>'
    +   '<button class="mp-link" id="mpStatusBtn" type="button">لسه مستني الموافقة؟ اعرف حالة طلبك</button>'
    +   '<p class="mp-status" id="mpStatusLine" hidden></p>'
    + '</div>';

  var mounted = false;

  function mount() {
    if (mounted) return true;
    var slot = document.getElementById('paySlot');
    if (!slot) {
      var box = document.querySelector('#screen-lock .lock-box') || document.querySelector('#screen-lock');
      if (!box) return false;
      slot = el('div', { id: 'paySlot' });
      box.insertBefore(slot, box.firstChild);
    }
    if (!document.getElementById('mpStyle')) {
      var st = el('style', { id: 'mpStyle' });
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    slot.innerHTML = UI;
    slot.hidden = false;
    bind();
    mounted = true;
    paintPrices();
    loadPrices();
    return true;
  }

  function paintPrices() {
    var a = document.getElementById('mpPriceSingle'), b = document.getElementById('mpBundleText'), amt = document.getElementById('mpAmount');
    if (a) a.textContent = arNum(PRICES.single) + ' جنيه';
    if (b) b.textContent = arNum(PRICES.count) + ' بحوث بـ ' + arNum(PRICES.bundle) + ' جنيه';
    if (amt && !amt.value) amt.value = String(PRICES.single);
  }

  function loadPrices() {
    api('/api/prices', null, 'GET').then(function (r) {
      if (r && r.ok) {
        if (+r.single) PRICES.single = +r.single;
        if (+r.bundle) PRICES.bundle = +r.bundle;
        if (+r.bundle_count) PRICES.count = +r.bundle_count;
        paintPrices();
      }
    }).catch(function () {});
  }

  /* ---------- تفعيل تلقائي برقم التليفون ---------- */
  function unlockedBy(phone, name) {
    return api('/api/access', { phone: phone }).then(function (a) {
      if (a && a.ok && a.token) {
        saveToken(a.token, a.name || name || '');
        toast('أهلاً ' + (a.name || '') + ' — اتفتح ✓');
        document.dispatchEvent(new CustomEvent('mahpay:unlocked', { detail: { phone: phone, name: a.name || '' } }));
        return true;
      }
      return false;
    });
  }

  function startWatch() {
    var phone = savedPhone();
    if (!phone || pollTimer) return;
    var tick = function () {
      api('/api/entitlement?phone=' + encodeURIComponent(phone), null, 'GET').then(function (r) {
        if (r && r.ok && r.active) {
          stopWatch();
          unlockedBy(phone);
        }
      }).catch(function () {});
    };
    tick();
    pollTimer = setInterval(tick, 20000);
  }
  function stopWatch() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

  /* ---------- ربط الأحداث ---------- */
  function bind() {
    var copy = document.getElementById('mpCopy');
    if (copy) copy.addEventListener('click', function () {
      var num = '01558288143';
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(num).then(function () { toast('اتنسخ الرقم'); }, function () { toast(num); });
      else toast(num);
    });

    var order = document.getElementById('mpOrderForm');
    if (order) order.addEventListener('submit', function (ev) {
      ev.preventDefault();
      err(document.getElementById('mpOrderErr'), '');
      var name = (document.getElementById('mpName').value || '').trim();
      var phone = normPhone(document.getElementById('mpPhone').value);
      var school = (document.getElementById('mpSchool').value || '').trim();
      var transfer = (document.getElementById('mpTransfer').value || '').trim();
      var ctx = document.getElementById('lockTopic');
      var ctxText = ctx && !ctx.hidden ? String(ctx.textContent || '').trim() : '';
      var subject = (window.MAHPAY && window.MAHPAY.subject) || '';
      var topicTitle = (window.MAHPAY && window.MAHPAY.topic) || '';
      if (!topicTitle && ctxText) {
        topicTitle = ctxText.replace(/^هتفتح:\s*/, '');
        var bits = topicTitle.split('—');
        if (bits.length > 1) {
          if (!subject) subject = bits.pop().trim();
          topicTitle = bits.join('—').trim();
        }
      }
      if (name.length < 3) return err(document.getElementById('mpOrderErr'), 'اكتب اسمك بالكامل.');
      if (!phone) return err(document.getElementById('mpOrderErr'), 'رقم التليفون مش صح. اكتبه كده: 01xxxxxxxxx');
      if (school.length < 2) return err(document.getElementById('mpOrderErr'), 'اكتب اسم المدرسة.');
      if (!subject) return err(document.getElementById('mpOrderErr'), 'اختار المشروع تاني من الأول.');
      if (transfer.replace(/[^A-Za-z0-9]/g, '').length < 4) return err(document.getElementById('mpOrderErr'), 'اكتب رقم عملية التحويل من رسالة فودافون كاش.');

      var btn = document.getElementById('mpSend');
      btn.disabled = true; btn.textContent = 'بيتبعت…';
      api('/api/order', {
        name: name, phone: phone, school: school, subject: subject, topic: topicTitle,
        transfer_no: transfer, amount: document.getElementById('mpAmount').value || null,
        note: (document.getElementById('mpNote').value || '').trim()
      }).then(function (r) {
        btn.disabled = false; btn.textContent = 'إرسال الطلب';
        if (!r || !r.ok) return err(document.getElementById('mpOrderErr'), (r && r.message) || 'مش قادر أبعت الطلب. جرّب تاني.');
        savePhone(phone);
        startWatch();
        var id = r.order && r.order.id;
        order.hidden = true;
        var done = document.getElementById('mpOrderDone');
        done.hidden = false;
        done.innerHTML = '<b style="font-size:16px;color:#f3dca0">طلبك وصل ✓</b>'
          + '<div class="mp-num-badge">طلب #' + id + '</div>'
          + '<p>طلبك وصل، هيتفعّل بعد المراجعة.<br>أول ما نتأكد من التحويل هيتفتح المشروع لرقم تليفونك أوتوماتيك — على أي موبايل أو متصفح.<br>مش محتاج تعمل حاجة، سيب الصفحة مفتوحة.</p>';
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'إرسال الطلب';
        err(document.getElementById('mpOrderErr'), 'مشكلة في الاتصال. جرّب تاني.');
      });
    });

    var unlock = document.getElementById('mpUnlockForm');
    if (unlock) unlock.addEventListener('submit', function (ev) {
      ev.preventDefault();
      err(document.getElementById('mpUnlockErr'), '');
      var phone = normPhone(document.getElementById('mpUnlockPhone').value);
      var code = (document.getElementById('mpUnlockCode').value || '').trim();
      if (!phone) return err(document.getElementById('mpUnlockErr'), 'رقم التليفون مش صح.');
      var btn = document.getElementById('mpUnlockBtn');
      btn.disabled = true; btn.textContent = 'بيفتح…';
      api('/api/access', { phone: phone, code: code }).then(function (r) {
        btn.disabled = false; btn.textContent = 'افتح المشروع';
        if (r && r.ok && r.token) {
          saveToken(r.token, r.name || '');
          savePhone(phone);
          toast('أهلاً ' + (r.name || '') + ' — اتفتح ✓');
          document.dispatchEvent(new CustomEvent('mahpay:unlocked', { detail: { phone: phone, name: r.name || '' } }));
          return;
        }
        err(document.getElementById('mpUnlockErr'), (r && r.message) || 'مش قادر أفتح. جرّب تاني.');
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'افتح المشروع';
        err(document.getElementById('mpUnlockErr'), 'مشكلة في الاتصال. جرّب تاني.');
      });
    });

    var st = document.getElementById('mpStatusBtn');
    if (st) st.addEventListener('click', function () {
      var line = document.getElementById('mpStatusLine');
      var phone = normPhone(document.getElementById('mpUnlockPhone').value) || savedPhone();
      if (!phone) { line.hidden = false; line.textContent = 'اكتب رقم تليفونك الأول.'; return; }
      line.hidden = false; line.textContent = 'بيسأل…';
      api('/api/entitlement?phone=' + encodeURIComponent(phone), null, 'GET').then(function (r) {
        if (r && r.ok && r.active) {
          line.textContent = 'رقمك مفعّل ✓ — جاري فتح المشروع…';
          unlockedBy(phone);
        } else {
          var s = (r && r.state) || 'none';
          line.textContent = s === 'pending' ? 'طلبك لسه تحت المراجعة. هنفعّله أول ما نتأكد من التحويل.'
            : s === 'rejected' ? 'الطلب مرفوض. كلّمنا واتساب 01558288143.'
            : s === 'revoked' ? 'التفعيل اتلغى. كلّمنا واتساب 01558288143.'
            : 'مفيش طلب بالرقم ده.';
        }
      }).catch(function () { line.textContent = 'مش قادر أجيب الحالة. جرّب تاني.'; });
    });
  }

  /* ---------- مراقبة ظهور شاشة الدفع ---------- */
  function watchScreen() {
    var lock = document.getElementById('screen-lock');
    if (!lock) return;
    var check = function () {
      var visible = lock.classList.contains('active');
      if (visible) {
        mount();
        var amt = document.getElementById('mpAmount');
        if (amt && !amt.value) amt.value = String(PRICES.single);
        startWatch();
      } else {
        stopWatch();
      }
    };
    new MutationObserver(check).observe(lock, { attributes: true, attributeFilter: ['class'] });
    check();
  }

  /* ---------- تشغيل ---------- */
  function boot() {
    // لو فيه توكن محفوظ: نتأكد منه في الخلفية
    if (token()) {
      api('/api/verify', { token: token() }).then(function (r) { if (!r || !r.ok) clearToken(); }).catch(function () {});
    } else if (savedPhone()) {
      // رقم متفعّل من قبل على نفس المتصفح: افتح أوتوماتيك
      api('/api/entitlement?phone=' + encodeURIComponent(savedPhone()), null, 'GET').then(function (r) {
        if (r && r.ok && r.active) unlockedBy(savedPhone());
      }).catch(function () {});
    }
    watchScreen();
  }

  window.MAHPAY = {
    hasAccess: hasAccess,
    token: token,
    phone: savedPhone,
    clear: function () { clearToken(); try { localStorage.removeItem(PHKEY); } catch (e) {} },
    open: function () { mount(); },
    startWatch: startWatch,
    stopWatch: stopWatch,
    prices: function () { return PRICES; },
    subject: '',
    topic: ''
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
