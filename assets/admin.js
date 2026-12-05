/* 衣碳 v2 · 核销与运营后台 */
(function () {
  'use strict';
  var root = document.getElementById('admin');
  var tab = 'verify';
  var boxFilter = 'all';
  var weights = {}; // 袋码 → 输入重量

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function modal(title, body, acts) {
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="mask"><div class="sheet"><h3>' + title + '</h3><div class="body">' + body + '</div><div class="acts">' + acts + '</div></div></div>';
    return m;
  }
  function closeModal() { document.getElementById('modal').innerHTML = ''; }
  function fmt(ts) { return YT.fmtDate(ts); }
  function esc(s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); }

  /* ---------- 头部 ---------- */
  function head() {
    var d = YT.db(), s = YT.stats();
    return '<div class="head">' +
      '<div><h1>🌿 衣碳 · 运营后台</h1>' +
      '<div class="sub">' + d.meta.school + ' · ' + d.meta.term + ' · ' + (d.meta.sealed ? '假期封箱中' : '正常开放') +
      ' · 在用箱体 ' + s.boxCount + ' 台 · 待核销 ' + s.pending + ' 袋</div></div>' +
      '<div style="display:flex;gap:8px"><a class="btn btn-sm btn-ghost" href="index.html">← 学生端</a>' +
      '<button class="btn btn-sm btn-ghost" id="export">导出季度报告</button></div>' +
      '</div>';
  }

  function nav() {
    var tabs = [['verify', '核销台'], ['dash', '数据看板'], ['orders', '投递单'], ['boxes', '箱体与校历'], ['budget', '权益与预算']];
    return '<div class="nav">' + tabs.map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
    }).join('') + '</div>';
  }

  /* ---------- 核销台 ---------- */
  function viewVerify() {
    var d = YT.db();
    var boxes = d.boxes.filter(function (b) { return b.status !== 'removed'; });
    var list = YT.pendingList(boxFilter === 'all' ? null : boxFilter);
    var rows = list.map(function (b) {
      var u = YT.userOf(b.userId);
      var w = weights[b.code] != null ? weights[b.code] : '';
      return '<tr>' +
        '<td><b style="letter-spacing:1px">' + b.code + '</b></td>' +
        '<td>' + esc(u.name) + '<div class="small muted">' + esc(u.college) + '</div></td>' +
        '<td>' + YT.boxOf(b.boxId).name + '</td>' +
        '<td>' + b.cat + ' · ' + b.pieces + ' 件<div class="small muted">申报 ' + b.declaredKg + ' kg</div></td>' +
        '<td class="small muted">' + fmt(b.createdAt) + '</td>' +
        '<td><input class="input" style="padding:8px 10px;width:96px" data-w="' + b.code + '" value="' + w + '" placeholder="kg" inputmode="decimal"></td>' +
        '<td class="right"><button class="btn btn-sm btn-primary" data-verify="' + b.code + '">核销</button></td>' +
        '<td class="right"><button class="btn btn-sm btn-ghost" data-void="' + b.code + '" style="color:#DC2626">作废</button></td>' +
        '</tr>';
    }).join('');

    return head() + nav() +
      '<div class="panel two">' +
      '<div class="card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">' +
      '<h3 style="font-size:15px">待核销 ' + list.length + ' 袋</h3>' +
      '<div class="seg">' +
      '<button data-box="all" class="' + (boxFilter === 'all' ? 'on' : '') + '">全部箱体</button>' +
      boxes.map(function (b) { return '<button data-box="' + b.id + '" class="' + (boxFilter === b.id ? 'on' : '') + '">' + b.name.split(' · ')[0] + '</button>'; }).join('') +
      '</div></div>' +
      (list.length ? '<table class="tb mt8"><thead><tr><th>袋码</th><th>投递人</th><th>箱体</th><th>品类</th><th>投递时间</th><th>袋重(kg)</th><th></th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div class="empty"><span class="e">✅</span><p>本箱体没有待核销的袋子</p></div>') +
      '<div class="divider"></div>' +
      '<p class="small muted">核销规则：逐袋扫码 → 电子秤称重 → 记录袋重 → 系统按 1 kg = ' + d.meta.ratePerKg + ' 积分到账。初称由核销岗完成，回收商磅单复称，差 &gt; 10% 复核。</p>' +
      '</div>' +

      '<div>' +
      '<div class="card">' +
      '<h3 style="font-size:15px">匿名袋登记</h3>' +
      '<p class="small muted mt8">没绑袋就投进来的衣物：只记箱体总账，不产生个人积分。</p>' +
      '<div class="field mt14"><label>箱体</label><select class="input" id="anon-box">' +
      boxes.map(function (b) { return '<option value="' + b.id + '">' + b.name + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="field"><label>整袋重量（kg）</label><input class="input" id="anon-kg" inputmode="decimal" placeholder="例如 3.4"></div>' +
      '<button class="btn btn-dark btn-block" id="anon-add">登记进箱体总账</button>' +
      '</div>' +
      '<div class="card">' +
      '<h3 style="font-size:15px">今日进度</h3>' +
      '<div class="row"><div class="grow"><div class="t">待核销</div></div><div class="v">' + list.length + ' 袋</div></div>' +
      '<div class="row"><div class="grow"><div class="t">今日已核销</div></div><div class="v">' + todayVerified() + ' 袋</div></div>' +
      '<div class="row"><div class="grow"><div class="t">超 72h 未核销</div></div><div class="v" style="color:' + overdue() + '">' + overdue() + ' 袋</div></div>' +
      '</div>' +
      '</div></div>';
  }

  function todayVerified() {
    var d = YT.db(), s = new Date(); s.setHours(0, 0, 0, 0);
    return d.bags.filter(function (b) { return b.status === 'done' && b.verifiedAt && new Date(b.verifiedAt) >= s; }).length;
  }
  function overdue() {
    var d = YT.db(), lim = Date.now() - 72 * 3600e3;
    return d.bags.filter(function (b) { return b.status === 'pending' && new Date(b.createdAt).getTime() < lim; }).length;
  }

  /* ---------- 看板 ---------- */
  function viewDash() {
    var s = YT.stats(), m = YT.monthly(), cols = YT.byCollege();
    var max = Math.max.apply(null, m.map(function (x) { return x.kg; }).concat([1]));
    var cmax = Math.max.apply(null, cols.map(function (x) { return x.kg; }).concat([1]));
    var d = YT.db();
    var total = d.bags.filter(function (b) { return b.status === 'done' || b.status === 'anon'; }).length;
    var voidRate = total ? Math.round(s.voided / (total + s.voided) * 100) : 0;

    return head() + nav() +
      '<div class="grid3" style="margin-bottom:14px">' +
      stat('累计回收', s.totalKg, 'kg') + stat('本月回收', s.monthKg, 'kg') + stat('累计减排', s.totalCo2, 'kg CO₂e') +
      '</div>' +
      '<div class="grid3" style="margin-bottom:14px">' +
      stat('参与人数', s.people, '人') + stat('待核销', s.pending, '袋') + stat('废单率', voidRate, '%') +
      '</div>' +
      '<div class="panel two">' +
      '<div class="card"><div class="card-title">近 6 个月回收量（kg）</div>' +
      '<div class="bars">' + m.map(function (x, i) {
        return '<div class="b"><div class="vl">' + (x.kg || '') + '</div><div class="bar ' + (i === m.length - 1 ? '' : 'dim') + '" style="height:' + Math.max(4, Math.round(x.kg / max * 100)) + '%"></div><div class="cl">' + x.label + '</div></div>';
      }).join('') + '</div></div>' +
      '<div class="card"><div class="card-title">学院分布（kg）</div>' +
      cols.map(function (c) {
        return '<div class="hbar mt8"><div class="n">' + c.college.toString().replace('学院', '') + '</div><div class="t"><div class="f" style="width:' + Math.round(c.kg / cmax * 100) + '%"></div></div><div class="v">' + c.kg + ' kg</div></div>';
      }).join('') + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-title">给学校的一句话</div>' +
      '<p style="margin-top:8px;font-size:14px">' + d.meta.school + '本季度通过衣碳回收旧衣 <b>' + s.totalKg + ' kg</b>，减排 <b>' + s.totalCo2 + ' kg CO₂e</b>，参与 <b>' + s.people + ' 人</b>，全部投递均有袋级核销记录与箱体照片，可追溯至单次投递。</p>' +
      '<p class="small muted mt8">口径：重量为核销袋重，扣除异物与废单；减排因子 ' + d.meta.factor + ' kg CO₂e/kg（保守取值，估算值）。</p>' +
      '</div>';
  }
  function stat(k, v, u) {
    return '<div class="stat"><div class="k">' + k + '</div><div class="v">' + v + '<small>' + u + '</small></div></div>';
  }

  /* ---------- 投递单 ---------- */
  function viewOrders() {
    var d = YT.db();
    var list = d.bags.slice().sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }).slice(0, 40);
    return head() + nav() +
      '<div class="card"><div class="card-title">最近 40 袋（含匿名袋）</div>' +
      '<table class="tb mt8"><thead><tr><th>袋码</th><th>投递人</th><th>箱体</th><th>品类</th><th>申报</th><th>核销</th><th>状态</th><th>时间</th></tr></thead><tbody>' +
      list.map(function (b) {
        var u = b.userId ? YT.userOf(b.userId) : { name: '匿名', college: '—' };
        var st = b.status === 'done' ? '<span class="chip">已到账</span>' : b.status === 'pending' ? '<span class="chip amber">待核销</span>' : b.status === 'void' ? '<span class="chip red">作废</span>' : '<span class="chip gray">' + b.status + '</span>';
        return '<tr><td style="letter-spacing:1px"><b>' + b.code + '</b></td><td>' + esc(u.name) + '</td><td>' + YT.boxOf(b.boxId).name.split(' · ')[0] + '</td><td>' + b.cat + ' ' + (b.pieces || '') + '</td><td class="num">' + (b.declaredKg || '—') + '</td><td class="num">' + (b.weightKg || '—') + '</td><td>' + st + '</td><td class="small muted">' + fmt(b.createdAt) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---------- 箱体 ---------- */
  function viewBoxes() {
    var d = YT.db();
    return head() + nav() +
      '<div class="panel two">' +
      '<div class="card"><div class="card-title">回收箱</div>' +
      '<table class="tb mt8"><thead><tr><th>箱体</th><th>箱码</th><th>状态</th><th>剩袋</th><th>本周回收</th><th></th></tr></thead><tbody>' +
      d.boxes.map(function (b) {
        var wk = d.bags.filter(function (x) {
          return x.boxId === b.id && (x.status === 'done' || x.status === 'anon') && x.weightKg &&
            new Date(x.createdAt).getTime() > Date.now() - 7 * 864e5;
        }).reduce(function (s, x) { return s + x.weightKg; }, 0);
        return '<tr><td>' + b.name + '</td><td class="small">' + b.code + '</td>' +
          '<td><select class="input" style="padding:5px 8px;width:auto" data-bstatus="' + b.id + '">' +
          ['normal|正常', 'full|已满', 'repair|维修', 'removed|已撤箱'].map(function (o) {
            var kv = o.split('|');
            return '<option value="' + kv[0] + '"' + (b.status === kv[0] ? ' selected' : '') + '>' + kv[1] + '</option>';
          }).join('') + '</select></td>' +
          '<td class="num">' + b.bagStock + '</td><td class="num">' + YT.round(wk, 1) + ' kg</td>' +
          '<td class="right"><button class="btn btn-sm btn-ghost" data-refill="' + b.id + '">补 30 只袋</button></td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="small muted mt8">箱体资产归学校/回收商，平台只发箱码贴纸；箱体上锁，钥匙由核销员持有。</p>' +
      '</div>' +
      '<div class="card"><div class="card-title">校历封箱</div>' +
      '<p class="small muted mt8">放假前 10 天封箱，系统自动拦截扫码并把未核销单推进到封箱日统一处理。</p>' +
      '<div class="row"><div class="grow"><div class="t">当前状态</div><div class="s">' + (d.meta.sealed ? '已封箱 · ' + (d.meta.sealedNote || '') : '开放中') + '</div></div>' +
      '<button class="btn btn-sm ' + (d.meta.sealed ? 'btn-primary' : 'btn-ghost') + '" id="toggle-seal">' + (d.meta.sealed ? '开箱' : '封箱') + '</button></div>' +
      '<div class="divider"></div>' +
      '<div class="field"><label>封箱说明</label><input class="input" id="seal-note" value="' + esc(d.meta.sealedNote || '寒假封箱，开学前 3 天恢复') + '"></div>' +
      '<button class="btn btn-ghost btn-block" id="save-note">保存说明</button>' +
      '</div></div>';
  }

  /* ---------- 权益与预算 ---------- */
  function viewBudget() {
    var d = YT.db(), u = YT.budgetUsed();
    return head() + nav() +
      '<div class="grid3" style="margin-bottom:14px">' +
      stat('本学期预算', u.budget, '元') + stat('已兑付', u.yuan, '元') + stat('预算使用', u.pct, '%') +
      '</div>' +
      '<div class="panel two">' +
      '<div class="card"><div class="card-title">权益库存与兑换</div>' +
      '<table class="tb mt8"><thead><tr><th>权益</th><th>兑付方</th><th>价格</th><th>库存</th><th>已兑</th></tr></thead><tbody>' +
      d.items.map(function (i) {
        var n = d.redemptions.filter(function (r) { return r.itemId === i.id; }).length;
        return '<tr><td>' + i.name + '<div class="small muted">' + i.spec + '</div></td><td class="small">' + i.provider + '</td>' +
          '<td class="num">' + i.price + '</td><td class="num">' + i.stock + '</td><td class="num">' + n + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="divider"></div>' +
      '<p class="small muted">预算公式：可发放积分上限 = 预算 ÷ 0.01。预算 ' + u.budget + ' 元 → 上限 ' + (u.budget / 0.01).toLocaleString() + ' 分 ≈ ' + YT.round(u.budget / 1, 0) + ' kg 旧衣。预算不足时先下调汇率，不允许先发分后找钱。</p>' +
      '</div>' +
      '<div class="card"><div class="card-title">参数配置</div>' +
      '<div class="field mt14"><label>积分汇率（积分 / kg）</label><input class="input" id="cfg-rate" value="' + d.meta.ratePerKg + '" inputmode="numeric"></div>' +
      '<div class="field"><label>减排因子（kg CO₂e / kg）</label><input class="input" id="cfg-factor" value="' + d.meta.factor + '" inputmode="decimal"></div>' +
      '<div class="field"><label>本学期权益预算（元）</label><input class="input" id="cfg-budget" value="' + d.meta.budget + '" inputmode="numeric"></div>' +
      '<div class="field"><label>每人每周投递上限（袋）</label><input class="input" id="cfg-week" value="' + d.meta.weeklyLimit + '" inputmode="numeric"></div>' +
      '<button class="btn btn-primary btn-block" id="save-cfg">保存配置</button>' +
      '<p class="small muted mt8">改汇率只影响之后到账的积分，已到账积分不变。</p>' +
      '</div></div>';
  }

  /* ---------- 导出报告 ---------- */
  function exportReport() {
    var d = YT.db(), s = YT.stats(), m = YT.monthly(), cols = YT.byCollege();
    var lines = [];
    lines.push('# ' + d.meta.school + ' 旧衣回收与碳减排报告');
    lines.push('');
    lines.push('- 学期：' + d.meta.term);
    lines.push('- 生成时间：' + new Date().toLocaleString('zh-CN'));
    lines.push('- 累计回收：' + s.totalKg + ' kg');
    lines.push('- 累计减排：' + s.totalCo2 + ' kg CO₂e（因子 ' + d.meta.factor + ' kg CO₂e/kg，估算值）');
    lines.push('- 参与人数：' + s.people + ' 人；核销袋数：' + s.bags + ' 袋；废单：' + s.voided + ' 袋');
    lines.push('- 在用回收箱：' + s.boxCount + ' 台');
    lines.push('');
    lines.push('## 月度回收量');
    m.forEach(function (x) { lines.push('- ' + x.label + '：' + x.kg + ' kg'); });
    lines.push('');
    lines.push('## 学院分布');
    cols.forEach(function (c) { lines.push('- ' + c.college + '：' + c.kg + ' kg'); });
    lines.push('');
    lines.push('## 口径说明');
    lines.push('1. 重量为袋级核销称重，扣除异物与废单；');
    lines.push('2. 每袋对应唯一袋码与投递人，初称由核销岗完成、回收商磅单复称；');
    lines.push('3. 减排量为估算值，依据方法学 v2026.1，因子保守取值。');
    var txt = lines.join('\n');
    var blob = new Blob([txt], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '衣碳_' + d.meta.school + '_回收报告_' + new Date().toISOString().slice(0, 10) + '.md';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('报告已导出');
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var html = '';
    if (tab === 'verify') html = viewVerify();
    else if (tab === 'dash') html = viewDash();
    else if (tab === 'orders') html = viewOrders();
    else if (tab === 'boxes') html = viewBoxes();
    else html = viewBudget();
    root.innerHTML = '<div class="admin">' + html + '</div>';
    bind();
  }

  function bind() {
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); render(); });
    });
    var ex = document.getElementById('export');
    if (ex) ex.addEventListener('click', exportReport);

    document.querySelectorAll('[data-box]').forEach(function (b) {
      b.addEventListener('click', function () { boxFilter = b.getAttribute('data-box'); render(); });
    });
    document.querySelectorAll('[data-w]').forEach(function (i) {
      i.addEventListener('input', function () { weights[i.getAttribute('data-w')] = i.value; });
    });
    document.querySelectorAll('[data-verify]').forEach(function (b) {
      b.addEventListener('click', function () {
        var code = b.getAttribute('data-verify');
        var w = parseFloat(weights[code]);
        if (!(w > 0)) { toast('请先填写袋重'); return; }
        var r = YT.verifyBag(code, w, '核销员·张老师');
        if (!r.ok) { toast(r.msg); return; }
        delete weights[code];
        toast('袋 ' + code + ' 核销完成，' + r.points + ' 积分已到账');
        render();
      });
    });
    document.querySelectorAll('[data-void]').forEach(function (b) {
      b.addEventListener('click', function () {
        var code = b.getAttribute('data-void');
        modal('作废投递单', '袋 ' + code + ' 作废后不发积分，学生端显示「已作废」并开放申诉。\n\n常见原因：超时未核销、袋内无衣物、重复投递。',
          '<button class="btn btn-ghost" id="v-cancel">取消</button><button class="btn btn-primary" id="v-ok">确认作废</button>');
        document.getElementById('v-cancel').addEventListener('click', closeModal);
        document.getElementById('v-ok').addEventListener('click', function () {
          YT.voidBag(code, '超时未核销'); closeModal(); toast('已作废'); render();
        });
      });
    });

    var anonAdd = document.getElementById('anon-add');
    if (anonAdd) anonAdd.addEventListener('click', function () {
      var kg = parseFloat(document.getElementById('anon-kg').value);
      var boxId = document.getElementById('anon-box').value;
      if (!(kg > 0)) { toast('请输入重量'); return; }
      YT.addAnonymous(boxId, kg);
      toast('已登记 ' + kg + ' kg 到箱体总账');
      render();
    });

    document.querySelectorAll('[data-bstatus]').forEach(function (s) {
      s.addEventListener('change', function () {
        var d = YT.db(), id = s.getAttribute('data-bstatus');
        d.boxes.forEach(function (b) { if (b.id === id) b.status = s.value; });
        YT.save(d); toast('箱体状态已更新'); render();
      });
    });
    document.querySelectorAll('[data-refill]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = YT.db(), id = b.getAttribute('data-refill');
        d.boxes.forEach(function (x) { if (x.id === id) x.bagStock += 30; });
        YT.save(d); toast('已补 30 只袋'); render();
      });
    });

    var seal = document.getElementById('toggle-seal');
    if (seal) seal.addEventListener('click', function () {
      var d = YT.db();
      d.meta.sealed = !d.meta.sealed;
      YT.save(d); toast(d.meta.sealed ? '已封箱' : '已开箱'); render();
    });
    var note = document.getElementById('save-note');
    if (note) note.addEventListener('click', function () {
      var d = YT.db();
      d.meta.sealedNote = document.getElementById('seal-note').value;
      YT.save(d); toast('已保存'); render();
    });

    var cfg = document.getElementById('save-cfg');
    if (cfg) cfg.addEventListener('click', function () {
      var d = YT.db();
      d.meta.ratePerKg = Math.max(1, parseInt(document.getElementById('cfg-rate').value, 10) || 100);
      d.meta.factor = Math.max(0.1, parseFloat(document.getElementById('cfg-factor').value) || 3);
      d.meta.budget = Math.max(0, parseInt(document.getElementById('cfg-budget').value, 10) || 0);
      d.meta.weeklyLimit = Math.max(1, parseInt(document.getElementById('cfg-week').value, 10) || 3);
      YT.save(d); toast('配置已保存'); render();
    });
  }

  render();
})();