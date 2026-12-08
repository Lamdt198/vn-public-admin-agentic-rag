# Hướng dẫn chạy Đánh giá & Ablation Study (`eval/`)

Thư mục này chứa công cụ chạy benchmark tự động đối chiếu giữa **RAG chuẩn (Baseline)**, **Agentic RAG đầy đủ** và các biến thể **Ablation Study** thông qua endpoint `POST /api/chat`.

## 1. Cài đặt môi trường Python

Khuyến nghị tạo môi trường ảo `.venv` riêng trong thư mục `eval/`:

```bash
cd eval
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

## 2. Đảm bảo Backend đang chạy

Kiểm tra backend đã sẵn sàng tại `http://localhost:5000`:

```bash
curl http://localhost:5000/api/health
```

## 3. Chạy thực nghiệm Benchmark & Ablation

### Chạy đầy đủ 5 cấu hình mặc định
Các cấu hình được hỗ trợ:
- `baseline-rag`: RAG 1 vòng truy xuất, không Router, không SQL Tool, không kiểm chứng trích dẫn.
- `agentic-gemini`: Agentic RAG đầy đủ (Router + 3-round Planner + SQL Tool + Claim Citation Verifier) dùng Gemini.
- `agentic-no-rewrite`: Ablation B1 — tắt bước viết lại truy vấn (Vòng 2).
- `agentic-no-verify`: Ablation B2 — tắt bước kiểm chứng trích dẫn & từ chối an toàn.
- `agentic-qwen`: Cấu hình đối chiếu dùng mô hình Qwen (Giai đoạn 4).

```bash
python chay_danh_gia.py \
  --api-url http://localhost:5000 \
  --input ../data/100-cau-hoi-mau.md \
  --output ket-qua/benchmark_results.csv \
  --configs baseline-rag,agentic-gemini,agentic-no-rewrite,agentic-no-verify,agentic-qwen
```

### Chạy nhanh kiểm thử (smoke test với 2 cấu hình, giới hạn 5 câu)
```bash
python chay_danh_gia.py \
  --configs baseline-rag,agentic-gemini \
  --limit 5 \
  --output ket-qua/smoke_test.csv
```

## 4. Định dạng file đầu vào (`--input`)

Script tự động nhận diện 3 định dạng:
- **`.csv`**: Các cột `ma_cau`, `loai`, `cau_hoi`, `dap_an_chuan` (UTF-8).
- **`.json`**: Danh sách object (hoặc `{ "questions": [...] }`) chứa `ma_cau`, `loai`, `cau_hoi`, `dap_an_chuan`.
- **`.md`**: Bảng Markdown có cột `Câu hỏi` / `cau_hoi`, hoặc danh sách có nhãn `Câu hỏi:`.

## 5. Kết quả đầu ra & Chỉ số đo lường

Script sinh 2 file trong thư mục đầu ra (mặc định `eval/ket-qua/`):
1. **`benchmark_results.csv`**: Kết quả từng câu hỏi cho từng cấu hình gồm:
   - `ma_cau`, `loai`, `cau_hoi`, `dap_an_chuan`, `config`
   - `answer`, `refused`, `confidence`, `citation_count`, `citations_json`, `step_count`
   - `latency_ms` (tổng thời gian phía client), `server_duration_ms`, `total_tokens`, `http_status`, `error`
2. **`benchmark_results_summary.csv`**: Bảng tổng hợp theo từng cấu hình gồm tỷ lệ từ chối (`refusal_rate_pct`), độ trễ trung bình (`avg_latency_ms`), số token trung bình (`avg_total_tokens`), và số trích dẫn trung bình (`avg_citation_count`).

> Từ file `benchmark_results.csv`, bước chấm điểm luận văn tiếp theo sẽ đánh giá **Hallucination Rate**, **False Refusal Rate** (trên nhóm câu hỏi trả lời được), **Citation Precision/Recall**, **Faithfulness** (bằng LLM-as-a-Judge khác họ Gemini + kiểm chứng thủ công tối thiểu 30 câu) và **Exact Match** cho lệ phí/thời hạn.
