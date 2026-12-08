# Danh sách Task & Tiến độ Thực thi (Sprint / Phase Task Board)

- **Dự án:** Nghiên cứu phương pháp Agentic RAG giảm ảo giác trong hỏi đáp thủ tục hành chính tiếng Việt — Thí điểm 50 thủ tục hộ tịch (**PA 1**)
- **Ngày cập nhật:** 09/12/2026
- **Tài liệu liên kết:**
  - Kế hoạch chi tiết từng bước: [`docs/ke-hoach-chi-tiet.md`](./ke-hoach-chi-tiet.md)
  - Kiến trúc hệ thống (PA 1): [`docs/kien-truc-he-thong.md`](./kien-truc-he-thong.md)
- **Quy ước trạng thái:** `Done` (Hoàn thành) | `In Progress` (Đang làm) | `Todo` (Chưa làm) | `Blocked` (Đang vướng)
- **Quy ước ưu tiên:** `P0` (Bắt buộc / Chặn luồng) | `P1` (Quan trọng) | `P2` (Bổ sung / Tối ưu)

---

## 1. Bảng Tổng hợp Tiến độ Toàn dự án (Progress Dashboard)

| Giai đoạn | Mốc thời gian | Tổng task | Đã xong | Đang làm | Tiến độ | Checkpoint chính |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **GĐ 0 — Chốt đề tài & Nền tảng** | 09/12/2026 – 25/12/2026 | 5 | 2 | 1 | `█████░░░░░ 50%` | Thầy duyệt đề tài + khung PA 1 build pass trên GitHub |
| **GĐ 1 — Dữ liệu & Benchmark** | 01/01/2027 – 15/02/2027 | 6 | 1 | 0 | `██░░░░░░░░ 17%` | Đủ 50 thủ tục + kho pháp luật + 100 câu benchmark trong DB |
| **GĐ 2 — MVP PA 1 & Ingestion** | 16/02/2027 – 31/03/2027 | 3 | 0 | 0 | `░░░░░░░░░░ 0%` | Ingestion + Hybrid Search RRF (Recall@5 ≥ 85%) + Docker 1 lệnh |
| **GĐ 3 — Agentic RAG Lõi & UI** | 01/04/2027 – 15/06/2027 | 5 | 0 | 0 | `░░░░░░░░░░ 0%` | Demo 3 kịch bản chuẩn, Exact Match 100%, kiểm soát FRR & ảo giác |
| **GĐ 4 — Thực nghiệm & Đánh giá** | 16/06/2027 – 31/08/2027 | 6 | 0 | 0 | `░░░░░░░░░░ 0%` | 5 cấu hình (500 lượt), Cross-Judge + Human Eval, Qwen, Scale Test |
| **GĐ 5 — Viết Luận văn** | 01/09/2027 – 31/10/2027 | 4 | 0 | 0 | `░░░░░░░░░░ 0%` | Bản thảo 80–100 trang khớp 100% số liệu `eval/ket-qua.csv` |
| **GĐ 6 — Bảo vệ Luận văn** | 01/11/2027 – 15/12/2027 | 3 | 0 | 0 | `░░░░░░░░░░ 0%` | Demo ổn định + Slide 15–20 trang + Video dự phòng + 20 câu phản biện |
| **TỔNG TOÀN DỰ ÁN** | **12/2026 – 12/2027** | **32** | **3** | **1** | **`█░░░░░░░░░ 11%`** | **Sẵn sàng bảo vệ Thạc sĩ (12/2027)** |

> *Cách tính:* `% Tiến độ` của từng giai đoạn và toàn dự án được tính bằng trung bình cộng cột `Tiến độ (%)` của các task thành phần (làm tròn nguyên).

---

## 2. Lộ trình Các Mốc Chính (Milestone Roadmap)

```mermaid
flowchart LR
    M0["GĐ 0: Nền tảng PA 1 — 12/2026 (50%)"] --> M1["GĐ 1: 50 Thủ tục + Pháp luật + 100 Câu — 01/01–15/02/2027 (17%)"]
    M1 --> M2["GĐ 2: MVP pgvector + .NET + FE — 16/02–31/03/2027 (0%)"]
    M2 --> M3["GĐ 3: Router + 3 Vòng + Verifier — 01/04–15/06/2027 (0%)"]
    M3 --> M4["GĐ 4: Đánh giá 5 Cấu hình + Qwen — 16/06–31/08/2027 (0%)"]
    M4 --> M5["GĐ 5: Luận văn 5 Chương — 01/09–31/10/2027 (0%)"]
    M5 --> M6["GĐ 6: Bảo vệ Hội đồng — 01/11–15/12/2027 (0%)"]
```

