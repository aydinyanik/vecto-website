"""Convert an X11 xwd dump (32-bit TrueColor) to PNG without external libraries."""
import struct, sys, zlib

def convert(src, dst, crop=None):
    data = open(src, "rb").read()
    h = struct.unpack(">25I", data[:100])
    header, width, height, bpl, ncolors = h[0], h[4], h[5], h[12], h[19]
    pixels = data[header + ncolors * 12:]
    x0, y0, w, hgt = crop or (0, 0, width, height)
    rows = []
    for y in range(y0, y0 + hgt):
        row = pixels[y * bpl + x0 * 4:y * bpl + (x0 + w) * 4]
        rgb = bytearray(w * 3)
        rgb[0::3], rgb[1::3], rgb[2::3] = row[2::4], row[1::4], row[0::4]
        rows.append(b"\0" + bytes(rgb))
    def chunk(t, b): return struct.pack(">I", len(b)) + t + b + struct.pack(">I", zlib.crc32(t + b) & 0xffffffff)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, hgt, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(b"".join(rows), 6)) + chunk(b"IEND", b"")
    open(dst, "wb").write(png)

if __name__ == "__main__":
    crop = tuple(map(int, sys.argv[3].split(","))) if len(sys.argv) > 3 else None
    convert(sys.argv[1], sys.argv[2], crop)
