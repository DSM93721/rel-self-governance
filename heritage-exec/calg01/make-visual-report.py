#!/usr/bin/env python3
"""Render a self-contained visual summary of the frozen CALG results (no model calls)."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
calg01 = json.loads((HERE / "results.json").read_text(encoding="utf-8"))
calg03 = json.loads((HERE / "results-grid-03.json").read_text(encoding="utf-8"))
agg = calg01["aggregate"]
per_seed = calg01["perSeed"]

W, H = 1600, 1270
BG = "#F6F2E8"
INK = "#17201E"
MUTED = "#5F6B66"
LINE = "#CEC6B5"
CARD = "#FFFDF7"
TEAL = "#0D6B64"
RED = "#BF4B34"
GREEN = "#2F7D5D"
AMBER = "#C7892B"
GRAY = "#A7AEA8"

def font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/msyhbd.ttc" if bold else "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/simhei.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default()

f_title = font(46, True)
f_sub = font(21)
f_card_num = font(38, True)
f_card_lbl = font(17)
f_sec = font(27, True)
f_axis = font(16)
f_small = font(17)
f_cell = font(15, True)
f_foot = font(17)

im = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(im)

def text(x, y, s, f=f_small, fill=INK, anchor="la"):
    d.text((x, y), s, font=f, fill=fill, anchor=anchor)

def rounded(box, r, fill, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

# Header
text(64, 42, "CALG-01 / CALG-03 可执行控制论遗产：直观数据", f_title)
text(66, 102, "确定性、无 LLM · 延迟全报 D  vs  异常上浮 A  vs  理想即时全量 F · 数据来自冻结结果与独立复算", f_sub, MUTED)

# KPI cards
cards = [
    ("D 延迟全报平均损失", f"{agg['meanLossD']:.2f}", RED),
    ("A 异常上浮平均损失", f"{agg['meanLossA']:.2f}", GREEN),
    ("平均损失减少", f"{agg['relativeReduction']*100:.2f}%", TEAL),
    ("A 优于 D 的种子", f"{agg['wins']} / 30", TEAL),
    ("平均恢复延迟 D → A", f"{agg['meanRecoveryLagD']:.2f} → {agg['meanRecoveryLagA']:.2f} 期", AMBER),
]
gap = 18
card_w = (W - 2 * 64 - gap * 4) / 5
y0, card_h = 155, 118
for i, (label, value, color) in enumerate(cards):
    x = 64 + i * (card_w + gap)
    rounded((x, y0, x + card_w, y0 + card_h), 16, CARD, LINE)
    text(x + 18, y0 + 17, label, f_card_lbl, MUTED)
    text(x + 18, y0 + 49, value, f_card_num, color)

# Bar chart: mean loss vs F
x0, y0, w, h = 64, 320, 715, 330
rounded((x0, y0, x0 + w, y0 + h), 18, CARD, LINE)
text(x0 + 24, y0 + 20, "平均损失（相对理想即时全量 F，容量单位）", f_sec)
text(x0 + w - 24, y0 + 56, "F=0：理想信息上界，不是可部署臂", f_axis, MUTED, "ra")
chart_left, chart_right = x0 + 66, x0 + w - 36
chart_top, chart_bottom = y0 + 88, y0 + h - 52
maxv = max(35, agg["meanLossD"] * 1.2)
for v in [0, 10, 20, 30]:
    yy = chart_bottom - (v / maxv) * (chart_bottom - chart_top)
    d.line((chart_left, yy, chart_right, yy), fill="#E5DFD1", width=1)
    text(chart_left - 10, yy, str(v), f_axis, MUTED, "rm")
bars = [("D 延迟全报", agg["meanLossD"], RED), ("A 异常上浮", agg["meanLossA"], GREEN), ("F 理想即时全量", 0, TEAL)]
slot = (chart_right - chart_left) / len(bars)
for i, (label, value, color) in enumerate(bars):
    cx = chart_left + slot * (i + 0.5)
    bw = 92
    by = chart_bottom - (value / maxv) * (chart_bottom - chart_top)
    if value > 0:
        rounded((cx - bw / 2, by, cx + bw / 2, chart_bottom), 10, color)
    text(cx, by - 10, f"{value:.2f}", f_small, color, "mb")
    text(cx, chart_bottom + 16, label, f_axis, INK, "ma")

# Scatter/dumbbell: per-seed loss D vs A
sx0, sy0, sw, sh = 805, 320, 731, 330
rounded((sx0, sy0, sx0 + sw, sy0 + sh), 18, CARD, LINE)
text(sx0 + 24, sy0 + 20, "每个种子：D 的红点 → A 的绿点（越低越好）", f_sec)
text(sx0 + sw - 24, sy0 + 56, "A 在 30/30 个种子上低于 D", f_axis, MUTED, "ra")
plot_l, plot_r = sx0 + 58, sx0 + sw - 28
plot_t, plot_b = sy0 + 92, sy0 + sh - 45
ymax = 42
for v in [0, 10, 20, 30, 40]:
    yy = plot_b - (v / ymax) * (plot_b - plot_t)
    d.line((plot_l, yy, plot_r, yy), fill="#E5DFD1", width=1)
    text(plot_l - 10, yy, str(v), f_axis, MUTED, "rm")

def px(seed):
    return plot_l + (seed - 1) / 29 * (plot_r - plot_l)
def py(loss):
    return plot_b - min(loss, ymax) / ymax * (plot_b - plot_t)

for row in per_seed:
    x = px(row["seed"])
    d_loss, a_loss = row["D"]["lossVsF"], row["A"]["lossVsF"]
    d.line((x, py(d_loss), x, py(a_loss)), fill="#C9C2B3", width=2)
    d.ellipse((x - 6, py(d_loss) - 6, x + 6, py(d_loss) + 6), fill=RED)
    d.ellipse((x - 4, py(a_loss) - 4, x + 4, py(a_loss) + 4), fill=GREEN)
text((plot_l + plot_r) / 2, plot_b + 12, "seed（冻结 1..30）", f_axis, MUTED, "ma")
for tick in [1, 5, 10, 15, 20, 25, 30]:
    text(px(tick), plot_b + 28, str(tick), f_axis, MUTED, "ma")

# Heatmap: CALG-03 out-of-sample grid
hx0, hy0, hw, hh = 64, 682, W - 128, 360
rounded((hx0, hy0, hx0 + hw, hy0 + hh), 18, CARD, LINE)
text(hx0 + 24, hy0 + 20, "CALG-03 外样本网格（seeds 31..60）：哪些区域有优势？", f_sec)
text(hx0 + hw - 24, hy0 + 26, "18 CAPPED · 12 GO · 6 NO-ADVANTAGE", f_small, MUTED, "ra")

cols = [(1, 4), (2, 4), (4, 4), (1, 6), (2, 6), (4, 6), (1, 8), (2, 8), (4, 8)]
rows = [0, 1, 2, 3]
left, top = hx0 + 100, hy0 + 92
cw, ch = 143, 50
for j, (K, theta) in enumerate(cols):
    text(left + j * cw + cw / 2, top - 25, f"K={K}  θ={theta}", f_axis, MUTED, "ma")
cell_map = {(c["params"]["L"], c["params"]["K"], c["params"]["theta"]): c for c in calg03["grid"]["cells"]}
palette = {"CAPPED": ("#ECEAE3", MUTED, "CAPPED"), "GO-CELL": ("#DDEFE4", GREEN, "GO"), "NO-ADVANTAGE": ("#F8E8D8", "#9A5A19", "NO-ADV")}
for i, L in enumerate(rows):
    yy = top + i * (ch + 8)
    text(left - 16, yy + ch / 2, f"L={L}", f_small, INK, "rm")
    for j, (K, theta) in enumerate(cols):
        c = cell_map[(L, K, theta)]
        fill, fg, label = palette[c["verdict"]]
        xx = left + j * cw
        rounded((xx, yy, xx + cw - 6, yy + ch), 9, fill)
        text(xx + (cw - 6) / 2, yy + ch / 2, label, f_cell, fg, "mm")
text(hx0 + 24, hy0 + hh - 40, "读图：L=0 无延迟 → D 已等于 F（CAPPED）；θ=8 无冲击过阈 → A 不发信号、与 D 相同（NO-ADV）；L=2/3 且 θ=4/6 → 12/12 GO。L=1 的 D 损失<1%容量，按预注册也归 CAPPED。", f_axis, MUTED)

# Footer
text(64, 1080, "复现校验：sim.test.mjs 9/9 PASS · replica-calg01.mjs pass=true · mismatches=0（630 个比较字段）", f_foot, TEAL)
text(64, 1112, "边界：这是人为冻结的小世界机制试点，不是 Cybersyn/OGAS 历史复原，不是经济/组织/LLM 能力定律。D/A/F 为抽象臂；F=0 是理想信息上界。", f_foot, INK)
text(64, 1144, "失败保留：CALG-02 首版网格因分类断言/标签冲突记 INVALID-GRID，原样保留；本图网格是修正分类后的新外样本 CALG-03。不得只展示通过曲线。", f_foot, INK)
text(64, 1195, "数据源：research-heritage-exec/calg01/results.json、results-grid-03.json、replica-calg01-check.json", f_axis, MUTED)

out = HERE / "CALG-VISUAL-REPORT.png"
im.save(out)
print(str(out))