---

## 3. Chi tiết Task theo Giai đoạn

### GĐ 0 — Chốt đề tài & Khởi tạo nền tảng (09/12/2026 – 25/12/2026) — `█████░░░░░ 50%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T0.1` | Chốt lĩnh vực thí điểm 50 thủ tục hộ tịch & kiến trúc PA 1 | GĐ 0 | P0 | 09/12/2026 | `100%` | Ghi nhận PA 1 (PostgreSQL `pgvector` + `.NET 10` + `Next.js`) trong `docs/ke-hoach-chi-tiet.md` và `docs/kien-truc-he-thong.md` | Done |
| `T0.2` | Kiểm tra cấu hình máy & cài đặt đủ công cụ phát triển | GĐ 0 | P0 | 09/12/2026 | `100%` | Xác minh 32GB RAM, i7-11850H, không NVIDIA GPU, 220GB trống; Docker 29.6.2, .NET 10.0.300, Node v26.4.0, Git 2.55.0 | Done |
| `T0.3` | Khởi tạo khung repo PA 1 (`db/`, `backend/`, `frontend/`, `eval/`, `docs/`, `data/`) | GĐ 0 | P0 | 12/12/2026 | `50%` | `dotnet build`, `npm run build` đều 0 lỗi; `git remote origin` trỏ đúng repo GitHub; mẫu dữ liệu & tài liệu đầy đủ | In Progress |
| `T0.4` | Xin giảng viên hướng dẫn duyệt tên đề tài & đề cương PA 1 | GĐ 0 | P0 | 20/12/2026 | `0%` | Thầy đồng ý tên đề tài, phạm vi 50 thủ tục và bộ chỉ số đánh giá (kèm FRR + Cross-Judge + Human Eval) | Todo |
| `T0.5` | Tạo `GEMINI_API_KEY` trên Google AI Studio & cấu hình `.env` local | GĐ 0 | P1 | 25/12/2026 | `0%` | File `.env` cục bộ có key hợp lệ, bị `.gitignore` chặn tuyệt đối; gọi thử Gemini API thành công | Todo |

---

### GĐ 1 — Thu thập Dữ liệu & Xây dựng Bộ Benchmark (01/01/2027 – 15/02/2027) — `██░░░░░░░░ 17%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T1.1` | Tạo template dữ liệu mẫu (`01-khai-sinh.md`, `02-ket-hon.md`, `danh-muc.csv`, `phap-luat/README.md`, `100-cau-hoi-mau.md`) | GĐ 1 | P0 | 09/12/2026 | `100%` | Đủ 5 file starter đúng format 8 trường, khớp schema `thu_tuc` và mẫu 6 câu hỏi phân tầng | Done |
| `T1.2` | Thu thập & chuẩn hóa đủ 50 thủ tục hộ tịch từ `dichvucong.gov.vn` | GĐ 1 | P0 | 20/01/2027 | `0%` | Đủ 50 file `01-*.md`..`50-*.md` trong `data/thu-tuc/`, mỗi file đủ 8 trường; cập nhật `danh-muc.csv` đủ 50 dòng | Todo |
| `T1.3` | Đối chiếu chéo (spot-check) 10/50 thủ tục về phí và thời hạn | GĐ 1 | P1 | 25/01/2027 | `0%` | 10/10 thủ tục kiểm tra khớp 100% với văn bản hiện hành trên Cổng DVCQG | Todo |
| `T1.4` | Thu thập & chuẩn hóa kho văn bản pháp luật trong `data/phap-luat/` | GĐ 1 | P0 | 02/02/2027 | `0%` | Có ít nhất 4 văn bản cốt lõi (Luật Hộ tịch 2014, NĐ 123/2015, TT 04/2020, TT 85/2019) chia heading rõ theo Điều/Khoản | Todo |
| `T1.5` | Biên soạn đủ 100 câu hỏi benchmark trong `data/100-cau-hoi-mau.md` | GĐ 1 | P0 | 10/02/2027 | `0%` | 40 câu dễ + 40 câu khó nhiều bước + 20 câu không đáp án thực tế trong miền (`in-domain unanswerable`), mỗi câu đủ đáp án & trích dẫn | Todo |
| `T1.6` | Nạp 50 thủ tục vào bảng `thu_tuc` và 100 câu vào `cau_hoi_test` | GĐ 1 | P0 | 15/02/2027 | `0%` | Truy vấn SQL xác nhận `COUNT(*)=50` ở `thu_tuc` và `COUNT(*)=100` ở `cau_hoi_test` | Todo |

