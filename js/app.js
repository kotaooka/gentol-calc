
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
// 画面の文は tr('日本語の文', 値…) で訳す（js/i18n.js）。規格の表（js/tables.js）の見出しと文は lab() で訳す
const tr = I18N.t, lab = I18N.label;
// 英語版（en/）からも同じ sw.js（サイトのルート）を登録する
const SW_BASE = new URL("..", document.currentScript.src);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const idx = (v, his) => his.findIndex(h => v <= h + 1e-9);
const idxGE = (v, lows, max, maxOpen) => {
  if (v < lows[0] - 1e-9) return -1;
  if (maxOpen ? v >= max - 1e-9 : v > max + 1e-9) return -1;
  for (let i = lows.length - 1; i >= 0; i--) if (v >= lows[i] - 1e-9) return i;
  return -1;
};
const decOf = s => { const m = String(s).match(/\.(\d+)/); return m ? m[1].length : 0; };
const grp = s => { const [i, d] = s.split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d !== undefined ? "." + d : ""); };
const fx = (n, d) => grp((Math.round(n * 10 ** d) / 10 ** d).toFixed(d));
const nat = n => grp(String(+n.toFixed(4)));
const num = s => parseFloat(String(s ?? "").normalize("NFKC").replace(/,/g, ""));
const minStr = m => { const d = Math.floor(m / 60), r = Math.round(m - d * 60); return (d ? d + "°" : "") + (r ? r + "′" : (d ? "" : "0′")); };
const dms = deg => { let s = Math.round(deg * 3600); const neg = s < 0; s = Math.abs(s); const d = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (neg ? "−" : "") + d + "°" + (m || x ? m + "′" : "") + (x ? x + "″" : ""); };
const geHeads = (lows, max, first, maxOpen) => lows.map((l, i) => i === 0 && first ? lab(first) : i < lows.length - 1 ? tr("{0}以上{1}未満", l, lows[i + 1]) : (max === Infinity ? tr("{0}以上", l) : tr(maxOpen ? "{0}以上{1}未満" : "{0}以上{1}以下", l, max)));
const glHeads = (his, min) => his.map((h, i) => i === 0 ? (min !== undefined ? tr("{0}〜{1}", min, h) : tr("{0}以下", h)) : tr("{0}超〜{1}", his[i - 1], h));

function parse(raw, kind) {
  const s = String(raw).normalize("NFKC").replace(/\s+/g, "").trim();
  if (!s) return null;
  let m = s.match(/^([0-9]*\.?[0-9]+)(?:°|度)$/);
  if (m) return { raw: s, type: "ang", val: +m[1], str: m[1], typed: true };
  m = s.match(/^([0-9]*\.?[0-9]+)$/);
  if (m && (kind === "ch" || kind === "ang")) return { raw: s, type: kind, pre: "", val: +m[1], str: m[1] };
  m = s.match(/^(?:\d+[-xX×])?(SR|Sφ|SΦ|φ|Φ|ø|Ø|⌀|R|C|□|t|T)?([0-9]*\.?[0-9]+)$/);
  if (!m) return { raw: s, type: "bad" };
  const pre = (m[1] || "").toUpperCase();
  return { raw: s, type: (pre === "R" || pre === "C") ? "ch" : "lin", pre, val: +m[2], str: m[2], typed: !!pre };
}
const KIND = { lin: "長さ", ch: "面取り・かどの丸み", ang: "角度" };

const pm = (p, tol, extra = {}) => {
  const d = Math.max(decOf(p.str), decOf(String(+tol.toFixed(4))));
  return Object.assign({ ok: true, tol, tolStr: "±" + nat(tol), lo: fx(p.val - tol, d), hi: fx(p.val + tol, d) }, extra);
};
const ng = (note, short, extra = {}) => Object.assign({ ok: false, note, short: short || tr("表にない") }, extra);
function baseErr(p, ang) {
  if (p.type === "bad") return ng(tr("寸法を数値で入れてください。"), "—");
  if (p.type === "ang" && !ang) return ng(tr("角度は機械加工（JIS B 0405）でだけ引けます。"), tr("角度は対象外"));
  if (!(p.val > 0)) return ng(tr("0より大きい値を入れてください。"), "—");
  return null;
}

function grid({ title, rowHeads, colHeads, vals, hr = -1, hc = -1, fmt = nat, q, allQ, src, corner = "" }) {
  let h = `<div class="qwrap"><h3>${title}</h3><div class="scroll"><table class="qt"><thead><tr><th>${corner}</th>${colHeads.map((x, c) => `<th class="num${c === hc ? " hl" : ""}">${lab(x)}</th>`).join("")}</tr></thead><tbody>`;
  vals.forEach((row, r) => {
    h += `<tr><th class="${r === hr ? "hl" : ""}">${lab(rowHeads[r])}</th>` + row.map((t, c) => {
      const cl = [r === hr && c === hc ? "hit" : (r === hr || c === hc) ? "hl" : ""];
      if (t === undefined) return `<td class="num unk ${cl}">${tr("不明")}</td>`;
      if (q && q.has(`${r}-${c}`)) cl.push("q");
      return `<td class="num ${cl.join(" ")}">${t === null ? "—" : fmt(t)}</td>`;
    }).join("") + `</tr>`;
  });
  return h + `</tbody></table></div>${src ? `<p class="src">${allQ ? "<b>△</b> " : ""}${src}</p>` : ""}</div>`;
}
const rules = items => `<ul class="rules">${items.map(t => `<li>${t}</li>`).join("")}</ul>`;

