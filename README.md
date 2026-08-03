# 王者营地数据查询前端

基于「小宇API 王者营地接口」的前端查询工具，纯静态实现，适配 Cloudflare Pages 部署。

## 功能

- 玩家搜索：通过昵称搜索玩家
- 玩家战绩：总场次、胜率、MVP、战斗力、最近对局、常用英雄
- 英雄热度榜：当前版本英雄 T0-T3 分级、登场率、胜率、禁用率
- 英雄信息：英雄属性、背景故事、胜率数据
- 皮肤列表：玩家皮肤收藏统计与展示

## 接口说明

- 接口地址：`https://api.xiaoyu17love.top/API/wzyd.php`
- API Key 已内置在前端 `js/app.js`
- 支持 `type`：`search` / `record` / `herophb` / `heroinfo` / `rolepf` 等

## Cloudflare Pages 部署

1. 在 Cloudflare Dashboard 进入 **Workers & Pages**
2. 点击 **Create → Pages → Connect to Git**（或使用 Wrangler CLI）
3. 关联本仓库，构建配置保持默认即可（纯静态，无需构建命令）
4. 部署完成后即可通过 `*.pages.dev` 域名访问

### 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

### 使用 Wrangler CLI 部署

```bash
npm install -g wrangler
wrangler pages deploy .
```
