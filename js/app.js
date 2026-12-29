/* 王者营地查询 - ES5 + XMLHttpRequest，Via 兼容 */
var API_BASE = 'https://api.xiaoyu17.cn/API/wzyd.php';
var API_KEY = '69352d027d924c4023e246d5bf1b4fb9901699ca56a7c11f9bd1493227228ab7';

function $(id) { return document.getElementById(id); }

var toastTimer = null;
function showToast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.className = 'toast show';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.className = 'toast'; }, 2600);
}

function toHttps(url) {
  return typeof url === 'string' ? url.replace(/^http:\/\//i, 'https://') : '';
}
function esc(str) {
  return String(str === null || str === undefined ? '' : str).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function val(v, fallback) {
  return (v === null || v === undefined || v === '') ? (fallback === undefined ? '-' : fallback) : v;
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function fmtTime(ts) {
  var n = Number(ts);
  if (!n) return '-';
  var d = new Date(n * 1000);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function fmtDuration(sec) {
  var n = Number(sec);
  if (!n) return '-';
  return Math.floor(n / 60) + '分' + pad2(n % 60) + '秒';
}
function pct(n) {
  var v = Number(n);
  if (isNaN(v)) return n;
  return (v * 100).toFixed(1) + '%';
}

/* ---------- 状态行 ---------- */
function setStatus(id, type, msg, animated) {
  var el = $(id);
  if (!el) return;
  el.className = 'query-status' + (type === 'success' ? ' success' : (type === 'error' ? ' error' : ''));
  el.style.display = 'block';
  el.innerHTML = '';
  if (animated) {
    var spinner = document.createElement('span');
    spinner.className = 'query-spinner';
    el.appendChild(spinner);
  }
  el.appendChild(document.createTextNode(msg));
  if (animated) {
    var dots = document.createElement('span');
    dots.className = 'query-dots';
    dots.innerHTML = '<span>.</span><span class="dot-2">.</span><span class="dot-3">.</span>';
    el.appendChild(dots);
  }
}
function elapsedText(start) {
  return ((new Date().getTime() - start) / 1000).toFixed(1);
}

/* ---------- 接口请求（参数与原版一致） ---------- */
function apiRequest(params, callback) {
  var qs = ['apikey=' + encodeURIComponent(API_KEY), 'backtype=json'];
  var key;
  for (key in params) {
    if (params.hasOwnProperty(key)) {
      var v = params[key];
      if (v !== undefined && v !== null && v !== '') {
        qs.push(encodeURIComponent(key) + '=' + encodeURIComponent(v));
      }
    }
  }
  var xhr = new XMLHttpRequest();
  var done = false;
  function finish(err, data) {
    if (done) return;
    done = true;
    callback(err, data);
  }
  xhr.open('GET', API_BASE + '?' + qs.join('&'), true);
  xhr.timeout = 20000;
  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4) return;
    if (xhr.status >= 200 && xhr.status < 300) {
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e) {
        finish(new Error('接口返回数据异常，无法解析'));
        return;
      }
      if (!data || data.code !== 200) {
        finish(new Error((data && data.msg) || '查询失败'));
        return;
      }
      finish(null, data);
    } else if (xhr.status === 0) {
      finish(new Error('网络错误，接口可能已失效或被拦截'));
    } else {
      finish(new Error('接口请求失败（HTTP ' + xhr.status + '）'));
    }
  };
  xhr.ontimeout = function () { finish(new Error('请求超时（20 秒），请稍后重试')); };
  xhr.onerror = function () { finish(new Error('网络错误，接口可能已失效或被拦截')); };
  try { xhr.send(); } catch (e) { finish(new Error('请求发送失败：' + e.message)); }
}

/* 通用查询流程：防重复 + 状态行 */
function runQuery(opts) {
  if (opts.busy()) return;
  opts.setBusy(true);
  var btn = $(opts.btnId);
  var oldText = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = '查询中…'; }
  var start = new Date().getTime();
  setStatus(opts.statusId, 'loading', opts.loadingMsg, true);
  apiRequest(opts.params, function (err, data) {
    opts.setBusy(false);
    if (btn) { btn.disabled = false; btn.textContent = oldText; }
    if (err) {
      setStatus(opts.statusId, 'error', opts.failPrefix + '：' + err.message, false);
      if (opts.boxId) {
        $(opts.boxId).innerHTML = '<div class="error-box">' + esc(opts.failPrefix) + '：' + esc(err.message) + '</div>';
      }
      return;
    }
    try {
      opts.render(data.data);
    } catch (e) {
      setStatus(opts.statusId, 'error', '结果显示异常：' + e.message, false);
      return;
    }
    setStatus(opts.statusId, 'success', opts.successMsg + ' · 用时 ' + elapsedText(start) + ' 秒', false);
  });
}