---

### GĐ 2 — Hoàn thiện MVP PA 1 & Pipeline Ingestion (16/02/2027 – 31/03/2027) — `░░░░░░░░░░ 0%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T2.1` | Xây dựng công cụ Chunking theo Heading Markdown & Embedding `text-embedding-004` | GĐ 2 | P0 | 05/03/2027 | `0%` | Nạp toàn bộ 50 thủ tục (`nguon_loai='thu_tuc'`) và kho pháp luật (`nguon_loai='phap_luat'`) vào `tai_lieu_chunk` với vector 768 chiều không NULL | Todo |
| `T2.2` | Kiểm thử & tinh chỉnh Hybrid Search (HNSW + `tsvector` + `unaccent`/`pg_trgm` + RRF) | GĐ 2 | P0 | 20/03/2027 | `0%` | Đạt `Recall@5 >= 85%` trên tập kiểm thử nhanh 20 câu (10 dễ + 10 khó); xác nhận chỉ mục HNSW/GIN được dùng qua `EXPLAIN ANALYZE` | Todo |
| `T2.3` | Chạy end-to-end chế độ thật (`USE_MOCK_LLM=false`) bằng 1 lệnh Docker | GĐ 2 | P0 | 31/03/2027 | `0%` | `docker compose up -d --build` chạy ổn định 3 container; `GET /api/health` trả `database: connected, mode: gemini`; hỏi thử trên UI có đáp án + trích dẫn | Todo |

---

### GĐ 3 — Hoàn thiện Agentic RAG Lõi & Giao diện (01/04/2027 – 15/06/2027) — `░░░░░░░░░░ 0%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T3.1` | Tinh chỉnh `IntentQueryRouter` (4 nhãn ý định + ngưỡng `confidence >= 0.7`) | GĐ 3 | P0 | 18/04/2027 | `0%` | Độ chính xác phân loại ý định `>= 92%` trên 100 câu test; không từ chối oan các câu trong lĩnh vực khi confidence thấp | Todo |
| `T3.2` | Hoàn thiện Planner 3 vòng thích ứng (R1 `thu_tuc` → R2 Query Rewrite → R3 `phap_luat`) | GĐ 3 | P0 | 05/05/2027 | `0%` | Câu hỏi khó nhiều bước cải thiện rõ rệt so với `baseline-rag`; các cờ ablation `agentic-no-rewrite` và `agentic-no-verify` hoạt động đúng | Todo |
| `T3.3` | Tích hợp hoàn chỉnh SQL Tools (`TraPhiThoiHan`, `TraVanBanCanCu`) | GĐ 3 | P0 | 20/05/2027 | `0%` | `Exact Match (Phí / Thời hạn) = 100%` trên tập câu hỏi có hỏi phí hoặc thời hạn; ghi log đầy đủ tên tool vào `log_agent` | Todo |
| `T3.4` | Nâng cấp `ClaimCitationVerifier` (kiểm chứng mức mệnh đề & chống ảo giác) | GĐ 3 | P0 | 05/06/2027 | `0%` | Giữ `Hallucination Rate <= 5%` đồng thời `False Refusal Rate <= 5%`; loại bỏ hoặc từ chối mọi câu trả lời không có bằng chứng nguồn | Todo |
| `T3.5` | Hoàn thiện UI `Next.js + assistant-ui` cho demo luận văn | GĐ 3 | P1 | 15/06/2027 | `0%` | Hiển thị mượt 8 thủ tục phổ biến, bộ chọn 4–5 cấu hình, banner từ chối rõ ràng, hộp ẩn **"Xem các bước đã kiểm tra"** đầy đủ latency & token | Todo |

---