const segUI = (key, label, opts, cur, mono) => `<div class="field" data-wrap="${key}"><span class="nm">${label}</span><div class="seg${mono ? " mono" : ""}" role="group" aria-label="${label}">${opts.map(([v, t, title]) => `<button type="button" data-seg="${key}" data-v="${v}" aria-pressed="${String(v) === String(cur)}"${title ? ` title="${title}"` : ""}>${t}</button>`).join("")}</div></div>`;
const selUI = (key, label, opts, cur) => `<div class="field" data-wrap="${key}"><label class="lb" for="c-${key}">${label}</label><select id="c-${key}" data-c="${key}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(cur) ? " selected" : ""}>${t}</option>`).join("")}</select></div>`;
const txtUI = (key, label, cur, hint) => `<div class="field" data-wrap="${key}"><label class="lb" for="c-${key}">${label}</label><input type="text" inputmode="decimal" id="c-${key}" data-c="${key}" value="${esc(cur ?? "")}">${hint ? `<p class="hint">${hint}</p>` : ""}</div>`;
const chkUI = (key, label, cur) => `<label class="chk" data-wrap="${key}"><input type="checkbox" id="c-${key}" data-c="${key}"${cur ? " checked" : ""}>${label}</label>`;
const hint = t => `<p class="hint">${t}</p>`;

const LC = ["f", "m", "c", "v"], LCN = { f: tr("精級"), m: tr("中級"), c: tr("粗級"), v: tr("極粗級") };

function geoVal(T, L, g) { const i = idx(L, T.his); return i < 0 ? null : nat(T[g][i]); }
const card = (t, v, s) => `<div class="card"><span class="t">${t}</span><span class="v${v === null ? " na" : ""}">${v === null ? tr("規定なし") : v}</span>${s ? `<span class="s">${s}</span>` : ""}</div>`;

function thkLookup(T, p, w, nRows) {
  const isGL = !!T.tH;
  nRows = nRows || T.v.length;
  const tMax = nRows < T.v.length ? T.tL[nRows] : T.tMax;
  if (isNaN(w)) return { err: ng(tr("幅を数値で入れてください。"), tr("幅を入れる")) };
  const c = isGL ? idx(w, T.wH) : idxGE(w, T.wL, T.wMax, T.wMaxOpen);
  const r = isGL ? (T.tMin !== undefined && p.val < T.tMin - 1e-9 ? -1 : idx(p.val, T.tH)) : idxGE(p.val, T.tL, tMax);
  const base = { r: r < nRows ? r : -1, c, tMax, nRows };
  if (c < 0) return Object.assign(base, { err: ng(tr("幅{0} mmは表の範囲外です。", grp(String(w))), tr("幅が範囲外")) });
  if (r < 0 || r >= nRows) return Object.assign(base, { err: ng(tr("この厚さは表の範囲外です。"), tr("範囲外")) });
  const t = T.v[r][c];
  if (t === undefined) return Object.assign(base, { err: ng(tr("この欄の値は資料で確かめられていません。"), tr("不明")) });
  if (t === null) return Object.assign(base, { err: ng(tr("この厚さと幅の組合せは規格に値がありません。"), tr("値なし")) });
  return Object.assign(base, { t, warn: T.allQ ? lab(T.src) : (T.q && T.q.has(`${r}-${c}`)) ? tr("資料によって値が食い違う欄です。") : "" });
}
function thkTable(T, L, nRows) {
  const isGL = !!T.tH; nRows = nRows || T.v.length;
  const tMax = nRows < T.v.length ? T.tL[nRows] : T.tMax;
  const rowHeads = isGL ? glHeads(T.tH, T.tMin) : geHeads(T.tL.slice(0, nRows), tMax, T.tHeadsFirst);
  return grid({ title: tr("{0}（±mm）", lab(T.title)), corner: tr("厚さ \\ 幅"), rowHeads, colHeads: T.wHeads, vals: T.v.slice(0, nRows), hr: L ? L.r : -1, hc: L ? L.c : -1, q: T.q, allQ: T.allQ, src: lab(T.src) });
}

const PRN = { P: tr("打抜き"), D: tr("曲げ・絞り") };
const matShort = i => { const n = DIN_MAT[i][0]; const g = n.match(/^グループ (\d+)/); if (g) return "G" + g[1]; const x = lab(n).split(/ \/ |（|、| \(|, /)[0]; return / \/ |、/.test(n) ? tr("{0} ほか", x) : x; };
const STDS = [
  { id: "mach", group: tr("普通公差"), name: tr("機械加工"), sub: tr("JIS B 0405 / B 0419"),
    def: { lin: "m", geo: "K", side: "" }, stripKeys: ["lin"],
    brief: c => tr("{0}級・幾何{1}", c.lin, c.geo),
    ui: c => segUI("lin", tr("JIS B 0405の公差等級"), LC.map(x => [x, x, LCN[x]]), c.lin, true) + segUI("geo", tr("JIS B 0419の公差等級"), ["H", "K", "L"].map(x => [x, x]), c.geo, true) +
      txtUI("side", tr("角度の短い方の辺の長さ [mm]"), c.side, tr("角度の普通公差は、角度をはさむ短い方の辺の長さで決まります。")),
    show: (p) => ({ side: p && p.type === "ang" }),
    solve(p, c) {
      const e = baseErr(p, true); if (e) return e;
      const desig = tr("JIS B 0405-{0}　／　幾何も含めるときJIS B 0419-{0}{1}", c.lin, c.geo);
      if (p.type === "ang") {
        const side = num(c.side);
        if (!(side > 0)) return ng(tr("角度の短い方の辺の長さを入れてください。"), tr("辺の長さが必要"), { desig });
        const i = idx(side, ANG.his), t = ANG[c.lin][i];
        return { ok: true, tolStr: "±" + minStr(t), lo: dms(p.val - t / 60), hi: dms(p.val + t / 60), i, desig, L: side,
          strip: LC.map(x => ({ label: tr("{0}（{1}）", x, LCN[x]), val: "±" + minStr(ANG[x][i]), set: { lin: x }, on: x === c.lin })) };
      }
      const T = p.type === "ch" ? CH : LIN;
      if (p.val < 0.5) return ng(tr("0.5 mm未満は普通公差の範囲外です。個々に公差を指示します。"), tr("0.5未満は個別"), { desig, L: p.val });
      const i = idx(p.val, T.his);
      if (i < 0) return ng(tr("4000 mmを超える寸法は表にありません。個々に公差を指示します。"), tr("範囲外"), { desig, L: p.val });
      const strip = LC.map(x => ({ label: tr("{0}（{1}）", x, LCN[x]), val: T[x][i] === null ? "—" : "±" + nat(T[x][i]), set: { lin: x }, on: x === c.lin }));
      const t = T[c.lin][i];
      if (t === null) return ng(tr("等級{0}にはこの範囲の値がありません。等級を変えるか個々に公差を指示します。", c.lin), tr("{0}は値なし", c.lin), { desig, i, strip, L: p.val });
      return pm(p, t, { i, desig, strip, L: p.val });
    },
    extra(p, c, R) {
      const L = R.L; if (!(L > 0)) return "";
      return `<div class="sub"><h3>${tr("この長さ（{0} mm）で決まる普通幾何公差　JIS B 0419-{1}", grp(String(L)), c.geo)}</h3><div class="cards">
        ${card(tr("真直度・平面度"), geoVal(ST, L, c.geo), tr("線の長さ、平面は長い方の辺（円形は直径）"))}
        ${card(tr("直角度"), geoVal(PE, L, c.geo), tr("この長さを短い方の辺とした値。長い方をデータムにとる"))}
        ${card(tr("対称度"), geoVal(SY, L, c.geo), tr("長い方の形体をデータムにとる"))}
        ${card(tr("円周振れ"), nat(RO[c.geo]), tr("長さによらない一定値"))}
        ${p.type !== "ang" ? card(tr("角度（JIS B 0405-{0}）", c.lin), "±" + minStr(ANG[c.lin][idx(L, ANG.his)]), tr("この長さを角度の短い方の辺とした値")) : ""}
      </div>${rules([tr("真円度：直径の寸法公差の値以下。ただし円周振れ公差を超えない。"), tr("平行度：寸法公差と、真直度または平面度のうち大きい方。長い方の形体をデータムにとる。"), tr("円筒度・同軸度・位置度など表にない特性は、普通幾何公差では規定しないので、必要なら個々に指示します。")])}</div>`;
    },
    tables(p, c, R) {
      const L = R.L;
      const mk = (title, T, cls, fmt, hc, cur) => grid({ title, rowHeads: cls, colHeads: T.heads, vals: cls.map(x => T[x]), hr: cls.indexOf(cur), hc, fmt, corner: tr("等級") });
      const gc = ["H", "K", "L"], gI = T => (L > 0) ? idx(L, T.his) : -1;
      const main = !p || p.type === "lin" || p.type === "bad"
        ? mk(tr("JIS B 0405長さ寸法（面取り部分を除く）"), LIN, LC, t => "±" + nat(t), p && p.type === "lin" && R.i !== undefined ? R.i : -1, c.lin)
        : p.type === "ch" ? mk(tr("JIS B 0405面取り部分の長さ寸法（かどの丸み・かどの面取り）"), CH, LC, t => "±" + nat(t), R.i ?? -1, c.lin)
        : mk(tr("JIS B 0405角度寸法（短い方の辺の長さ）"), ANG, LC, t => "±" + minStr(t), R.i ?? -1, c.lin);
      return main +
        mk(tr("JIS B 0419真直度・平面度"), ST, gc, nat, gI(ST), c.geo) + mk(tr("JIS B 0419直角度（短い方の辺の長さ）"), PE, gc, nat, gI(PE), c.geo) +
        mk(tr("JIS B 0419対称度"), SY, gc, nat, gI(SY), c.geo) +
        grid({ title: tr("JIS B 0419円周振れ"), rowHeads: gc, colHeads: [tr("公差")], vals: gc.map(x => [RO[x]]), hr: gc.indexOf(c.geo), hc: 0, corner: tr("等級"),
          src: tr("JIS B 0405:1991（ISO 2768-1）、JIS B 0419:1991（ISO 2768-2）。表の値は規格の内容から起こしたもので、規格票との照合はまだです。") });
    } },

  { id: "press", group: tr("普通公差"), name: tr("プレス加工品"), sub: "JIS B 0408",
    def: { proc: "P", cls: "B" }, stripKeys: ["cls"],
    brief: c => tr("{0}・{1}級", PRN[c.proc], c.cls),
    ui: c => segUI("proc", tr("加工"), [["P", PRN.P], ["D", PRN.D]], c.proc) +
      segUI("cls", tr("等級"), ["A", "B", "C"].map(x => [x, x, tr("JIS B 0405の{0}相当", PR.eq[c.proc][x])]), c.cls, true) +
      hint(tr("曲げ・絞りで決まる寸法（曲げ線をはさむ寸法、絞りの高さなど）は「曲げ・絞り」、打抜きの輪郭や穴で決まる寸法は「打抜き」を選びます。せん断機で切っただけの板はJIS B 0410（せん断加工品）です。")),
    solve(p, c) {
      const desig = tr("JIS B 0408-{0}（{1}）", c.cls, PRN[c.proc]);
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const i = idx(p.val, PR.his);
      if (i < 0) return ng(tr("2000 mmを超える寸法は表にありません。個々に公差を指示します。"), tr("範囲外"), { desig });
      const strip = ["A", "B", "C"].map(x => ({ label: tr("{0}（{1}相当）", x, PR.eq[c.proc][x]), val: "±" + nat(PR[c.proc][x][i]), set: { cls: x }, on: x === c.cls }));
      const o = c.proc === "P" ? "D" : "P";
      return pm(p, PR[c.proc][c.cls][i], { i, desig, strip, sub2: tr("{0}なら ±{1}（同じ{2}級）", PRN[o], nat(PR[o][c.cls][i]), c.cls) });
    },
    tables(p, c, R) {
      const rows = [["P", "A"], ["P", "B"], ["P", "C"], ["D", "A"], ["D", "B"], ["D", "C"]];
      return grid({ title: tr("JIS B 0408表1打抜き・表2曲げ及び絞りの普通寸法許容差（±mm）"), corner: tr("加工・等級"), rowHeads: rows.map(([pr, x]) => `${PRN[pr]} ${x}`), colHeads: PR.heads,
        vals: rows.map(([pr, x]) => PR[pr][x]), hr: rows.findIndex(([pr, x]) => pr === c.proc && x === c.cls), hc: R.ok ? R.i : -1, src: lab(PR.src) }) +
        rules([tr("打抜きのA・B・C級はJIS B 0405のf・m・c、曲げ・絞りのA・B・C級はm・c・vに相当します。"),
          tr("図面には規格番号と等級を書きます。打抜きと曲げ・絞りで等級を変えるときは「打抜き：JIS B 0408-B、曲げ及び絞り：JIS B 0408-C」のように分けて書きます。"),
          tr("金属板のせん断加工品は対象外で、JIS B 0410によります。")]);
    } },

  { id: "shear", group: tr("普通公差"), name: tr("せん断加工品"), sub: tr("JIS B 0410（直刃シャー）"),
    def: { t: "1.6", cls: "A" }, stripKeys: ["cls"],
    brief: c => tr("t {0}・{1}級", c.t || "?", c.cls),
    ui: c => txtUI("t", tr("板厚t [mm]"), c.t) + segUI("cls", tr("等級"), [["A", "A"], ["B", "B"]], c.cls, true) +
      hint(tr("ギャップシャー・スケヤシャーなどの直刃せん断機で切った、厚さ12 mm以下の金属板が対象です。入れた寸法は切断幅（切った辺とその対辺の距離）として引きます。")),
    solve(p, c) {
      const desig = tr("JIS B 0410-{0}（切断幅）", c.cls);
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const t = num(c.t);
      if (!(t > 0)) return ng(tr("板厚を数値で入れてください。"), tr("板厚を入れる"), { desig });
      if (t > 12 + 1e-9) return ng(tr("板厚12 mmを超える板は規格の対象外です。"), tr("板厚が範囲外"), { desig });
      const b = idx(t, SH.tH), i = idx(p.val, SH.his);
      if (i < 0) return ng(tr("4000 mmを超える寸法は表にありません。個々に公差を指示します。"), tr("範囲外"), { desig, b, t });
      const strip = ["A", "B"].map(x => ({ label: tr("{0}級", x), val: SH.W[x][b][i] === null ? "—" : "±" + nat(SH.W[x][b][i]), set: { cls: x }, on: x === c.cls }));
      const v = SH.W[c.cls][b][i];
      if (v === null) return ng(tr("板厚{0} mmの{1}級には、この寸法の値がありません。{2}個々に公差を指示します。", lab(SH.tHeads[b].slice(2)), c.cls, c.cls === "A" && SH.W.B[b][i] !== null ? tr("B級にするか") : ""), tr("{0}は値なし", c.cls), { desig, i, b, t, strip, L: p.val });
      return pm(p, v, { i, b, t, desig, strip, L: p.val });
    },
    extra(p, c, R) {
      const L = R.L, t = R.t; if (!(L > 0) || !(t > 0)) return "";
      const i = idx(L, SH.his), bs = idx(t, SH.tH), bq = idx(t, SH.qH);
      const g = (T, b) => i < 0 || b < 0 || T[c.cls][b][i] === null ? null : nat(T[c.cls][b][i]);
      return `<div class="sub"><h3>${tr("この長さ（{0} mm）で決まる普通公差　JIS B 0410-{1}", grp(String(L)), c.cls)}</h3><div class="cards">
        ${card(tr("真直度"), g(SH.S, bs), tr("この長さを切断長さ（切った辺の長さ）とした値"))}
        ${card(tr("直角度"), g(SH.Q, bq), tr("この長さを短辺とした値。長辺をデータムにとる"))}
      </div>${rules([tr("切断幅と、真直度・直角度で等級を変えるときは「切断幅：JIS B 0410-A、真直度及び直角度：JIS B 0410-B」のように分けて書きます。")])}</div>`;
    },
    tables(p, c, R) {
      const t = num(c.t), bw = t > 0 && t <= 12 ? idx(t, SH.tH) : -1, bq = t > 0 && t <= 12 ? idx(t, SH.qH) : -1, k = c.cls === "A" ? 0 : 1;
      const L = R.L, i = L > 0 ? idx(L, SH.his) : -1;
      const mk = (title, T, bands, b, corner, src) => grid({ title, corner, rowHeads: SH.heads, colHeads: bands.flatMap(h => [`${lab(h)} A`, `${lab(h)} B`]),
        vals: SH.heads.map((_, r) => bands.flatMap((_, j) => [T.A[j][r], T.B[j][r]])), hr: i, hc: b < 0 ? -1 : b * 2 + k, src });
      return mk(tr("JIS B 0410表1切断幅の普通寸法許容差（±mm）"), SH.W, SH.tHeads, bw, tr("寸法 \\ 板厚・等級"), lab(SH.srcW)) +
        mk(tr("JIS B 0410表2真直度の普通公差（mm）"), SH.S, SH.tHeads, bw, tr("切断長さ \\ 板厚・等級"), "") +
        mk(tr("JIS B 0410表3直角度の普通公差（mm）"), SH.Q, SH.qHeads, bq, tr("短辺 \\ 板厚・等級"), lab(SH.srcSQ)) +
        rules([tr("「—」は規格に値がない欄です。板厚6 mmを超える板にはA級がありません。")]);
    } },

  { id: "din", group: tr("普通公差"), name: tr("樹脂成形品"), sub: tr("DIN 16901一般公差"),
    def: { mat: 0, ab: "B", thick: false }, stripKeys: [],
    brief: c => tr("{0}・{1}{2}", matShort(c.mat), c.ab, c.thick ? tr("・厚肉") : ""),
    ui: c => selUI("mat", tr("材料（公差グループ）"), DIN_MAT.map(([n, g], i) => [i, tr("{0}（{1}）", lab(n), g)]), c.mat) +
      segUI("ab", tr("寸法の種類"), [["B", tr("B：型で決まる")], ["A", tr("A：型をまたぐ")]], c.ab) +
      hint(tr("Bは1つの型部品の中で決まる寸法。Aは肉厚・底厚、スライドや突き出しなど型の可動部で決まる寸法で、Bより0.10 mm広くなります。")) +
      chkUI("thick", tr("無強化の結晶性樹脂で、肉厚が4 mmを超える（1つ上のグループを使う）"), c.thick),
    solve(p, c) {
      const base = DIN_MAT[c.mat][1], g = c.thick ? base + 10 : base;
      const desig = g > 160 ? tr("グループ{0}の1つ上は表にありません", base) : tr("DIN 16901公差グループ{0}・寸法の種類{1}{2}", g, c.ab, c.thick ? tr("（{0}から1つ上げた）", base) : "");
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      if (g > 160) return ng(tr("グループ160より上の一般公差は規格にありません。"), tr("値なし"), { desig });
      const i = idx(p.val, DIN.his);
      if (i < 0) return ng(tr("1000 mmを超える寸法は表にありません。"), tr("範囲外"), { desig });
      const add = c.ab === "A" ? 0.10 : 0;
      const strip = [130, 140, 150, 160].map(x => ({ label: tr("グループ{0}", x), val: "±" + (DIN.B[x][i] + add).toFixed(2), set: { mat: DIN_MAT.findIndex(m => m[1] === x && /^グループ\d+を直接選ぶ$/.test(m[0])), thick: false }, on: x === g }));
      const warn = DIN.fixed.has(`${g}-${i}`) ? tr("スキャンの読み違いをA − B = 0.10の関係と前後の値で直した値です。") : g !== 130 ? tr("グループ140〜160の値は1資料（スキャン）から起こし、A − B = 0.10の関係で確かめています。") : "";
      return pm(p, DIN.B[g][i] + add, { i, g, desig, strip, warn });
    },
    tables(p, c, R) {
      const g = R.g || DIN_MAT[c.mat][1];
      const rowsG = [130, 140, 150, 160].flatMap(x => [[x, "B"], [x, "A"]]);
      const q = new Set(); rowsG.forEach(([x], ri) => DIN.heads.forEach((_, k) => { if (DIN.fixed.has(`${x}-${k}`)) q.add(`${ri}-${k}`); }));
      return grid({ title: tr("DIN 16901表2一般公差（±mm）"), corner: tr("グループ"), rowHeads: rowsG.map(([x, ab]) => `${x} ${ab}`), colHeads: DIN.heads,
        vals: rowsG.map(([x, ab]) => DIN.B[x].map(t => +(t + (ab === "A" ? 0.10 : 0)).toFixed(2))), hr: rowsG.findIndex(([x, ab]) => x === g && ab === c.ab), hc: R.ok ? R.i : -1, fmt: t => t.toFixed(2), q,
        src: tr("DIN 16901:1982（廃止。DINは後継にDIN 16742を挙げる）。グループ130は4資料で一致。140〜160は公式英訳のスキャン1資料から起こし、点線の下線は読み違いを直したセル。140は別の1資料とも照合。直接記入する公差（110〜160の全幅）は読み取りの誤りが多いため載せていません。") }) +
        rules([tr("材料と公差グループの対応はDIN 16901表1の「一般公差」の列によります。UF/MF無機充塡は資料で食い違うため外しました。"), tr("表1の注記：無強化の結晶性樹脂で肉厚が4 mmを超える場合は1つ上のグループを使います。")]);
    } },

  { id: "cast", group: tr("普通公差"), name: tr("鋳造品"), sub: tr("JIS B 0403（ISO 8062）"),
    def: { ct: 9, wall: false }, stripKeys: [],
    brief: c => `CT${c.ct}${c.wall ? tr("・肉厚") : ""}`,
    ui: c => selUI("ct", tr("鋳造公差等級（CT）"), Array.from({ length: 16 }, (_, i) => [i + 1, "CT" + (i + 1)]), c.ct) +
      chkUI("wall", tr("肉厚の寸法（指定した等級より1つ粗い等級を使う）"), c.wall) +
      hint(tr("表の値は公差の全幅です。特に指示がなければ、呼び寸法の上下に半分ずつ振り分けます。等級の目安は早見表の下にあります。")),
    solve(p, c) {
      const ct = +c.ct, g = c.wall ? ct + 1 : ct;
      const desig = g > 16 ? tr("CT16より粗い等級はありません") : `JIS B 0403 CT${g}${c.wall ? tr("（肉厚のためCT{0}から1つ粗く）", ct) : ""}`;
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      if (g > 16) return ng(tr("CT16より粗い等級はありません。CT16は通常、CT15を指定した鋳造品の肉厚だけに使います。"), tr("値なし"), { desig });
      const i = idx(p.val, CT.his);
      if (i < 0) return ng(tr("10000 mmを超える寸法は表にありません。"), tr("範囲外"), { desig });
      const lo = Math.max(1, ct - 2), hi = Math.min(16 - (c.wall ? 1 : 0), lo + 4);
      const strip = []; for (let b = Math.max(1, hi - 4); b <= hi; b++) { const v = CT.v[i][b - 1 + (c.wall ? 1 : 0)]; strip.push({ label: "CT" + b, val: v === null ? "—" : "±" + nat(v / 2), set: { ct: b }, on: b === ct }); }
      const tot = CT.v[i][g - 1];
      if (tot === null) return ng(g >= 13 && p.val <= 16 ? tr("CT13〜CT16は16 mm以下の寸法に適用しません。個々に公差を指示します。") : tr("CT{0}にはこの寸法範囲の値がありません。", g), tr("値なし"), { desig, i, g, strip });
      return pm(p, tot / 2, { i, g, desig, strip, sub2: tr("公差の全幅{0} mm", nat(tot)) });
    },
    tables(p, c, R) {
      const g = R.g || (+c.ct + (c.wall ? 1 : 0));
      return grid({ title: tr("JIS B 0403表1鋳造公差（全幅mm）"), corner: tr("寸法 \\ 等級"), rowHeads: CT.heads, colHeads: CT.v[0].map((_, k) => "CT" + (k + 1)), vals: CT.v,
        hr: R.i ?? -1, hc: g <= 16 ? g - 1 : -1, src: tr("JIS B 0403:1995（2014年に正誤票、数値の変更なし）。日本ベアリング（NBK）の抜粋とISO 8062を引く資料の、同じ数値の並びを表に組み直したもの。") }) +
        rules([tr("肉厚には、指定した等級より1つ粗い等級を使います（CT1〜CT15）。"), tr("CT13〜CT16の値は16 mm以下の寸法には適用しません。CT16は通常、CT15を指定した鋳造品の肉厚だけに使います。")]) +
        grid({ title: tr("公差等級の目安：長期間製造する鋳放し鋳造品（附属書B）"), corner: tr("鋳造方法"), rowHeads: CT_GUIDE.rows.map(x => x[0]), colHeads: CT_GUIDE.cols, vals: CT_GUIDE.rows.map(x => x[1]), fmt: t => "CT" + lab(t),
          q: new Set(CT_GUIDE.rows.flatMap((x, ri) => x[2] ? x[1].map((_, k) => `${ri}-${k}`) : [])),
          src: tr("砂型の2行は2資料で一致。点線の下線の金型・ダイカストの行は1資料だけ。精密鋳造（ロストワックス）の行は資料によって分け方が違うため載せていません。") });
    } },

  { id: "rub", group: tr("普通公差"), name: tr("ゴム製品"), sub: "ISO 3302-1",
    def: { mode: "M", cls: "M2", fc: "F" }, stripKeys: ["cls"],
    brief: c => tr("{0}・{1}", tr({ M: "成形品", E: "押出断面", L: "切断長さ" }[c.mode]), rubKey(c).replace(/([FC])$/, " $1")),
    ui: c => segUI("mode", tr("製品"), [["M", tr("成形品")], ["E", tr("押出（断面）")], ["L", tr("押出（切断長さ）")]], c.mode) +
      segUI("cls", tr("等級"), RUB_CLS[c.mode].map(x => [x, x]), c.cls, true) +
      (c.mode === "M" && c.cls !== "M4" ? segUI("fc", tr("寸法の種類"), [["F", tr("F：固定寸法")], ["C", tr("C：型締め寸法")]], c.fc) +
        hint(tr("Fは型の1つの部分で決まる寸法。Cはパーティングをまたぐ厚さなど、型締めで変わる寸法です。M4はFとCが同じ値です。")) : "") +
      hint(tr("VDI 2005（ゴム部品）は、許容差の表を確かめられる資料が見つからなかったため載せていません。")),
    solve(p, c) {
      const T = rubT(c), key = rubKey(c);
      const desig = `ISO 3302-1 ${key}`;
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const i = idx(p.val, T.his);
      const val = k => i < 0 ? p.val * T.pct[k] / 100 : T[k][i];
      const strip = RUB_CLS[c.mode].map(x => { const k = c.mode === "M" ? (x === "M4" ? "M4" : x + c.fc) : x; return { label: x, val: "±" + nat(+val(k).toFixed(3)), set: { cls: x }, on: x === c.cls }; });
      if (i < 0) return pm(p, +val(key).toFixed(4), { i: -1, desig, strip, sub2: tr("表の最後の範囲を超えるため、呼び寸法の{0}%として計算", T.pct[key]), warn: c.mode === "E" ? tr("100 mmを超える断面の%は1資料だけで確かめた値です。") : "" });
      return pm(p, T[key][i], { i, desig, strip });
    },
    tables(p, c, R) {
      const T = rubT(c), key = rubKey(c), isM = c.mode === "M";
      const keys = isM ? ["M1F", "M1C", "M2F", "M2C", "M3F", "M3C", "M4"] : RUB_CLS[c.mode];
      return grid({ title: isM ? tr("ISO 3302-1成形品（±mm）") : c.mode === "E" ? tr("ISO 3302-1押出品の断面・支持なし（±mm）") : tr("ISO 3302-1押出品の切断長さ（±mm）"),
        corner: tr("等級"), rowHeads: keys.map(k => k.replace(/([FC])$/, " $1")), colHeads: T.heads.concat([tr("{0}超", T.his[T.his.length - 1])]),
        vals: keys.map(k => T[k].concat([tr("{0}%", T.pct[k])])), fmt: t => typeof t === "string" ? t : nat(t), hr: keys.indexOf(key), hc: R.ok ? (R.i < 0 ? T.his.length : R.i) : -1,
        src: isM ? tr("ISO 3302-1:2014。3資料（1996年版を名乗るものを含む）で一致。最後の列は呼び寸法に掛ける割合。") : c.mode === "E" ? tr("ISO 3302-1:2014。3資料で一致。100 mm超の割合は1資料だけ。") : tr("ISO 3302-1:2014。3資料で一致。4000 mm超は呼び寸法に掛ける割合。") });
    } },

  { id: "g3141", group: tr("板厚・肉厚"), name: tr("冷延鋼板"), sub: tr("JIS G 3141（SPCCなど）"),
    def: { tbl: "A", w: "1000" }, stripKeys: ["tbl"], thick: true,
    brief: c => tr("表{0}・幅{1}", c.tbl, c.w || "?"),
    ui: c => segUI("tbl", tr("表"), [["A", tr("表15 A（圧延幅600以上）")], ["B", tr("表16 B（圧延幅600未満）")]], c.tbl) + txtUI("w", tr("幅 [mm]"), c.w) +
      hint(tr("厚さは幅方向の端から15 mm以上内側の任意の点で測ります。")),
    solve(p, c) {
      const T = c.tbl === "A" ? G3141A : G3141B, desig = c.tbl === "A" ? tr("JIS G 3141表15厚さの許容差A") : tr("JIS G 3141表16厚さの許容差B");
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const w = num(c.w), L = thkLookup(T, p, w);
      const strip = [["A", G3141A], ["B", G3141B]].map(([k, X]) => { const y = thkLookup(X, p, w); return { label: tr("表{0}", k), val: y.err ? "—" : "±" + nat(y.t), set: { tbl: k }, on: k === c.tbl }; });
      if (L.err) return Object.assign(L.err, { desig, L, strip });
      return pm(p, L.t, { desig, L, strip, warn: L.warn });
    },
    tables: (p, c, R) => thkTable(c.tbl === "A" ? G3141A : G3141B, R.L) },

  { id: "g4305", group: tr("板厚・肉厚"), name: tr("ステンレス鋼板"), sub: tr("JIS G 4305冷間圧延"),
    def: { form: "plate", grade: "std", w: "1000" }, stripKeys: ["grade"], thick: true,
    brief: c => tr("{0}・{1}・幅{2}", tr(c.form === "strip" ? "帯" : "板"), c.grade === "ET" ? "ET" : tr("標準"), c.w || "?"),
    ui: c => segUI("form", tr("形状"), [["plate", tr("板")], ["strip", tr("帯")]], c.form) + segUI("grade", tr("許容差"), [["std", tr("標準")], ["ET", tr("記号ET（注文者が指定）")]], c.grade) + txtUI("w", tr("幅 [mm]"), c.w) +
      hint(tr("板は端から15 mm以上内側。帯は耳付きで幅50以上なら25 mm以上内側、切断縁で幅30以上なら15 mm以上内側、それより狭いものは幅の中央で測ります（2015年版9.3.1）。記号STの表は値が見つからず載せていません。")),
    solve(p, c) {
      const strip0 = c.form === "strip";
      const T = c.grade === "ET" ? G4305ET : G4305STD, n = (T === G4305STD && strip0) ? 14 : 0;
      const desig = tr("JIS G 4305 {0}・{1}の厚さの許容差", tr(c.grade === "ET" ? "記号ET" : "標準"), tr(strip0 ? "帯" : "板"));
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const w = num(c.w), L = thkLookup(T, p, w, n);
      const strip = [["std", tr("標準"), G4305STD], ["ET", "ET", G4305ET]].map(([k, labl, X]) => { const y = thkLookup(X, p, w, X === G4305STD && strip0 ? 14 : 0); return { label: labl, val: y.err ? "—" : "±" + nat(y.t), set: { grade: k }, on: k === c.grade }; });
      if (L.err) return Object.assign(L.err, { desig, L, strip });
      return pm(p, L.t, { desig, L, strip, warn: L.warn });
    },
    tables(p, c, R) { const T = c.grade === "ET" ? G4305ET : G4305STD; return thkTable(T, R.L, T === G4305STD && c.form === "strip" ? 14 : 0); } },

  { id: "h4000", group: tr("板厚・肉厚"), name: tr("アルミ板"), sub: "JIS H 4000",
    def: { roll: "c", grp: "1", w: "1000" }, stripKeys: ["grp"], thick: true,
    brief: c => tr("{0}・その{1}・幅{2}", tr(c.roll === "c" ? "冷間" : "熱間"), c.grp, c.w || "?"),
    ui: c => segUI("roll", tr("圧延"), [["c", tr("冷間圧延材")], ["h", tr("熱間圧延材")]], c.roll) +
      selUI("grp", tr("合金の区分"), [["1", tr("その1（1000系・3003・5005など）")], ["2", tr("その2（5052・6061・7075など）")]], c.grp) + txtUI("w", tr("幅 [mm]"), c.w) +
      hint(tr("合金の区分（1999年版）　その1：{0}　／　その2：{1}", H4000_G[1], lab(H4000_G[2]))),
    solve(p, c) {
      const T = h4000T(c), desig = tr(c.roll === "c" ? "JIS H 4000冷間圧延材（その{0}）" : "JIS H 4000熱間圧延材（その{0}）", c.grp);
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const w = num(c.w);
      const strip = ["1", "2"].map(k => { const X = h4000T(Object.assign({}, c, { grp: k })); const y = X && thkLookup(X, p, w); return { label: tr("その{0}", k), val: !y || y.err ? "—" : "±" + nat(y.t), set: { grp: k }, on: k === c.grp }; });
      if (!T) return ng(tr("熱間圧延材（その2）は2017年の追補で表が差し替わり、新しい値を確かめられる資料が見つからなかったため載せていません。"), tr("未収録"), { desig, strip });
      const L = thkLookup(T, p, w);
      if (L.err) return Object.assign(L.err, { desig, L, strip });
      return pm(p, L.t, { desig, L, strip, warn: L.warn, sub2: tr("片側だけの許容差にするときは、表の値の2倍を片側に振ります。") });
    },
    tables(p, c, R) { const T = h4000T(c); return T ? thkTable(T, R.L) : ""; } },

  { id: "h4100", group: tr("板厚・肉厚"), name: tr("アルミ押出形材"), sub: tr("JIS H 4100肉厚"),
    def: { grp: "1", grade: "n", d: "120", part: "solid" }, stripKeys: ["grade", "grp"], thick: true,
    brief: c => tr("{0}・G{1}・外接円{2}{3}", tr(c.grade === "s" ? "特殊級" : "普通級"), c.grp, c.d || "?", c.part === "hollow" ? tr("・中空") : ""),
    ui: c => selUI("grp", tr("合金グループ"), [["1", tr("グループ1（6063・6061・5052など）")], ["2", tr("グループ2（5083・2017・7075など）")]], c.grp) +
      segUI("grade", tr("等級"), [["n", tr("普通級")], ["s", tr("特殊級")]], c.grade) + txtUI("d", tr("外接円の直径 [mm]"), c.d) +
      segUI("part", tr("肉厚の部位"), [["solid", tr("中実部（金属部）")], ["hollow", tr("中空部を囲む肉厚")]], c.part) +
      hint(tr("中空部を囲む肉厚は、向かい合う2つの肉厚の平均に対する割合で、上下の限りがあります。片方の肉厚が他方の3倍以上（偏肉）のときは表を使いません。")) +
      hint(tr("グループ1：{0}　／　グループ2：{1}", H4100.g1, H4100.g2)),
    solve(p, c) {
      const col = (c.grade === "s" ? 2 : 0) + (c.grp === "2" ? 1 : 0);
      const desig = tr("JIS H 4100 {0}・合金グループ{1}・{2}", tr(c.grade === "s" ? "特殊級" : "普通級"), c.grp, tr(c.part === "hollow" ? "中空部を囲む肉厚" : "中実部"));
      const e = baseErr(p); if (e) return Object.assign(e, { desig });
      const d = num(c.d);
      if (!(d > 0)) return ng(tr("外接円の直径を数値で入れてください。"), tr("直径を入れる"), { desig });
      if (d > 800) return ng(tr("外接円の直径が800 mmを超えるものは表にありません。"), tr("範囲外"), { desig });
      const band = d <= 250 ? "s250" : "s800";
      const cols = H4100_COLS();
      const val = k => {
        if (c.part === "hollow") { const [pc, mn, mx] = H4100.hollow[band][k]; return Math.min(mx, Math.max(mn, p.val * pc / 100)); }
        const r = idx(p.val, H4100.solid[band].tH); return r < 0 ? null : H4100.solid[band].v[r][k];
      };
      const strip = cols.map((labl, k) => ({ label: labl, val: val(k) === null ? "—" : "±" + nat(+val(k).toFixed(3)), set: { grade: k >= 2 ? "s" : "n", grp: k % 2 ? "2" : "1" }, on: k === col }));
      const r = idx(p.val, H4100.solid[band].tH);
      if (c.part === "hollow") { const [pc, mn, mx] = H4100.hollow[band][col]; return pm(p, +val(col).toFixed(4), { desig, strip, band, col, r: -1, sub2: tr("平均の肉厚の ±{0}%を、{1}〜{2} mmで制限", pc, mn, mx) }); }
      if (r < 0) return ng(tr("この肉厚は表の範囲外です。"), tr("範囲外"), { desig, strip, band, col });
      return pm(p, val(col), { desig, strip, band, col, r });
    },
    tables(p, c, R) {
      const d = num(c.d); if (!(d > 0) || d > 800) return "";
      const band = d <= 250 ? "s250" : "s800", col = (c.grade === "s" ? 2 : 0) + (c.grp === "2" ? 1 : 0);
      const cols = H4100_COLS();
      if (c.part === "hollow") return grid({ title: tr("JIS H 4100中空部を囲む肉厚の許容差（3欄）"), corner: tr("外接円"), rowHeads: [tr("{0}以下", 250), tr("{0}超〜{1}", 250, 800)], colHeads: cols,
        vals: ["s250", "s800"].map(b => H4100.hollow[b].map(([pc, mn, mx]) => tr("±{0}%（{1}〜{2}）", pc, mn, mx))), fmt: t => t, hr: band === "s250" ? 0 : 1, hc: col, src: lab(H4100.src) });
      const S = H4100.solid[band];
      return grid({ title: tr("JIS H 4100中実部の寸法の許容差（2欄、外接円{0}、±mm）", band === "s250" ? tr("{0}以下", 250) : tr("{0}超{1}以下", 250, 800)), corner: tr("寸法 \\ 等級"), rowHeads: glHeads(S.tH), colHeads: cols, vals: S.v, hr: R.r ?? -1, hc: col, src: lab(H4100.src) });
    } }
];
const H4100_COLS = () => [tr("普通級G1"), tr("普通級G2"), tr("特殊級G1"), tr("特殊級G2")];
const RUB_CLS = { M: ["M1", "M2", "M3", "M4"], E: ["E1", "E2", "E3"], L: ["L1", "L2", "L3"] };
const rubT = c => c.mode === "M" ? R_M : c.mode === "E" ? R_E : R_L;
const rubKey = c => c.mode === "M" ? (c.cls === "M4" ? "M4" : c.cls + c.fc) : c.cls;
const h4000T = c => c.roll === "c" ? (c.grp === "1" ? H4000.c1 : H4000.c2) : (c.grp === "1" ? H4000.h1 : null);
const S = id => STDS.find(s => s.id === id);

const KEY = "gentol-calc-v2";
const st = { dim: "25", kind: "lin", std: "mach", c: {} };
try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (typeof s.dim === "string") st.dim = s.dim; if (KIND[s.kind]) st.kind = s.kind; if (S(s.std)) st.std = s.std; if (s.c) st.c = s.c; } catch (e) { }
for (const s of STDS) st.c[s.id] = Object.assign({}, s.def, st.c[s.id] || {});
if (!RUB_CLS[st.c.rub.mode] || !RUB_CLS[st.c.rub.mode].includes(st.c.rub.cls)) Object.assign(st.c.rub, S("rub").def);
if (!DIN_MAT[st.c.din.mat]) st.c.din.mat = 0;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

let last = null;
const mq = q => !!(window.matchMedia && window.matchMedia(q).matches);
const narrow = () => mq("(max-width: 899px)");
const reduce = () => mq("(prefers-reduced-motion: reduce)");

const flag = () => '<span class="flag" title="' + esc(tr("照合が足りない値")) + '">△</span>';
function renderPick(p) {
  const groups = [...new Set(STDS.map(s => s.group))];
  $("#pick").innerHTML = groups.map(g => `<div class="field"><span class="nm">${g}</span><div class="pick">${STDS.filter(s => s.group === g).map(s => {
    const c = st.c[s.id], R = p ? s.solve(p, c) : null;
    const v = !p ? `<span class="pv na">—</span>` : R.ok ? `<span class="pv">${R.tolStr}${R.warn ? flag() : ""}</span>` : `<span class="pv na">${esc(R.short)}</span>`;
    const off = p && !R.ok;
    return `<button type="button" data-std="${s.id}" aria-pressed="${s.id === st.std}" class="${off ? "off" : ""}"><span class="pn">${s.name}</span>${v}<span class="ps">${esc(s.brief(c))}</span></button>`;
  }).join("")}</div></div>`).join("");
}

function renderConds() {
  const s = S(st.std);
  $("#conds").innerHTML = s.ui(st.c[s.id]);
}

function renderResult(p) {
  const s = S(st.std), c = st.c[s.id];
  $("#resTitle").textContent = tr("結果：{0}", s.name);
  $("#resSub").textContent = s.sub;
  let R = p ? s.solve(p, c) : null;
  const hide = new Set(R && R.strip && R.strip.length ? (s.stripKeys || []) : []);
  if (s.show) for (const [k, v] of Object.entries(s.show(p))) if (!v) hide.add(k);
  $$("#conds [data-wrap]").forEach(w => w.hidden = hide.has(w.dataset.wrap));
  $("#condsHead").hidden = !$$("#conds [data-wrap]").some(w => !w.hidden);
  if (!p) {
    $("#resTop").innerHTML = `<p class="hint">${tr("上の欄に寸法を入れてください。")}</p>`; $("#resBottom").innerHTML = "";
    $("#tables").innerHTML = s.tables(null, c, {}); last = null; return;
  }
  const dimStr = p.type === "ang" ? dms(p.val) : p.type === "bad" ? esc(p.raw) : esc((p.pre || "") + fx(p.val, decOf(p.str)));
  let h = "";
  if (R.ok) h += `<div class="hero"><span class="big">${dimStr}<small>${R.tolStr}</small></span><span class="lim">${tr("{0} 〜 {1}", R.lo, R.hi)}</span>${R.sub2 ? `<span class="sub2">${R.sub2}</span>` : ""}</div>`;
  else h += `<div class="hero"><span class="big">${dimStr}</span></div><div class="msg warn"><span aria-hidden="true">! </span>${esc(R.note)}</div>`;
  if (R.desig) h += `<div class="desig">${R.desig}</div>`;
  if (R.ok && R.warn) h += `<div class="msg warn"><span aria-hidden="true">△ </span>${esc(R.warn)}${tr("図面や受入判定に使う前に規格票で確かめてください。")}</div>`;
  if (R.strip && R.strip.length) h += `<h3>${tr("等級・区分（押すと切り替わります）")}</h3><div class="strip">${R.strip.map((x, i) => `<button type="button" data-strip="${i}" aria-pressed="${!!x.on}"><b>${x.label}</b>${x.val}</button>`).join("")}</div>`;
  $("#resTop").innerHTML = h;
  $("#resBottom").innerHTML = (R.ok ? `<div class="row"><button class="btn" type="button" id="copyBtn">${tr("結果をコピー（Excel用）")}</button></div>` : "") + (s.extra ? s.extra(p, c, R) : "");
  $("#tables").innerHTML = s.tables(p, c, R);
  last = { s, p, R };
}

function update() {
  const p = parse(st.dim, st.kind);
  $("#dim").classList.toggle("bad", !!p && p.type === "bad");
  const k = p && p.typed ? p.type : st.kind;
  $$("#kind button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === k));
  $("#dimNote").textContent = !p ? "" : p.type === "bad" ? tr("数値として読めません") : p.typed && p.type !== st.kind ? tr("記号から「{0}」として読みました", tr(KIND[p.type])) : "";
  renderPick(p); renderResult(p); save();
}
const full = () => { renderConds(); update(); };
const toResult = () => { if (narrow() && $("#step3").scrollIntoView) $("#step3").scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" }); };

$("#dim").value = st.dim;
$("#dim").addEventListener("input", e => { st.dim = e.target.value; update(); });
$("#kind").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; st.kind = b.dataset.v; const p = parse(st.dim); if (p && p.typed) { st.dim = p.str; $("#dim").value = st.dim; } update(); });
$("#pick").addEventListener("click", e => { const b = e.target.closest("[data-std]"); if (!b) return; st.std = b.dataset.std; full(); toResult(); });
$("#conds").addEventListener("click", e => {
  const b = e.target.closest("[data-seg]"); if (!b) return;
  const c = st.c[st.std]; c[b.dataset.seg] = b.dataset.v;
  if (st.std === "rub" && b.dataset.seg === "mode" && !RUB_CLS[c.mode].includes(c.cls)) c.cls = RUB_CLS[c.mode][Math.min(1, RUB_CLS[c.mode].length - 1)];
  full();
});
$("#conds").addEventListener("change", e => {
  const k = e.target.dataset.c; if (!k) return;
  st.c[st.std][k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  if (e.target.tagName === "SELECT" || e.target.type === "checkbox") full(); else update();
});
$("#conds").addEventListener("input", e => { const k = e.target.dataset.c; if (!k || e.target.type !== "text") return; st.c[st.std][k] = e.target.value; update(); });
$("#step3").addEventListener("click", e => {
  const b = e.target.closest("[data-strip]");
  if (b && last && last.R.strip) { Object.assign(st.c[st.std], last.R.strip[+b.dataset.strip].set); full(); return; }
  if (e.target.closest("#copyBtn")) copyResult();
});
if (narrow()) $("#qtDetails").open = false;

function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 1800); }
const plain = s => String(s ?? "").replace(/<[^>]+>/g, "").replace(/,/g, "").replace(/\s+/g, " ").trim();
function copyResult() {
  if (!last || !last.R.ok) return;
  const { s, p, R } = last;
  const txt = [tr("寸法\t規格\t条件\t公差\t下限\t上限\t備考"), [p.raw, tr("{0}（{1}）", s.name, s.sub), plain(R.desig), R.tolStr, plain(R.lo), plain(R.hi), plain(R.warn || R.sub2 || "")].join("\t")].join("\n");
  const fallback = () => { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (err) { } ta.remove(); toast(ok ? tr("コピーしました") : tr("コピーできませんでした")); };
  try { navigator.clipboard.writeText(txt).then(() => toast(tr("コピーしました")), fallback); } catch (err) { fallback(); }
}

const themes = ["auto", "light", "dark"], tname = { auto: "表示：自動", light: "表示：ライト", dark: "表示：ダーク" };
let theme = document.documentElement.dataset.theme || "auto";
const applyTheme = () => { if (theme === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme; $("#themeBtn").textContent = tr(tname[theme]); };
$("#themeBtn").addEventListener("click", () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; try { localStorage.setItem("qc-workbench-theme", theme); } catch (e) { } applyTheme(); });
applyTheme();

full();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register(new URL("sw.js", SW_BASE)).catch(() => { }));
}
