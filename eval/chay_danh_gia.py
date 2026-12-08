#!/usr/bin/env python3
"""
Benchmark & Ablation runner cho hệ thống Agentic RAG thủ tục hành chính tiếng Việt.

Gọi POST {api_url}/api/chat lần lượt qua các cấu hình (baseline-rag, agentic-gemini,
agentic-no-rewrite, agentic-no-verify, agentic-qwen) và ghi kết quả (latency, tokens,
refusal rate, citation count, confidence, steps) ra file CSV.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
from collections import defaultdict
from pathlib import Path
from typing import Any

import requests

try:
    from tqdm import tqdm
except ImportError:  # pragma: no cover - fallback khi chưa cài tqdm
    class tqdm:  # type: ignore[no-redef]
        def __init__(self, iterable: Any = None, **kwargs: Any) -> None:
            self._iterable = iterable

        def __iter__(self) -> Any:
            return iter(self._iterable or [])

        def __enter__(self) -> "tqdm":
            return self

        def __exit__(self, *args: Any) -> None:
            return None

        def update(self, n: int = 1) -> None:
            return None


DEFAULT_CONFIGS = [
    "baseline-rag",
    "agentic-gemini",
    "agentic-no-rewrite",
    "agentic-no-verify",
    "agentic-qwen",
]

FALLBACK_SAMPLE_QUESTIONS: list[dict[str, str]] = [
    {
        "ma_cau": "Q01",
        "loai": "de",
        "cau_hoi": "Đăng ký khai sinh cho con cần chuẩn bị những giấy tờ gì và nộp ở đâu?",
        "dap_an_chuan": "Tờ khai đăng ký khai sinh, Giấy chứng sinh, xuất trình CCCD/CMND và Giấy chứng nhận kết hôn (nếu có); nộp tại UBND cấp xã nơi cư trú của cha hoặc mẹ.",
    },
    {
        "ma_cau": "Q02",
        "loai": "de",
        "cau_hoi": "Lệ phí đăng ký khai sinh đúng hạn và đăng ký kết hôn trong nước là bao nhiêu?",
        "dap_an_chuan": "Miễn lệ phí (0 đồng).",
    },
    {
        "ma_cau": "Q03",
        "loai": "nhieu_buoc",
        "cau_hoi": "Theo Luật Hộ tịch 2014, trong bao lâu kể từ ngày sinh con thì cha mẹ phải đi đăng ký khai sinh và thời hạn UBND xã giải quyết là bao lâu?",
        "dap_an_chuan": "Trong thời hạn 60 ngày kể từ ngày sinh con (Điều 15 Luật Hộ tịch 2014); UBND cấp xã giải quyết ngay trong ngày làm việc.",
    },
    {
        "ma_cau": "Q04",
        "loai": "khong_tra_loi_duoc",
        "cau_hoi": "Mức phạt tiền cụ thể nếu chậm đăng ký khai sinh quá 60 ngày theo nghị định xử phạt vi phạm hành chính hiện hành là bao nhiêu?",
        "dap_an_chuan": "Không tìm thấy thông tin trong tài liệu hiện có.",
    },
]


def load_questions_from_csv(path: Path) -> list[dict[str, str]]:
    questions: list[dict[str, str]] = []
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader, start=1):
            question_text = (
                row.get("cau_hoi")
                or row.get("question")
                or row.get("Câu hỏi")
                or ""
            ).strip()
            if not question_text:
                continue
            questions.append(
                {
                    "ma_cau": (row.get("ma_cau") or row.get("id") or f"Q{idx:03d}").strip(),
                    "loai": (row.get("loai") or row.get("type") or "chung").strip(),
                    "cau_hoi": question_text,
                    "dap_an_chuan": (
                        row.get("dap_an_chuan")
                        or row.get("expected_answer")
                        or row.get("Đáp án chuẩn")
                        or ""
                    ).strip(),
                }
            )
    return questions


def load_questions_from_json(path: Path) -> list[dict[str, str]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(raw, dict):
        items = raw.get("questions", [])
    elif isinstance(raw, list):
        items = raw
    else:
        items = []

    questions: list[dict[str, str]] = []
    for idx, item in enumerate(items, start=1):
        if not isinstance(item, dict):
            continue
        question_text = str(item.get("cau_hoi") or item.get("question") or "").strip()
        if not question_text:
            continue
        questions.append(
            {
                "ma_cau": str(item.get("ma_cau") or item.get("id") or f"Q{idx:03d}").strip(),
                "loai": str(item.get("loai") or item.get("type") or "chung").strip(),
                "cau_hoi": question_text,
                "dap_an_chuan": str(
                    item.get("dap_an_chuan") or item.get("expected_answer") or ""
                ).strip(),
            }
        )
    return questions


def _strip_fenced_code_blocks(text: str) -> str:
    return re.sub(r"```[\s\S]*?```", "", text)


def _extract_markdown_field(block: str, label: str) -> str:
    """
    Trích xuất nội dung trường dạng '- **<label>:** ...' (hỗ trợ cả nhiều dòng thụt lề).
    """
    lines = block.splitlines()
    field_re = re.compile(
        rf"^\s*[-*]\s*(?:\*\*)?{re.escape(label)}\s*:?\s*(?:\*\*)?\s*:?\s*(.*)$",
        re.IGNORECASE,
    )
    next_top_field_re = re.compile(r"^\s*[-*]\s+\*\*[^*]+\*\*")

    for i, line in enumerate(lines):
        m = field_re.match(line)
        if not m:
            continue
        first_part = m.group(1).strip()
        collected = [first_part] if first_part else []
        for cont in lines[i + 1 :]:
            if not cont.strip():
                break
            if cont.lstrip().startswith("#") or cont.strip() == "---":
                break
            # Dừng khi gặp mục top-level mới (không thụt lề)
            if not cont.startswith((" ", "\t")) and next_top_field_re.match(cont):
                break
            collected.append(cont.strip())
        return " ".join(collected).strip()
    return ""


def load_questions_from_markdown(path: Path) -> list[dict[str, str]]:
    """
    Hỗ trợ đọc câu hỏi từ:
    1) Định dạng chuẩn theo heading: `#### Q001 `[de]` `[tra_ho_so]`` + `- **Câu hỏi:**` + `- **Đáp án chuẩn:**`
    2) Bảng Markdown (`| ma_cau | loai | cau_hoi | dap_an_chuan |`)
    3) Danh sách đơn giản có dòng `Câu hỏi: ...`
    Tự động bỏ qua các khối code fenced (``` ... ```).
    """
    raw_text = path.read_text(encoding="utf-8")
    text = _strip_fenced_code_blocks(raw_text)
    questions: list[dict[str, str]] = []

    # 1) Parse theo heading dạng `#### Q001 `[de]` ...`
    heading_re = re.compile(
        r"^#{2,6}\s+(Q\d+)\b(?:\s+`?\[([^\]]+)\]`?)?[^\n]*$",
        re.MULTILINE,
    )
    matches = list(heading_re.finditer(text))
    if matches:
        for idx, match in enumerate(matches):
            start = match.end()
            end = matches[idx + 1].start() if idx + 1 < len(matches) else len(text)
            block = text[start:end]
            # Cắt nếu có heading mức khác (ví dụ ### Nhóm 2) bên trong block
            next_heading = re.search(r"^\s*#{1,6}\s+", block, re.MULTILINE)
            if next_heading:
                block = block[: next_heading.start()]

            q_text = _extract_markdown_field(block, "Câu hỏi")
            if not q_text:
                continue
            ans_text = _extract_markdown_field(block, "Đáp án chuẩn")
            questions.append(
                {
                    "ma_cau": match.group(1).strip(),
                    "loai": (match.group(2) or "chung").strip(),
                    "cau_hoi": q_text,
                    "dap_an_chuan": ans_text,
                }
            )
        if questions:
            return questions

    # 2) Thử parse bảng Markdown
    table_lines = [line.strip() for line in text.splitlines() if line.strip().startswith("|")]
    if len(table_lines) >= 3:
        header_cells = [c.strip().lower() for c in table_lines[0].strip("|").split("|")]
        q_col = next(
            (i for i, h in enumerate(header_cells) if "câu hỏi" in h or "cau_hoi" in h or "question" in h),
            None,
        )
        if q_col is not None:
            id_col = next(
                (i for i, h in enumerate(header_cells) if "mã" in h or "ma_cau" in h or h == "id"),
                None,
            )
            type_col = next(
                (i for i, h in enumerate(header_cells) if "loại" in h or "loai" in h or "nhóm" in h),
                None,
            )
            ans_col = next(
                (i for i, h in enumerate(header_cells) if "đáp án" in h or "dap_an" in h or "answer" in h),
                None,
            )
            for row_line in table_lines[2:]:
                cells = [c.strip() for c in row_line.strip("|").split("|")]
                if len(cells) <= q_col:
                    continue
                q_text = cells[q_col].strip()
                if not q_text or set(q_text) <= {"-", ":"}:
                    continue
                idx = len(questions) + 1
                questions.append(
                    {
                        "ma_cau": cells[id_col] if id_col is not None and id_col < len(cells) and cells[id_col] else f"Q{idx:03d}",
                        "loai": cells[type_col] if type_col is not None and type_col < len(cells) and cells[type_col] else "chung",
                        "cau_hoi": q_text,
                        "dap_an_chuan": cells[ans_col] if ans_col is not None and ans_col < len(cells) else "",
                    }
                )
            if questions:
                return questions

    # 3) Fallback dạng danh sách có dòng "Câu hỏi:"
    pattern = re.compile(
        r"(?:^|\n)\s*(?:[-*]\s*)?(?:\*\*)?Câu hỏi(?:\s*\d+)?\s*:?\s*(?:\*\*)?\s*:?\s*(.+)",
        re.IGNORECASE,
    )
    for idx, match in enumerate(pattern.finditer(text), start=1):
        q_text = match.group(1).strip().strip("*").strip()
        if q_text:
            questions.append(
                {
                    "ma_cau": f"Q{idx:03d}",
                    "loai": "chung",
                    "cau_hoi": q_text,
                    "dap_an_chuan": "",
                }
            )
    return questions


def load_questions(input_path: Path | None) -> list[dict[str, str]]:
    if input_path is None:
        print("[WARN] Không chỉ định file --input, sử dụng bộ 4 câu hỏi mẫu tích hợp.")
        return FALLBACK_SAMPLE_QUESTIONS

    if not input_path.exists():
        print(f"[WARN] Không tìm thấy file đầu vào '{input_path}', sử dụng bộ 4 câu hỏi mẫu tích hợp.")
        return FALLBACK_SAMPLE_QUESTIONS

    suffix = input_path.suffix.lower()
    if suffix == ".csv":
        questions = load_questions_from_csv(input_path)
    elif suffix == ".json":
        questions = load_questions_from_json(input_path)
    elif suffix in {".md", ".markdown"}:
        questions = load_questions_from_markdown(input_path)
    else:
        raise ValueError(f"Định dạng file không được hỗ trợ: {suffix} (hỗ trợ .csv, .json, .md)")

    if not questions:
        print(f"[WARN] Không trích xuất được câu hỏi từ '{input_path}', dùng bộ câu hỏi mẫu tích hợp.")
        return FALLBACK_SAMPLE_QUESTIONS
    return questions


def call_chat_api(
    session: requests.Session,
    api_url: str,
    question: str,
    config: str,
    timeout: int,
) -> dict[str, Any]:
    endpoint = f"{api_url.rstrip('/')}/api/chat"
    payload = {"question": question, "config": config}
    t0 = time.perf_counter()
    try:
        resp = session.post(endpoint, json=payload, timeout=timeout)
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        if resp.status_code != 200:
            return {
                "http_status": resp.status_code,
                "error": f"HTTP {resp.status_code}: {resp.text[:300]}",
                "latency_ms": elapsed_ms,
                "answer": "",
                "refused": False,
                "confidence": 0.0,
                "citation_count": 0,
                "citations_json": "[]",
                "step_count": 0,
                "server_duration_ms": 0,
                "total_tokens": 0,
            }

        data = resp.json()
        citations = data.get("citations") or []
        steps = data.get("steps") or []
        return {
            "http_status": resp.status_code,
            "error": "",
            "latency_ms": elapsed_ms,
            "answer": str(data.get("answer") or ""),
            "refused": bool(data.get("refused", False)),
            "confidence": float(data.get("confidence", 0.0) or 0.0),
            "citation_count": len(citations),
            "citations_json": json.dumps(citations, ensure_ascii=False),
            "step_count": len(steps),
            "server_duration_ms": int(data.get("totalDurationMs", 0) or 0),
            "total_tokens": int(data.get("totalTokens", 0) or 0),
        }
    except requests.RequestException as exc:
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return {
            "http_status": 0,
            "error": str(exc),
            "latency_ms": elapsed_ms,
            "answer": "",
            "refused": False,
            "confidence": 0.0,
            "citation_count": 0,
            "citations_json": "[]",
            "step_count": 0,
            "server_duration_ms": 0,
            "total_tokens": 0,
        }


def write_results_csv(output_path: Path, rows: list[dict[str, Any]]) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "ma_cau",
        "loai",
        "cau_hoi",
        "dap_an_chuan",
        "config",
        "answer",
        "refused",
        "confidence",
        "citation_count",
        "citations_json",
        "step_count",
        "latency_ms",
        "server_duration_ms",
        "total_tokens",
        "http_status",
        "error",
    ]
    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def compute_and_print_summary(rows: list[dict[str, Any]], summary_path: Path) -> None:
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in rows:
        grouped[str(r["config"])].append(r)

    summary_rows: list[dict[str, Any]] = []
    print("\n=== TỔNG HỢP KẾT QUẢ BENCHMARK ===")
    header = (
        f"{'Config':<22} | {'N':>4} | {'OK':>4} | {'Refusal%':>8} | "
        f"{'AvgLat(ms)':>10} | {'AvgTok':>8} | {'AvgCite':>7}"
    )
    print(header)
    print("-" * len(header))

    for cfg, items in grouped.items():
        total = len(items)
        ok_items = [x for x in items if x["http_status"] == 200 and not x["error"]]
        ok_count = len(ok_items)
        refusal_rate = (
            (sum(1 for x in ok_items if x["refused"]) / ok_count) * 100.0 if ok_count else 0.0
        )
        avg_latency = (
            sum(int(x["latency_ms"]) for x in ok_items) / ok_count if ok_count else 0.0
        )
        avg_tokens = (
            sum(int(x["total_tokens"]) for x in ok_items) / ok_count if ok_count else 0.0
        )
        avg_citations = (
            sum(int(x["citation_count"]) for x in ok_items) / ok_count if ok_count else 0.0
        )

        print(
            f"{cfg:<22} | {total:>4} | {ok_count:>4} | {refusal_rate:>7.1f}% | "
            f"{avg_latency:>10.1f} | {avg_tokens:>8.1f} | {avg_citations:>7.2f}"
        )
        summary_rows.append(
            {
                "config": cfg,
                "total_questions": total,
                "success_count": ok_count,
                "refusal_rate_pct": round(refusal_rate, 2),
                "avg_latency_ms": round(avg_latency, 2),
                "avg_total_tokens": round(avg_tokens, 2),
                "avg_citation_count": round(avg_citations, 2),
            }
        )

    summary_path.parent.mkdir(parents=True, exist_ok=True)
    with summary_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "config",
                "total_questions",
                "success_count",
                "refusal_rate_pct",
                "avg_latency_ms",
                "avg_total_tokens",
                "avg_citation_count",
            ],
        )
        writer.writeheader()
        writer.writerows(summary_rows)
    print(f"\nĐã lưu bảng tổng hợp tại: {summary_path}")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Chạy benchmark & ablation study cho API Agentic RAG thủ tục hành chính."
    )
    parser.add_argument(
        "--api-url",
        default="http://localhost:5000",
        help="URL gốc của Backend API (mặc định: http://localhost:5000)",
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "data" / "100-cau-hoi-mau.md",
        help="Đường dẫn file bộ câu hỏi (.csv, .json, hoặc .md)",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parent / "ket-qua" / "benchmark_results.csv",
        help="Đường dẫn file CSV kết quả chi tiết",
    )
    parser.add_argument(
        "--configs",
        default=",".join(DEFAULT_CONFIGS),
        help=(
            "Danh sách cấu hình cách nhau bằng dấu phẩy "
            f"(mặc định: {','.join(DEFAULT_CONFIGS)})"
        ),
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=60,
        help="Timeout mỗi HTTP request tính bằng giây (mặc định: 60)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="Giới hạn số câu hỏi chạy thử (0 = chạy toàn bộ)",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    configs = [c.strip() for c in args.configs.split(",") if c.strip()]
    if not configs:
        print("[ERROR] Danh sách --configs không được rỗng.", file=sys.stderr)
        return 1

    questions = load_questions(args.input)
    if args.limit > 0:
        questions = questions[: args.limit]

    print(f"API URL   : {args.api_url}")
    print(f"Input     : {args.input} ({len(questions)} câu hỏi)")
    print(f"Configs   : {', '.join(configs)}")
    print(f"Output CSV: {args.output}")

    session = requests.Session()
    rows: list[dict[str, Any]] = []
    total_runs = len(configs) * len(questions)

    with tqdm(total=total_runs, desc="Đang đánh giá", unit="req") as pbar:
        for config in configs:
            for q in questions:
                result = call_chat_api(
                    session=session,
                    api_url=args.api_url,
                    question=q["cau_hoi"],
                    config=config,
                    timeout=args.timeout,
                )
                rows.append(
                    {
                        "ma_cau": q["ma_cau"],
                        "loai": q["loai"],
                        "cau_hoi": q["cau_hoi"],
                        "dap_an_chuan": q["dap_an_chuan"],
                        "config": config,
                        **result,
                    }
                )
                pbar.update(1)

    write_results_csv(args.output, rows)
    print(f"\nĐã lưu kết quả chi tiết ({len(rows)} dòng) tại: {args.output}")

    summary_path = args.output.with_name(f"{args.output.stem}_summary.csv")
    compute_and_print_summary(rows, summary_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
