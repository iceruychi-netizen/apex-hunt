// =====================================================================
//  GIAO DIỆN PIXEL CHO CÁC BẢNG HTML (trại, lò rèn, bếp, kho, cổng, menu,
//  chọn Bùa Lợi, kết quả, thất bại, màn hình chính) — khung 9 mảnh từ PXUI
//  qua border-image, tiêu đề/nút dùng phông pixel VT323 có dấu tiếng Việt.
//  + so sánh chỉ số khi chọn nút rèn, phím tắt trong lò rèn.
// =====================================================================
PXUI_DEF.btnteal = { S: 12, B: 4, fill: '#46d0b0', notch: true, rings: [['#0b0604', '#0b0604'], ['#d8fff4', '#1a6a58'], ['#8affe6', '#2aa88a'], ['#5ae6c8', '#40c8a8']] };
PXUI_DEF.chip = { S: 8, B: 3, fill: '#1a130d', notch: true, rings: [['#0b0604', '#0b0604'], ['#4a3828', '#22180f'], ['#1e160f', '#1a130d']] };
(function () {
  const R = document.documentElement.style;
  for (const k of ['panel', 'dark', 'inset', 'btn', 'btnpri', 'btnon', 'btnteal', 'slot', 'gold', 'chip']) R.setProperty('--px-' + k, `url(${pxuiURL(k)})`);
  const NOTBTN = ':not(.bnode):not(.rk):not(.dish):not(.card2):not(.boon):not(.tal):not(.tnode):not(.mcard):not(.sb):not(.islot):not(.meal2)';
  const css = `
:root{--pxf:"VT323","Courier New",monospace}
#ui .hpanel,#ui .modal{border:21px solid transparent!important;border-image:var(--px-panel) 7 fill / 21px stretch!important;border-radius:0!important;background:none!important;box-shadow:0 26px 70px rgba(0,0,0,.72)!important;image-rendering:pixelated}
#ui .modal{padding:10px 18px 14px!important}
#ui .hpanel{animation:pxin .18s steps(4) both}
#ui .modal{animation:pxpop .22s steps(5) both}
@keyframes pxin{from{transform:translateY(18px);opacity:0}to{transform:none;opacity:1}}
@keyframes pxpop{from{transform:scale(.86);opacity:0}to{transform:none;opacity:1}}
#ui .hph{background:#2a1e14!important;border-bottom:4px solid #0b0604!important;box-shadow:0 2px 0 #6a4a22!important;padding:2px 10px 8px!important;margin:-4px -4px 4px!important}
#ui .hpt b{font-family:var(--pxf)!important;font-weight:400!important;font-size:42px!important;letter-spacing:1px;color:#ffe2a0!important;text-shadow:3px 3px 0 #0b0604;line-height:1}
#ui .hpt small{font-family:var(--pxf);font-size:21px!important;color:#c8b494!important}
#ui .hpi{filter:drop-shadow(2px 2px 0 #0b0604)}
#ui .hpb{padding:12px 14px 14px!important}
#ui .modal .title{font-family:var(--pxf)!important;font-weight:400!important;font-size:54px!important;letter-spacing:2px;color:#ffe2a0!important;text-shadow:4px 4px 0 #0b0604;line-height:1;margin-bottom:6px}
#ui .modal h3,#ui .gh,#ui .hpb h2,#ui .hpb h3,#ui .kh{font-family:var(--pxf)!important;font-weight:400!important;font-size:28px!important;letter-spacing:1px;text-shadow:2px 2px 0 #0b0604;color:#ffd27a!important}
#ui .modal h3{color:#9fe3ff!important}
#ui .modal .cs{font-size:13.5px}
/* nút */
#ui button${NOTBTN}{border:8px solid transparent!important;border-image:var(--px-btn) 4 fill / 8px stretch!important;border-radius:0!important;background:none!important;font-family:var(--pxf)!important;font-size:22px!important;font-weight:400!important;letter-spacing:.5px;color:#f2e4c8!important;text-shadow:2px 2px 0 #0b0604;padding:0 12px!important;min-height:44px;line-height:1.1;image-rendering:pixelated;box-shadow:none!important;transition:none}
#ui button.pri${NOTBTN}{border-image:var(--px-btnpri) 4 fill / 8px stretch!important;color:#2a1606!important;text-shadow:1px 1px 0 #ffeab0!important}
#ui button${NOTBTN}:hover:not(:disabled){filter:brightness(1.18)}
#ui button${NOTBTN}:active:not(:disabled){transform:translateY(2px)}
#ui button:disabled{filter:grayscale(.85) brightness(.72);opacity:.75!important}
#ui .ftabs button.on{border-image:var(--px-btnon) 4 fill / 8px stretch!important;color:#ffe2a0!important}
#ui .ftabs{gap:6px!important}
#ui button.big,#ui .tstart{font-size:34px!important;padding:4px 30px!important;min-height:60px}
#ui button.ggo${NOTBTN},#ui .ggo{border-image:var(--px-btnteal) 4 fill / 8px stretch!important;color:#04201a!important;text-shadow:1px 1px 0 #d8fff4!important;font-size:34px!important;min-height:64px;box-shadow:0 0 26px -6px #7affe0!important}
#ui .hx{font-size:20px!important;min-height:38px}
#ui .ftabs button kbd,#ui .kbd{font-family:var(--pxf);font-size:16px;color:#c8a870;margin-right:6px}
/* thẻ con */
#ui .fdet,#ui .gload,#ui .wheelbox,#ui .pot2,#ui .sg2,#ui .dish,#ui .rk,#ui .gst,#ui .gm,#ui .tal{border:10px solid transparent!important;border-image:var(--px-dark) 5 fill / 10px stretch!important;border-radius:0!important;background:none!important;image-rendering:pixelated}
#ui .fdet{box-shadow:inset 0 4px 0 var(--hc)!important}
#ui .fdh{font-family:var(--pxf);font-weight:400!important;font-size:28px!important;text-shadow:2px 2px 0 #0b0604}
#ui .dish.on,#ui .rk.on{border-image:var(--px-gold) 5 fill / 10px stretch!important}
#ui .gst.mini{box-shadow:inset 4px 0 0 #ffb347!important}#ui .gst.apex{box-shadow:inset 4px 0 0 #ff5a3a!important}
#ui .gst i,#ui .rk .rn{font-family:var(--pxf)!important;font-weight:400!important;font-size:28px!important}
#ui .rk{grid-template-columns:58px 1fr!important}
#ui .gm canvas,#ui .sgh canvas,#ui .wprev canvas,#ui .gm{border-radius:0!important}
#ui .card2,#ui .boon{border-radius:0!important;border-width:3px!important;box-shadow:0 0 0 3px #0b0604,0 0 22px -6px var(--rc),inset 0 0 0 3px rgba(0,0,0,.4)!important}
#ui .card2 b,#ui .tal b{font-family:var(--pxf)!important;font-weight:400!important;font-size:28px!important;text-shadow:2px 2px 0 #0b0604}
#ui .card2 em{font-family:var(--pxf);font-size:18px!important;letter-spacing:.1em}
#ui .card2:hover{transform:translateY(-4px)}
#ui .islot{border-radius:0!important;box-shadow:inset 0 0 0 2px #0b0604}
#ui .islot .icnt{border-radius:0!important;font-family:var(--pxf);font-weight:400;font-size:16px}
#ui .ichip,#ui .mat{border-radius:0!important;box-shadow:0 0 0 2px #0b0604}
#ui .ichip img{border-radius:0!important}
#ui .btree{border-radius:0!important;border:0!important;box-shadow:inset 0 0 0 4px #0b0604,inset 0 0 0 7px #3a2a1c!important}
#ui .flegend,#ui .rleg{font-family:var(--pxf);font-size:18px!important}
#ui .bnode .bl b{border-radius:0!important}
#ui .bnode .lv{border-radius:0!important;font-family:var(--pxf)!important;font-weight:400!important;font-size:14px!important}
#ui .dl span{color:#a8916c!important}
#ui .dlt{font-style:normal;font-family:var(--pxf);font-size:19px;margin-left:6px}#ui .dlt.up{color:#8fff7a}#ui .dlt.dn{color:#ff8a7a}#ui .dlt.eq{color:#a89474}
#ui .dish>div>b{font-family:var(--pxf)!important;font-weight:400!important;font-size:26px!important}
#ui .gm b,#ui .rk b{font-family:var(--pxf);font-weight:400;font-size:21px}
#ui input[type=checkbox]{accent-color:#e0b050;width:16px;height:16px}
#ui .opts{font-family:var(--pxf);font-size:19px!important}
#ui .hpb::-webkit-scrollbar{width:14px}#ui .hpb::-webkit-scrollbar-track{background:#120c08;box-shadow:inset 0 0 0 3px #0b0604}#ui .hpb::-webkit-scrollbar-thumb{background:#8a6a3a;border:3px solid #120c08;box-shadow:inset 0 0 0 2px #c8a060}
/* màn hình chính */
#ui .tlogo{font-family:var(--pxf)!important;font-weight:400!important;letter-spacing:8px!important;line-height:.78!important}
#ui .tlogo .t1{text-shadow:6px 6px 0 #3a2208,0 0 40px rgba(224,176,80,.35)!important}
#ui .tlogo .t2{text-shadow:6px 6px 0 #1a120a!important}
#ui .tsub{font-family:var(--pxf)!important;font-weight:400!important;font-size:26px!important;letter-spacing:.6em!important}
#ui .ttag{font-size:15px}
#ui .thint{font-family:var(--pxf);font-size:18px!important}
#ui .tstart{animation:pxblink 1.6s steps(2) infinite}
@keyframes pxblink{50%{filter:brightness(1.22)}}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

// ---------- so sánh chỉ số khi chọn nút rèn ----------
const _detailHTMLUi = detailHTML;
detailHTML = function (kind) {
  let s = _detailHTMLUi(kind);
  try {
    const isA = kind === 'armor', id = HUB.fsel || (isA ? SAVE.equip.an : SAVE.equip.wn[kind]);
    const delta = (a, b) => { const d = Math.round(a - b); return d > 0 ? `<i class="dlt up">▲ +${d}</i>` : d < 0 ? `<i class="dlt dn">▼ ${d}</i>` : '<i class="dlt eq">=</i>'; };
    if (isA) {
      const cur = aNodeInfo(SAVE.equip.an), f = aNodeInfo(id);
      if (id !== SAVE.equip.an) {
        s = s.replace(/(<span>Phòng thủ<\/span><b>)(\d+)(<\/b>)/, (m, a, v, c) => `${a}${v} ${delta(f.def, cur.def)}${c}`);
        s = s.replace(/(<span>Máu tối đa<\/span><b>)(\d+)(<\/b>)/, (m, a, v, c) => `${a}${v} ${delta(f.def * 2.2, cur.def * 2.2)}${c}`);
      }
    } else {
      const ck = SAVE.equip.weapon, cur = wNodeInfo(ck, SAVE.equip.wn[ck] || 'g1'), f = wNodeInfo(kind, id);
      if (!(ck === kind && SAVE.equip.wn[kind] === id)) s = s.replace(/(<span>Tấn công<\/span><b>)(\d+)(<\/b>)/, (m, a, v, c) => `${a}${v} ${delta(f.atk, cur.atk)}${c}`);
    }
  } catch (e) { console.error(e); }
  return s;
};
// ---------- phím tắt trong lò rèn: 1–5 đổi tab, Enter = rèn/trang bị ----------
window.addEventListener('keydown', (e) => {
  if (!(SCENE === 'game' && W.kind === 'hub' && HUBW.panel === 'forge')) return;
  const tabs = [...Object.keys(WEAPONS), 'armor'], n = +e.key;
  if (n >= 1 && n <= tabs.length) { HUB.ftab = tabs[n - 1]; HUB.fsel = null; showLobby(); e.preventDefault(); }
  else if (e.key === 'Enter') { const b = UI.el.querySelector('.fdet .gorow button:not(:disabled)'); if (b) { b.click(); e.preventDefault(); } }
});
// đánh số tab lò rèn
const _hubForgeUi = hubForge;
hubForge = function () { let i = 0; return _hubForgeUi().replace(/(<div class="ftabs">)([\s\S]*?)(<\/div>)/, (m, a, body, c) => a + body.replace(/(<button[^>]*>)/g, (bm) => `${bm}<span class="kbd">${++i}</span>`) + c); };