/* ---------- 页签切换 ---------- */
function switchTab(name) {
  var tabs = document.querySelectorAll('.tab');
  var i;
  for (i = 0; i < tabs.length; i++) {
    tabs[i].className = 'tab' + (tabs[i].getAttribute('data-tab') === name ? ' active' : '');
  }
  var panels = document.querySelectorAll('.panel');
  for (i = 0; i < panels.length; i++) {
    panels[i].className = 'panel' + (panels[i].id === 'panel-' + name ? ' active' : '');
  }
}
(function () {
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    (function (tab) {
      tab.onclick = function () { switchTab(tab.getAttribute('data-tab')); };
    })(tabs[i]);
  }
})();

function onEnter(id, fn) {
  $(id).onkeydown = function (e) {
    e = e || window.event;
    if (e.key === 'Enter' || e.keyCode === 13) fn();
  };
}

/* ---------- 玩家搜索 ---------- */
var searchBusy = false;
function doSearch() {
  var word = $('search-input').value.replace(/^\s+|\s+$/g, '');
  if (!word) {
    setStatus('search-status', 'error', '请输入玩家昵称', false);
    return;
  }
  runQuery({
    btnId: 'search-btn', statusId: 'search-status', boxId: 'search-results',
    busy: function () { return searchBusy; },
    setBusy: function (v) { searchBusy = v; },
    params: { type: 'search', word: word },
    loadingMsg: '正在搜索「' + word + '」',
    successMsg: '搜索完成',
    failPrefix: '搜索失败',
    render: renderSearchResults
  });
}
function renderSearchResults(data) {
  var box = $('search-results');
  var list = (data && data.list) || [];
  if (!list.length) {
    box.innerHTML = '<div class="empty-state">未找到相关玩家，换个关键词试试</div>';
    return;
  }
  var html = '<div class="section"><div class="section-title"><span class="bar"></span>找到 ' + list.length + ' 位玩家</div><div class="results-inner">';
  for (var i = 0; i < list.length; i++) {
    var u = list[i];
    html += '<div class="result-col"><div class="result-item" data-userid="' + esc(u.userId) + '" data-roleid="' + esc(u.roleId || '') + '" data-nickname="' + esc(u.nickname || '') + '">' +
      '<img class="avatar" width="48" height="48" src="' + esc(toHttps(u.avatar || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
      '<div class="info"><div class="nickname">' + esc(u.nickname) + '</div>' +
      '<div class="meta">ID: ' + esc(u.userId) + (u.roleId ? ' · 角色: ' + esc(u.roleId) : '') + '</div></div>' +
      '<div class="arrow">&rsaquo;</div></div></div>';
  }
  html += '</div></div>';
  box.innerHTML = html;
  var items = box.querySelectorAll('.result-item');
  for (var j = 0; j < items.length; j++) {
    (function (item) {
      item.onclick = function () {
        selectPlayer(item.getAttribute('data-userid'), item.getAttribute('data-roleid'), item.getAttribute('data-nickname'));
      };
    })(items[j]);
  }
}
function selectPlayer(userId, roleId, nickname) {
  $('record-id').value = userId;
  $('record-roleid').value = roleId;
  $('skin-id').value = userId;
  $('skin-roleid').value = roleId;
  showToast('已选择「' + nickname + '」，可查询战绩');
  switchTab('record');
}
$('search-btn').onclick = doSearch;
onEnter('search-input', doSearch);

/* ---------- 玩家战绩 ---------- */
var recordBusy = false;
function doRecord() {
  var id = $('record-id').value.replace(/^\s+|\s+$/g, '');
  var roleId = $('record-roleid').value.replace(/^\s+|\s+$/g, '');
  var num = $('record-num').value || '5';
  if (!id) {
    setStatus('record-status', 'error', '请输入玩家ID', false);
    return;
  }
  runQuery({
    btnId: 'record-btn', statusId: 'record-status', boxId: 'record-result',
    busy: function () { return recordBusy; },
    setBusy: function (v) { recordBusy = v; },
    params: { type: 'record', id: id, roleId: roleId, num: num },
    loadingMsg: '正在获取战绩',
    successMsg: '战绩查询成功',
    failPrefix: '战绩获取失败',
    render: renderRecord
  });
}
function statCard(value, label, green) {
  return '<div class="stat-col"><div class="stat-card"><div class="stat-value' + (green ? ' green' : '') + '">' +
    esc(val(value)) + '</div><div class="stat-label">' + esc(label) + '</div></div></div>';
}
function renderRecord(d) {
  var box = $('record-result');
  if (!d) {
    box.innerHTML = '<div class="empty-state">无数据返回</div>';
    return;
  }
  var u = d.userInfo || {};
  var b = d.battleStats || {};
  var e = d.extraInfo || {};
  var s = d.seasonStats || {};
  var hc = s.headCard || {};
  var battles = (d.recentBattles || []).slice(0, 8);
  var heroStats = (s.heroStats || []).slice(0, 6);
  var i, html = '';

  html += '<div class="section"><div class="profile-card">' +
    '<img width="72" height="72" src="' + esc(toHttps(u.avatar || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
    '<div class="profile-info"><div class="p-name">' + esc(b.roleName || u.nickname || '-') + '</div>' +
    '<div class="p-meta"><span>' + esc(b.rankName || '-') + '</span>' +
    '<span>综合' + esc(val(hc.score)) + '</span>' +
    '<span>' + esc(u.ipProperty || '') + '</span></div>' +
    (b.rankName ? '<span class="p-rank">' + esc(b.rankName) + '</span>' : '') +
    '</div></div></div>';

  html += '<div class="section"><div class="section-title"><span class="bar"></span>赛季概览</div><div class="stats-row">' +
    statCard(b.totalGames, '总场次') +
    statCard(b.winRate, '胜率', true) +
    statCard(b.mvp, 'MVP次数') +
    statCard(b.fightPower, '战斗力') +
    statCard(b.goldMedal, '金牌') +
    statCard(b.silverMedal, '银牌') +
    statCard(b.heroCount, '英雄拥有') +
    statCard(b.skinCount, '皮肤拥有') +
    '</div></div>';

  if (e.highestRank) {
    html += '<div class="section"><div class="section-title"><span class="bar"></span>生涯成就</div><div class="stats-row">' +
      statCard(e.highestRank, '最高段位') +
      statCard(e.highestPeakScore, '巅峰赛最高分') +
      statCard(e.registerTime, '注册时间') +
      '</div></div>';
  }

  if (battles.length) {
    html += '<div class="section"><div class="section-title"><span class="bar"></span>最近对局</div>';
    for (i = 0; i < battles.length; i++) {
      var bt = battles[i];
      var win = Number(bt.result) === 1;
      var heroName = typeof bt.heroName === 'number' ? '英雄' + bt.heroName : bt.heroName;
      html += '<div class="battle-item">' +
        '<img width="44" height="44" src="' + esc(toHttps(bt.heroIcon || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="battle-main"><div class="b-result ' + (win ? 'b-win' : 'b-lose') + '">' + (win ? '胜利' : '失败') +
        ' <span class="b-mode">· ' + esc(bt.gameMode || '') + '</span></div>' +
        '<div class="b-hero">' + esc(heroName || '-') + '</div>' +
        '<div class="b-meta">' + fmtTime(bt.gameTime) + ' · ' + fmtDuration(bt.gameDuration) + (bt.desc ? ' · ' + esc(bt.desc) : '') + '</div></div>' +
        '<div class="b-kda"><div class="kda">' + esc(bt.kill) + ' / ' + esc(bt.death) + ' / ' + esc(bt.assist) + '</div>' +
        '<div class="score">' + (bt.score ? '评分 ' + esc(bt.score) : '') + '</div></div></div>';
    }
    html += '</div>';
  }

  if (heroStats.length) {
    html += '<div class="section"><div class="section-title"><span class="bar"></span>常用英雄</div><div class="hero-row">';
    for (i = 0; i < heroStats.length; i++) {
      var h = heroStats[i];
      var hn = typeof h.heroName === 'number' ? '英雄' + h.heroName : h.heroName;
      html += '<div class="hero-col"><div class="hero-item">' +
        '<img width="44" height="44" src="' + esc(toHttps(h.heroIcon || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="hero-text"><div class="h-name">' + esc(hn || '-') + '</div>' +
        '<div class="h-meta">' + esc(val(h.winRate)) + ' · ' + esc(val(h.gameCnt !== null && h.gameCnt !== undefined ? h.gameCnt : h.playNum)) + '场</div></div>' +
        '</div></div>';
    }
    html += '</div></div>';
  }
  box.innerHTML = html;
}
$('record-btn').onclick = doRecord;
onEnter('record-id', doRecord);

/* ---------- 英雄热度榜 ---------- */
var heroRankBusy = false;
function loadHeroRank() {
  runQuery({
    btnId: 'hero-rank-btn', statusId: 'hero-rank-status', boxId: 'hero-rank-result',
    busy: function () { return heroRankBusy; },
    setBusy: function (v) { heroRankBusy = v; },
    params: { type: 'herophb' },
    loadingMsg: '正在加载英雄热度榜',
    successMsg: '热度榜加载成功',
    failPrefix: '加载失败',
    render: renderHeroRank
  });
}
function renderHeroRank(data) {
  var box = $('hero-rank-result');
  var list = ((data && data.list) || []).slice();
  var tiers = ['T0', 'T1', 'T2', 'T3'];
  list.sort(function (a, b) {
    var ia = tiers.indexOf(a.tRank);
    var ib = tiers.indexOf(b.tRank);
    if (ia !== ib) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return b.showRate - a.showRate;
  });
  var html = '<div class="section"><div class="section-title"><span class="bar"></span>英雄热度 · T级排行 (' + list.length + ' 位英雄)</div>' +
    '<div class="table-wrap"><table class="rank-table">' +
    '<thead><tr><th>T级</th><th>英雄</th><th>登场率</th><th>胜率</th><th>禁用率</th><th>职业</th></tr></thead><tbody>';
  var rows = list.slice(0, 60);
  for (var i = 0; i < rows.length; i++) {
    var h = rows[i];
    var hi = h.heroInfo || {};
    var tier = h.tRank || '-';
    var tierCls = tiers.indexOf(tier) !== -1 ? 'tier-' + tier : 'tier-other';
    html += '<tr><td><span class="tier ' + tierCls + '">' + esc(tier) + '</span></td>' +
      '<td><img width="36" height="36" src="' + esc(toHttps(hi.heroIcon || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' + esc(hi.heroName || '-') + '</td>' +
      '<td>' + pct(h.showRate) + '</td><td>' + pct(h.winRate) + '</td><td>' + pct(h.banRate) + '</td>' +
      '<td class="dim">' + esc(hi.heroCareer || '-') + '</td></tr>';
  }
  html += '</tbody></table></div></div>';
  box.innerHTML = html;
}
$('hero-rank-btn').onclick = loadHeroRank;

/* ---------- 英雄信息 ---------- */
var heroInfoBusy = false;
function doHeroInfo() {
  var name = $('hero-name').value.replace(/^\s+|\s+$/g, '');
  if (!name) {
    setStatus('hero-info-status', 'error', '请输入英雄名称', false);
    return;
  }
  runQuery({
    btnId: 'hero-info-btn', statusId: 'hero-info-status', boxId: 'hero-info-result',
    busy: function () { return heroInfoBusy; },
    setBusy: function (v) { heroInfoBusy = v; },
    params: { type: 'heroinfo', name: name },
    loadingMsg: '正在查询英雄「' + name + '」',
    successMsg: '英雄查询成功',
    failPrefix: '查询失败',
    render: renderHeroInfo
  });
}
function renderHeroInfo(d) {
  var box = $('hero-info-result');
  if (!d) {
    box.innerHTML = '<div class="empty-state">未找到该英雄</div>';
    return;
  }
  var n = d.newHeroInfo || {};
  var g = d.gameInfo || {};
  var bg = d.background || {};
  var attr = d.attrInfo || {};
  var blocks = [
    { name: '基础属性', items: attr.base || [] },
    { name: '攻击属性', items: attr.attack || [] },
    { name: '防御属性', items: attr.defence || [] }
  ];
  var html = '<div class="section"><div class="hero-detail">' +
    '<img class="hero-pic" width="120" height="160" src="' + esc(toHttps(n.heroPicUrl || n.heroIcon || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
    '<div class="hero-desc"><h2>' + esc(n.heroName || '-') + ' <span class="hero-career">' + esc(n.heroCareer || '') + '</span></h2>' +
    '<div class="p-meta">' +
    (g.tRank ? '<span class="p-rank">T级 ' + esc(g.tRank) + '</span>' : '') +
    (g.winRate ? '<span>胜率 ' + pct(g.winRate) + '</span>' : '') +
    (g.showRate ? '<span>登场率 ' + pct(g.showRate) + '</span>' : '') +
    (g.banRate ? '<span>禁用率 ' + pct(g.banRate) + '</span>' : '') +
    '</div>' +
    (bg.title ? '<p class="hero-bg-title">' + esc(bg.title) + '</p>' : '') +
    (bg.url ? '<a class="hero-bg-link" href="' + esc(bg.url) + '" target="_blank" rel="noopener">查看背景故事 &rsaquo;</a>' : '') +
    '</div></div></div>';
  for (var i = 0; i < blocks.length; i++) {
    var block = blocks[i];
    if (!block.items.length) continue;
    html += '<div class="section"><div class="section-title"><span class="bar"></span>' + esc(block.name) + '</div><div class="attr-row">';
    for (var j = 0; j < block.items.length; j++) {
      var it = block.items[j];
      html += '<div class="attr-col"><div class="attr-item"><div class="a-val">' + esc(val(it.data)) +
        '</div><div class="a-name">' + esc(val(it.name, '')) + '</div></div></div>';
    }
    html += '</div></div>';
  }
  box.innerHTML = html;
}
$('hero-info-btn').onclick = doHeroInfo;
onEnter('hero-name', doHeroInfo);

/* ---------- 皮肤列表 ---------- */
var skinBusy = false;
function doSkin() {
  var id = $('skin-id').value.replace(/^\s+|\s+$/g, '');
  var roleId = $('skin-roleid').value.replace(/^\s+|\s+$/g, '');
  if (!id) {
    setStatus('skin-status', 'error', '请输入玩家ID', false);
    return;
  }
  runQuery({
    btnId: 'skin-btn', statusId: 'skin-status', boxId: 'skin-result',
    busy: function () { return skinBusy; },
    setBusy: function (v) { skinBusy = v; },
    params: { type: 'rolepf', id: id, roleId: roleId },
    loadingMsg: '正在获取皮肤列表',
    successMsg: '皮肤查询成功',
    failPrefix: '皮肤获取失败',
    render: renderSkin
  });
}
function renderSkin(d) {
  var box = $('skin-result');
  if (!d) {
    box.innerHTML = '<div class="empty-state">无数据返回</div>';
    return;
  }
  var countInfo = d.skinCountInfo || {};
  var list = d.skinList || [];
  var html = '<div class="section"><div class="section-title"><span class="bar"></span>皮肤收藏</div><div class="stats-row">' +
    statCard(countInfo.owned, '拥有皮肤') +
    statCard(countInfo.totalSkinNum, '皮肤总数') +
    statCard(countInfo.totalValue, '皮肤总价值') +
    statCard(countInfo.notForSale, '绝版皮肤') +
    '</div></div>';
  if (list.length) {
    html += '<div class="section"><div class="section-title"><span class="bar"></span>全部皮肤 (' + list.length + ')</div><div class="skin-row">';
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      html += '<div class="skin-col"><div class="skin-item">' +
        '<img width="300" height="150" src="' + esc(toHttps(s.imgUrl || '')) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="skin-info"><div class="skin-name">' + esc(s.skinName || '-') + '</div>' +
        '<div class="skin-hero">' + esc(s.heroName || '') + '</div>' +
        (s.szClass ? '<span class="skin-class">' + esc(s.szClass) + '</span>' : '') +
        '</div></div></div>';
    }
    html += '</div></div>';
  } else {
    html += '<div class="empty-state">该玩家暂无皮肤数据</div>';
  }
  box.innerHTML = html;
}
$('skin-btn').onclick = doSkin;
onEnter('skin-id', doSkin);

/* ---------- 深色/浅色切换 ---------- */
var THEME_KEY = 'wzjx-theme';
function isLightTheme() {
  return (' ' + document.body.className + ' ').indexOf(' light ') !== -1;
}
function applyTheme(light) {
  document.body.className = light ? 'light' : '';
  try { if (window.localStorage) localStorage.setItem(THEME_KEY, light ? 'light' : 'dark'); } catch (e) {}
}
$('themeBtn').onclick = function () { applyTheme(!isLightTheme()); };

/* ---------- 初始化：自动加载热度榜 ---------- */
loadHeroRank();
