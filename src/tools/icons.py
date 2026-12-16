"""Draw the cover's three candlesticks inside the maskable safe circle."""
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / 'assets/icons'
out.mkdir(exist_ok=True)
for size, mask in [(192, False), (512, False), (512, True)]:
    icon = Image.new('RGBA', (2048, 2048))
    draw = ImageDraw.Draw(icon)
    draw.rounded_rectangle((0, 0, 2047, 2047), radius=0 if mask else 448, fill='#2346D3')
    for x, y, color in [(604, 1304, '#FFFFFF'), (1024, 1024, '#AEC0FF'), (1444, 744, '#FFFFFF')]:
        draw.rounded_rectangle((x-24, y-348, x+24, y+348), 24, color)
        draw.rounded_rectangle((x-136, y-202, x+136, y+202), 32, color)
    icon = icon.resize((size, size), Image.Resampling.LANCZOS)
    prefix = 'maskable' if mask else 'icon'
    icon.save(out / f'{prefix}-{size}.png', optimize=True)
