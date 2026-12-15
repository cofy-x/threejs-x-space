"""Pack Blender's uncompressed normalized corner colours with its bundled Meshopt."""

import json
from struct import pack, unpack_from

import numpy as np


def compress_lighting(target, encoder):
    original = target.read_bytes()
    end = 20 + unpack_from("<I", original, 12)[0]
    document = json.loads(original[20:end])
    binary = memoryview(original)[end + 8:]
    extension = "EXT_meshopt_compression"
    settings = {"gltf_meshopt_extension": extension}
    accessors, views, buffers = document["accessors"], document["bufferViews"], document["buffers"]
    assert len(buffers) == 2 and buffers[1]["extensions"][extension]["fallback"]
    colors = {}
    for mesh in document["meshes"]:
        for primitive in mesh["primitives"]:
            attr = primitive["attributes"]
            assert "COLOR_1" not in attr
            if "COLOR_0" in attr:
                accessor = accessors[attr["COLOR_0"]]
                colors[accessor["bufferView"]] = accessor
    assert colors
    data = bytearray()
    for i, view in enumerate(views):
        stream = view.get("extensions", {}).get(extension, view)
        assert stream["buffer"] == 0
        start = stream.get("byteOffset", 0)
        payload = binary[start:start + stream["byteLength"]]
        if i in colors and stream is view:
            attr = colors[i]
            assert attr["componentType"] == 5123 and attr["normalized"] and attr["type"] == "VEC4"
            count = attr["count"]
            values = np.frombuffer(payload, dtype="<u2").reshape(count, 4)
            # All three channels of the local visibility term are identical.
            rgba = np.rint(values / 257).astype("B")
            payload, _ = encoder.encode_attribute("COLOR_0", rgba, 4, settings)
            attr["componentType"] = 5121
            stream = dict(buffer=0, byteStride=4, count=count, byteLength=len(payload), mode="ATTRIBUTES")
            offset = (buffers[1]["byteLength"] + 3) & ~3
            view.update(buffer=1, byteOffset=offset, byteLength=count * 4, extensions={extension: stream})
            buffers[1]["byteLength"] = offset + count * 4
        stream["byteOffset"] = len(data)
        data.extend(payload)
        data.extend(bytes(-len(data) % 4))
    buffers[0]["byteLength"] = len(data)
    metadata = json.dumps(document, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    header = pack("<4sIII4s", b"glTF", 2, len(metadata) + len(data) + 28, len(metadata), b"JSON")
    target.write_bytes(header + metadata + pack("<I4s", len(data), b"BIN\0") + data)