### GĐ 4 — Thực nghiệm, Đánh giá & Phân tích (16/06/2027 – 31/08/2027) — `░░░░░░░░░░ 0%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T4.1` | Hoàn thiện bộ chấm điểm Cross-Judge (LLM khác họ Gemini) & chỉ số toàn diện | GĐ 4 | P0 | 30/06/2027 | `0%` | Tính tự động được `Accuracy`, `Hallucination Rate`, `FRR`, `Exact Match`, `Citation P/R`, `Faithfulness`, `Latency`, `Tokens` | Todo |
| `T4.2` | Chạy thực nghiệm 100 câu × 4 cấu hình Gemini (`baseline`, `agentic`, `no-rewrite`, `no-verify`) | GĐ 4 | P0 | 15/07/2027 | `0%` | Hoàn tất 400 lượt chạy, lưu nguyên bản ra `eval/ket-qua.csv` và bảng `log_agent`, không chỉnh sửa tay | Todo |
| `T4.3` | Thiết lập Qwen (`vLLM` trên GPU thuê RunPod/Vast.ai hoặc API) & chạy cấu hình `agentic-qwen` | GĐ 4 | P1 | 31/07/2027 | `0%` | Hoàn tất 100 lượt chạy cho Qwen, ghi rõ cấu hình phần cứng/endpoint, gộp kết quả vào bảng so sánh | Todo |
| `T4.4` | Thực hiện Human Verification (≥ 30 câu phân tầng) & tính Cohen's Kappa | GĐ 4 | P0 | 10/08/2027 | `0%` | Chấm mù tối thiểu 30 câu (10 dễ, 10 khó, 10 không đáp án); báo cáo độ đồng thuận Cohen's Kappa giữa người và LLM-as-a-Judge | Todo |
| `T4.5` | Chạy Scale Test (50 → 500 → 2.000 tài liệu) & vẽ biểu đồ mở rộng | GĐ 4 | P1 | 20/08/2027 | `0%` | Đo latency & Recall@5 ở 3 mốc, xuất biểu đồ chất lượng cao, ghi rõ giới hạn dữ liệu tổng hợp | Todo |
| `T4.6` | Phân tích 10 Case Studies (5 đúng tiêu biểu + 5 lỗi gốc) | GĐ 4 | P1 | 31/08/2027 | `0%` | Lưu đầy đủ ảnh chụp UI, log `steps[]` và bảng phân loại nguyên nhân lỗi cho Chương 4 | Todo |

---

### GĐ 5 — Viết Luận văn & Rà soát (01/09/2027 – 31/10/2027) — `░░░░░░░░░░ 0%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T5.1` | Soạn dàn ý chi tiết 5 chương & ánh xạ nguồn số liệu | GĐ 5 | P0 | 08/09/2027 | `0%` | File dàn ý ghi rõ bảng/hình nào lấy từ file kết quả nào | Todo |
| `T5.2` | Viết Chương 1, 2, 3 (Tổng quan, Lý thuyết 2024–2026, Kiến trúc PA 1) | GĐ 5 | P0 | 30/09/2027 | `0%` | Đủ sơ đồ kiến trúc, thuật toán RRF/Planner/Verifier, trích dẫn tài liệu khoa học chuẩn | Todo |
| `T5.3` | Viết Chương 4 từ số liệu thật (`eval/ket-qua.csv`) | GĐ 5 | P0 | 18/10/2027 | `0%` | Đối chiếu 100% bảng biểu khớp với `eval/ket-qua.csv`, có phân tích Ablation, Human Eval, Scale Test & Case Study | Todo |
| `T5.4` | Viết Chương 5, Tài liệu tham khảo (25–35 bài) & hoàn thiện toàn văn (80–100 trang) | GĐ 5 | P0 | 31/10/2027 | `0%` | Bản thảo hoàn chỉnh, định dạng đúng quy chuẩn trường, được giảng viên hướng dẫn duyệt | Todo |

---

### GĐ 6 — Bảo vệ Luận văn (01/11/2027 – 15/12/2027) — `░░░░░░░░░░ 0%`

| ID | Task | Giai đoạn | Ưu tiên | Mốc dự kiến | Tiến độ | Tiêu chí hoàn thành (Acceptance Criteria) | Trạng thái |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| `T6.1` | Kiểm thử triển khai sạch Demo (local + phương án dự phòng) | GĐ 6 | P0 | 15/11/2027 | `0%` | `docker compose up -d` lên đủ dịch vụ trong < 15 phút; chạy mượt 3 câu demo mẫu | Todo |
| `T6.2` | Hoàn thiện Slide (15–20 trang) & quay Video demo dự phòng offline | GĐ 6 | P0 | 30/11/2027 | `0%` | Slide súc tích khớp thời lượng 15 phút; video 2–3 phút 1080p phát không cần mạng | Todo |
| `T6.3` | Soạn bộ 20 câu hỏi phản biện & tập trình bày thử | GĐ 6 | P1 | 15/12/2027 | `0%` | Hoàn thành `docs/cau-hoi-phan-bien.md` và tập thuyết trình trôi chảy ≥ 2 lần | Todo |
