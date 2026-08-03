const API_BASE = "https://api.xiaoyu17love.top/API/wzyd.php";
const API_KEY = "69352d027d924c4023e246d5bf1b4fb9901699ca56a7c11f9bd1493227228ab7";

const $ = (sel) => document.querySelector(sel);

let toastTimer = null;
function showToast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

async function apiRequest(params) {
  const url = new URL(API_BASE);
  const qs = { apikey: API_KEY, backtype: "json", ...params };
  Object.entries(qs).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.append(k, v);
  });
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function fmtTime(ts) {
  const n = Number(ts);
  if (!n) return "-";
  const d = new Date(n * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function fmtDuration(sec) {
  const n = Number(sec);
  if (!n) return "-";
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${m}分${String(s).padStart(2, "0")}秒`;
}

function pct(n) {
  const v = Number(n);
  if (isNaN(v)) return n;
  return (v * 100).toFixed(1) + "%";
}

/* ---------------- Tab switching ---------------- */
const tabs = document.querySelectorAll(".tab");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    $("#panel-" + tab.dataset.tab).classList.add("active");
  });
});

/* ---------------- Search ---------------- */
$("#search-btn").addEventListener("click", doSearch);
$("#search-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doSearch();
});

async function doSearch() {
  const word = $("#search-input").value.trim();
  if (!word) {
    showToast("请输入玩家昵称");
    return;
  }
  const box = $("#search-results");
  box.innerHTML = `<div class="loading"><div class="spinner"></div>正在搜索「${esc(word)}」...</div>`;
  try {
    const data = await apiRequest({ type: "search", word });
    if (data.code !== 200) throw new Error(data.msg || "搜索失败");
    renderSearchResults(data.data);
  } catch (err) {
    box.innerHTML = `<div class="error-box">搜索失败：${esc(err.message)}</div>`;
  }
}

function renderSearchResults(data) {
  const box = $("#search-results");
  const list = data && data.list ? data.list : [];
  if (!list.length) {
    box.innerHTML = `<div class="empty-state">未找到相关玩家，换个关键词试试</div>`;
    return;
  }
  box.innerHTML = `<div class="section"><div class="section-title">找到 ${list.length} 位玩家</div><div class="results" style="margin-top:0">${list
    .map(
      (u) => `
      <div class="result-item" onclick="selectPlayer('${esc(u.userId)}','${esc(u.roleId || "")}','${esc(u.nickname || "")}')">
        <img class="avatar" src="${esc(u.avatar || "")}" alt="" onerror="this.style.visibility='hidden'">
        <div class="info">
          <div class="nickname">${esc(u.nickname)}</div>
          <div class="meta">ID: ${esc(u.userId)}${u.roleId ? ` · 角色: ${esc(u.roleId)}` : ""}</div>
        </div>
        <div class="arrow">›</div>
      </div>`
    )
    .join("")}</div></div>`;
}

window.selectPlayer = function (userId, roleId, nickname) {
  $("#record-id").value = userId;
  $("#record-roleid").value = roleId;
  $("#skin-id").value = userId;
  $("#skin-roleid").value = roleId;
  showToast(`已选择「${nickname}」，可查询战绩`);
  document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
  document.querySelector('.tab[data-tab="record"]').classList.add("active");
  document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
  $("#panel-record").classList.add("active");
};

/* ---------------- Record ---------------- */
$("#record-btn").addEventListener("click", doRecord);
$("#record-id").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doRecord();
});

async function doRecord() {
  const id = $("#record-id").value.trim();
  const roleId = $("#record-roleid").value.trim();
  const num = $("#record-num").value || "5";
  if (!id) {
    showToast("请输入玩家ID");
    return;
  }
  const box = $("#record-result");
  box.innerHTML = `<div class="loading"><div class="spinner"></div>正在获取战绩...</div>`;
  try {
    const data = await apiRequest({ type: "record", id, roleId, num });
    if (data.code !== 200) throw new Error(data.msg || "查询失败");
    renderRecord(data.data);
  } catch (err) {
    box.innerHTML = `<div class="error-box">战绩获取失败：${esc(err.message)}</div>`;
  }
}

function renderRecord(d) {
  const box = $("#record-result");
  if (!d) {
    box.innerHTML = `<div class="empty-state">无数据返回</div>`;
    return;
  }
  const u = d.userInfo || {};
  const b = d.battleStats || {};
  const e = d.extraInfo || {};
  const s = d.seasonStats || {};
  const hc = s.headCard || {};
  const battles = (d.recentBattles || []).slice(0, 8);

  const winRateNum = parseFloat(b.winRate) || 0;
  const heroStats = (s.heroStats || []).slice(0, 6);

  let html = `
    <div class="section">
      <div class="profile-card">
        <img src="${esc(u.avatar || "")}" alt="" onerror="this.style.visibility='hidden'">
        <div>
          <div class="p-name">${esc(b.roleName || u.nickname || "-")}</div>
          <div class="p-meta">
            <span>${esc(b.rankName || "-")}</span>
            <span>综合${(hc.score ?? "-")}</span>
            <span>${esc(u.ipProperty || "")}</span>
          </div>
          ${b.rankName ? `<span class="p-rank">${esc(b.rankName)}</span>` : ""}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">赛季概览</div>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${esc(b.totalGames || "-")}</div><div class="stat-label">总场次</div></div>
        <div class="stat-card"><div class="stat-value" style="color:var(--green)">${esc(b.winRate || "-")}</div><div class="stat-label">胜率</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.mvp || "-")}</div><div class="stat-label">MVP次数</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.fightPower || "-")}</div><div class="stat-label">战斗力</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.goldMedal || "-")}</div><div class="stat-label">金牌</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.silverMedal || "-")}</div><div class="stat-label">银牌</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.heroCount || "-")}</div><div class="stat-label">英雄拥有</div></div>
        <div class="stat-card"><div class="stat-value">${esc(b.skinCount || "-")}</div><div class="stat-label">皮肤拥有</div></div>
      </div>
    </div>`;

  if (e.highestRank) {
    html += `
    <div class="section">
      <div class="section-title">生涯成就</div>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${esc(e.highestRank || "-")}</div><div class="stat-label">最高段位</div></div>
        <div class="stat-card"><div class="stat-value">${esc(e.highestPeakScore || "-")}</div><div class="stat-label">巅峰赛最高分</div></div>
        <div class="stat-card"><div class="stat-value">${esc(e.registerTime || "-")}</div><div class="stat-label">注册时间</div></div>
      </div>
    </div>`;
  }

  if (battles.length) {
    html += `
    <div class="section">
      <div class="section-title">最近对局</div>
      ${battles
        .map((bt) => {
          const win = Number(bt.result) === 1;
          const heroName = typeof bt.heroName === "number" ? `英雄${bt.heroName}` : bt.heroName;
          return `
          <div class="battle-item">
            <img src="${esc(bt.heroIcon || "")}" alt="" onerror="this.style.visibility='hidden'">
            <div>
              <div class="b-result ${win ? "b-win" : "b-lose"}">${win ? "胜利" : "失败"} <span style="color:var(--text-dim);font-weight:400">· ${esc(bt.gameMode || "")}</span></div>
              <div class="b-hero">${esc(heroName || "-")}</div>
              <div class="b-meta">${fmtTime(bt.gameTime)} · ${fmtDuration(bt.gameDuration)}${bt.desc ? " · " + esc(bt.desc) : ""}</div>
            </div>
            <div class="b-kda">
              <div class="kda">${esc(bt.kill)} / ${esc(bt.death)} / ${esc(bt.assist)}</div>
              <div class="score">${bt.score ? `评分 ${esc(bt.score)}` : ""}</div>
            </div>
          </div>`;
        })
        .join("")}
    </div>`;
  }

  if (heroStats.length) {
    html += `
    <div class="section">
      <div class="section-title">常用英雄</div>
      <div class="hero-grid">${heroStats
        .map((h) => {
          const hn = typeof h.heroName === "number" ? `英雄${h.heroName}` : h.heroName;
          return `
          <div class="hero-item">
            <img src="${esc(h.heroIcon || "")}" alt="" onerror="this.style.visibility='hidden'">
            <div>
              <div class="h-name">${esc(hn || "-")}</div>
              <div class="h-meta">${esc(h.winRate ?? "-")} · ${esc(h.gameCnt ?? h.playNum ?? "-")}场</div>
            </div>
          </div>`;
        })
        .join("")}</div>
    </div>`;
  }

  box.innerHTML = html;
}

/* ---------------- Hero Rank ---------------- */
async function loadHeroRank() {
  const box = $("#hero-rank-result");
  box.innerHTML = `<div class="loading"><div class="spinner"></div>正在加载英雄热度榜...</div>`;
  try {
    const data = await apiRequest({ type: "herophb" });
    if (data.code !== 200) throw new Error(data.msg || "加载失败");
    const list = (data.data && data.data.list) || [];
    const tiers = ["T0", "T1", "T2", "T3"];
    const sorted = [...list].sort((a, b) => {
      const ia = tiers.indexOf(a.tRank);
      const ib = tiers.indexOf(b.tRank);
      if (ia !== ib) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      return b.showRate - a.showRate;
    });
    box.innerHTML = `
      <div class="section">
        <div class="section-title">英雄热度 · T级排行 (${sorted.length} 位英雄)</div>
        <div class="table-wrap">
          <table class="rank-table">
            <thead><tr><th>T级</th><th>英雄</th><th>登场率</th><th>胜率</th><th>禁用率</th><th>职业</th></tr></thead>
            <tbody>
              ${sorted
                .slice(0, 60)
                .map((h) => {
                  const hi = h.heroInfo || {};
                  return `
                  <tr>
                    <td><span class="tier tier-${esc(h.tRank || "其他")}">${esc(h.tRank || "-")}</span></td>
                    <td><img src="${esc(hi.heroIcon || "")}" alt="" onerror="this.style.visibility='hidden'">${esc(hi.heroName || "-")}</td>
                    <td>${pct(h.showRate)}</td>
                    <td>${pct(h.winRate)}</td>
                    <td>${pct(h.banRate)}</td>
                    <td style="color:var(--text-dim)">${esc(hi.heroCareer || "-")}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  } catch (err) {
    box.innerHTML = `<div class="error-box">加载失败：${esc(err.message)}</div>`;
  }
}

/* ---------------- Hero Info ---------------- */
$("#hero-info-btn").addEventListener("click", doHeroInfo);
$("#hero-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doHeroInfo();
});

async function doHeroInfo() {
  const name = $("#hero-name").value.trim();
  if (!name) {
    showToast("请输入英雄名称");
    return;
  }
  const box = $("#hero-info-result");
  box.innerHTML = `<div class="loading"><div class="spinner"></div>正在查询英雄「${esc(name)}」...</div>`;
  try {
    const data = await apiRequest({ type: "heroinfo", name });
    if (data.code !== 200) throw new Error(data.msg || "查询失败");
    renderHeroInfo(data.data);
  } catch (err) {
    box.innerHTML = `<div class="error-box">查询失败：${esc(err.message)}</div>`;
  }
}

function renderHeroInfo(d) {
  const box = $("#hero-info-result");
  if (!d) {
    box.innerHTML = `<div class="empty-state">未找到该英雄</div>`;
    return;
  }
  const n = d.newHeroInfo || {};
  const g = d.gameInfo || {};
  const bg = d.background || {};
  const attr = d.attrInfo || {};
  const heroName = n.heroName || "-";
  const attrBlocks = [
    { name: "基础属性", items: attr.base || [] },
    { name: "攻击属性", items: attr.attack || [] },
    { name: "防御属性", items: attr.defence || [] },
  ].filter((b) => b.items.length);

  let html = `
    <div class="section">
      <div class="hero-detail">
        <img class="hero-pic" src="${esc(n.heroPicUrl || n.heroIcon || "")}" alt="" onerror="this.style.visibility='hidden'">
        <div class="hero-desc">
          <h2 style="font-size:22px;margin-bottom:4px">${esc(heroName)} <span style="font-size:13px;color:var(--text-dim)">${esc(n.heroCareer || "")}</span></h2>
          <div class="p-meta" style="margin:6px 0">
            ${g.tRank ? `<span class="p-rank">T级 ${esc(g.tRank)}</span>` : ""}
            ${g.winRate ? `<span>胜率 ${pct(g.winRate)}</span>` : ""}
            ${g.showRate ? `<span>登场率 ${pct(g.showRate)}</span>` : ""}
            ${g.banRate ? `<span>禁用率 ${pct(g.banRate)}</span>` : ""}
          </div>
          ${bg.title ? `<p style="font-size:13px;color:var(--text-dim);margin-top:8px">${esc(bg.title)}</p>` : ""}
          ${bg.url ? `<a href="${esc(bg.url)}" target="_blank" rel="noopener" style="font-size:12px;color:var(--blue)">查看背景故事 ›</a>` : ""}
        </div>
      </div>
    </div>`;

  attrBlocks.forEach((block) => {
    html += `
    <div class="section">
      <div class="section-title">${esc(block.name)}</div>
      <div class="hero-attr">${block.items
        .map(
          (it) => `
        <div class="attr-item">
          <div class="a-val">${esc(it.data ?? "-")}</div>
          <div class="a-name">${esc(it.name ?? "")}</div>
        </div>`
        )
        .join("")}</div>
    </div>`;
  });

  box.innerHTML = html;
}

/* ---------------- Skin List ---------------- */
$("#skin-btn").addEventListener("click", doSkin);
$("#skin-id").addEventListener("keydown", (e) => {
  if (e.key === "Enter") doSkin();
});

async function doSkin() {
  const id = $("#skin-id").value.trim();
  const roleId = $("#skin-roleid").value.trim();
  if (!id) {
    showToast("请输入玩家ID");
    return;
  }
  const box = $("#skin-result");
  box.innerHTML = `<div class="loading"><div class="spinner"></div>正在获取皮肤列表...</div>`;
  try {
    const data = await apiRequest({ type: "rolepf", id, roleId });
    if (data.code !== 200) throw new Error(data.msg || "查询失败");
    renderSkin(data.data);
  } catch (err) {
    box.innerHTML = `<div class="error-box">皮肤获取失败：${esc(err.message)}</div>`;
  }
}

function renderSkin(d) {
  const box = $("#skin-result");
  if (!d) {
    box.innerHTML = `<div class="empty-state">无数据返回</div>`;
    return;
  }
  const countInfo = d.skinCountInfo || {};
  const list = d.skinList || [];

  let html = `
    <div class="section">
      <div class="section-title">皮肤收藏</div>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${esc(countInfo.owned ?? "-")}</div><div class="stat-label">拥有皮肤</div></div>
        <div class="stat-card"><div class="stat-value">${esc(countInfo.totalSkinNum ?? "-")}</div><div class="stat-label">皮肤总数</div></div>
        <div class="stat-card"><div class="stat-value">${esc(countInfo.totalValue ?? "-")}</div><div class="stat-label">皮肤总价值</div></div>
        <div class="stat-card"><div class="stat-value">${esc(countInfo.notForSale ?? "-")}</div><div class="stat-label">绝版皮肤</div></div>
      </div>
    </div>`;

  if (list.length) {
    html += `
    <div class="section">
      <div class="section-title">全部皮肤 (${list.length})</div>
      <div class="skin-grid">${list
        .map(
          (s) => `
        <div class="skin-item">
          <img src="${esc(s.imgUrl || "")}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          <div class="skin-info">
            <div class="skin-name">${esc(s.skinName || "-")}</div>
            <div class="skin-hero">${esc(s.heroName || "")}</div>
            ${s.szClass ? `<span class="skin-class">${esc(s.szClass)}</span>` : ""}
          </div>
        </div>`
        )
        .join("")}</div>
    </div>`;
  } else {
    html += `<div class="empty-state">该玩家暂无皮肤数据</div>`;
  }

  box.innerHTML = html;
}

/* ---------------- Init ---------------- */
loadHeroRank();
