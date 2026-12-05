/* 衣碳 v2 · 数据层（纯前端，localStorage 持久化，用于演示与验收） */
(function (global) {
  'use strict';

  var KEY = 'yitan_v2_db';
  var ME_KEY = 'yitan_me';
  var SEED = 20261205;

  /* ---------- 小工具 ---------- */
  function rand() { // 线性同余，保证每次种子数据一致（方便截图/演示）
    SEED = (SEED * 1103515245 + 12345) % 2147483648;
    return SEED / 2147483648;
  }
  function pick(a) { return a[Math.floor(rand() * a.length)]; }
  function uid(p) { return p + '_' + Math.random().toString(36).slice(2, 8); }
  function day(offset) { var d = new Date(); d.setDate(d.getDate() - offset); return d; }
  function iso(d) { return d.toISOString(); }
  function fmtDate(ts) {
    var d = new Date(ts), n = new Date();
    var sameDay = d.toDateString() === n.toDateString();
    var hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    if (sameDay) return '今天 ' + hh + ':' + mm;
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hh + ':' + mm;
  }
  function round(n, p) { var f = Math.pow(10, p || 1); return Math.round(n * f) / f; }

  /* ---------- 种子数据 ---------- */
  var CATS = ['上装', '裤装', '外套', '鞋', '被褥', '其他'];
  var CAT_KG = { '上装': 0.4, '裤装': 0.5, '外套': 1.1, '鞋': 0.8, '被褥': 2.6, '其他': 0.5 };

  function seed() {
    var users = [
      { id: 'u1', name: '张晓雨', sid: '2023011207', college: '环境学院', room: '7栋 302', avatar: '张', isNew: false },
      { id: 'u2', name: '李子涵', sid: '2023020811', college: '材料学院', room: '3栋 101', avatar: '李', isNew: false },
      { id: 'u3', name: '王浩然', sid: '2023011215', college: '环境学院', room: '7栋 305', avatar: '王', isNew: false },
      { id: 'u4', name: '陈思远', sid: '2024030922', college: '机械学院', room: '3栋 202', avatar: '陈', isNew: false },
      { id: 'u5', name: '刘一诺', sid: '2023040518', college: '外语学院', room: '5栋 110', avatar: '刘', isNew: false },
      { id: 'u6', name: '赵明轩', sid: '2023011203', college: '环境学院', room: '7栋 301', avatar: '赵', isNew: false },
      { id: 'u7', name: '孙悦', sid: '2023020844', college: '材料学院', room: '3栋 105', avatar: '孙', isNew: false },
      { id: 'u8', name: '周雨桐', sid: '2024051009', college: '机械学院', room: '5栋 201', avatar: '周', isNew: true }
    ];

    var boxes = [
      { id: 'b1', code: 'BOX-07-01', name: '7 栋 · 一层大厅', status: 'normal', bagStock: 46 },
      { id: 'b2', code: 'BOX-03-01', name: '3 栋 · 门厅', status: 'normal', bagStock: 38 },
      { id: 'b3', code: 'BOX-05-01', name: '5 栋 · 侧门', status: 'normal', bagStock: 12 }
    ];

    var items = [
      { id: 'i1', name: '图书馆打印券', spec: 'A4 黑白 50 页', price: 100, provider: '图书馆自助打印', tag: '高频', stock: 200, hot: true },
      { id: 'i2', name: '洗衣房 8 折券', spec: '单次洗衣', price: 150, provider: '校洗衣房', tag: '生活', stock: 120, hot: true },
      { id: 'i3', name: '校园咖啡中杯券', spec: '美式 / 拿铁', price: 200, provider: '拾光咖啡', tag: '生活', stock: 60, hot: false },
      { id: 'i4', name: '再生帆布袋', spec: '再生棉 · 校园限定', price: 280, provider: '回收商文创', tag: '文创', stock: 30, hot: false },
      { id: 'i5', name: '再生棉 T 恤', spec: '旧衣再生纤维', price: 350, provider: '回收商文创', tag: '文创', stock: 18, hot: false }
    ];

    var bags = [];
    var bagCode = function (i) { return 'Y' + (1000 + i * 37).toString(36).toUpperCase().slice(-2) + (7919 * (i + 1) % 977); };

    // 历史 120 天：已核销记录
    var n = 0;
    for (var d = 120; d >= 3; d--) {
      if (rand() > 0.42) continue;
      var cnt = 1 + Math.floor(rand() * 3);
      for (var k = 0; k < cnt; k++) {
        var u = pick(users), bx = pick(boxes);
        var cat = pick(CATS);
        var pieces = 1 + Math.floor(rand() * 4);
        var declared = round(pieces * CAT_KG[cat] * (0.8 + rand() * 0.5), 1);
        var weight = round(declared * (0.75 + rand() * 0.5), 1);
        var ts = day(d);
        ts.setHours(7 + Math.floor(rand() * 13), Math.floor(rand() * 60), 0, 0);
        bags.push({
          code: String(bagCode(n++)), boxId: bx.id, userId: u.id, cat: cat, pieces: pieces,
          declaredKg: declared, weightKg: weight, status: 'done',
          createdAt: iso(ts), verifiedAt: iso(ts), verifier: '核销员·青协',
          note: ''
        });
      }
    }

    // 待核销（今天早上投的）
    var pend = [
      { userId: 'u1', boxId: 'b1', cat: '外套', pieces: 3, h: 8 },
      { userId: 'u2', boxId: 'b2', cat: '上装', pieces: 4, h: 9 },
      { userId: 'u3', boxId: 'b1', cat: '裤装', pieces: 2, h: 10 },
      { userId: 'u4', boxId: 'b3', cat: '鞋', pieces: 2, h: 11 }
    ];
    pend.forEach(function (p, i) {
      var ts = day(0); ts.setHours(p.h, 12, 0, 0);
      bags.push({
        code: String(bagCode(n++)), boxId: p.boxId, userId: p.userId, cat: p.cat, pieces: p.pieces,
        declaredKg: round(p.pieces * CAT_KG[p.cat], 1), weightKg: null, status: 'pending',
        createdAt: iso(ts), verifiedAt: null, verifier: null, note: ''
      });
    });

    // 历史兑换
    var redemptions = [
      { id: 'r1', userId: 'u1', itemId: 'i1', points: 100, code: '4821', status: 'used', ts: iso(day(12)) },
      { id: 'r2', userId: 'u2', itemId: 'i2', points: 150, code: '9137', status: 'issued', ts: iso(day(5)) },
      { id: 'r3', userId: 'u6', itemId: 'i3', points: 200, code: '6402', status: 'used', ts: iso(day(21)) }
    ];

    return {
      version: 2,
      meta: {
        school: '示例大学',
        term: '2026 秋季学期',
        factor: 3.0,          // kg CO2e / kg 旧衣
        ratePerKg: 100,       // 积分 / kg
        yuanPer100: 1,        // 100 积分 = 1 元等值权益
        budget: 1500,         // 本学期权益预算（元）
        weeklyLimit: 3,       // 每人每周最多投几袋
        maxBagKg: 15,         // 单袋上限
        sealed: false,        // 校历封箱
        sealedNote: '',
        createdAt: iso(new Date())
      },
      users: users,
      boxes: boxes,
      items: items,
      bags: bags,
      redemptions: redemptions,
      appeals: []
    };
  }

  /* ---------- 读写 ---------- */
  function db() {
    var raw = localStorage.getItem(KEY);
    if (!raw) { var d = seed(); localStorage.setItem(KEY, JSON.stringify(d)); return d; }
    try { return JSON.parse(raw); } catch (e) { var d2 = seed(); localStorage.setItem(KEY, JSON.stringify(d2)); return d2; }
  }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  function reset() { localStorage.removeItem(KEY); localStorage.removeItem(ME_KEY); return db(); }

  /* ---------- 当前用户 ---------- */
  function meId() { return localStorage.getItem(ME_KEY) || 'u1'; }
  function setMe(id) { localStorage.setItem(ME_KEY, id); }
  function me() { var d = db(); return d.users.filter(function (u) { return u.id === meId(); })[0] || d.users[0]; }

  /* ---------- 计算 ---------- */
  function co2(kg) { return round(kg * db().meta.factor, 1); }
  function pts(kg) { return Math.round(kg * db().meta.ratePerKg); }
  function yuan(pts) { return round(pts / 100 * db().meta.yuanPer100, 1); }

  function myBags() {
    var d = db();
    return d.bags.filter(function (b) { return b.userId === meId(); })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }
  function myTotals() {
    var done = myBags().filter(function (b) { return b.status === 'done' && b.weightKg; });
    var kg = done.reduce(function (s, b) { return s + b.weightKg; }, 0);
    var used = db().redemptions.filter(function (r) { return r.userId === meId(); })
      .reduce(function (s, r) { return s + r.points; }, 0);
    var earned = done.reduce(function (s, b) { return s + pts(b.weightKg); }, 0);
    return {
      kg: round(kg, 1), co2: co2(kg), earned: earned, spent: used, balance: earned - used,
      count: done.length, pending: myBags().filter(function (b) { return b.status === 'pending'; }).length
    };
  }

  function weekCount() {
    var d = db(), now = new Date(), wk = now.getTime() - 7 * 864e5;
    return d.bags.filter(function (b) {
      return b.userId === meId() && new Date(b.createdAt).getTime() >= wk;
    }).length;
  }

  /* 取袋：从箱体库存取一只，返回袋码（模拟扫到一只实体袋） */
  function takeBag(boxId) {
    var d = db();
    var box = d.boxes.filter(function (b) { return b.id === boxId; })[0];
    if (!box) return { ok: false, msg: '箱体不存在' };
    if (d.meta.sealed) return { ok: false, msg: '假期封箱中，开学前 3 天恢复' };
    if (box.status !== 'normal') return { ok: false, msg: '该箱暂不可用（' + (box.status === 'full' ? '已满' : '维修中') + '）' };
    if (box.bagStock <= 0) return { ok: false, msg: '该箱袋子已用完，请联系核销员补袋' };
    if (weekCount() >= d.meta.weeklyLimit) return { ok: false, msg: '本周已投 ' + d.meta.weeklyLimit + ' 袋，下周再来' };

    box.bagStock -= 1;
    // 生成未绑定的袋（真实场景是印刷好的实体码，这里按箱体库存发放）
    var code = 'N' + Math.random().toString(36).slice(2, 6).toUpperCase();
    d.bags.push({
      code: code, boxId: boxId, userId: null, cat: '', pieces: 0, declaredKg: 0,
      weightKg: null, status: 'unbound', createdAt: iso(new Date()), verifiedAt: null, verifier: null, note: ''
    });
    save(d);
    return { ok: true, code: code, box: box };
  }

  /* 绑袋提交 */
  function bindBag(code, cat, pieces) {
    var d = db();
    var bag = d.bags.filter(function (b) { return b.code === code; })[0];
    if (!bag) return { ok: false, msg: '未找到该袋码' };
    if (bag.status !== 'unbound') return { ok: false, msg: '该袋已被使用' };
    if (pieces < 1 || pieces > 8) return { ok: false, msg: '单袋限 1–8 件' };
    bag.userId = meId(); bag.cat = cat; bag.pieces = pieces;
    bag.declaredKg = round(pieces * CAT_KG[cat], 1);
    bag.status = 'pending';
    bag.createdAt = iso(new Date());
    save(d);
    return { ok: true, bag: bag };
  }

  /* 核销（核销员端） */
  function verifyBag(code, weightKg, verifier) {
    var d = db();
    var bag = d.bags.filter(function (b) { return b.code === code; })[0];
    if (!bag) return { ok: false, msg: '袋码不存在' };
    if (bag.status !== 'pending') return { ok: false, msg: '该单不在待核销状态' };
    if (!(weightKg > 0)) return { ok: false, msg: '请填写有效重量' };
    if (weightKg > d.meta.maxBagKg) return { ok: false, msg: '单袋超过 ' + d.meta.maxBagKg + 'kg，请分袋或说明' };
    bag.weightKg = round(weightKg, 1);
    bag.status = 'done';
    bag.verifiedAt = iso(new Date());
    bag.verifier = verifier || '核销员';
    save(d);
    return { ok: true, bag: bag, points: pts(bag.weightKg) };
  }

  /* 匿名袋：未绑定投入，只记箱体总账 */
  function addAnonymous(boxId, weightKg) {
    var d = db();
    d.bags.push({
      code: 'ANON' + Date.now().toString(36).toUpperCase(), boxId: boxId, userId: null, cat: '其他', pieces: 0,
      declaredKg: 0, weightKg: round(weightKg, 1), status: 'anon', createdAt: iso(new Date()),
      verifiedAt: iso(new Date()), verifier: '核销员', note: '未绑定袋，仅记箱体总账'
    });
    save(d);
    return { ok: true };
  }

  /* 废单 */
  function voidBag(code, reason) {
    var d = db();
    var bag = d.bags.filter(function (b) { return b.code === code; })[0];
    if (!bag) return { ok: false, msg: '袋码不存在' };
    bag.status = 'void'; bag.note = reason || '超时未核销';
    save(d);
    return { ok: true };
  }

  /* 兑换 */
  function redeem(itemId) {
    var d = db();
    var item = d.items.filter(function (i) { return i.id === itemId; })[0];
    if (!item) return { ok: false, msg: '权益不存在' };
    var t = myTotals();
    if (t.balance < item.price) return { ok: false, msg: '积分不足，还差 ' + (item.price - t.balance) + ' 分' };
    if (item.stock <= 0) return { ok: false, msg: '该权益已兑完' };
    item.stock -= 1;
    var r = {
      id: uid('r'), userId: meId(), itemId: itemId, points: item.price,
      code: String(Math.floor(1000 + Math.random() * 9000)), status: 'issued', ts: iso(new Date())
    };
    d.redemptions.push(r);
    save(d);
    return { ok: true, redemption: r, item: item };
  }

  function myRedemptions() {
    var d = db();
    return d.redemptions.filter(function (r) { return r.userId === meId(); })
      .sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); });
  }

  /* ---------- 统计 ---------- */
  function stats() {
    var d = db();
    var done = d.bags.filter(function (b) { return (b.status === 'done' || b.status === 'anon') && b.weightKg; });
    var pending = d.bags.filter(function (b) { return b.status === 'pending'; });
    var kg = done.reduce(function (s, b) { return s + b.weightKg; }, 0);
    var people = {};
    done.forEach(function (b) { if (b.userId) people[b.userId] = 1; });
    var monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    var monthKg = done.filter(function (b) { return new Date(b.createdAt) >= monthStart; })
      .reduce(function (s, b) { return s + b.weightKg; }, 0);
    var weekStart = new Date(Date.now() - 7 * 864e5);
    var weekKg = done.filter(function (b) { return new Date(b.createdAt) >= weekStart; })
      .reduce(function (s, b) { return s + b.weightKg; }, 0);
    return {
      totalKg: round(kg, 1), totalCo2: co2(kg), monthKg: round(monthKg, 1), weekKg: round(weekKg, 1),
      people: Object.keys(people).length, pending: pending.length, bags: done.length,
      boxCount: d.boxes.filter(function (b) { return b.status !== 'removed'; }).length,
      voided: d.bags.filter(function (b) { return b.status === 'void'; }).length
    };
  }

  /* 月度序列（近 6 个月） */
  function monthly() {
    var d = db(), out = [], now = new Date();
    for (var i = 5; i >= 0; i--) {
      var s = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var e = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      var kg = d.bags.filter(function (b) {
        var t = new Date(b.createdAt);
        return (b.status === 'done' || b.status === 'anon') && b.weightKg && t >= s && t < e;
      }).reduce(function (a, b) { return a + b.weightKg; }, 0);
      out.push({ label: (s.getMonth() + 1) + '月', kg: round(kg, 1) });
    }
    return out;
  }

  /* 品类构成 */
  function byCat() {
    var d = db(), map = {};
    d.bags.forEach(function (b) {
      if ((b.status === 'done' || b.status === 'anon') && b.weightKg) {
        map[b.cat] = (map[b.cat] || 0) + b.weightKg;
      }
    });
    return Object.keys(map).map(function (k) { return { cat: k, kg: round(map[k], 1) }; })
      .sort(function (a, b) { return b.kg - a.kg; });
  }

  /* 学院分布 */
  function byCollege() {
    var d = db(), map = {};
    d.bags.forEach(function (b) {
      if ((b.status === 'done' || b.status === 'anon') && b.weightKg && b.userId) {
        var u = d.users.filter(function (x) { return x.id === b.userId; })[0];
        if (u) map[u.college] = (map[u.college] || 0) + b.weightKg;
      }
    });
    return Object.keys(map).map(function (k) { return { college: k, kg: round(map[k], 1) }; })
      .sort(function (a, b) { return b.kg - a.kg; });
  }

  function pendingList(boxId) {
    var d = db();
    return d.bags.filter(function (b) {
      return b.status === 'pending' && (!boxId || b.boxId === boxId);
    }).sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
  }

  function userOf(id) {
    return db().users.filter(function (u) { return u.id === id; })[0] || { name: '匿名', college: '—' };
  }
  function boxOf(id) {
    return db().boxes.filter(function (b) { return b.id === id; })[0] || { name: '—', code: '—' };
  }
  function itemOf(id) {
    return db().items.filter(function (i) { return i.id === id; })[0] || { name: '权益' };
  }

  /* 预算消耗 */
  function budgetUsed() {
    var d = db();
    var p = d.redemptions.reduce(function (s, r) { return s + r.points; }, 0);
    return { points: p, yuan: yuan(p), budget: d.meta.budget, pct: Math.min(100, Math.round(yuan(p) / d.meta.budget * 100)) };
  }

  global.YT = {
    db: db, save: save, reset: reset,
    me: me, meId: meId, setMe: setMe,
    co2: co2, pts: pts, yuan: yuan,
    CATS: CATS, CAT_KG: CAT_KG,
    myBags: myBags, myTotals: myTotals, weekCount: weekCount,
    takeBag: takeBag, bindBag: bindBag, verifyBag: verifyBag, addAnonymous: addAnonymous, voidBag: voidBag,
    redeem: redeem, myRedemptions: myRedemptions,
    stats: stats, monthly: monthly, byCat: byCat, byCollege: byCollege,
    pendingList: pendingList, userOf: userOf, boxOf: boxOf, itemOf: itemOf,
    budgetUsed: budgetUsed, fmtDate: fmtDate, round: round
  };
})(window);