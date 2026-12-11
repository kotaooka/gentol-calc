from qcw_og import EN, K, render

OUT = "og.png"
NAME = ["普通公差計算機"]
SUBTITLE = ["寸法を入れると普通公差と", "板厚の許容差を表示"]
CHIPS = [["JIS B 0405", "JIS B 0403", "DIN 16901"], ["ISO 3302-1", "JIS G 3141"]]
FIG_W = 380
if EN:
    OUT = "og-en.png"
    NAME = ["General", "Tolerance", "Calculator"]
    SUBTITLE = ["Enter a dimension to get general", "tolerances and thickness tolerances"]
    CHIPS = [["ISO 2768", "JIS B 0403", "DIN 16901"], ["ISO 3302-1", "JIS G 3141"]]


def figure(d, font):
    cols, rows, cw, ch = 5, 6, FIG_W / 5, 50
    hr, hc = 3, 2
    for r in range(rows):
        for c in range(cols):
            x0, y0 = c * cw, r * ch
            a = 255 if (r, c) == (hr, hc) else 60 if (r == hr or c == hc) else 26
            d.rectangle([(x0 + 3) * K, (y0 + 3) * K, (x0 + cw - 3) * K, (y0 + ch - 3) * K], fill=(255, 255, 255, a))
    d.text(((hc + 0.5) * cw * K, (hr + 0.5) * ch * K), "±0.2", font=font("Bold", 21), fill=(255, 255, 255, 0), anchor="mm")


render(OUT, NAME, SUBTITLE, CHIPS, figure)
