window.__ModuleLoader__.load({
  id: "dsh-modelscope-hub",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_react = __toESM(require("react"), 1);
var STYLE_ID = "dsh-modelscope-styles";
var MODAL_STACK = [];
var CSS = `
.dsms-root, .dsms-dialog, .dsms-overlay { color: var(--dsw-alias-label-primary); font-family: inherit; }
.dsms-root { display:flex; flex-direction:column; gap:18px; padding:8px 4px 40px; width:100%; max-width:1180px; margin:0 auto; box-sizing:border-box; }
.dsms-hub-intro { display:flex; flex-direction:column; gap:1px; padding:2px 4px 0; }
.dsms-hub-intro p { margin:0; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.65; max-width:720px; }
.dsms-brand { display:flex; align-items:center; gap:10px; margin-bottom:8px; color:var(--dsw-alias-brand-primary); font-size:12px; font-weight:650; letter-spacing:.08em; text-transform:uppercase; }
.dsms-logo { width:22px; height:22px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center; background:linear-gradient(135deg, var(--dsw-alias-brand-primary), var(--dsw-alias-state-success-primary)); color:var(--dsw-alias-bg-base); font-size:11px; font-weight:800; letter-spacing:0; }
.dsms-hubtabs { display:flex; align-items:stretch; gap:4px; border-bottom:1px solid var(--dsw-alias-border-l1); overflow-x:auto; max-width:100%; scrollbar-width:thin; }
.dsms-hubtab { flex:0 0 auto; appearance:none; border:0; border-bottom:2px solid transparent; margin-bottom:-1px; background:transparent; color:var(--dsw-alias-label-secondary); padding:9px 16px 10px; font:inherit; font-size:13px; line-height:1.35; cursor:pointer; white-space:nowrap; }
.dsms-hubtab:hover { color:var(--dsw-alias-label-primary); }
.dsms-hubtab[aria-selected="true"] { color:var(--dsw-alias-label-primary); border-bottom-color:var(--dsw-alias-brand-primary); font-weight:650; }
.dsms-hubtab:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-3px; border-radius:6px 6px 0 0; }
.dsms-page { display:flex; flex-direction:column; gap:18px; min-width:0; }
.dsms-tabpanel { min-width:0; }
.dsms-tabpanel:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:4px; border-radius:8px; }
.dsms-section-intro { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; }
.dsms-section-intro h2 { margin:0 0 5px; font-size:19px; line-height:1.3; font-weight:650; letter-spacing:-.01em; }
.dsms-section-intro p { margin:0; max-width:760px; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.65; }
.dsms-hsearch { display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:16px; }
.dsms-connection { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:12px 16px; border-radius:12px; background:var(--dsw-alias-bg-layer-2); border:1px solid var(--dsw-alias-border-l1); font-size:13px; }
.dsms-connection-main { display:flex; align-items:center; gap:10px; min-width:0; flex-wrap:wrap; }
.dsms-connection strong { font-weight:600; }
.dsms-connection span { color:var(--dsw-alias-label-secondary); }
.dsms-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.dsms-button { appearance:none; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); border-radius:8px; padding:7px 12px; font:inherit; font-size:12px; line-height:1.2; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; transition:background .15s,border-color .15s,opacity .15s; }
.dsms-button:hover { background:var(--dsw-alias-bg-layer-2); border-color:var(--dsw-alias-border-l2); }
.dsms-button:focus-visible, .dsms-input:focus-visible, .dsms-select:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.dsms-button[disabled] { opacity:.45; cursor:not-allowed; }
.dsms-button.primary { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.dsms-button.primary:hover { filter:brightness(1.05); background:var(--dsw-alias-brand-primary); }
.dsms-button.danger { color:var(--dsw-alias-state-error-primary); }
.dsms-button.ghost { border-color:transparent; background:transparent; }
.dsms-button.small { padding:5px 9px; font-size:11px; }
.dsms-button.icon { width:30px; height:30px; padding:0; }
.dsms-input, .dsms-select, .dsms-textarea { box-sizing:border-box; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); border-radius:8px; padding:8px 10px; font:inherit; font-size:12px; min-height:34px; }
.dsms-input::placeholder, .dsms-textarea::placeholder { color:var(--dsw-alias-label-secondary); opacity:.75; }
.dsms-search { flex:1 1 240px; min-width:180px; max-width:420px; }
.dsms-select { min-width:120px; }
.dsms-textarea { width:100%; min-height:82px; resize:vertical; }
.dsms-badge { display:inline-flex; align-items:center; gap:4px; border:1px solid transparent; border-radius:999px; padding:3px 8px; font-size:10.5px; line-height:1.2; font-weight:600; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); white-space:nowrap; }
.dsms-badge.ok { background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, var(--dsw-alias-bg-base)); border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, transparent); color:var(--dsw-alias-label-primary); }
.dsms-badge.warn { background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 15%, var(--dsw-alias-bg-base)); border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 38%, transparent); color:var(--dsw-alias-label-primary); }
.dsms-badge.error { background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, var(--dsw-alias-bg-base)); border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 38%, transparent); color:var(--dsw-alias-label-primary); }
.dsms-subtabs { display:flex; gap:4px; border-bottom:1px solid var(--dsw-alias-border-l1); padding-bottom:0; }
.dsms-subtab { border:0; background:none; color:var(--dsw-alias-label-secondary); font:inherit; font-size:13px; padding:9px 12px 10px; cursor:pointer; border-bottom:2px solid transparent; }
.dsms-subtab[aria-pressed="true"] { color:var(--dsw-alias-label-primary); border-bottom-color:var(--dsw-alias-brand-primary); font-weight:600; }
.dsms-subtab:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-2px; border-radius:5px; }
.dsms-section { display:flex; flex-direction:column; gap:12px; }
.dsms-section-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.dsms-section-head h2 { margin:0; font-size:15px; font-weight:650; letter-spacing:-.01em; }
.dsms-section-head p { margin:4px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsms-list { display:flex; flex-direction:column; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; overflow:hidden; background:var(--dsw-alias-bg-layer-1); }
.dsms-row { display:flex; align-items:flex-start; gap:14px; padding:14px 16px; border-top:1px solid var(--dsw-alias-border-l1); min-width:0; }
.dsms-row:first-child { border-top:0; }
.dsms-row:hover { background:var(--dsw-alias-bg-layer-2); }
.dsms-row-main { min-width:0; flex:1; }
.dsms-row-title { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.dsms-row-title strong { font-size:13px; font-weight:620; overflow-wrap:anywhere; }
.dsms-row-desc { margin:5px 0 0; color:var(--dsw-alias-label-secondary); font-size:12.5px; line-height:1.55; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.dsms-meta { display:flex; gap:10px; flex-wrap:wrap; margin-top:6px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.dsms-monogram { width:36px; height:36px; flex:0 0 36px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; color:var(--dsw-alias-brand-primary); background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-2)); }
.dsms-row-actions { display:flex; gap:6px; align-items:center; padding-top:1px; flex-wrap:wrap; justify-content:flex-end; }
.dsms-empty { border:1px dashed var(--dsw-alias-border-l2); border-radius:12px; padding:30px 20px; text-align:center; color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsms-empty strong { display:block; color:var(--dsw-alias-label-primary); font-size:13px; margin-bottom:5px; }
.dsms-error { border:1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, transparent); background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color:var(--dsw-alias-state-error-primary); padding:10px 12px; border-radius:9px; font-size:12px; line-height:1.5; }
.dsms-notice { border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); border-radius:9px; padding:10px 12px; font-size:12px; line-height:1.55; color:var(--dsw-alias-label-secondary); }
.dsms-loading { display:flex; align-items:center; justify-content:center; gap:8px; padding:28px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsms-spin { width:14px; height:14px; border:2px solid var(--dsw-alias-border-l2); border-top-color:var(--dsw-alias-brand-primary); border-radius:50%; animation:dsms-spin .7s linear infinite; }
@keyframes dsms-spin { to { transform:rotate(360deg); } }
.dsms-overlay { position:fixed; inset:0; z-index:80; background:color-mix(in srgb, var(--dsw-alias-label-primary) 40%, transparent); display:flex; align-items:center; justify-content:center; padding:24px; box-sizing:border-box; }
.dsms-dialog { width:min(680px, 100%); max-height:min(82vh, 760px); display:flex; flex-direction:column; background:var(--dsw-alias-bg-overlay); border:1px solid var(--dsw-alias-border-l2); border-radius:14px; box-shadow:0 24px 70px color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent); overflow:hidden; }
.dsms-dialog.wide { width:min(820px,100%); }
.dsms-dialog-head { padding:18px 20px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); display:flex; align-items:flex-start; justify-content:space-between; gap:16px; }
.dsms-dialog-head h2 { margin:0; font-size:16px; font-weight:650; }
.dsms-dialog-head p { margin:5px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.5; }
.dsms-dialog-body { padding:18px 20px; overflow:auto; display:flex; flex-direction:column; gap:14px; }
.dsms-dialog-foot { padding:12px 20px; border-top:1px solid var(--dsw-alias-border-l1); display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; }
.dsms-field { display:flex; flex-direction:column; gap:6px; }
.dsms-field label { font-size:11px; font-weight:600; }
.dsms-field small { color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.45; }
.dsms-config { border:1px solid var(--dsw-alias-border-l1); border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:9px; }
.dsms-config-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.dsms-config code { font-family:ui-monospace, SFMono-Regular, Consolas, monospace; font-size:11px; word-break:break-all; }
.dsms-issue { display:flex; gap:8px; padding:8px 0; border-top:1px solid var(--dsw-alias-border-l1); font-size:11.5px; line-height:1.5; }
.dsms-issue:first-child { border-top:0; }
.dsms-issue-dot { width:6px; height:6px; border-radius:50%; margin-top:6px; flex:0 0 6px; background:var(--dsw-alias-state-warn-primary); }
.dsms-issue.info .dsms-issue-dot { background:var(--dsw-alias-brand-primary); }
.dsms-steps { display:flex; flex-direction:column; gap:10px; }
.dsms-step { display:flex; gap:10px; align-items:flex-start; font-size:12px; }
.dsms-step-dot { width:16px; height:16px; flex:0 0 16px; border-radius:50%; border:1px solid var(--dsw-alias-border-l2); display:flex; align-items:center; justify-content:center; font-size:9px; color:var(--dsw-alias-label-secondary); margin-top:1px; }
.dsms-step.done .dsms-step-dot { background:var(--dsw-alias-state-success-primary); border-color:var(--dsw-alias-state-success-primary); color:var(--dsw-alias-bg-base); }
.dsms-step small { display:block; color:var(--dsw-alias-label-secondary); margin-top:2px; }
.dsms-more { display:flex; justify-content:center; padding-top:2px; }
.dsms-tokenstate { width:8px; height:8px; border-radius:50%; background:var(--dsw-alias-state-idle-primary); flex:0 0 8px; }
.dsms-tokenstate.ok { background:var(--dsw-alias-state-success-primary); }
.dsms-tokenstate.error { background:var(--dsw-alias-state-error-primary); }
.dsms-inline { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.dsms-check { display:flex; gap:8px; align-items:flex-start; font-size:12px; line-height:1.5; }
.dsms-check input { margin-top:3px; }
.dsms-muted { color:var(--dsw-alias-label-secondary); font-size:11px; }
.dsms-toast { position:sticky; bottom:12px; align-self:flex-end; background:var(--dsw-alias-bg-overlay); border:1px solid var(--dsw-alias-border-l2); box-shadow:0 10px 30px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent); border-radius:9px; padding:10px 14px; font-size:12px; z-index:5; }
.dsms-toast.error { color:var(--dsw-alias-state-error-primary); border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent); }
@media (max-width: 760px) {
  .dsms-root { padding:4px 0 32px; }
  .dsms-section-intro { align-items:flex-start; flex-direction:column; }
  .dsms-section-intro .dsms-actions { align-self:flex-start; }
  .dsms-section-head { align-items:flex-start; flex-direction:column; }
  .dsms-section-head > .dsms-button { align-self:flex-start; }
  .dsms-row { flex-wrap:wrap; }
  .dsms-row-actions { justify-content:flex-end; }
  .dsms-overlay { padding:10px; align-items:flex-end; }
  .dsms-dialog { max-height:90vh; border-radius:14px 14px 0 0; }
  .dsms-connection { align-items:flex-start; flex-direction:column; }
}
`;
var STRINGS = {
  zh: {
    mcpTab: "MCP",
    skillsTab: "Skills",
    agentsTab: "Agents",
    communityTitle: "\u9B54\u642D\u793E\u533A",
    communitySubtitle: "\u628A ModelScope \u7684 MCP\u3001Skills \u4E0E Agents \u5E26\u5230 DeepSeek Harness\u3002",
    sectionNavLabel: "\u9B54\u642D\u793E\u533A\u529F\u80FD",
    brand: "ModelScope \xD7 DeepSeek Harness",
    mcpTitle: "\u628A ModelScope \u7684 MCP \u5E26\u8FDB DSH",
    mcpSubtitle: "\u540C\u6B65\u4F60\u5DF2\u90E8\u7F72\u7684\u4E91\u670D\u52A1\uFF0C\u6216\u4ECE\u793E\u533A\u6311\u9009 MCP\u3002\u8FDE\u63A5\u540E\u5373\u53EF\u5728\u4F1A\u8BDD\u4E2D\u76F4\u63A5\u8C03\u7528\u5176\u5DE5\u5177\u3002",
    skillsTitle: "\u5B89\u88C5 ModelScope Skills",
    skillsSubtitle: "\u6D4F\u89C8\u793E\u533A\u6280\u80FD\uFF0C\u5B89\u88C5\u5230 DSH \u7684\u7528\u6237\u6280\u80FD\u76EE\u5F55\u3002\u5B89\u88C5\u540E\u65B0\u7684\u4F1A\u8BDD\u5373\u53EF\u53D1\u73B0\u8FD9\u4E9B\u6280\u80FD\u3002",
    agentsTitle: "\u628A ModelScope Agent \u5BFC\u5165\u4E3A DSH \u6A21\u5F0F",
    agentsSubtitle: "\u5C06\u53EF\u8F6C\u6362\u7684\u89D2\u8272\u63D0\u793A\u3001\u6280\u80FD\u4E0E MCP \u7EC4\u88C5\u6210 DSH \u539F\u751F\u6A21\u5F0F\uFF0C\u539F\u6846\u67B6\u4E0D\u4F1A\u5728 DSH \u4E2D\u8FD0\u884C\u3002",
    configure: "\u914D\u7F6E\u5BC6\u94A5",
    replaceKey: "\u66F4\u6362\u5BC6\u94A5",
    connected: "\u5DF2\u8FDE\u63A5",
    notConfigured: "\u5C1A\u672A\u914D\u7F6E ModelScope \u5BC6\u94A5",
    tokenInvalid: "ModelScope \u5BC6\u94A5\u65E0\u6548\u6216\u5DF2\u8FC7\u671F",
    tokenUnverified: "\u65E0\u6CD5\u9A8C\u8BC1\u5BC6\u94A5\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC",
    setupHint: "\u516C\u5F00\u8D44\u6E90\u53EF\u4EE5\u76F4\u63A5\u6D4F\u89C8\uFF1B\u540C\u6B65\u79C1\u6709\u4E91\u90E8\u7F72\u4E0E\u67E5\u770B\u79C1\u6709\u8BE6\u60C5\u9700\u8981\u5BC6\u94A5\u3002",
    cloud: "\u6211\u7684\u4E91\u90E8\u7F72",
    community: "\u793E\u533A MCP",
    syncAll: "\u4E00\u952E\u540C\u6B65\u4E91 MCP",
    refresh: "\u5237\u65B0",
    searchMcp: "\u641C\u7D22 MCP \u540D\u79F0\u3001\u4F5C\u8005\u6216\u7528\u9014",
    searchSkill: "\u641C\u7D22\u6280\u80FD\u540D\u79F0\u6216\u63CF\u8FF0",
    searchAgent: "\u641C\u7D22 Agent \u540D\u79F0\u6216\u63CF\u8FF0",
    search: "\u641C\u7D22",
    loading: "\u6B63\u5728\u8BFB\u53D6 ModelScope\u2026",
    noResult: "\u6CA1\u6709\u627E\u5230\u7ED3\u679C",
    noResultHint: "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u7A7A\u7B5B\u9009\u540E\u518D\u8BD5\u3002",
    loadMore: "\u52A0\u8F7D\u66F4\u591A",
    install: "\u5B89\u88C5\u5230 DSH",
    installShort: "\u5BFC\u5165",
    installed: "\u5DF2\u5B89\u88C5",
    notInstalled: "\u672A\u5B89\u88C5",
    installedTitle: "\u5DF2\u5BFC\u5165 DSH",
    installedEmpty: "\u8FD8\u6CA1\u6709\u5BFC\u5165\u4EFB\u4F55\u8D44\u6E90\u3002",
    update: "\u66F4\u65B0",
    remove: "\u79FB\u9664",
    details: "\u8BE6\u60C5",
    reviewImport: "\u67E5\u770B\u5E76\u5BFC\u5165",
    close: "\u5173\u95ED",
    cancel: "\u53D6\u6D88",
    confirm: "\u786E\u8BA4",
    tokenTitle: "\u914D\u7F6E ModelScope \u5BC6\u94A5",
    tokenHint: "\u5BC6\u94A5\u53EA\u4FDD\u5B58\u5728 DSH \u51ED\u636E\u5E93\u4E2D\uFF0C\u4E0D\u4F1A\u5199\u5165\u63D2\u4EF6\u914D\u7F6E\u6216\u65E5\u5FD7\u3002\u53EF\u524D\u5F80 ModelScope \u4E2A\u4EBA\u8BBE\u7F6E\u521B\u5EFA\u8BBF\u95EE\u4EE4\u724C\u3002",
    tokenPlaceholder: "\u7C98\u8D34 ModelScope \u8BBF\u95EE\u4EE4\u724C",
    saveAndVerify: "\u4FDD\u5B58\u5E76\u9A8C\u8BC1",
    verifying: "\u6B63\u5728\u9A8C\u8BC1\u2026",
    tokenSaved: "\u5BC6\u94A5\u5DF2\u9A8C\u8BC1\u5E76\u4FDD\u5B58\u3002",
    tokenCleared: "\u5BC6\u94A5\u5DF2\u6E05\u9664\u3002",
    cloudEmpty: "\u8FD8\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u4E91\u90E8\u7F72 MCP\u3002",
    cloudHint: "\u5728 ModelScope \u90E8\u7F72 MCP \u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u53EF\u5BFC\u5165\u7684 SSE \u6216 HTTP \u8FDE\u63A5\u3002",
    transports: "\u8FDE\u63A5\u65B9\u5F0F",
    syncStarting: "\u6B63\u5728\u542F\u52A8\u540C\u6B65\u2026",
    operation: "\u64CD\u4F5C\u8FDB\u5EA6",
    operationFailed: "\u64CD\u4F5C\u5931\u8D25",
    operationDone: "\u64CD\u4F5C\u5B8C\u6210",
    operationReloaded: "DSH \u5DF2\u91CD\u65B0\u52A0\u8F7D\uFF0C\u64CD\u4F5C\u7ED3\u679C\u4EE5\u5237\u65B0\u540E\u7684 DSH \u72B6\u6001\u4E3A\u51C6\u3002",
    needRestart: "\u9700\u8981\u91CD\u542F DSH \u540E\u751F\u6548\u3002",
    removeTitle: "\u79FB\u9664\u5DF2\u5BFC\u5165\u8D44\u6E90",
    removeConfirm: "\u53EA\u4F1A\u5220\u9664\u7531\u672C\u63D2\u4EF6\u5B89\u88C5\u4E14\u672A\u88AB\u4FEE\u6539\u7684\u526F\u672C\u3002\u7EE7\u7EED\u5417\uFF1F",
    installedHint: "\u72B6\u6001\u7531 DSH \u5B9E\u9645\u8BFB\u53D6\uFF0C\u4E0D\u53EA\u662F\u4E0B\u8F7D\u7ED3\u679C\u3002",
    detailLoading: "\u6B63\u5728\u8BFB\u53D6\u8BE6\u60C5\u2026",
    compatibility: "\u517C\u5BB9\u6027",
    persona: "\u89D2\u8272\u63D0\u793A",
    skills: "\u6280\u80FD",
    mcps: "MCP",
    skipped: "\u672A\u8F6C\u6362",
    partial: "\u90E8\u5206\u8F6C\u6362",
    compatibleReady: "\u53EF\u5BFC\u5165",
    allowPartial: "\u53EA\u5B89\u88C5\u53EF\u8F6C\u6362\u7684\u90E8\u5206\uFF08\u672A\u5217\u51FA\u7684\u5185\u5BB9\u4E0D\u4F1A\u5BFC\u5165\uFF09",
    installAgent: "\u5BFC\u5165\u4E3A DSH \u6A21\u5F0F",
    agentModeHint: "\u5BFC\u5165\u540E\u8BF7\u5728\u65B0\u5EFA\u4F1A\u8BDD\u7684\u6A21\u5F0F\u83DC\u5355\u4E2D\u9009\u62E9\u5B83\u3002\u5DF2\u6709\u4F1A\u8BDD\u4E0D\u4F1A\u81EA\u52A8\u5207\u6362\uFF1B\u82E5\u5217\u8868\u5C1A\u672A\u5237\u65B0\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u6216\u91CD\u542F DSH\u3002",
    agentModeReady: "\u8BE5\u6A21\u5F0F\u5DF2\u8FDB\u5165 DSH \u6A21\u5F0F\u5217\u8868\uFF0C\u53EF\u5728\u65B0\u5EFA\u4F1A\u8BDD\u65F6\u9009\u62E9\u3002",
    agentModeRestart: "DSH \u91CD\u542F\u540E\u8BE5\u6A21\u5F0F\u624D\u4F1A\u751F\u6548\uFF1B\u91CD\u542F\u524D\u4E0D\u4F1A\u663E\u793A\u4E3A\u53EF\u7528\u3002",
    license: "\u8BB8\u53EF\u8BC1",
    source: "\u6765\u6E90",
    noConfig: "\u8BE5\u8D44\u6E90\u6CA1\u6709\u53EF\u5BFC\u5165\u7684\u8FDE\u63A5\u914D\u7F6E\u3002",
    requiresInput: "\u9700\u8981\u586B\u5199",
    secret: "\u5BC6\u94A5",
    installFailed: "\u5B89\u88C5\u5931\u8D25",
    refreshed: "\u72B6\u6001\u5DF2\u5237\u65B0",
    cloudSynced: "\u4E91 MCP \u540C\u6B65\u5B8C\u6210",
    searchCapped: "ModelScope \u7684 MCP \u641C\u7D22\u6700\u591A\u8FD4\u56DE\u524D 100 \u6761\uFF0C\u8BF7\u7528\u5173\u952E\u8BCD\u7F29\u5C0F\u8303\u56F4\u3002",
    quickSync: "\u8BFB\u53D6\u6211\u5728 ModelScope \u5DF2\u90E8\u7F72\u7684\u4E91 MCP\uFF0C\u4E00\u952E\u5199\u5165 DSH\u3002",
    bridgeNote: "SSE \u4F1A\u901A\u8FC7\u63D2\u4EF6\u81EA\u5E26\u7684\u672C\u673A\u6865\u63A5\u8FDB\u7A0B\u63A5\u5165\uFF0C\u4E0D\u5F00\u653E\u76D1\u542C\u7AEF\u53E3\u3002",
    skillNote: "\u5C06\u5B89\u88C5\u5230 DSH \u7528\u6237\u6280\u80FD\u76EE\u5F55\uFF0C\u65B0\u4F1A\u8BDD\u5373\u53EF\u53D1\u73B0\u3002",
    emptyToken: "\u8BF7\u8F93\u5165\u5BC6\u94A5\u3002",
    clearToken: "\u6E05\u9664\u5BC6\u94A5",
    clearConfirm: "\u6E05\u9664\u540E\uFF0C\u540C\u6B65\u4E91\u90E8\u7F72\u548C\u9700\u8981\u5BC6\u94A5\u7684\u8FDE\u63A5\u4F1A\u505C\u6B62\u5DE5\u4F5C\uFF0C\u76F4\u5230\u91CD\u65B0\u914D\u7F6E\u3002\u7EE7\u7EED\u5417\uFF1F",
    downloads: "\u6B21\u4E0B\u8F7D",
    filterLabel: "\u6309\u5206\u7C7B\u7B5B\u9009",
    filterAll: "\u5168\u90E8\u5206\u7C7B",
    filterBrowser: "\u6D4F\u89C8\u5668",
    filterSearch: "\u641C\u7D22",
    filterDeveloper: "\u5F00\u53D1\u8005\u5DE5\u5177",
    filterCommunication: "\u6C9F\u901A\u534F\u4F5C",
    countUnit: "\u9879",
    statusInstalled: "\u5DF2\u5B89\u88C5",
    statusMissing: "\u7F3A\u5931",
    statusFailed: "\u5931\u8D25",
    statusRestart: "\u5F85\u91CD\u542F",
    statusOff: "\u5DF2\u505C\u7528",
    statusPending: "\u8FDE\u63A5\u4E2D",
    statusModified: "\u5DF2\u4FEE\u6539",
    statusUnknown: "\u672A\u77E5"
  },
  en: {
    mcpTab: "MCP",
    skillsTab: "Skills",
    agentsTab: "Agents",
    communityTitle: "ModelScope",
    communitySubtitle: "Bring ModelScope MCP servers, skills and agents into DeepSeek Harness.",
    sectionNavLabel: "ModelScope sections",
    brand: "ModelScope \xD7 DeepSeek Harness",
    mcpTitle: "Bring ModelScope MCP into DSH",
    mcpSubtitle: "Sync the cloud servers you already deployed, or pick an MCP from the community. Its tools become available in your sessions.",
    skillsTitle: "Install ModelScope Skills",
    skillsSubtitle: "Browse community skills and install them into the DSH user skill directory for new sessions.",
    agentsTitle: "Import a ModelScope Agent as a DSH mode",
    agentsSubtitle: "Compose convertible persona, skills and MCPs into a native DSH mode. The original framework does not run inside DSH.",
    configure: "Configure key",
    replaceKey: "Replace key",
    connected: "Connected",
    notConfigured: "ModelScope key is not configured",
    tokenInvalid: "The ModelScope key is invalid or expired",
    tokenUnverified: "Could not verify the key. Check your network.",
    setupHint: "Public resources can be browsed without a key. Private cloud sync and private details require one.",
    cloud: "My cloud servers",
    community: "Community MCP",
    syncAll: "Sync all cloud MCPs",
    refresh: "Refresh",
    searchMcp: "Search MCP name, author or purpose",
    searchSkill: "Search skills by name or description",
    searchAgent: "Search agents by name or description",
    search: "Search",
    loading: "Reading ModelScope\u2026",
    noResult: "No results",
    noResultHint: "Try another keyword or clear the filters.",
    loadMore: "Load more",
    install: "Install into DSH",
    installShort: "Import",
    installed: "Installed",
    notInstalled: "Not installed",
    installedTitle: "Imported into DSH",
    installedEmpty: "Nothing has been imported yet.",
    update: "Update",
    remove: "Remove",
    details: "Details",
    reviewImport: "Review and import",
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    tokenTitle: "Configure a ModelScope key",
    tokenHint: "The key is stored only in the DSH credential store, never in plugin config or logs. Create an access token in your ModelScope account settings.",
    tokenPlaceholder: "Paste a ModelScope access token",
    saveAndVerify: "Save and verify",
    verifying: "Verifying\u2026",
    tokenSaved: "The key was verified and saved.",
    tokenCleared: "The key was removed.",
    cloudEmpty: "No deployed cloud MCPs found.",
    cloudHint: "Deploy an MCP in ModelScope and its SSE or HTTP connection will appear here.",
    transports: "Transports",
    syncStarting: "Starting sync\u2026",
    operation: "Operation progress",
    operationFailed: "Operation failed",
    operationDone: "Operation complete",
    operationReloaded: "DSH reloaded while the operation was running. The refreshed DSH state is authoritative.",
    needRestart: "Restart DSH to apply this change.",
    removeTitle: "Remove imported resource",
    removeConfirm: "Only an unmodified copy installed by this plugin will be removed. Continue?",
    installedHint: "Status is read from DSH, not inferred from a download.",
    detailLoading: "Reading details\u2026",
    compatibility: "Compatibility",
    persona: "Persona",
    skills: "Skills",
    mcps: "MCPs",
    skipped: "Skipped",
    partial: "Partial conversion",
    compatibleReady: "Ready to import",
    allowPartial: "Install only the convertible parts (unlisted content is not imported)",
    installAgent: "Import as DSH mode",
    agentModeHint: "After importing, choose this mode when starting a new session. Existing sessions do not switch automatically; refresh the page or restart DSH if the mode list has not updated.",
    agentModeReady: "This mode is in the DSH mode roster and can be chosen for a new session.",
    agentModeRestart: "This mode becomes available after DSH restarts and is not reported as ready before then.",
    license: "License",
    source: "Source",
    noConfig: "This resource has no importable connection configuration.",
    requiresInput: "Required",
    secret: "Secret",
    installFailed: "Install failed",
    refreshed: "Status refreshed",
    cloudSynced: "Cloud MCP sync complete",
    searchCapped: "ModelScope MCP search returns at most the first 100 matches. Narrow the query to see more.",
    quickSync: "Read the cloud MCPs you deployed in ModelScope and write them into DSH in one step.",
    bridgeNote: "SSE is bridged through a local stdio process owned by this plugin; no listening port is opened.",
    skillNote: "Installs into the DSH user skill directory for new sessions.",
    emptyToken: "Enter a key.",
    clearToken: "Clear key",
    clearConfirm: "Cloud sync and keyed connections will stop working until a key is configured again. Continue?",
    downloads: "downloads",
    filterLabel: "Filter by category",
    filterAll: "All categories",
    filterBrowser: "Browser",
    filterSearch: "Search",
    filterDeveloper: "Developer tools",
    filterCommunication: "Communication",
    countUnit: "items",
    statusInstalled: "Installed",
    statusMissing: "Missing",
    statusFailed: "Failed",
    statusRestart: "Restart needed",
    statusOff: "Disabled",
    statusPending: "Connecting",
    statusModified: "Modified",
    statusUnknown: "Unknown"
  }
};
function useLang(ctx) {
  const active = import_react.default.useSyncExternalStore(
    (cb) => ctx.locale.subscribe(cb),
    () => ctx.locale.getSnapshot().active,
    () => "en"
  );
  return { lang: String(active).toLowerCase().startsWith("zh") ? "zh" : "en", active };
}
function createApi(ctx) {
  return {
    async call(method, payload = {}, signal) {
      const response = await fetch("/api/modelscope", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ method, payload }),
        signal
      });
      if (!response.ok) throw new Error(`ModelScope \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`);
      const result = await response.json();
      if (!result?.ok) {
        const error = new Error(result?.error?.message || "ModelScope request failed");
        error.code = result?.error?.code;
        error.details = result?.error?.details;
        throw error;
      }
      return result.value;
    }
  };
}
function Icon({ name, size = 14 }) {
  const paths = {
    search: "M10.8 4.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2Zm0 2a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Zm4 10.6 4.2 4.2",
    refresh: "M19 8a7 7 0 1 0 .2 7.6M19 3v5h-5",
    plus: "M12 5v14M5 12h14",
    close: "M6 6l12 12M18 6 6 18",
    check: "m5 12 4 4L19 6",
    chevron: "m9 6 6 6-6 6",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    key: "M14.5 9.5a4.5 4.5 0 1 1-4.4-4.5M14.5 9.5 20 4m-3 3 2 2"
  };
  return /* @__PURE__ */ import_react.default.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: paths[name] || paths.arrow }));
}
function Styles() {
  return /* @__PURE__ */ import_react.default.createElement("style", { id: STYLE_ID }, CSS);
}
function Button({ children, variant, size, icon, ...props }) {
  return /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: `dsms-button ${variant || ""} ${size || ""}`, ...props }, icon ? /* @__PURE__ */ import_react.default.createElement(Icon, { name: icon, size: size === "small" ? 12 : 14 }) : null, children);
}
function Badge({ children, tone }) {
  return /* @__PURE__ */ import_react.default.createElement("span", { className: `dsms-badge ${tone || ""}` }, children);
}
function Spinner({ text }) {
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-loading", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsms-spin", "aria-hidden": "true" }), text);
}
function ErrorBox({ error }) {
  return error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-error", role: "alert" }, error.message || String(error)) : null;
}
function Modal({ title, subtitle, children, footer, onClose, wide, closeLabel = "Close" }) {
  const dialogRef = import_react.default.useRef(null);
  const modalToken = import_react.default.useRef(null);
  const onCloseRef = import_react.default.useRef(onClose);
  onCloseRef.current = onClose;
  import_react.default.useEffect(() => {
    const token = {};
    modalToken.current = token;
    MODAL_STACK.push(token);
    const previous = document.activeElement;
    const node = dialogRef.current;
    const focusable = () => [...node?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || []];
    (node?.querySelector("[data-autofocus]") || focusable()[0])?.focus();
    const onKey = (event) => {
      if (MODAL_STACK[MODAL_STACK.length - 1] !== token) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const index = MODAL_STACK.indexOf(token);
      if (index >= 0) MODAL_STACK.splice(index, 1);
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, []);
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-overlay", role: "presentation", onMouseDown: (event) => {
    if (event.target === event.currentTarget && MODAL_STACK[MODAL_STACK.length - 1] === modalToken.current) onCloseRef.current?.();
  } }, /* @__PURE__ */ import_react.default.createElement("div", { ref: dialogRef, className: `dsms-dialog ${wide ? "wide" : ""}`, role: "dialog", "aria-modal": "true", "aria-label": title }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-dialog-head" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("h2", null, title), subtitle ? /* @__PURE__ */ import_react.default.createElement("p", null, subtitle) : null), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "ghost", size: "small icon", "aria-label": closeLabel, onClick: onClose }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "close" }))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-dialog-body" }, children), footer ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-dialog-foot" }, footer) : null));
}
function Monogram({ name }) {
  const letter = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-monogram", "aria-hidden": "true" }, letter);
}
function stateText(t, state) {
  return {
    installed: t.statusInstalled,
    missing: t.statusMissing,
    failed: t.statusFailed,
    "restart-required": t.statusRestart,
    off: t.statusOff,
    pending: t.statusPending,
    connecting: t.statusPending,
    modified: t.statusModified,
    unknown: t.statusUnknown
  }[state] || state;
}
function TokenDialog({ api, t, onClose, onSaved, status }) {
  const [token, setToken] = import_react.default.useState("");
  const [busy, setBusy] = import_react.default.useState(false);
  const [error, setError] = import_react.default.useState(null);
  const [message, setMessage] = import_react.default.useState("");
  const [confirmClear, setConfirmClear] = import_react.default.useState(false);
  const save = async () => {
    if (!token.trim()) {
      setError(new Error(t.emptyToken));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      await api.call("setToken", { token: token.trim() });
      setToken("");
      setMessage(t.tokenSaved);
      await onSaved?.();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const clear = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.call("clearToken");
      setConfirmClear(false);
      setMessage(t.tokenCleared);
      await onSaved?.();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ import_react.default.createElement(Modal, { title: t.tokenTitle, subtitle: t.tokenHint, closeLabel: t.close, onClose: busy ? () => {
  } : onClose, footer: /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, status?.tokenConfigured ? /* @__PURE__ */ import_react.default.createElement(Button, { variant: "danger", onClick: () => setConfirmClear(true), disabled: busy }, t.clearToken) : null, /* @__PURE__ */ import_react.default.createElement(Button, { onClick: onClose, disabled: busy }, t.cancel), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", onClick: save, disabled: busy }, busy ? t.verifying : t.saveAndVerify)) }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-field" }, /* @__PURE__ */ import_react.default.createElement("label", { htmlFor: "dsms-token" }, t.configure), /* @__PURE__ */ import_react.default.createElement("input", { id: "dsms-token", "data-autofocus": true, className: "dsms-input", type: "password", autoComplete: "off", spellCheck: false, value: token, onChange: (event) => setToken(event.target.value), placeholder: t.tokenPlaceholder, disabled: busy })), status?.account?.username ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-inline" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsms-tokenstate ok" }), /* @__PURE__ */ import_react.default.createElement("span", null, t.connected, ": ", /* @__PURE__ */ import_react.default.createElement("strong", null, status.account.username))) : null, /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error }), message ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice", role: "status" }, message) : null, confirmClear ? /* @__PURE__ */ import_react.default.createElement(ConfirmDialog, { title: t.clearToken, message: t.clearConfirm, t, onClose: () => {
    if (!busy) setConfirmClear(false);
  }, onConfirm: clear, busy }) : null);
}
function OperationDialog({ api, id, t, onClose, onFinished }) {
  const [state, setState] = import_react.default.useState(null);
  const [error, setError] = import_react.default.useState(null);
  const [reloaded, setReloaded] = import_react.default.useState(false);
  import_react.default.useEffect(() => {
    let cancelled = false;
    let timer;
    const tick = async () => {
      try {
        const value = await api.call("operation", { operationId: id });
        if (cancelled) return;
        setError(null);
        setState(value);
        if (value.state === "running") timer = setTimeout(tick, 700);
        else onFinished?.(value);
      } catch (err) {
        if (!cancelled) {
          if (err?.code === "modelscope/operation-missing") {
            setError(null);
            setReloaded(true);
            onFinished?.({ state: "done", reloaded: true, result: {} });
            return;
          }
          setError(err);
          timer = setTimeout(tick, 1500);
        }
      }
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id]);
  const done = state?.state === "done" || reloaded;
  const failed = state?.state === "failed" || state?.state === "cancelled";
  return /* @__PURE__ */ import_react.default.createElement(Modal, { title: t.operation, subtitle: state?.type === "sync-cloud" ? t.cloud : t.install, closeLabel: t.close, onClose, footer: /* @__PURE__ */ import_react.default.createElement(Button, { onClick: onClose }, t.close) }, !state && !error ? /* @__PURE__ */ import_react.default.createElement(Spinner, { text: t.loading }) : null, /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: error || (failed ? new Error(state?.error?.message || t.operationFailed) : null) }), state?.steps?.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-steps" }, state.steps.map((step, index) => /* @__PURE__ */ import_react.default.createElement("div", { className: `dsms-step ${step.state === "done" ? "done" : ""}`, key: `${step.at}-${index}` }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsms-step-dot" }, step.state === "done" ? "\u2713" : ""), /* @__PURE__ */ import_react.default.createElement("div", null, step.detail || step.title)))) : null, done ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice", role: "status" }, reloaded ? t.operationReloaded : `${t.operationDone}${state.result?.needsRestart ? ` ${t.needRestart}` : ""}`) : null);
}
function ConfirmDialog({ title, message, t, onClose, onConfirm, busy }) {
  return /* @__PURE__ */ import_react.default.createElement(Modal, { title, closeLabel: t.close, onClose: busy ? () => {
  } : onClose, footer: /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement(Button, { onClick: onClose, disabled: busy }, t.cancel), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", onClick: onConfirm, disabled: busy }, t.confirm)) }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice" }, message));
}
function SetupBanner({ status, t, onConfigure }) {
  const state = status?.tokenState;
  const ok = state === "valid";
  const text = ok ? `${t.connected}${status?.account?.username ? ` \xB7 ${status.account.username}` : ""}` : state === "invalid" ? t.tokenInvalid : state === "unverified" ? t.tokenUnverified : t.notConfigured;
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-connection" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-connection-main" }, /* @__PURE__ */ import_react.default.createElement("span", { className: `dsms-tokenstate ${ok ? "ok" : state === "invalid" ? "error" : ""}` }), /* @__PURE__ */ import_react.default.createElement("strong", null, text), !ok ? /* @__PURE__ */ import_react.default.createElement("span", null, t.setupHint) : null), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-actions" }, /* @__PURE__ */ import_react.default.createElement(Button, { size: "small", icon: "key", onClick: onConfigure }, status?.tokenConfigured ? t.replaceKey : t.configure)));
}
function InstalledSection({ api, t, kind, entries, onChanged, onOperation }) {
  const items = entries.filter((entry) => entry.kind === kind);
  const [removing, setRemoving] = import_react.default.useState(null);
  const [busy, setBusy] = import_react.default.useState(false);
  const [actionError, setActionError] = import_react.default.useState(null);
  const remove = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const result = await api.call("start", { type: "remove", installationId: removing.id });
      onOperation(result.operationId);
      setRemoving(null);
      onChanged?.();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };
  const update = async (entry) => {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await api.call("start", { type: "update", installationId: entry.id });
      onOperation(result.operationId);
      onChanged?.();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ import_react.default.createElement("section", { className: "dsms-section" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-section-head" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("h2", null, t.installedTitle), /* @__PURE__ */ import_react.default.createElement("p", null, t.installedHint)), /* @__PURE__ */ import_react.default.createElement(Badge, null, items.length, " ", t.countUnit)), /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: actionError }), !items.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-empty" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.installedEmpty)) : /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-list" }, items.map((entry) => {
    const state = entry.live?.state || entry.state;
    const tone = ["installed"].includes(state) ? "ok" : ["failed", "missing"].includes(state) ? "error" : "warn";
    const pending = Boolean(entry.live?.pendingAction);
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row", key: entry.id }, /* @__PURE__ */ import_react.default.createElement(Monogram, { name: entry.name }), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-main" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-title" }, /* @__PURE__ */ import_react.default.createElement("strong", null, entry.name), /* @__PURE__ */ import_react.default.createElement(Badge, { tone }, stateText(t, state))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-meta" }, /* @__PURE__ */ import_react.default.createElement("span", null, entry.sourceId), /* @__PURE__ */ import_react.default.createElement("span", null, new Date(entry.updatedAt).toLocaleString())), kind === "agent" && state === "installed" ? /* @__PURE__ */ import_react.default.createElement("p", { className: "dsms-row-desc" }, t.agentModeReady) : null, kind === "agent" && state === "restart-required" ? /* @__PURE__ */ import_react.default.createElement("p", { className: "dsms-row-desc" }, t.agentModeRestart) : null, entry.live?.error || entry.error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-error", style: { marginTop: 8 } }, entry.live?.error || entry.error) : null), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-actions" }, /* @__PURE__ */ import_react.default.createElement(Button, { size: "small", onClick: () => update(entry), disabled: busy || pending }, t.update), /* @__PURE__ */ import_react.default.createElement(Button, { size: "small", variant: "danger", onClick: () => setRemoving(entry), disabled: busy || pending }, t.remove)));
  })), removing ? /* @__PURE__ */ import_react.default.createElement(ConfirmDialog, { title: t.removeTitle, message: `${removing.name}

${t.removeConfirm}`, t, onClose: () => setRemoving(null), onConfirm: remove, busy }) : null);
}
function ResourceRow({ item, t, badges, onOpen, onInstall, openLabel }) {
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row" }, /* @__PURE__ */ import_react.default.createElement(Monogram, { name: item.name || item.id }), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-main" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-title" }, /* @__PURE__ */ import_react.default.createElement("strong", null, item.name || item.id), badges), item.description ? /* @__PURE__ */ import_react.default.createElement("p", { className: "dsms-row-desc" }, item.description) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-meta" }, /* @__PURE__ */ import_react.default.createElement("span", null, item.id), item.framework ? /* @__PURE__ */ import_react.default.createElement("span", null, item.framework) : null, item.downloads ? /* @__PURE__ */ import_react.default.createElement("span", null, item.downloads, " ", t.downloads) : null)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-actions" }, /* @__PURE__ */ import_react.default.createElement(Button, { size: "small", onClick: onOpen }, openLabel || t.details), onInstall ? /* @__PURE__ */ import_react.default.createElement(Button, { size: "small", variant: "primary", onClick: onInstall }, t.installShort) : null));
}
function DetailDialog({ api, t, kind, id, onClose, onOperation }) {
  const fieldId = import_react.default.useId().replace(/:/g, "");
  const [detail, setDetail] = import_react.default.useState(null);
  const [error, setError] = import_react.default.useState(null);
  const [busy, setBusy] = import_react.default.useState(false);
  const [inputs, setInputs] = import_react.default.useState({});
  const [allowPartial, setAllowPartial] = import_react.default.useState(false);
  const [selectedConfig, setSelectedConfig] = import_react.default.useState(0);
  import_react.default.useEffect(() => {
    api.call("detail", { kind, id }).then(setDetail).catch(setError);
  }, [kind, id]);
  const start = async (payload) => {
    setBusy(true);
    setError(null);
    try {
      const result = await api.call("start", { type: "install", ...payload });
      onOperation(result.operationId);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const installSkill = () => start({ kind: "skill", id });
  const installAgent = () => start({ kind: "agent", id, options: { allowPartial } });
  const installMcp = (config2) => start({ kind: "mcp", id, options: { configIndex: config2.index, inputs } });
  const config = detail?.preflight?.configs?.[selectedConfig];
  return /* @__PURE__ */ import_react.default.createElement(Modal, { title: detail?.name || id, subtitle: detail?.id, closeLabel: t.close, onClose: busy ? () => {
  } : onClose, wide: true, footer: /* @__PURE__ */ import_react.default.createElement(Button, { onClick: onClose, disabled: busy }, t.close) }, !detail && !error ? /* @__PURE__ */ import_react.default.createElement(Spinner, { text: t.detailLoading }) : null, /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error }), detail ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, detail.description ? /* @__PURE__ */ import_react.default.createElement("p", { style: { margin: 0, fontSize: 13, lineHeight: 1.65, color: "var(--dsw-alias-label-secondary)" } }, detail.description) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-meta" }, detail.license ? /* @__PURE__ */ import_react.default.createElement("span", null, t.license, ": ", detail.license) : null, detail.framework ? /* @__PURE__ */ import_react.default.createElement("span", null, detail.framework) : null, detail.sourceUrl ? /* @__PURE__ */ import_react.default.createElement("a", { href: detail.sourceUrl, target: "_blank", rel: "noreferrer" }, t.source) : null), kind === "skill" ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config-head" }, /* @__PURE__ */ import_react.default.createElement("strong", null, detail.preflight?.skillName), /* @__PURE__ */ import_react.default.createElement(Badge, { tone: "ok" }, t.install)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-muted" }, t.skillNote), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", onClick: installSkill, disabled: busy }, busy ? t.loading : t.install)) : null, kind === "agent" ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config-head" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.compatibility), /* @__PURE__ */ import_react.default.createElement(Badge, { tone: detail.preflight?.partial ? "warn" : "ok" }, detail.preflight?.partial ? t.partial : t.compatibleReady)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-meta" }, /* @__PURE__ */ import_react.default.createElement("span", null, t.persona, ": ", detail.preflight?.counts?.personaFiles || 0), /* @__PURE__ */ import_react.default.createElement("span", null, t.skills, ": ", detail.preflight?.counts?.skills || 0), /* @__PURE__ */ import_react.default.createElement("span", null, t.mcps, ": ", detail.preflight?.counts?.mcps || 0), /* @__PURE__ */ import_react.default.createElement("span", null, t.skipped, ": ", detail.preflight?.counts?.skippedMcps || 0)), (detail.preflight?.issues || []).map((issue, index) => /* @__PURE__ */ import_react.default.createElement("div", { className: `dsms-issue ${issue.level}`, key: index }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsms-issue-dot" }), /* @__PURE__ */ import_react.default.createElement("span", null, issue.text))), detail.preflight?.commands?.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice", style: { whiteSpace: "pre-wrap" } }, detail.preflight.commands.map((command) => `${command.name}: ${command.command} ${(command.args || []).join(" ")}`).join("\n")) : null, detail.preflight?.partial ? /* @__PURE__ */ import_react.default.createElement("label", { className: "dsms-check" }, /* @__PURE__ */ import_react.default.createElement("input", { type: "checkbox", checked: allowPartial, onChange: (event) => setAllowPartial(event.target.checked) }), /* @__PURE__ */ import_react.default.createElement("span", null, t.allowPartial)) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-muted" }, t.agentModeHint), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", onClick: installAgent, disabled: busy || detail.preflight?.partial && !allowPartial }, busy ? t.loading : t.installAgent)) : null, kind === "mcp" ? detail.preflight?.configs?.length ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-field" }, /* @__PURE__ */ import_react.default.createElement("label", { htmlFor: `${fieldId}-transport` }, t.transports), /* @__PURE__ */ import_react.default.createElement("select", { id: `${fieldId}-transport`, className: "dsms-select", value: selectedConfig, onChange: (event) => setSelectedConfig(Number(event.target.value)) }, detail.preflight.configs.map((item, index) => /* @__PURE__ */ import_react.default.createElement("option", { key: index, value: index }, item.transport, " \xB7 ", item.command || item.urlHint || item.serverName)))), config ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-config-head" }, /* @__PURE__ */ import_react.default.createElement("strong", null, config.serverName), /* @__PURE__ */ import_react.default.createElement(Badge, { tone: config.supported ? "ok" : "error" }, config.transport)), config.command ? /* @__PURE__ */ import_react.default.createElement("code", null, config.command, " ", (config.parameters || []).length ? "" : "") : null, config.urlHint ? /* @__PURE__ */ import_react.default.createElement("code", null, config.urlHint) : null, (config.parameters || []).map((parameter, index) => {
    const inputId = `${fieldId}-parameter-${index}`;
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-field", key: parameter.key }, /* @__PURE__ */ import_react.default.createElement("label", { htmlFor: inputId }, parameter.name || parameter.key, parameter.required ? ` \xB7 ${t.requiresInput}` : "", parameter.secret ? ` \xB7 ${t.secret}` : ""), /* @__PURE__ */ import_react.default.createElement("input", { id: inputId, className: "dsms-input", type: parameter.secret ? "password" : "text", value: inputs[parameter.key] || "", onChange: (event) => setInputs((current) => ({ ...current, [parameter.key]: event.target.value })) }), parameter.description ? /* @__PURE__ */ import_react.default.createElement("small", null, parameter.description) : null);
  }), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", onClick: () => installMcp(config), disabled: busy || !config.supported }, busy ? t.loading : t.install)) : null) : /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice" }, t.noConfig) : null, detail.readme ? /* @__PURE__ */ import_react.default.createElement("details", null, /* @__PURE__ */ import_react.default.createElement("summary", { className: "dsms-muted" }, t.details), /* @__PURE__ */ import_react.default.createElement("pre", { style: { whiteSpace: "pre-wrap", fontSize: 11, lineHeight: 1.6, maxHeight: 260, overflow: "auto" } }, detail.readme)) : null) : null);
}
function useResourceSearch(api, kind, query, category) {
  const [items, setItems] = import_react.default.useState([]);
  const [page, setPage] = import_react.default.useState(1);
  const [total, setTotal] = import_react.default.useState(0);
  const [capped, setCapped] = import_react.default.useState(false);
  const [loading, setLoading] = import_react.default.useState(false);
  const [error, setError] = import_react.default.useState(null);
  const [revision, setRevision] = import_react.default.useState(0);
  const sequence = import_react.default.useRef(0);
  const activeController = import_react.default.useRef(null);
  const load = import_react.default.useCallback(async (nextPage, replace) => {
    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;
    const current = ++sequence.current;
    setLoading(true);
    setError(null);
    try {
      const result = await api.call("search", { kind, query, page: nextPage, category }, controller.signal);
      if (current !== sequence.current) return;
      setItems((current2) => replace ? result.items : [...current2, ...result.items]);
      setPage(nextPage);
      setTotal(result.total);
      setCapped(result.capped === true);
    } catch (err) {
      if (current === sequence.current && err?.name !== "AbortError") setError(err);
    } finally {
      if (current === sequence.current) setLoading(false);
    }
  }, [api, kind, query, category]);
  import_react.default.useEffect(() => {
    const timer = setTimeout(() => load(1, true), 260);
    return () => {
      clearTimeout(timer);
      activeController.current?.abort();
      sequence.current += 1;
    };
  }, [load, revision]);
  return {
    items,
    page,
    total,
    capped,
    loading,
    error,
    loadMore: () => load(page + 1, false),
    refresh: () => setRevision((x) => x + 1)
  };
}
function ExplorerPage({ ctx, api, kind, t }) {
  const [status, setStatus] = import_react.default.useState(null);
  const [entries, setEntries] = import_react.default.useState([]);
  const [tokenOpen, setTokenOpen] = import_react.default.useState(false);
  const [detailId, setDetailId] = import_react.default.useState(null);
  const [operationId, setOperationId] = import_react.default.useState(null);
  const [query, setQuery] = import_react.default.useState("");
  const [category, setCategory] = import_react.default.useState("");
  const [toast, setToast] = import_react.default.useState(null);
  const [pageError, setPageError] = import_react.default.useState(null);
  const search = useResourceSearch(api, kind, query, category);
  const [cloudEntries, setCloudEntries] = import_react.default.useState([]);
  const [cloudLoading, setCloudLoading] = import_react.default.useState(false);
  const [cloudError, setCloudError] = import_react.default.useState(null);
  const [mcpMode, setMcpMode] = import_react.default.useState("cloud");
  const refreshStatus = async () => {
    try {
      setStatus(await api.call("status"));
      setPageError(null);
    } catch (err) {
      setPageError(err);
      throw err;
    }
  };
  const refreshInstalled = async () => {
    try {
      setEntries(await api.call("installations"));
    } catch (err) {
      setPageError(err);
      throw err;
    }
  };
  const refreshCloud = async () => {
    if (kind !== "mcp" || !status?.tokenConfigured) return;
    setCloudLoading(true);
    setCloudError(null);
    try {
      setCloudEntries(await api.call("cloud"));
    } catch (err) {
      setCloudError(err);
    } finally {
      setCloudLoading(false);
    }
  };
  import_react.default.useEffect(() => {
    refreshStatus().catch(() => {
    });
    refreshInstalled().catch(() => {
    });
  }, []);
  import_react.default.useEffect(() => {
    if (kind === "mcp" && status?.tokenConfigured) refreshCloud();
  }, [status?.tokenConfigured]);
  import_react.default.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  const onOperation = (id) => setOperationId(id);
  const afterOperation = async (op) => {
    const refreshView = async () => {
      await Promise.all([refreshStatus(), refreshInstalled()]).catch(() => {
      });
      if (kind === "mcp") refreshCloud();
    };
    await refreshView();
    if (op?.reloaded) {
      for (const delay of [800, 1600]) {
        await new Promise((resolve) => setTimeout(resolve, delay));
        await refreshView();
      }
    }
    if (search.items?.length) search.refresh();
    if (op?.state === "done" && !op.reloaded) setToast({ text: kind === "mcp" && op.type === "sync-cloud" ? t.cloudSynced : t.operationDone, tone: "ok" });
  };
  const title = kind === "mcp" ? t.mcpTitle : kind === "skill" ? t.skillsTitle : t.agentsTitle;
  const subtitle = kind === "mcp" ? t.mcpSubtitle : kind === "skill" ? t.skillsSubtitle : t.agentsSubtitle;
  const placeholder = kind === "mcp" ? t.searchMcp : kind === "skill" ? t.searchSkill : t.searchAgent;
  const startSync = async () => {
    try {
      const result = await api.call("start", { type: "sync-cloud" });
      onOperation(result.operationId);
    } catch (err) {
      setToast({ text: err.message, tone: "error" });
    }
  };
  const installCloud = async (entry, endpoint) => {
    try {
      const result = await api.call("start", { type: "install", kind: "mcp", id: entry.id, options: { cloud: true, endpointId: endpoint.endpointId } });
      onOperation(result.operationId);
    } catch (err) {
      setToast({ text: err.message, tone: "error" });
    }
  };
  const installSkillDirect = async (item) => {
    try {
      const result = await api.call("start", { type: "install", kind: "skill", id: item.id });
      onOperation(result.operationId);
    } catch (err) {
      setToast({ text: err.message, tone: "error" });
    }
  };
  const refreshAll = async () => {
    setPageError(null);
    try {
      await Promise.all([refreshStatus(), refreshInstalled()]);
      search.refresh();
      if (kind === "mcp") await refreshCloud();
      setToast({ text: t.refreshed, tone: "ok" });
    } catch (err) {
      setToast({ text: err.message, tone: "error" });
    }
  };
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-page" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-section-intro" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("h2", null, title), /* @__PURE__ */ import_react.default.createElement("p", null, subtitle)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-actions" }, /* @__PURE__ */ import_react.default.createElement(Button, { icon: "refresh", onClick: refreshAll }, t.refresh))), /* @__PURE__ */ import_react.default.createElement(SetupBanner, { status, t, onConfigure: () => setTokenOpen(true) }), /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: pageError }), kind === "mcp" ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-subtabs", role: "group", "aria-label": t.mcpTab }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "dsms-subtab", "aria-pressed": mcpMode === "cloud", onClick: () => setMcpMode("cloud") }, t.cloud), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "dsms-subtab", "aria-pressed": mcpMode === "community", onClick: () => setMcpMode("community") }, t.community)), mcpMode === "cloud" ? /* @__PURE__ */ import_react.default.createElement("section", { className: "dsms-section", "aria-busy": cloudLoading }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-section-head" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("p", null, t.quickSync)), /* @__PURE__ */ import_react.default.createElement(Button, { variant: "primary", size: "small", onClick: startSync, disabled: !status?.tokenConfigured }, t.syncAll)), !status?.tokenConfigured ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-empty" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.notConfigured), /* @__PURE__ */ import_react.default.createElement("span", null, t.setupHint)) : null, /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: cloudError }), cloudLoading ? /* @__PURE__ */ import_react.default.createElement(Spinner, { text: t.loading }) : null, !cloudLoading && status?.tokenConfigured && !cloudEntries.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-empty" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.cloudEmpty), /* @__PURE__ */ import_react.default.createElement("span", null, t.cloudHint)) : null, cloudEntries.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-list" }, cloudEntries.map((entry) => /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row", key: entry.id }, /* @__PURE__ */ import_react.default.createElement(Monogram, { name: entry.name }), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-main" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-title" }, /* @__PURE__ */ import_react.default.createElement("strong", null, entry.name), entry.installed ? /* @__PURE__ */ import_react.default.createElement(Badge, { tone: "ok" }, t.installed) : null), entry.description ? /* @__PURE__ */ import_react.default.createElement("p", { className: "dsms-row-desc" }, entry.description) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-meta" }, (entry.endpoints || []).map((endpoint) => /* @__PURE__ */ import_react.default.createElement("span", { key: endpoint.endpointId }, endpoint.transport === "sse" ? "SSE" : "HTTP", " \xB7 ", endpoint.hint, endpoint.authRequired ? " \xB7 key" : "", endpoint.expiration ? ` \xB7 ${endpoint.expiration}` : "")))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-row-actions" }, (entry.endpoints || []).filter((endpoint) => endpoint.accessible).map((endpoint) => /* @__PURE__ */ import_react.default.createElement(Button, { key: endpoint.endpointId, size: "small", variant: "primary", onClick: () => installCloud(entry, endpoint) }, endpoint.transport === "sse" ? "SSE" : "HTTP", " ", t.installShort)))))) : null) : /* @__PURE__ */ import_react.default.createElement("section", { className: "dsms-section", "aria-busy": search.loading }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-hsearch" }, /* @__PURE__ */ import_react.default.createElement("input", { className: "dsms-input dsms-search", value: query, onChange: (event) => setQuery(event.target.value), placeholder, "aria-label": placeholder }), /* @__PURE__ */ import_react.default.createElement(Button, { icon: "search", onClick: search.refresh }, t.search), /* @__PURE__ */ import_react.default.createElement("select", { className: "dsms-select", value: category, onChange: (event) => setCategory(event.target.value), "aria-label": t.filterLabel }, /* @__PURE__ */ import_react.default.createElement("option", { value: "" }, t.filterAll), /* @__PURE__ */ import_react.default.createElement("option", { value: "browser-automation" }, t.filterBrowser), /* @__PURE__ */ import_react.default.createElement("option", { value: "search" }, t.filterSearch), /* @__PURE__ */ import_react.default.createElement("option", { value: "developer-tools" }, t.filterDeveloper), /* @__PURE__ */ import_react.default.createElement("option", { value: "communication" }, t.filterCommunication))), search.capped ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-notice" }, t.searchCapped) : null, /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: search.error }), search.loading && !search.items.length ? /* @__PURE__ */ import_react.default.createElement(Spinner, { text: t.loading }) : null, !search.loading && !search.items.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-empty" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.noResult), /* @__PURE__ */ import_react.default.createElement("span", null, t.noResultHint)) : null, search.items.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-list" }, search.items.map((item) => /* @__PURE__ */ import_react.default.createElement(ResourceRow, { key: item.id, item, t, badges: item.hosted ? /* @__PURE__ */ import_react.default.createElement(Badge, null, "Hosted") : null, onOpen: () => setDetailId(item.id) }))) : null, search.items.length && search.items.length < search.total ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-more" }, /* @__PURE__ */ import_react.default.createElement(Button, { onClick: search.loadMore, disabled: search.loading }, search.loading ? t.loading : t.loadMore)) : null)) : /* @__PURE__ */ import_react.default.createElement("section", { className: "dsms-section", "aria-busy": search.loading }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-hsearch" }, /* @__PURE__ */ import_react.default.createElement("input", { className: "dsms-input dsms-search", value: query, onChange: (event) => setQuery(event.target.value), placeholder, "aria-label": placeholder }), /* @__PURE__ */ import_react.default.createElement(Button, { icon: "search", onClick: search.refresh }, t.search)), /* @__PURE__ */ import_react.default.createElement(ErrorBox, { error: search.error }), search.loading && !search.items.length ? /* @__PURE__ */ import_react.default.createElement(Spinner, { text: t.loading }) : null, !search.loading && !search.items.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-empty" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t.noResult), /* @__PURE__ */ import_react.default.createElement("span", null, t.noResultHint)) : null, search.items.length ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-list" }, search.items.map((item) => /* @__PURE__ */ import_react.default.createElement(ResourceRow, { key: item.id, item, t, badges: kind === "agent" && item.framework ? /* @__PURE__ */ import_react.default.createElement(Badge, null, item.framework) : null, onOpen: () => setDetailId(item.id), onInstall: kind === "skill" ? () => installSkillDirect(item) : null, openLabel: kind === "agent" ? t.reviewImport : void 0 }))) : null, search.items.length && search.items.length < search.total ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-more" }, /* @__PURE__ */ import_react.default.createElement(Button, { onClick: search.loadMore, disabled: search.loading }, search.loading ? t.loading : t.loadMore)) : null), /* @__PURE__ */ import_react.default.createElement(InstalledSection, { api, t, kind, entries, onChanged: () => {
    Promise.all([refreshInstalled(), refreshStatus()]).catch(() => {
    });
    if (kind === "mcp") refreshCloud();
  }, onOperation }), toast ? /* @__PURE__ */ import_react.default.createElement("div", { className: `dsms-toast ${toast.tone === "error" ? "error" : ""}`, role: toast.tone === "error" ? "alert" : "status" }, toast.text) : null, tokenOpen ? /* @__PURE__ */ import_react.default.createElement(TokenDialog, { api, t, status, onClose: () => setTokenOpen(false), onSaved: async () => {
    await refreshStatus();
    if (kind === "mcp") refreshCloud();
  } }) : null, detailId ? /* @__PURE__ */ import_react.default.createElement(DetailDialog, { api, t, kind, id: detailId, onClose: () => setDetailId(null), onOperation }) : null, operationId ? /* @__PURE__ */ import_react.default.createElement(OperationDialog, { api, t, id: operationId, onClose: () => {
    setOperationId(null);
    afterOperation(null);
  }, onFinished: afterOperation }) : null);
}
var SECTIONS = [
  { id: "mcp", labelKey: "mcpTab" },
  { id: "skill", labelKey: "skillsTab" },
  { id: "agent", labelKey: "agentsTab" }
];
function ModelScopeHub({ ctx, api, t }) {
  const [active, setActive] = import_react.default.useState("mcp");
  const baseId = import_react.default.useId().replace(/:/g, "");
  const tabRefs = import_react.default.useRef({});
  const focusAfterChange = import_react.default.useRef(null);
  import_react.default.useEffect(() => {
    const id = focusAfterChange.current;
    if (!id) return;
    focusAfterChange.current = null;
    tabRefs.current[id]?.focus();
  }, [active]);
  const selectTab = (id, focus) => {
    if (focus) focusAfterChange.current = id;
    setActive(id);
  };
  const onTabKeyDown = (event, index) => {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % SECTIONS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + SECTIONS.length) % SECTIONS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = SECTIONS.length - 1;
    else return;
    event.preventDefault();
    selectTab(SECTIONS[next].id, true);
  };
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-root" }, /* @__PURE__ */ import_react.default.createElement(Styles, null), /* @__PURE__ */ import_react.default.createElement("header", { className: "dsms-hub-intro" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-brand" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsms-logo", "aria-hidden": "true" }, "M"), t.brand), /* @__PURE__ */ import_react.default.createElement("p", null, t.communitySubtitle)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsms-hubtabs", role: "tablist", "aria-label": t.sectionNavLabel }, SECTIONS.map((section, index) => {
    const selected = active === section.id;
    return /* @__PURE__ */ import_react.default.createElement(
      "button",
      {
        key: section.id,
        ref: (node) => {
          tabRefs.current[section.id] = node;
        },
        type: "button",
        role: "tab",
        id: `${baseId}-tab-${section.id}`,
        "aria-selected": selected,
        "aria-controls": `${baseId}-panel-${section.id}`,
        tabIndex: selected ? 0 : -1,
        className: "dsms-hubtab",
        onClick: () => selectTab(section.id, false),
        onKeyDown: (event) => onTabKeyDown(event, index)
      },
      t[section.labelKey]
    );
  })), /* @__PURE__ */ import_react.default.createElement(
    "div",
    {
      role: "tabpanel",
      id: `${baseId}-panel-${active}`,
      "aria-labelledby": `${baseId}-tab-${active}`,
      tabIndex: 0,
      className: "dsms-tabpanel"
    },
    /* @__PURE__ */ import_react.default.createElement(ExplorerPage, { key: active, ctx, api, kind: active, t })
  ));
}
function makePage(ctx, api) {
  return function ModelScopePage() {
    const { lang } = useLang(ctx);
    const t = STRINGS[lang] || STRINGS.en;
    return /* @__PURE__ */ import_react.default.createElement(ModelScopeHub, { ctx, api, t });
  };
}
var index_default = {
  inject: ["slots", "locale", "connection"],
  apply(ctx) {
    const api = createApi(ctx);
    ctx.slots.inject("plugins.tab", () => {
      return ctx.slots.register({
        name: "plugins.tab",
        id: "modelscope",
        order: 20,
        label: () => String(ctx.locale.getSnapshot().active).toLowerCase().startsWith("zh") ? "\u9B54\u642D\u793E\u533A" : "ModelScope"
      }, makePage(ctx, api));
    });
  }
};

    return module.exports;
  }
});
