#!/usr/bin/env python3
"""
青チャ.pdf から指定ページの画像を抽出、または確認用2x2グリッドシートを生成する開発補助スクリプト。

使い方:
  python3 scripts/extract-pdf-pages.py --pdf /tmp/aocha.pdf --out /tmp/grids --pages 2,3,5,6 --grid
"""
import argparse
import os
import pymupdf
from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser(description="Extract pages or 2x2 sheets from PDF")
    parser.add_argument("--pdf", default="/tmp/aocha.pdf", help="Path to source PDF")
    parser.add_argument("--out", default="/tmp/aocha_grids", help="Output directory")
    parser.add_argument("--pages", required=True, help="Comma-separated 1-indexed PDF page numbers")
    parser.add_argument("--grid", action="store_true", help="Combine every 4 pages into a 2x2 high-res grid")
    parser.add_argument("--dpi", type=int, default=145, help="Render DPI")
    args = parser.parse_args()

    os.makedirs(args.out, exist_ok=True)
    doc = pymupdf.open(args.pdf)
    page_nums = [int(x.strip()) for x in args.pages.split(",") if x.strip()]

    if not args.grid:
        for p in page_nums:
            pix = doc[p - 1].get_pixmap(dpi=args.dpi)
            out_path = os.path.join(args.out, f"page_{p:03d}.png")
            pix.save(out_path)
            print(f"Saved {out_path}")
        return

    cell_w, cell_h = 1050, 1485
    for idx in range(0, len(page_nums), 4):
        chunk = page_nums[idx : idx + 4]
        rows = 2 if len(chunk) > 2 else 1
        cols = 2 if len(chunk) > 1 else 1
        canvas = Image.new("RGB", (cols * cell_w, rows * cell_h), (240, 240, 240))
        draw = ImageDraw.Draw(canvas)
        for i, p in enumerate(chunk):
            r, c = divmod(i, 2)
            pix = doc[p - 1].get_pixmap(dpi=args.dpi)
            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            img = img.resize((cell_w - 6, cell_h - 6), Image.Resampling.LANCZOS)
            x0, y0 = c * cell_w + 3, r * cell_h + 3
            canvas.paste(img, (x0, y0))
            draw.rectangle([x0, y0, x0 + 115, y0 + 32], fill=(15, 23, 42))
            draw.text((x0 + 10, y0 + 9), f"PDF P.{p:03d}", fill=(255, 255, 255))
        sheet_num = idx // 4 + 1
        out_path = os.path.join(args.out, f"grid_{sheet_num:02d}.png")
        canvas.save(out_path, optimize=True)
        print(f"Saved {out_path} -> pages {chunk}")


if __name__ == "__main__":
    main()
