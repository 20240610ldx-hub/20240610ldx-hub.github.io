"""Transcode aperture.mp4 (1080p60) into two 30fps closed-GOP tiers:
- public/kaifeng/aperture.mp4 (1280x720, 30fps, H.264)
- public/kaifeng/aperture-preview.mp4 (640x360, 30fps, H.264)
And write matching JSON frame indices for WebCodecs scrubbing.
"""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import av
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public" / "kaifeng"
CACHE = ROOT / ".astro" / "kaifeng"
MASTER = CACHE / "aperture-master-1080p60.mp4"
SRC = PUBLIC / "aperture.mp4"
GOP = 24
FPS = 30


def ensure_master() -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    if not MASTER.exists():
        shutil.copy2(SRC, MASTER)
        print(f"Backed up master: {MASTER} ({MASTER.stat().st_size:,} bytes)")
    else:
        print(f"Using existing master: {MASTER} ({MASTER.stat().st_size:,} bytes)")
    return MASTER


def encode_tier(master: Path, dest: Path, width: int, height: int, crf: int) -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    tmp = CACHE / f"{dest.stem}.tmp.mp4"
    cmd = [
        ffmpeg,
        "-loglevel", "warning",
        "-y",
        "-i", str(master),
        "-vf", f"scale={width}:{height}:flags=lanczos:out_color_matrix=bt709,fps={FPS}",
        "-an",
        "-c:v", "libx264",
        "-preset", "slow",
        "-crf", str(crf),
        "-g", str(GOP),
        "-keyint_min", str(GOP),
        "-sc_threshold", "0",
        "-bf", "0",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-movflags", "+faststart",
        str(tmp),
    ]
    print(f"Encoding {dest.name} ({width}x{height}@{FPS}fps, CRF {crf})...")
    res = subprocess.run(cmd, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {dest.name} with code {res.returncode}")
    shutil.copyfile(tmp, dest)
    try:
        tmp.unlink()
    except OSError:
        pass
    print(f"Wrote {dest.name}: {dest.stat().st_size:,} bytes ({dest.stat().st_size / 1024:.1f} KiB)")


def index_and_validate(mp4_path: Path, expected_w: int, expected_h: int) -> int:
    with av.open(str(mp4_path)) as container:
        assert not container.streams.audio, f"{mp4_path.name} has unexpected audio stream"
        stream = container.streams.video[0]
        assert stream.width == expected_w and stream.height == expected_h, (
            f"{mp4_path.name} size {stream.width}x{stream.height} != {expected_w}x{expected_h}"
        )
        rate = float(stream.average_rate)
        assert abs(rate - FPS) < 0.01, f"{mp4_path.name} fps {rate} != {FPS}"
        packets = [
            [int(p.pos), int(p.size), int(p.is_keyframe), round(p.pts * stream.time_base * FPS)]
            for p in container.demux(stream)
            if p.size
        ]
        extradata = list(stream.codec_context.extradata)

    assert len(packets) > 0, f"{mp4_path.name} has 0 packets"
    # Contiguous byte offsets
    for idx in range(len(packets) - 1):
        p, q = packets[idx], packets[idx + 1]
        assert p[0] + p[1] == q[0], (
            f"{mp4_path.name} non-contiguous packets at {idx}: {p[0]}+{p[1]} != {q[0]}"
        )
    # Keyframe every GOP frames & monotonic display indices
    for idx, p in enumerate(packets):
        if idx % GOP == 0:
            assert p[2] == 1, f"{mp4_path.name} missing keyframe at frame {idx}"
        assert p[3] == idx, f"{mp4_path.name} display index mismatch at {idx}: got {p[3]}"

    index_data = {
        "width": expected_w,
        "height": expected_h,
        "fps": FPS,
        "description": extradata,
        "packets": packets,
    }
    json_path = mp4_path.with_suffix(".json")
    json_path.write_text(json.dumps(index_data, separators=(",", ":")), encoding="utf8")
    keys = sum(1 for p in packets if p[2] == 1)
    codec = "avc1." + "".join(f"{v:02x}" for v in extradata[1:4])
    print(
        f"Indexed {json_path.name}: {len(packets)} frames, {keys} keyframes, "
        f"codec={codec}, size={json_path.stat().st_size:,} bytes"
    )
    return len(packets)


def main() -> None:
    hd_crf = int(sys.argv[1]) if len(sys.argv) > 1 else 30
    pv_crf = int(sys.argv[2]) if len(sys.argv) > 2 else 34
    master = ensure_master()

    hd_path = PUBLIC / "aperture.mp4"
    pv_path = PUBLIC / "aperture-preview.mp4"

    encode_tier(master, hd_path, 1280, 720, hd_crf)
    encode_tier(master, pv_path, 640, 360, pv_crf)

    hd_frames = index_and_validate(hd_path, 1280, 720)
    pv_frames = index_and_validate(pv_path, 640, 360)
    assert hd_frames == pv_frames, f"Frame count mismatch: HD={hd_frames} vs Preview={pv_frames}"
    print(f"OK: both tiers have {hd_frames} frames at {FPS} fps.")


if __name__ == "__main__":
    main()
