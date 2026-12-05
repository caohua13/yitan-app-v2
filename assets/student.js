/* 衣碳 v2 · 学生端（微信小程序形态的 H5 演示） */
(function () {
  'use strict';
  var root = document.getElementById('app');
  var state = { boxId: null, code: null, cat: '上装', pieces: 2 };

  /* ---------- 通用 UI ---------- */
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2000);
  }
  function modal(title, body, acts) {
    var m = document.getElementById('modal');
    m.innerHTML =
      '<div class="mask" data-close="1"><div class="sheet">' +
      '<h3>' + title + '</h3><div class="body">' + body + '</div>' +
      '<div class="acts">' + (acts || '<button class="btn btn-primary" data-close="1">知道了</button>') + '</div>' +
      '</div></div>';
    m.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function (e) { if (e.target === b) m.innerHTML = ''; });
    });
    return m;
  }
  function closeModal() { document.getElementById('modal').innerHTML = ''; }

  var fmt = YT.fmtDate;

  /* ---------- 组件 ---------- */
  function statusChip(b) {
    if (b.status === 'pending') return '<span class="chip amber">待核销</span>';
    if (b.status === 'done') return '<span class="chip">已到账</span>';
    if (b.status === 'void') return '<span class="chip red">已作废</span>';
    return '<span class="chip gray">' + b.status + '</span>';
  }

  function topbar() {
    var u = YT.me();
    return '<div class="topbar">' +
      '<div class="brand"><span class="leaf">🌿</span>衣碳</div>' +
      '<div class="me"><span class="avatar">' + u.avatar + '</span>' + u.name + ' · ' + u.college.replace('学院', '') + '</div>' +
      '</div>';
  }

  function tabbar(active) {
    var tabs = [
      { k: 'home', i: '🏠', t: '首页' },
      { k: 'carbon', i: '📊', t: '碳账' },
      { k: 'scan', i: '＋', t: '投递', fab: true },
      { k: 'store', i: '🎁', t: '权益' },
      { k: 'me', i: '👤', t: '我的' }
    ];
    return '<div class="tabbar">' + tabs.map(function (x) {
      if (x.fab) {
        return '<a class="tab fabwrap" href="#/scan"><span class="i">＋</span><span>' + x.t + '</span></a>';
      }
      return '<a class="tab ' + (active === x.k ? 'on' : '') + '" href="#/' + x.k + '">' +
        '<span class="i">' + x.i + '</span>' + x.t + '</a>';
    }).join('') + '</div>';
  }

  /* ---------- 首页 ---------- */
  function viewHome() {
    var t = YT.myTotals(), s = YT.stats(), d = YT.db();
    var kwh = Math.round(t.co2 / 0.58);
    var pending = YT.myBags().filter(function (b) { return b.status === 'pending'; });
    var nextItem = d.items.filter(function (i) { return i.price <= t.balance; })[0];

    return topbar() +
      '<div class="screen">' +
      '<div class="hero">' +
      '<div class="label">累计碳减排</div>' +
      '<div class="big">' + t.co2 + '<small>kg CO₂e</small></div>' +
      '<div class="sub">≈ ' + kwh + ' 度电 · 投递 ' + t.kg + ' kg 旧衣 · ' + t.count + ' 次</div>' +
      '<div class="row2">' +
      '<div><b>' + s.monthKg + ' kg</b><span>全校本月回收</span></div>' +
      '<div><b>' + s.people + ' 人</b><span>累计参与</span></div>' +
      '<div><b>' + s.boxCount + ' 台</b><span>在用回收箱</span></div>' +
      '</div></div>' +

      '<div style="height:14px"></div>' +

      '<button class="cta" id="go-scan">' +
      '<span class="ico">📷</span>' +
      '<span style="flex:1"><b>扫码投递</b><span>取袋 → 绑袋 → 投入，3 步完成</span></span>' +
      '<span style="font-size:20px;opacity:.7">›</span>' +
      '</button>' +

      '<div style="height:14px"></div>' +

      '<div class="grid2">' +
      '<div class="stat"><div class="k">我的积分</div><div class="v">' + t.balance + '<small>分 ≈ ' + YT.yuan(t.balance) + ' 元</small></div></div>' +
      '<div class="stat"><div class="k">待核销</div><div class="v">' + pending.length + '<small>袋</small></div></div>' +
      '</div>' +

      (pending.length ? pendingCard(pending[0]) : '') +

      '<div class="card">' +
      '<div class="card-title">可以换了</div>' +
      (nextItem
        ? '<div class="row" style="padding-top:10px"><div class="grow"><div class="t">' + nextItem.name + '</div><div class="s">' + nextItem.price + ' 分 · ' + nextItem.provider + '</div></div><a class="btn btn-sm btn-ghost" href="#/store">去看看</a></div>'
        : '<div class="row" style="padding-top:10px"><div class="grow"><div class="t">还差一点积分</div><div class="s">再投一袋旧衣就能兑换打印券</div></div><a class="btn btn-sm btn-ghost" href="#/scan">去投递</a></div>') +
      '</div>' +

      '<div class="card">' +
      '<div class="card-title">本校动态</div>' +
      '<div class="row" style="padding-top:10px"><div class="grow"><div class="t">本季度已回收 ' + s.totalKg + ' kg</div><div class="s">减排 ' + s.totalCo2 + ' kg CO₂e · 去向每季度公示</div></div></div>' +
      '<div class="row"><div class="grow"><div class="t">' + (d.meta.sealed ? '假期封箱中' : '回收箱正常开放') + '</div><div class="s">' + (d.meta.sealed ? d.meta.sealedNote || '开学前 3 天恢复' : '7 栋 · 3 栋 · 5 栋 共 ' + s.boxCount + ' 台') + '</div></div><span class="chip gray">' + (d.meta.term) + '</span></div>' +
      '</div>' +

      '<p class="small muted" style="text-align:center;padding:4px 0 10px">每一次投递都有记录，每季度公布全校旧衣去向</p>' +
      '</div>' + tabbar('home');
  }

  function pendingCard(b) {
    return '<div class="card tight">' +
      '<div class="row" style="padding:2px 0"><div class="grow">' +
      '<div class="t">袋 <b style="letter-spacing:1px">' + b.code + '</b> 等待核销</div>' +
      '<div class="s">' + YT.boxOf(b.boxId).name + ' · ' + fmt(b.createdAt) + ' · 预计 3 天内到账</div>' +
      '</div><a class="btn btn-sm btn-ghost" href="#/record/' + b.code + '">查看</a></div>' +
      '</div>';
  }

  /* ---------- 投递 ---------- */
  function viewScan() {
    var d = YT.db();
    if (d.meta.sealed) {
      return topbar() + '<div class="screen"><div class="card"><div class="empty"><span class="e">❄️</span>' +
        '<h3>假期封箱中</h3><p style="margin-top:6px">' + (d.meta.sealedNote || '开学前 3 天恢复投递，已投的单据会在封箱日统一核销') + '</p></div></div></div>' + tabbar('scan');
    }
    if (!state.code) return scanStep1();
    return scanStep2();
  }

  function scanStep1() {
    var d = YT.db();
    var wk = YT.weekCount();
    return topbar() +
      '<div class="screen">' +
      '<div class="card">' +
      '<h2 style="font-size:17px">第一步 · 取一只袋</h2>' +
      '<p class="small muted" style="margin-top:4px">袋是计量单位：一只袋 = 一次投递。袋身印着唯一袋码，投完由核销员逐袋称重。</p>' +
      '<div class="mt14"></div>' +
      d.boxes.filter(function (b) { return b.status !== 'removed'; }).map(function (b) {
        var dis = b.status !== 'normal' || b.bagStock <= 0 || wk >= d.meta.weeklyLimit;
        return '<div class="row"><div class="grow"><div class="t">' + b.name + '</div>' +
          '<div class="s">' + b.code + ' · 剩袋 ' + b.bagStock + ' 只' +
          (b.status === 'full' ? ' · <span style="color:#DC2626">已满</span>' : '') +
          (b.status === 'repair' ? ' · <span style="color:#DC2626">维修中</span>' : '') + '</div></div>' +
          '<button class="btn btn-sm ' + (dis ? 'btn-ghost' : 'btn-primary') + '" data-box="' + b.id + '" ' + (dis ? 'disabled' : '') + '>取袋</button></div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<p class="small muted">本周已投 ' + wk + ' / ' + d.meta.weeklyLimit + ' 袋。每只袋限 1–8 件、单袋不超过 15 kg。</p>' +
      '</div>' +
      '<div class="card tight"><div class="row" style="padding:2px 0"><div class="grow"><div class="t">为什么不能直接扫码到账？</div>' +
      '<div class="s">积分要等核销员称重后才到账。这样把箱码拍照发群里也刷不到分——没有袋、没有重量，就没有积分。</div></div></div></div>' +
      '</div>' + tabbar('scan');
  }

  function scanStep2() {
    var d = YT.db();
    var box = YT.boxOf(state.boxId);
    return topbar() +
      '<div class="screen">' +
      '<div class="card">' +
      '<div class="card-title">已取袋 · 请把它和衣服一起投进 ' + box.name + '</div>' +
      '<div style="display:flex;align-items:center;gap:14px;margin:14px 0 6px">' +
      '<div style="flex:1"><div style="font-size:12px;color:var(--muted)">袋码</div>' +
      '<div style="font-size:26px;font-weight:800;letter-spacing:3px">' + state.code + '</div></div>' +
      '<div style="font-size:38px">🛍️</div>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="field"><label>品类</label><div class="seg">' +
      YT.CATS.map(function (c) {
        return '<button data-cat="' + c + '" class="' + (state.cat === c ? 'on' : '') + '">' + c + '</button>';
      }).join('') + '</div></div>' +
      '<div class="field"><label>件数（近似重量 ' + YT.round(state.pieces * YT.CAT_KG[state.cat], 1) + ' kg）</label>' +
      '<div class="stepper"><button data-p="-1">−</button><span class="num">' + state.pieces + '</span><button data-p="1">＋</button>' +
      '<span class="small muted">袋</span></div></div>' +
      '<button class="btn btn-primary btn-block" id="bind">投进箱子，等待核销</button>' +
      '<p class="small muted" style="text-align:center;margin-top:10px">提交后进入「待核销」，核销员称重后积分到账，通常 3 天内</p>' +
      '</div>' +
      '<div class="card tight"><div class="row" style="padding:2px 0"><div class="grow"><div class="t">本次最多可得 ' + YT.pts(YT.round(state.pieces * YT.CAT_KG[state.cat], 1)) + ' 积分</div>' +
      '<div class="s">按申报重量预估，最终以核销称重为准</div></div></div></div>' +
      '</div>' + tabbar('scan');
  }

  /* ---------- 单据列表 ---------- */
  function viewRecords() {
    var list = YT.myBags();
    return topbar() + '<div class="screen">' +
      '<h2 style="font-size:19px;margin:6px 0 12px">我的投递</h2>' +
      (list.length ? '<div class="card">' + list.map(function (b) {
        return '<a class="row" href="#/record/' + b.code + '">' +
          '<div class="grow"><div class="t">袋 ' + b.code + ' · ' + (b.cat || '未申报') + ' ' + b.pieces + ' 件</div>' +
          '<div class="s">' + YT.boxOf(b.boxId).name + ' · ' + fmt(b.createdAt) + '</div></div>' +
          statusChip(b) + '<span class="chev">›</span></a>';
      }).join('') + '</div>' : '<div class="card"><div class="empty"><span class="e">📦</span><p>还没有投递记录</p><a class="btn btn-sm btn-primary mt8" href="#/scan">去投第一袋</a></div></div>') +
      '</div>' + tabbar('none');
  }

  /* ---------- 单据详情 ---------- */
  function viewRecord(code) {
    var b = YT.myBags().filter(function (x) { return x.code === code; })[0];
    if (!b) return topbar() + '<div class="screen"><div class="card"><div class="empty"><span class="e">🔍</span><p>没有找到这袋</p></div></div></div>' + tabbar('none');
    var done = b.status === 'done', pend = b.status === 'pending', vd = b.status === 'void';
    var steps = [
      { l: '绑袋', d: true, t: fmt(b.createdAt) },
      { l: '待清运', d: true, t: pend ? '排队中' : fmt(b.createdAt) },
      { l: '称重核销', d: done, t: done ? fmt(b.verifiedAt) : (vd ? '已作废' : '等待中') },
      { l: '积分到账', d: done, t: done ? '+' + YT.pts(b.weightKg) : '—' }
    ];
    return topbar() + '<div class="screen">' +
      '<div class="card">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start">' +
      '<div><div class="card-title">投递单</div><div style="font-size:22px;font-weight:800;letter-spacing:2px">' + b.code + '</div></div>' +
      statusChip(b) + '</div>' +
      '<div class="steps" style="margin-top:18px">' + steps.map(function (s, i) {
        var cls = s.d ? 'done' : (i === 2 && pend ? 'cur' : '');
        return '<div class="step ' + cls + '"><div class="dot">' + (s.d ? '✓' : (i + 1)) + '</div>' +
          '<div class="lbl">' + s.l + '</div><div class="tm">' + s.t + '</div></div>';
      }).join('') + '</div>' +
      '<div class="divider"></div>' +
      '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">回收箱</div><div class="t">' + YT.boxOf(b.boxId).name + '</div></div></div>' +
      '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">品类 · 件数</div><div class="t">' + (b.cat || '—') + ' · ' + b.pieces + ' 件</div></div></div>' +
      '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">申报重量</div><div class="t">' + (b.declaredKg || 0) + ' kg</div></div></div>' +
      '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">核销重量（袋重）</div><div class="t">' + (b.weightKg ? b.weightKg + ' kg' : '—') + '</div></div>' +
      (b.weightKg ? '<div class="v" style="color:var(--a700)">' + YT.pts(b.weightKg) + ' 分</div>' : '') + '</div>' +
      (b.verifiedAt ? '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">核销员</div><div class="t">' + (b.verifier || '—') + ' · ' + fmt(b.verifiedAt) + '</div></div></div>' : '') +
      (b.note ? '<div class="row" style="padding:6px 0"><div class="grow"><div class="s">备注</div><div class="t">' + b.note + '</div></div></div>' : '') +
      '</div>' +
      (pend ? '<div class="card tight"><div class="row" style="padding:2px 0"><div class="grow"><div class="t">还没核销？</div><div class="s">超过 7 天会自动作废，可申诉</div></div><button class="btn btn-sm btn-ghost" id="appeal">申诉</button></div></div>' : '') +
      (done ? '<div class="card tight"><div class="row" style="padding:2px 0"><div class="grow"><div class="t">这袋换算成 ' + YT.co2(b.weightKg) + ' kg CO₂e</div><div class="s">≈ ' + Math.round(YT.co2(b.weightKg) / 0.58) + ' 度电的排放量</div></div></div></div>' : '') +
      '</div>' + tabbar('none');
  }

  /* ---------- 权益 ---------- */
  function viewStore() {
    var t = YT.myTotals(), d = YT.db();
    var mine = YT.myRedemptions();
    return topbar() + '<div class="screen">' +
      '<div class="card" style="background:linear-gradient(135deg,#FFF8E8,#FFEFC9);box-shadow:0 6px 18px rgba(245,158,11,.12)">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end">' +
      '<div><div class="card-title" style="color:#9A6B00">可用积分</div>' +
      '<div style="font-size:32px;font-weight:800;color:#8A5A00">' + t.balance + '<small style="font-size:13px;font-weight:600"> 分</small></div>' +
      '<div class="small" style="color:#A0741F">≈ ' + YT.yuan(t.balance) + ' 元等值权益 · 累计获得 ' + t.earned + ' 分</div></div>' +
      '<div style="font-size:36px">🎁</div></div>' +
      '<div class="divider" style="background:#F5E3B3"></div>' +
      '<p class="small" style="color:#8A6100">1 kg 旧衣 = 100 积分 = 1 元等值权益。券由校内商家与回收商提供，平台不经手资金。</p>' +
      '</div>' +

      '<div class="item-grid">' + d.items.map(function (i) {
        var ok = t.balance >= i.price && i.stock > 0;
        return '<div class="item">' +
          '<div class="thumb">' + (i.tag === '文创' ? '👜' : i.tag === '高频' ? '🖨️' : '☕') + '</div>' +
          '<div class="nm">' + i.name + '</div><div class="sp">' + i.spec + '</div>' +
          '<div class="pr">' + i.price + '<small> 分</small></div>' +
          (i.hot ? '<span class="chip amber ex">热门</span>' : '') +
          '<button class="btn btn-sm ' + (ok ? 'btn-primary' : 'btn-ghost') + ' w100 mt8" data-redeem="' + i.id + '" ' + (ok ? '' : 'disabled') + '>' +
          (i.stock <= 0 ? '已兑完' : ok ? '兑换' : '差 ' + (i.price - t.balance) + ' 分') + '</button>' +
          '</div>';
      }).join('') + '</div>' +

      '<div class="card mt14"><div class="card-title">我的兑换</div>' +
      (mine.length ? mine.map(function (r) {
        var it = YT.itemOf(r.itemId);
        return '<div class="row"><div class="grow"><div class="t">' + it.name + '</div>' +
          '<div class="s">' + fmt(r.ts) + ' · ' + r.points + ' 分</div></div>' +
          (r.status === 'used'
            ? '<span class="chip gray">已使用</span>'
            : '<button class="btn btn-sm btn-ghost" data-code="' + r.code + '" data-nm="' + it.name + '">核销码 ' + r.code + '</button>') +
          '</div>';
      }).join('') : '<div class="empty" style="padding:22px 0"><p>还没有兑换过</p></div>') +
      '</div>' +

      '<p class="small muted" style="text-align:center;padding:8px 0 4px">积分按学年有效，学年末清零前会提醒清仓兑换</p>' +
      '</div>' + tabbar('store');
  }

  /* ---------- 碳账 ---------- */
  function viewCarbon() {
    var t = YT.myTotals(), s = YT.stats();
    var m = YT.monthly(), max = Math.max.apply(null, m.map(function (x) { return x.kg; }).concat([1]));
    var cats = YT.byCat(), catMax = Math.max.apply(null, cats.map(function (c) { return c.kg; }).concat([1]));
    var myCats = {};
    YT.myBags().forEach(function (b) {
      if (b.status === 'done' && b.weightKg) myCats[b.cat] = (myCats[b.cat] || 0) + b.weightKg;
    });
    var myList = Object.keys(myCats).map(function (k) { return { cat: k, kg: YT.round(myCats[k], 1) }; }).sort(function (a, b) { return b.kg - a.kg; });
    var myMax = Math.max.apply(null, myList.map(function (c) { return c.kg; }).concat([1]));

    return topbar() + '<div class="screen">' +
      '<h2 style="font-size:19px;margin:6px 0 12px">我的碳账</h2>' +
      '<div class="grid3">' +
      '<div class="stat"><div class="k">累计减排</div><div class="v">' + t.co2 + '<small>kg</small></div></div>' +
      '<div class="stat"><div class="k">旧衣</div><div class="v">' + t.kg + '<small>kg</small></div></div>' +
      '<div class="stat"><div class="k">投递</div><div class="v">' + t.count + '<small>次</small></div></div>' +
      '</div>' +
      '<div class="card"><div class="card-title">全校近 6 个月回收（kg）</div>' +
      '<div class="bars">' + m.map(function (x, i) {
        var h = Math.max(4, Math.round(x.kg / max * 100));
        return '<div class="b"><div class="vl">' + (x.kg || '') + '</div>' +
          '<div class="bar ' + (i === m.length - 1 ? '' : 'dim') + '" style="height:' + h + '%"></div>' +
          '<div class="cl">' + x.label + '</div></div>';
      }).join('') + '</div>' +
      '<p class="small muted mt8">本月全校 ' + s.monthKg + ' kg · 参与 ' + s.people + ' 人</p>' +
      '</div>' +

      '<div class="card"><div class="card-title">我的品类构成</div>' +
      (myList.length ? myList.map(function (c) {
        return '<div class="hbar mt8"><div class="n">' + c.cat + '</div><div class="t"><div class="f" style="width:' + Math.round(c.kg / myMax * 100) + '%"></div></div><div class="v">' + c.kg + ' kg</div></div>';
      }).join('') : '<div class="empty" style="padding:18px 0"><p>还没有已核销的投递</p></div>') +
      '</div>' +

      '<div class="card"><div class="card-title">全校品类构成</div>' +
      cats.slice(0, 5).map(function (c) {
        return '<div class="hbar mt8"><div class="n">' + c.cat + '</div><div class="t"><div class="f" style="width:' + Math.round(c.kg / catMax * 100) + '%"></div></div><div class="v">' + c.kg + ' kg</div></div>';
      }).join('') +
      '</div>' +

      '<div class="card tight"><div class="row" style="padding:2px 0"><div class="grow"><div class="t">这个数字怎么来的</div>' +
      '<div class="s">' + YT.db().meta.factor + ' kg CO₂e / kg 旧衣（保守取值），按实际核销重量计算，属估算值</div></div></div></div>' +
      '</div>' + tabbar('carbon');
  }

  /* ---------- 我的 ---------- */
  function viewMe() {
    var u = YT.me(), d = YT.db(), t = YT.myTotals();
    return topbar() + '<div class="screen">' +
      '<div class="card">' +
      '<div style="display:flex;gap:13px;align-items:center">' +
      '<div class="avatar" style="width:52px;height:52px;font-size:19px">' + u.avatar + '</div>' +
      '<div><div style="font-size:17px;font-weight:750">' + u.name + '</div>' +
      '<div class="small muted">' + u.college + ' · ' + u.room + ' · ' + u.sid + '</div></div></div>' +
      '<div class="grid3 mt14">' +
      '<div class="stat" style="box-shadow:none;background:var(--a50)"><div class="k">积分</div><div class="v">' + t.balance + '</div></div>' +
      '<div class="stat" style="box-shadow:none;background:var(--a50)"><div class="k">投递</div><div class="v">' + t.count + '</div></div>' +
      '<div class="stat" style="box-shadow:none;background:var(--a50)"><div class="k">减排</div><div class="v">' + t.co2 + '</div></div>' +
      '</div></div>' +

      '<div class="card"><div class="card-title">演示：切换学生身份</div>' +
      '<div class="seg mt8">' + d.users.map(function (x) {
        return '<button data-user="' + x.id + '" class="' + (x.id === u.id ? 'on' : '') + '">' + x.name + '</button>';
      }).join('') + '</div>' +
      '<p class="small muted mt8">换个人看看不同积分与投递记录。数据存在本机浏览器。</p></div>' +

      '<div class="card"><div class="card-title">我的投递</div>' +
      '<a class="row" href="#/records"><div class="grow"><div class="t">全部投递记录</div><div class="s">' + t.count + ' 次已核销 · ' + t.pending + ' 袋待核销</div></div><span class="chev">›</span></a>' +
      '<div class="row"><div class="grow"><div class="t">积分明细</div><div class="s">获得 ' + t.earned + ' · 已用 ' + t.spent + ' · 余额 ' + t.balance + '</div></div></div>' +
      '<div class="row"><div class="grow"><div class="t">积分有效期</div><div class="s">' + d.meta.term + ' 内有效，学年末清零</div></div></div>' +
      '</div>' +

      '<div class="card"><div class="card-title">关于</div>' +
      '<div class="row"><div class="grow"><div class="t">衣碳 · 校园旧衣回收台账</div><div class="s">每一袋都有记录，每季度公示去向</div></div><span class="chip gray">v2.0</span></div>' +
      '<div class="row"><div class="grow"><div class="t">碳排因子</div><div class="s">' + d.meta.factor + ' kg CO₂e/kg · 估算值，依据方法学 v2026.1</div></div></div>' +
      '</div>' +

      '<a class="btn btn-ghost btn-block" href="admin.html" style="margin-bottom:12px">进入核销 / 运营后台 →</a>' +
      '<button class="btn btn-ghost btn-block" id="reset" style="color:var(--red)">重置演示数据</button>' +
      '<p class="small muted" style="text-align:center;padding:12px 0">演示版 · 数据仅存于本机浏览器</p>' +
      '</div>' + tabbar('me');
  }

  /* ---------- 路由 ---------- */
  function route() {
    var h = (location.hash || '#/home').replace('#', '');
    var parts = h.split('/').filter(Boolean);
    var page = parts[0] || 'home';
    var html = '';
    if (page === 'home') html = viewHome();
    else if (page === 'scan') html = viewScan();
    else if (page === 'records') html = viewRecords();
    else if (page === 'record') html = viewRecord(parts[1]);
    else if (page === 'store') html = viewStore();
    else if (page === 'carbon') html = viewCarbon();
    else if (page === 'me') html = viewMe();
    else html = viewHome();

    root.innerHTML = html;
    window.scrollTo(0, 0);
    bind();
  }

  /* ---------- 事件 ---------- */
  function bind() {
    var goScan = document.getElementById('go-scan');
    if (goScan) goScan.addEventListener('click', function () { location.hash = '#/scan'; });

    document.querySelectorAll('[data-box]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = YT.takeBag(b.getAttribute('data-box'));
        if (!r.ok) { toast(r.msg); return; }
        state.boxId = b.getAttribute('data-box'); state.code = r.code; state.cat = '上装'; state.pieces = 2;
        route();
        toast('已取袋 ' + r.code);
      });
    });

    document.querySelectorAll('[data-cat]').forEach(function (b) {
      b.addEventListener('click', function () { state.cat = b.getAttribute('data-cat'); route(); });
    });
    document.querySelectorAll('[data-p]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = state.pieces + parseInt(b.getAttribute('data-p'), 10);
        state.pieces = Math.max(1, Math.min(8, n)); route();
      });
    });

    var bindBtn = document.getElementById('bind');
    if (bindBtn) bindBtn.addEventListener('click', function () {
      var r = YT.bindBag(state.code, state.cat, state.pieces);
      if (!r.ok) { toast(r.msg); return; }
      var code = state.code;
      state.code = null; state.boxId = null;
      modal('投递成功',
        '袋码 <b style="letter-spacing:2px">' + code + '</b>\n' + state.cat + ' ' + state.pieces + ' 件 · 预估 ' + YT.pts(r.bag.declaredKg) + ' 积分\n\n请把袋口扎紧再投入箱内。\n核销员称重后积分到账，通常 3 天内。',
        '<button class="btn btn-ghost" id="m-again">再投一袋</button><button class="btn btn-primary" id="m-ok">看我的记录</button>');
      var m = document.getElementById('modal');
      m.querySelector('#m-again').addEventListener('click', function () { closeModal(); location.hash = '#/scan'; route(); });
      m.querySelector('#m-ok').addEventListener('click', function () { closeModal(); location.hash = '#/record/' + code; route(); });
    });

    var appeal = document.getElementById('appeal');
    if (appeal) appeal.addEventListener('click', function () {
      modal('提交申诉', '我们会核对核销记录与箱体照片，3 个工作日内答复。\n超时未裁定默认按你的申报计算。',
        '<button class="btn btn-ghost" data-close="1">取消</button><button class="btn btn-primary" id="ap-ok">确定申诉</button>');
      document.getElementById('ap-ok').addEventListener('click', function () { closeModal(); toast('申诉已提交，3 个工作日内答复'); });
    });

    document.querySelectorAll('[data-redeem]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-redeem');
        var d = YT.db(), it = d.items.filter(function (x) { return x.id === id; })[0];
        modal('确认兑换', '用 <b>' + it.price + ' 积分</b> 兑换「' + it.name + '」？\n' + it.provider + ' · 兑换后生成核销码，到店出示即可。',
          '<button class="btn btn-ghost" data-close="1">再想想</button><button class="btn btn-primary" id="rd-ok">确认兑换</button>');
        document.getElementById('rd-ok').addEventListener('click', function () {
          var r = YT.redeem(id);
          if (!r.ok) { closeModal(); toast(r.msg); return; }
          modal('兑换成功 🎉',
            '<div style="text-align:center;font-size:34px;font-weight:800;letter-spacing:6px;padding:6px 0">' + r.redemption.code + '</div>' +
            '<p style="text-align:center" class="small muted">到「' + it.provider + '」出示此码核销</p>',
            '<button class="btn btn-primary" id="rd-done">好</button>');
          document.getElementById('rd-done').addEventListener('click', function () { closeModal(); route(); });
        });
      });
    });

    document.querySelectorAll('[data-code]').forEach(function (b) {
      b.addEventListener('click', function () {
        modal(b.getAttribute('data-nm'), '<div style="text-align:center;font-size:34px;font-weight:800;letter-spacing:6px;padding:6px 0">' +
          b.getAttribute('data-code') + '</div><p class="small muted" style="text-align:center">到店出示给店员核销</p>');
      });
    });

    document.querySelectorAll('[data-user]').forEach(function (b) {
      b.addEventListener('click', function () {
        YT.setMe(b.getAttribute('data-user'));
        toast('已切换为 ' + YT.me().name);
        route();
      });
    });

    var reset = document.getElementById('reset');
    if (reset) reset.addEventListener('click', function () {
      modal('重置演示数据', '会清空本机所有投递、积分与兑换记录，回到初始状态。',
        '<button class="btn btn-ghost" data-close="1">取消</button><button class="btn primary btn-primary" id="rs-ok">确认重置</button>');
      document.getElementById('rs-ok').addEventListener('click', function () {
        YT.reset(); closeModal(); location.hash = '#/home'; route(); toast('已重置');
      });
    });
  }

  window.addEventListener('hashchange', route);
  route();
})();