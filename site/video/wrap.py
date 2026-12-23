"""Wraps the H.264 stream from render.mjs in an mp4 without encoding it again, with the index first so it starts while loading. Needs opencv-python."""
import struct
import sys

import cv2

src = cv2.VideoCapture(sys.argv[1], cv2.CAP_FFMPEG, [cv2.CAP_PROP_FORMAT, -1])
size = [int(src.get(p)) for p in (cv2.CAP_PROP_FRAME_WIDTH, cv2.CAP_PROP_FRAME_HEIGHT)]
out = cv2.VideoWriter(sys.argv[2], cv2.CAP_FFMPEG, cv2.VideoWriter_fourcc(*"avc1"), 60, size, [cv2.VIDEOWRITER_PROP_RAW_VIDEO, 1])
assert src.isOpened() and out.isOpened()
count = 0
while True:
    ok, packet = src.read()
    if not ok:
        break
    out.set(cv2.VIDEOWRITER_PROP_KEY_FLAG, src.get(cv2.CAP_PROP_LRF_HAS_KEY_FRAME))
    out.write(packet)
    count += 1
out.release()

data = open(sys.argv[2], "rb").read()
boxes, at = {}, 0
while at < len(data):
    size = struct.unpack(">I", data[at:at + 4])[0]
    boxes[data[at + 4:at + 8]] = data[at:at + size]
    at += size
assert at == len(data) and data.rfind(b"moov") > data.find(b"mdat")
index = bytearray(boxes.pop(b"moov"))
table = index.find(b"stco") + 8  # after the version: a count, then one file offset per chunk
for i in range(struct.unpack(">I", index[table:table + 4])[0]):
    place = table + 4 + 4 * i
    index[place:place + 4] = struct.pack(">I", struct.unpack(">I", index[place:place + 4])[0] + len(index))
start = boxes.pop(b"ftyp")
with open(sys.argv[2], "wb") as f:
    f.write(start + index + b"".join(boxes.values()))
print(count, "frames,", len(data), "bytes")
