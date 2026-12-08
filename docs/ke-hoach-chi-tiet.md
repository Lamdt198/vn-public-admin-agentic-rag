# Kế hoạch chi tiết từng bước — Luận văn Thạc sĩ Agentic RAG Dịch vụ công (PA 1)

- **Ngày cập nhật:** 09/12/2026
- **Đề tài:** *Nghiên cứu phương pháp Agentic RAG giảm ảo giác trong hỏi đáp thủ tục hành chính tiếng Việt — Thí điểm 50 thủ tục hộ tịch*
- **Kho mã nguồn (GitHub):** `https://github.com/Lamdt198/vn-public-admin-agentic-rag`
- **Kiến trúc chốt (PA 1 — thay thế RAGFlow):**
  `Next.js (assistant-ui) FE` → `.NET 10 Agentic RAG Web API` → `PostgreSQL 16 (pgvector HNSW + unaccent/pg_trgm/tsvector Hybrid Search + RRF + Bảng SQL có cấu trúc)` → `Gemini API (chính) / Qwen (so sánh ở GĐ 4)`
- **Tài liệu liên quan:**
  - Kiến trúc hệ thống chi tiết: [`docs/kien-truc-he-thong.md`](./kien-truc-he-thong.md)
  - Bảng task thực thi theo Sprint: [`docs/danh-sach-task.md`](./danh-sach-task.md)

---

## 1. Lý do chuyển đổi sang PA 1 & Các điểm nâng cấp học thuật

So với bản kế hoạch nháp ban đầu dùng RAGFlow, bản kế hoạch **Phương án 1 (PA 1)** giải quyết triệt để 7 lỗ hổng kỹ thuật và học thuật trọng yếu:

1. **Thay thế RAGFlow bằng PostgreSQL 16 (`pgvector` + FTS + RRF) + Pipeline Agentic RAG tự xây dựng bằng `.NET 10`:**
   - Giảm tải tài nguyên đáng kể (chỉ cần 1 database PostgreSQL duy nhất thay vì cụm Elasticsearch/Infinity + MinIO + Redis + MySQL của RAGFlow).
   - **Lợi thế học thuật (White-box Control):** Chủ động hoàn toàn chiến lược chia chunk theo mục thủ tục, trọng số tìm kiếm lai (Hybrid Search + Reciprocal Rank Fusion), thuật toán định tuyến, kế hoạch truy xuất 3 vòng và bộ kiểm chứng trích dẫn — trả lời thuyết phục hội đồng về đóng góp kỹ thuật tự nghiên cứu.
2. **Làm rõ 3 đóng góp khoa học cốt lõi của luận văn:**
   - **Truy xuất lai SQL + Vector + Keyword (Hybrid Retrieval):** Kết hợp truy vấn chính xác trên bảng có cấu trúc (`thu_tuc`) cho phí/thời hạn với tìm kiếm ngữ nghĩa + từ khóa có dấu/không dấu tiếng Việt trên `tai_lieu_chunk`.
   - **Kiểm chứng trích dẫn mức mệnh đề (Claim-level Citation Verification) & Từ chối có kiểm soát (Selective Abstention):** Đảm bảo mọi mệnh đề sự kiện trong câu trả lời đều bám sát bằng chứng nguồn, đồng thời cân bằng giữa chống ảo giác (`Hallucination Rate`) và không từ chối oan (`False Refusal Rate`).
   - **Bộ chuẩn đánh giá (Benchmark) Hỏi đáp Thủ tục Hành chính Hộ tịch tiếng Việt:** Gồm 50 thủ tục hộ tịch chuẩn hóa, kho văn bản pháp luật liên quan (`data/phap-luat/`) và 100 câu hỏi phân tầng có nhãn trích dẫn.
3. **Sửa thiết kế Router từ phân loại lĩnh vực sang phân loại ý định (Intent-based Router):**
   - Trong phạm vi thí điểm 50 thủ tục hộ tịch, router phân loại lĩnh vực (`hộ tịch / đất đai / khác`) thiếu ý nghĩa thực nghiệm.
   - Chuyển sang **Intent Router** với 4 nhãn: `tra_ho_so`, `tra_phi_thoi_han`, `tra_can_cu_phap_ly`, `ngoai_pham_vi` kèm ngưỡng `confidence >= 0.7`.
4. **Bổ sung kho văn bản pháp luật (`data/phap-luat/`) cho Vòng 3 (Round 3 Retrieval):**
   - Nạp Luật Hộ tịch 2014, Nghị định 123/2015/NĐ-CP, Thông tư 04/2020/TT-BTP, Thông tư 85/2019/TT-BTC vào `tai_lieu_chunk` với `nguon_loai = 'phap_luat'` để Vòng 3 có dữ liệu thật đối chiếu căn cứ pháp lý.
5. **Nâng chất lượng 20 câu hỏi không có đáp án (In-domain Unanswerable):**
   - Loại bỏ câu hỏi vô lý dễ nhận biết (kiểu *"khai sinh trên mặt trăng"*). Thay bằng 20 câu hỏi **thực tế trong miền dịch vụ công/hộ tịch nhưng không nằm trong kho dữ liệu** (ví dụ: mức xử phạt hành chính trễ hạn theo Nghị định khác, lệ phí riêng do HĐND cấp tỉnh tự quy định, thủ tục ngoài 50 thủ tục hộ tịch).
6. **Hệ chỉ số đánh giá toàn diện & Chống thiên vị tự chấm (Self-bias):**
   - Không tuyên bố *"0% ảo giác"* một cách đơn lẻ; báo cáo đồng thời: `Accuracy`, `Hallucination Rate`, `False Refusal Rate (FRR)`, `Citation Precision / Recall`, `Faithfulness / Groundedness`, `Exact Match (Phí / Thời hạn)`, `Latency (ms)` và `Token Usage`.
   - Áp dụng **LLM-as-a-Judge khác họ Gemini** (ví dụ GPT-4o / Claude / DeepSeek-R1 hoặc chấm chéo) để tránh *self-preference bias*, kết hợp **kiểm định thủ công bởi con người (Human Verification) trên ≥ 30 câu hỏi** phân tầng và đo độ đồng thuận (Cohen's Kappa).
7. **Kế hoạch thực tế cho Qwen (GĐ 4) và làm rõ giới hạn Scale Test (Bước 4.3):**
   - Máy phát triển không có NVIDIA GPU rời (chỉ có Intel UHD), do đó mô hình đối chứng **Qwen** ở GĐ 4 sẽ chạy qua **thuê GPU cloud (RunPod / Vast.ai + vLLM)** hoặc **API tương thích OpenAI (DashScope / Together / OpenRouter)**, ghi rõ cấu hình phần cứng khi so sánh latency.
   - Ghi nhận rõ giới hạn của dữ liệu tổng hợp (synthetic) trong bài test mở rộng 500 → 2.000 tài liệu: bài test đánh giá khả năng mở rộng về *hiệu năng truy xuất chỉ mục (HNSW/GIN latency)*, không thay thế độ đa dạng ngữ nghĩa của 5.816 thủ tục thật.

---

## 2. Lộ trình tổng thể & Tiến độ hiện tại (PA 1)

Nhờ bỏ RAGFlow và triển khai khung code PA 1 gọn nhẹ ngay từ đầu, thời gian cho GĐ 1–2 được rút gọn để ưu tiên chiều sâu cho GĐ 3 (Agent lõi & Verifier), GĐ 4 (Thực nghiệm & Kiểm định) và GĐ 5 (Viết luận văn).

> **Theo dõi chi tiết 32 task (`T0.1`–`T6.3`), mốc ngày dự kiến và tiến độ từng đầu việc tại:** [`docs/danh-sach-task.md`](./danh-sach-task.md)

| Giai đoạn | Nội dung chính | Thời gian dự kiến | Số task | Tiến độ | Trạng thái |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **GĐ 0** | Chốt đề tài, kiểm tra môi trường, khởi tạo repo & khung kiến trúc PA 1 | 09/12/2026 – 25/12/2026 | 5 | `█████░░░░░ 50%` | Đang hoàn tất |
| **GĐ 1** | Thu thập 50 thủ tục hộ tịch + Kho pháp luật + 100 câu Benchmark + Import DB | 01/01/2027 – 15/02/2027 | 6 | `██░░░░░░░░ 17%` | Đã có starter |
| **GĐ 2** | Hoàn thiện MVP PA 1 (Ingestion, Hybrid Search pgvector + FTS + RRF, API, UI) | 16/02/2027 – 31/03/2027 | 3 | `░░░░░░░░░░ 0%` | Chưa bắt đầu |
| **GĐ 3** | Hoàn thiện Agent lõi (Intent Router, Planner 3 vòng, SQL Tools, Claim Verifier) | 01/04/2027 – 15/06/2027 | 5 | `░░░░░░░░░░ 0%` | Chưa bắt đầu |
| **GĐ 4** | Thực nghiệm 5 cấu hình, Ablation, Qwen, Human Eval, Scale Test, Case Study | 16/06/2027 – 31/08/2027 | 6 | `░░░░░░░░░░ 0%` | Chưa bắt đầu |
| **GĐ 5** | Viết Luận văn (Chương 1–5) & Đối chiếu 100% số liệu thực nghiệm | 01/09/2027 – 31/10/2027 | 4 | `░░░░░░░░░░ 0%` | Chưa bắt đầu |
| **GĐ 6** | Chuẩn bị Demo, Slide, Video dự phòng & Tập Phản biện hội đồng | 01/11/2027 – 15/12/2027 | 3 | `░░░░░░░░░░ 0%` | Chưa bắt đầu |
| **Tổng** | **Toàn bộ lộ trình luận văn PA 1** | **12/2026 – 12/2027** | **32** | **`█░░░░░░░░░ 11%`** | **Đang triển khai** |

---

## GĐ 0 — Chốt đề tài & Thiết lập nền tảng (09–25/12/2026)

### Bước 0.1 — Chốt lĩnh vực thí điểm = Hộ tịch
- [x] Xác nhận lĩnh vực thí điểm: **50 thủ tục Hộ tịch** (cấp xã/huyện phổ biến nhất).
- [x] Lý do khoa học & thực tiễn: tần suất người dân hỏi cao nhất, quy trình rõ ràng (khai sinh, kết hôn, khai tử, thay đổi họ tên, trích lục...), có phí/thời hạn định lượng rõ để đo `Exact Match`, có hệ thống văn bản pháp luật đồng bộ (Luật Hộ tịch 2014).
- **Đầu ra:** Ghi nhận phạm vi thí điểm vào đề cương chi tiết.

### Bước 0.2 — Kiểm tra cấu hình máy phát triển *(ĐÃ HOÀN THÀNH)*
- [x] Xác minh thông số phần cứng thực tế của máy phát triển:
  - **RAM:** `32 GB`
  - **CPU:** `Intel Core i7-11850H` (8 nhân / 16 luồng)
  - **GPU:** `Intel UHD Graphics` (**không có NVIDIA GPU rời**)
  - **Ổ đĩa trống:** `220 GB`
- [x] Kết luận triển khai phần cứng:
  - Chạy mượt toàn bộ stack PA 1 bằng Docker tại local (`PostgreSQL 16 + pgvector`, `.NET 10 Web API`, `Next.js FE`), tiêu thụ < 2 GB RAM.
  - Mô hình LLM chính dùng **Gemini API** (`gemini-2.5-flash` + `text-embedding-004`).
  - Mô hình đối chứng **Qwen** ở GĐ 4 sẽ chạy trên **GPU thuê (RunPod/Vast.ai)** hoặc **API provider**, không chạy nặng trên CPU local.

### Bước 0.3 — Chốt tên đề tài chính thức với giảng viên hướng dẫn
- [ ] Gửi đề cương tóm tắt PA 1 (kèm tên đề tài đề xuất) xin ý kiến giảng viên hướng dẫn:
  - *Đề xuất chính:* **Nghiên cứu phương pháp Agentic RAG giảm ảo giác trong hỏi đáp thủ tục hành chính tiếng Việt — Thí điểm 50 thủ tục hộ tịch**
- [ ] Ghi nhận góp ý của thầy về bộ chỉ số đánh giá và phạm vi dữ liệu.
- **Đầu ra:** Tên đề tài chính thức được thầy phê duyệt.

### Bước 0.4 — Khởi tạo Repo GitHub & Khung dự án PA 1
- [x] Kho GitHub: `https://github.com/Lamdt198/vn-public-admin-agentic-rag` (nhánh chính `main`).
- [ ] Thiết lập `.gitignore`, `.env.example`, `docker-compose.yml`, `db/init.sql`, khung `backend/` (.NET 10), khung `frontend/` (Next.js + assistant-ui), khung `eval/` và thư mục `docs/`, `data/`.
- [ ] Commit & push khung khởi tạo đầu tiên sau khi kiểm thử build sạch.
- **Đầu ra:** Repo chạy được `docker compose up -d` ở chế độ mock ngay từ ngày đầu.

### Bước 0.5 — Cài đặt & Xác minh công cụ phát triển *(ĐÃ HOÀN THÀNH)*
- [x] **.NET SDK:** `10.0.300` (`dotnet --version`) — dùng target `net10.0`.
- [x] **Node.js:** `v26.4.0` (`node -v`) — sẵn sàng cho Next.js App Router.
- [x] **Docker Engine / Desktop:** `29.6.2` (`docker --version`) — sẵn sàng chạy `pgvector/pgvector:pg16`.
- [x] **Git:** `2.55.0` (`git --version`).
- [ ] Tạo API key trên Google AI Studio (`GEMINI_API_KEY`) và lưu trong file `.env` cục bộ (tuyệt đối không commit lên Git).

**Checkpoint 0:** Thầy duyệt tên đề tài + repo GitHub có đủ khung code PA 1 build pass + môi trường sẵn sàng.

---

## GĐ 1 — Xây dựng Dữ liệu & Bộ Benchmark (01/01/2027 – 15/02/2027)

### Bước 1.1 — Thu thập và chuẩn hóa 50 thủ tục hộ tịch
- [ ] Tra cứu Cổng Dịch vụ công Quốc gia (`dichvucong.gov.vn`) → lọc 50 thủ tục thuộc lĩnh vực Hộ tịch (ưu tiên thủ tục cấp xã, cấp huyện và có yếu tố nước ngoài phổ biến).
- [ ] Chuẩn hóa mỗi thủ tục thành 1 file Markdown trong `data/thu-tuc/` theo quy ước `01-khai-sinh.md`, `02-ket-hon.md`, …, `50-xxx.md` (xem mẫu chuẩn đã tạo sẵn ở `01-khai-sinh.md` và `02-ket-hon.md`).
- [ ] Mỗi file bắt buộc đủ **8 trường thông tin chuẩn hóa** (chia heading rõ ràng để chunking giữ trọn ngữ cảnh):
  1. Tên thủ tục & Mã thủ tục
  2. Cơ quan thực hiện
  3. Trình tự thực hiện
  4. Thành phần hồ sơ
  5. Lệ phí (VNĐ + ghi chú miễn/giảm)
  6. Thời hạn giải quyết (ngày làm việc)
  7. Văn bản căn cứ
  8. URL gốc & Ngày tải
- [ ] Cập nhật đầy đủ 50 dòng trong `data/thu-tuc/danh-muc.csv` khớp đúng schema bảng `thu_tuc`.
- [ ] Kiểm tra chéo (spot-check) 10/50 thủ tục đối chiếu trực tiếp với `dichvucong.gov.vn` để đảm bảo phí và thời hạn đúng văn bản hiện hành.
- **Đầu ra:** 50 file `.md` sạch + `data/thu-tuc/danh-muc.csv` đủ 50 dòng.

### Bước 1.2 — Thu thập kho văn bản pháp luật gốc (`data/phap-luat/`)
- [ ] Thu thập các văn bản pháp quy nền tảng phục vụ truy xuất Vòng 3 (`nguon_loai = 'phap_luat'`):
  - Luật Hộ tịch số `60/2014/QH13`
  - Nghị định `123/2015/NĐ-CP` (quy định chi tiết một số điều và biện pháp thi hành Luật Hộ tịch)
  - Thông tư `04/2020/TT-BTP` (hướng dẫn chi tiết thi hành một số điều của Luật Hộ tịch và NĐ 123/2015)
  - Thông tư `85/2019/TT-BTC` (phần quy định về miễn lệ phí hộ tịch) và các văn bản sửa đổi bổ sung (nếu có hiệu lực tại thời điểm thu thập)
- [ ] Format theo từng `Điều / Khoản` Markdown theo hướng dẫn tại [`data/phap-luat/README.md`](../data/phap-luat/README.md) để chunker gắn chính xác metadata `muc = "Điều X"`.
- **Đầu ra:** Tối thiểu 4 văn bản pháp luật cốt lõi đã chuẩn hóa trong `data/phap-luat/`.

### Bước 1.3 — Biên soạn bộ Benchmark 100 câu hỏi chuẩn hóa (`data/100-cau-hoi-mau.md`)
- [ ] **40 câu dễ (`[de]`):** Hỏi trực tiếp 1 thủ tục (hồ sơ, cơ quan thực hiện, trình tự, lệ phí cơ bản). Gắn đáp án chuẩn + file + mục trích dẫn chính xác.
- [ ] **40 câu khó nhiều bước (`[kho]`):** Đòi hỏi kết hợp nhiều nguồn — ví dụ:
  - Tính ngày trả kết quả dựa trên thời hạn giải quyết (có xét thứ 7/CN hoặc mốc sau 15h).
  - Hỏi đồng thời thành phần hồ sơ + phí/thời hạn (kết hợp Vector + SQL `thu_tuc`).
  - Hỏi căn cứ pháp lý (Điều/Khoản trong Luật Hộ tịch hoặc NĐ 123/2015 cho tình huống cụ thể, kích hoạt Vòng 3).
  - So sánh 2 thủ tục liên quan (ví dụ: khai sinh đúng hạn vs khai sinh lại; kết hôn trong nước vs có yếu tố nước ngoài).
- [ ] **20 câu không có đáp án thực tế trong lĩnh vực (`[khong_dap_an]` — In-domain Unanswerable):**
  - *Bắt buộc là câu hỏi tự nhiên, hợp lý của công dân nhưng dữ liệu không có thông tin để trả lời:*
    - Câu hỏi về mức xử phạt vi phạm hành chính (thuộc NĐ 82/2020/NĐ-CP — không nạp vào hệ thống).
    - Câu hỏi về mức lệ phí cụ thể của một tỉnh/thành phố do HĐND cấp tỉnh quy định riêng (không có trong quy định khung).
    - Câu hỏi về thủ tục lĩnh vực lân cận (làm hộ chiếu, sang tên sổ đỏ, bảo hiểm xã hội, cấp CCCD) nhằm kiểm tra khả năng từ chối của Intent Router (`ngoai_pham_vi`) và Claim Verifier.
    - Câu hỏi tình huống ngoại lệ đặc biệt không được nêu trong 50 thủ tục.
  - Đáp án chuẩn: `Từ chối trả lời — Không tìm thấy thông tin trong tài liệu hiện có.`
- [ ] Rà soát chất lượng 100% câu hỏi, đảm bảo không có câu mơ hồ hoặc sai luật.
- **Đầu ra:** `data/100-cau-hoi-mau.md` đủ 100 câu + import vào bảng `cau_hoi_test`.

### Bước 1.4 — Nạp dữ liệu vào PostgreSQL 16 (`thu_tuc` & `cau_hoi_test`)
- [ ] Chạy container `postgres` (`pgvector/pgvector:pg16`) với `db/init.sql`.
- [ ] Viết/chạy script nạp `data/thu-tuc/danh-muc.csv` (50 dòng) vào bảng `thu_tuc` và 100 câu hỏi vào bảng `cau_hoi_test`.
- [ ] Kiểm tra truy vấn SQL: `SELECT ma_thu_tuc, ten, phi_vnd, thoi_han_ngay FROM thu_tuc;` đủ 50 dòng chính xác.

**Checkpoint 1:** 50 thủ tục + kho pháp luật + 100 câu benchmark chuẩn học thuật + bảng `thu_tuc` & `cau_hoi_test` đầy đủ trong PostgreSQL.

---

## GĐ 2 — Hoàn thiện MVP PA 1 & Pipeline Ingestion (16/02/2027 – 31/03/2027)

### Bước 2.1 — Pipeline Chunking & Embedding vào `tai_lieu_chunk`
- [ ] Xây dựng công cụ/endpoint nạp dữ liệu (`IngestionService` trong `.NET` hoặc script Python nạp thẳng vào PostgreSQL):
  - Chia chunk theo **cấu trúc Heading Markdown** (`## Thành phần hồ sơ`, `## Trình tự thực hiện`, `## Điều 16...`), giữ kích thước mục tiêu `400–700 token`, `overlap 80–100 token`, luôn gắn prefix `[Tên thủ tục / Tên văn bản - Tên mục]` để tránh mất ngữ cảnh.
  - Phân biệt rõ `nguon_loai = 'thu_tuc'` (từ `data/thu-tuc/`) và `nguon_loai = 'phap_luat'` (từ `data/phap-luat/`).
  - Gọi Gemini `text-embedding-004` (768 chiều) tạo vector lưu vào cột `embedding vector(768)`.
  - Cột `tsv` (`tsvector`) tự động sinh bởi PostgreSQL `GENERATED ALWAYS AS ... STORED`.
- [ ] Xác minh chỉ mục HNSW (`vector_cosine_ops`) và GIN (`tsv`, `pg_trgm`) hoạt động hiệu quả (`EXPLAIN ANALYZE`).
- **Đầu ra:** Toàn bộ 50 thủ tục + văn bản pháp luật được chunk và embedding đầy đủ trong `tai_lieu_chunk`.

### Bước 2.2 — Tối ưu Hybrid Search (Vector + FTS tiếng Việt + RRF)
- [ ] Hoàn thiện `PostgresHybridSearchService` trong `.NET 10`:
  - Nhánh Vector Search: khoảng cách cosine (`1 - (embedding <=> @query_vec)`) với chỉ mục HNSW.
  - Nhánh Keyword Search: kết hợp `ts_rank` trên `tsv` + `unaccent()` + `pg_trgm` (`similarity`) xử lý truy vấn tiếng Việt có dấu / không dấu và mã văn bản (ví dụ: `123/2015`, `04/2020`).
  - Hợp nhất điểm bằng **Reciprocal Rank Fusion (RRF)**: $\text{score}(d) = \frac{1}{60 + r_{\text{vec}}(d)} + \frac{1}{60 + r_{\text{fts}}(d)}$.
- [ ] Đo thử `Recall@5` trên 20 câu hỏi mẫu (10 dễ + 10 khó): đạt `>= 85%` trước khi sang GĐ 3.

### Bước 2.3 — Kết nối End-to-End Backend `.NET 10` ↔ Frontend `Next.js` ↔ `PostgreSQL`
- [ ] Chạy ở chế độ thật (`USE_MOCK_LLM=false` với `GEMINI_API_KEY`).
- [ ] Kiểm tra 3 API cốt lõi: `GET /api/health`, `GET /api/thu-tuc?linh_vuc=ho-tich`, `POST /api/chat`.
- [ ] Kiểm tra UI Next.js (`assistant-ui`): chọn cấu hình `RAG thường (Baseline)` và `Agentic RAG (Đầy đủ)`, hỏi thử 5 câu và xác nhận hiển thị đáp án, trích dẫn nguồn và hộp thu gọn **"Xem các bước đã kiểm tra"**.
- [ ] Kiểm tra chạy 1 lệnh `docker compose up -d --build` khởi động đồng bộ 3 container (`postgres`, `backend`, `frontend`).

**Checkpoint 2:** Hệ thống MVP PA 1 chạy thật với Gemini API + 50 thủ tục trong PostgreSQL, trả lời có trích dẫn chính xác, chạy gọn bằng 1 lệnh Docker.

---

## GĐ 3 — Hoàn thiện Agentic RAG Lõi & Kiểm chứng Chống Ảo giác (01/04/2027 – 15/06/2027)

### Bước 3.1 — Tinh chỉnh Intent Router (`IntentQueryRouter`)
- [ ] Hoàn thiện phân loại ý định 4 lớp dùng Structured Output (JSON) từ LLM kết hợp rule phụ trợ:
  - `tra_ho_so`: hỏi giấy tờ, trình tự, nơi nộp, điều kiện thực hiện thủ tục.
  - `tra_phi_thoi_han`: hỏi lệ phí, miễn giảm phí, thời gian xử lý, tính ngày nhận kết quả.
  - `tra_can_cu_phap_ly`: hỏi điều luật, nghị định, thông tư, căn cứ quy định.
  - `ngoai_pham_vi`: hỏi ngoài lĩnh vực hộ tịch (đất đai, hộ chiếu, xử phạt giao thông, kiến thức chung...).
- [ ] Chính sách ngưỡng tin cậy (`RouterConfidenceThreshold = 0.7`):
  - Nếu `intent == ngoai_pham_vi` và `confidence >= 0.7` → từ chối ngay (`refused = true`), tiết kiệm token & tránh bịa.
  - Nếu `confidence < 0.7` → không vội từ chối; chuyển sang tìm kiếm mở rộng (Vòng 1 + kiểm tra bằng chứng) để giảm `False Refusal Rate`.
- **Đầu ra:** Độ chính xác phân loại ý định đạt `>= 92%` trên 100 câu benchmark.

### Bước 3.2 — Planner 3 vòng thích ứng (Adaptive 3-Round Retrieval)
- [ ] Hoàn thiện luồng trong `AgenticRagOrchestrator`:
  - **Vòng 1:** Hybrid Search (top-5) trên `nguon_loai = 'thu_tuc'`. Đánh giá đủ bằng chứng (điểm liên quan + đánh giá sufficiency). Nếu đủ và không cần căn cứ luật chi tiết → chuyển sang sinh câu trả lời.
  - **Vòng 2 (Query Rewriting):** Nếu bằng chứng Vòng 1 yếu hoặc thiếu khía cạnh → LLM viết lại câu hỏi (tách từ khóa hành chính chuẩn, mở rộng từ đồng nghĩa như *"giấy chứng sinh"* / *"tờ khai hộ tịch"*) → Hybrid Search lại trên `thu_tuc` và hợp nhất ngữ cảnh (loại trùng chunk).
  - **Vòng 3 (Legal Expansion):** Nếu vẫn thiếu bằng chứng hoặc `intent == tra_can_cu_phap_ly` → mở rộng Hybrid Search sang `nguon_loai = 'phap_luat'` (Luật Hộ tịch, NĐ 123/2015, TT 04/2020) → tổng hợp bằng chứng đa nguồn.
  - **Ngưỡng từ chối:** Sau hết 3 vòng vẫn không có chunk vượt ngưỡng liên quan → trả về `refused = true` (`"Không tìm thấy thông tin trong tài liệu hiện có."`).
- [ ] Đảm bảo cờ cấu hình ablation hoạt động chính xác:
  - `baseline-rag`: chỉ Vòng 1, không Router, không SQL Tool, không Verifier.
  - `agentic-no-rewrite`: bỏ Vòng 2 (Ablation B1).
  - `agentic-no-verify`: bỏ Claim Verifier (Ablation B2).
  - `agentic-gemini`: đầy đủ tất cả thành phần.

### Bước 3.3 — Công cụ tra cứu SQL chính xác (`TraPhiThoiHan`, `TraVanBanCanCu`)
- [ ] Tích hợp gọi tool SQL dựa trên kết quả Router & nhận diện mã/tên thủ tục (hỗ trợ tìm mờ `unaccent` + `pg_trgm` trên bảng `thu_tuc`):
  - `TraPhiThoiHan(keywordOrMa)`: trả về `phi_vnd`, `thoi_han_ngay`, `co_quan` trực tiếp từ PostgreSQL.
  - `TraVanBanCanCu(keywordOrMa)`: trả về `van_ban_can_cu`, `url_goc` làm đầu vào định hướng cho Vòng 3 truy xuất `phap_luat`.
- [ ] Đưa dữ liệu SQL vào prompt dưới dạng khối `[DỮ LIỆU CHÍNH THỨC TỪ CƠ SỞ DỮ LIỆU]` có độ ưu tiên cao nhất.
- [ ] Mục tiêu kiểm thử: **Exact Match (Phí / Thời hạn) = 100%** trên tất cả các câu hỏi có đề cập phí hoặc thời hạn.

### Bước 3.4 — Bộ kiểm chứng trích dẫn mức mệnh đề (`ClaimCitationVerifier`)
- [ ] Nâng cấp `ClaimCitationVerifier` từ kiểm tra trùng từ cơ bản lên kiểm chứng mức mệnh đề (Claim-level Verification):
  1. Tách câu trả lời dự thảo thành các mệnh đề sự kiện (atomic claims: giấy tờ cần nộp, số tiền phí, số ngày giải quyết, cơ quan, điều luật).
  2. Kiểm tra từng mệnh đề có được hỗ trợ trực tiếp bởi ít nhất 1 chunk đã truy xuất hoặc kết quả SQL tool hay không (Entailment / Groundedness check).
  3. Mệnh đề không có bằng chứng → loại bỏ hoặc viết lại bám sát nguồn (1 lần sửa). Nếu toàn bộ mệnh đề cốt lõi không thể xác minh → chuyển sang từ chối (`refused = true`).
  4. Chuẩn hóa danh sách `citations[]` gắn đúng `sourceFile`, `section`, `snippet`, `score`.
- [ ] Kiểm thử cân bằng trên 20 câu không có đáp án và 80 câu có đáp án:
  - Mục tiêu `Hallucination Rate <= 5%` (phấn đấu ~0–2% trên câu không đáp án).
  - Đồng thời giữ `False Refusal Rate <= 5%` trên 80 câu có đáp án (tránh tối ưu giả bằng cách từ chối quá đà).

### Bước 3.5 — Hoàn thiện Giao diện người dùng (`Next.js + assistant-ui`)
- [ ] Tinh chỉnh trang chủ (8 thẻ thủ tục hộ tịch phổ biến), trải nghiệm chat streaming/loading mượt mà, hiển thị rõ cấu trúc đáp án (Hồ sơ, Lệ phí, Thời hạn, Căn cứ, Trích dẫn).
- [ ] Hiển thị banner từ chối rõ ràng khi `refused = true` kèm gợi ý đặt lại câu hỏi trong phạm vi 50 thủ tục hộ tịch.
- [ ] Nút **"Xem các bước đã kiểm tra"** ẩn mặc định, mở ra xem từng bước (`Router`, `SQL Tool`, `Vòng 1/2/3`, `Claim Verifier`), thời gian từng bước (`durationMs`) và tổng `totalTokens`.

**Checkpoint 3:** Demo mượt 3 kịch bản chuẩn (dễ / khó nhiều bước có tra SQL + luật / không có đáp án trong miền) với log minh bạch từng bước trong bảng `log_agent`.

---

## GĐ 4 — Thực nghiệm, Đánh giá & Phân tích (16/06/2027 – 31/08/2027)

### Bước 4.1 — Thiết lập hệ thống đo lường & Chống thiên vị tự chấm
- [ ] Hoàn thiện `eval/chay_danh_gia.py` và bổ sung bộ chấm điểm tự động + bán tự động:
  - **Nhóm chỉ số định lượng chính:**
    1. `Accuracy / Answer Correctness` (trên 80 câu có đáp án + xử lý đúng 20 câu không đáp án)
    2. `Hallucination Rate` (% câu có chứa thông tin bịa/sai sự thật so với nguồn)
    3. `False Refusal Rate (FRR)` (% câu *có đáp án* nhưng hệ thống từ chối nhầm)
    4. `Exact Match (Phí / Thời hạn)` (% khớp chính xác số tiền lệ phí và số ngày giải quyết)
    5. `Citation Precision` & `Citation Recall` (độ chính xác và độ phủ của trích dẫn so với nhãn chuẩn)
    6. `Faithfulness / Groundedness` (tỉ lệ mệnh đề được chứng minh bởi chunk truy xuất)
    7. `Latency trung bình (ms)` & `Token trung bình / câu`
  - **Phương pháp chấm điểm (Chống Self-bias):**
    - Sử dụng **LLM-as-a-Judge khác họ Gemini** (khuyến nghị `GPT-4o` hoặc `Claude Sonnet` hoặc `DeepSeek-R1`) với rubric chấm điểm rõ ràng theo thang điểm và bằng chứng JSON.
    - **Kiểm định con người (Human Verification):** Tác giả tự chấm mù (blind review) ít nhất **30 câu hỏi phân tầng** (10 dễ + 10 khó + 10 không đáp án) cho 2 cấu hình chính (`baseline-rag` vs `agentic-gemini`), tính hệ số đồng thuận **Cohen's Kappa** với LLM-as-a-Judge để chứng minh độ tin cậy của bộ chấm tự động.

### Bước 4.2 — Chạy thực nghiệm chính: 100 câu × 3 cấu hình + Ablation (5 cấu hình tổng)
- [ ] Chạy toàn bộ 100 câu hỏi (tổng 500 lượt chạy) và lưu nguyên bản vào `eval/ket-qua.csv` (tuyệt đối không sửa tay số liệu):
  - **Cấu hình A (`baseline-rag`):** RAG 1 vòng + Gemini (không Router, không SQL Tool, không Rewrite, không Verifier).
  - **Cấu hình B (`agentic-gemini`):** Agentic RAG đầy đủ + Gemini (`gemini-2.5-flash`).
  - **Cấu hình B1 (`agentic-no-rewrite`):** Ablation bỏ Vòng 2 viết lại câu hỏi → đo mức suy giảm `Accuracy` và `Citation Recall` trên 40 câu khó.
  - **Cấu hình B2 (`agentic-no-verify`):** Ablation bỏ `ClaimCitationVerifier` → đo mức tăng `Hallucination Rate` và biến động `FRR`.
  - **Cấu hình C (`agentic-qwen`):** Agentic RAG đầy đủ thay LLM sang **Qwen** (`Qwen2.5-14B-Instruct` hoặc `Qwen2.5-7B-Instruct`) để đối chứng khả năng tổng quát hóa kiến trúc trên mô hình mã nguồn mở.
- [ ] **Kế hoạch chạy Qwen cho máy không có GPU rời:**
  - *Lựa chọn 1 (Ưu tiên):* Thuê GPU cloud (RunPod / Vast.ai — 1× RTX 4090, chi phí ~0.4 USD/giờ, thuê 2–3 giờ để chạy trọn 100 câu) phục vụ Qwen qua `vLLM` (OpenAI-compatible endpoint).
  - *Lựa chọn 2 (Dự phòng):* Gọi Qwen API qua DashScope / OpenRouter / Together AI.
  - Ghi chép rõ cấu hình phần cứng / endpoint của Qwen trong bảng thực nghiệm Chương 4.

### Bước 4.3 — Thực nghiệm mở rộng quy mô (Scale Test: 50 → 500 → 2.000 tài liệu)
- [ ] Sinh dữ liệu mở rộng (synthetic/augmented procedures từ các lĩnh vực công khác) để tăng quy mô bảng `tai_lieu_chunk` từ ~50 tài liệu gốc lên **500 tài liệu** và **2.000 tài liệu** (giữ nguyên 50 thủ tục hộ tịch thật và bộ 100 câu test để đo tác động của độ lớn chỉ mục và nhiễu tìm kiếm).
- [ ] Đo thời gian truy xuất PostgreSQL (`HNSW + GIN + RRF latency`), độ chính xác `Recall@5`, và tổng latency API ở 3 mốc (50 / 500 / 2.000), vẽ biểu đồ xu hướng và ngoại suy kỹ thuật hướng tới quy mô ~5.816 thủ tục trên Cổng DVCQG.
- [ ] **Ghi rõ giới hạn học thuật:** Trong Chương 4 & Chương 5, nêu trung thực rằng thực nghiệm 500–2.000 tài liệu dùng dữ liệu tổng hợp nhằm đánh giá *khả năng chịu tải và độ ổn định của chỉ mục truy xuất (retrieval scaling & index noise)*, không thay thế hoàn toàn độ phức tạp và chồng chéo ngữ nghĩa của 5.816 thủ tục thật.

### Bước 4.4 — Phân tích định tính (10 Case Studies)
- [ ] Chọn **5 case thành công tiêu biểu:** Agentic RAG vượt trội Baseline (ví dụ: câu hỏi tính ngày trả kết quả, câu hỏi cần tra Vòng 3 văn bản pháp luật, câu hỏi in-domain unanswerable được từ chối chính xác). Chụp ảnh giao diện + trích xuất log `steps[]`.
- [ ] Chọn **5 case thất bại (Error Analysis):** Phân loại rõ nguyên nhân gốc (lỗi Router phân loại nhầm, lỗi Retrieval thiếu chunk, lỗi Verifier quá chặt gây False Refusal, hay lỗi LLM hiểu sai điều kiện ngoại lệ). Đề xuất hướng khắc phục cho Chương 5.

**Checkpoint 4:** Có đầy đủ `eval/ket-qua.csv`, bảng so sánh 5 cấu hình + Ablation, kết quả Human Verification (Cohen's Kappa), biểu đồ Scale Test và 10 Case Study.

---

## GĐ 5 — Viết Luận văn & Rà soát Khoa học (01/09/2027 – 31/10/2027)

### Bước 5.1 — Dàn ý chi tiết & Ánh xạ số liệu
- [ ] Soạn `docs/dan-y-luan-van.md` gồm 5 chương, gắn rõ mỗi bảng/biểu đồ lấy từ nguồn nào (`eval/ket-qua.csv`, `log_agent`, biểu đồ scale).

### Bước 5.2 — Viết Chương 1, 2, 3
- [ ] **Chương 1 (Tổng quan):** Bối cảnh chuyển đổi số dịch vụ công (gắn Quyết định 826/QĐ-TTg & Đề án 06), vấn đề ảo giác LLM trong hành chính công, mục tiêu, phạm vi 50 thủ tục hộ tịch, 3 đóng góp khoa học chính.
- [ ] **Chương 2 (Cơ sở lý thuyết & Công trình liên quan):** LLM, RAG, Hybrid Search (BM25/FTS + Dense Vector + RRF), Agentic RAG (Self-RAG, Corrective RAG, Adaptive RAG), kỹ thuật giảm ảo giác & kiểm chứng trích dẫn (2023–2026), khoảng trống nghiên cứu với tiếng Việt.
- [ ] **Chương 3 (Phương pháp đề xuất & Kiến trúc hệ thống PA 1):** Trình bày chi tiết kiến trúc PostgreSQL `pgvector` + `.NET 10` + `Next.js`, thiết kế CSDL 4 bảng, Intent Router, Planner 3 vòng, SQL Tools và Claim-level Citation Verifier.

### Bước 5.3 — Viết Chương 4 (Thực nghiệm & Đánh giá)
- [ ] Trình bày bộ dữ liệu benchmark 50 thủ tục + pháp luật + 100 câu hỏi.
- [ ] Đưa bảng kết quả 5 cấu hình (Baseline vs Agentic Gemini vs Qwen vs Ablation B1/B2), phân tích trade-off `Hallucination Rate` vs `False Refusal Rate` vs `Latency/Token`.
- [ ] Trình bày kết quả Human Verification (≥30 câu, Cohen's Kappa), Scale Test (nêu rõ giới hạn synthetic) và 10 Case Studies.
- [ ] Đối chiếu chéo 100% số liệu trong bản thảo khớp tuyệt đối với `eval/ket-qua.csv`.

### Bước 5.4 — Viết Chương 5, Tài liệu tham khảo & Hoàn thiện trình bày
- [ ] **Chương 5 (Kết luận & Hướng phát triển):** Tổng kết kết quả đạt được, nêu rõ các hạn chế (quy mô 50 thủ tục, chưa đồng bộ tự động văn bản sửa đổi, giới hạn dữ liệu tổng hợp) và hướng mở rộng (kết nối API VNeID, mở rộng đa lĩnh vực, tự động cập nhật văn bản pháp luật).
- [ ] Tài liệu tham khảo chuẩn IEEE/APA: 25–35 tài liệu khoa học (ưu tiên công bố 2024–2026) + danh mục văn bản quy phạm pháp luật Việt Nam.
- [ ] Rà soát định dạng, hình vẽ, bảng biểu (đạt quy mô 80–100 trang theo quy chuẩn trường).

**Checkpoint 5:** Hoàn chỉnh bản thảo luận văn, kiểm tra khớp 100% số liệu, gửi giảng viên hướng dẫn duyệt.

---

## GĐ 6 — Bảo vệ Luận văn (01/11/2027 – 15/12/2027)

### Bước 6.1 — Chuẩn bị môi trường Demo ổn định
- [ ] Kiểm thử triển khai sạch từ GitHub bằng `docker compose up -d` trong < 15 phút trên máy mang đi bảo vệ (và bản dự phòng cloud nếu mạng hội trường yếu).
- [ ] Chuẩn bị kịch bản demo trực tiếp 3 câu (1 câu dễ, 1 câu khó kết hợp SQL + pháp luật, 1 câu không có đáp án trong miền) và chuyển đổi trực tiếp giữa `RAG thường (Baseline)` và `Agentic RAG (Đầy đủ)` ngay trên giao diện.

### Bước 6.2 — Slide bảo vệ & Video demo dự phòng
- [ ] Thiết kế 15–20 slide súc tích: Vấn đề & Động lực → Kiến trúc PA 1 & 3 đóng góp chính → Kết quả thực nghiệm & Ablation → Demo → Kết luận.
- [ ] Quay video demo dự phòng (`2–3 phút`, độ phân giải 1080p, phát offline được phòng trường hợp mất internet).

### Bước 6.3 — Chuẩn bị bộ câu hỏi phản biện hội đồng
- [ ] Soạn `docs/cau-hoi-phan-bien.md` gồm 20 câu hỏi trọng tâm hội đồng thường đặt ra:
  1. Hệ thống khác gì với ChatGPT / Copilot / gọi API Gemini trực tiếp?
  2. Vì sao chọn tự xây dựng pipeline trên PostgreSQL `pgvector` + `.NET` thay vì dùng framework có sẵn như RAGFlow?
  3. Đo "giảm ảo giác" như thế nào? Nếu hệ thống từ chối trả lời hết thì ảo giác cũng bằng 0, làm sao tránh điều đó? *(Giải thích bằng cặp chỉ số Hallucination Rate & False Refusal Rate)*
  4. Dùng LLM chấm LLM có bị thiên vị không? *(Giải thích dùng Cross-Judge khác họ Gemini + Human Eval ≥30 câu + Cohen's Kappa)*
  5. Tại sao cần tách bảng SQL `thu_tuc` riêng mà không nhét tất cả vào Vector DB? *(Chống sai số lệ phí/thời hạn, đạt Exact Match 100%)*
  6. Kết quả test 2.000 tài liệu tổng hợp có đại diện cho 5.816 thủ tục thật không? *(Thừa nhận giới hạn học thuật trung thực)*
  7. Chi phí vận hành, độ trễ tăng thêm của Agentic RAG so với Baseline có chấp nhận được trong thực tế dịch vụ công không?
- [ ] Tập trình bày và phản biện thử tối thiểu 2 lần (canh đúng thời lượng 15 phút).

**Checkpoint cuối:** Hoàn tất quyển luận văn, mã nguồn sạch trên GitHub, slide, video dự phòng và sẵn sàng bảo vệ.

---

## Checklist theo dõi nhanh

- [x] **GĐ 0 (Bước 0.1, 0.2, 0.5):** Chốt 50 thủ tục hộ tịch + Xác minh máy (32GB RAM, i7-11850H, không NVIDIA GPU, Docker 29.6.2, .NET 10.0.300, Node v26.4.0, Git 2.55.0).
- [ ] **GĐ 0 (Bước 0.3, 0.4):** Thầy duyệt đề tài + Push khung dự án PA 1 lên GitHub.
- [ ] **GĐ 1:** Đủ 50 thủ tục + kho pháp luật + 100 câu benchmark (40/40/20 in-domain) + nạp PostgreSQL.
- [ ] **GĐ 2:** Ingestion + Hybrid Search RRF đạt Recall@5 ≥ 85% + MVP chạy Docker 1 lệnh.
- [ ] **GĐ 3:** Hoàn thiện Intent Router, Planner 3 vòng, SQL Tools (Exact Match 100%), Claim Verifier & UI.
- [ ] **GĐ 4:** Chạy đủ 5 cấu hình (500 lượt), Cross-Judge + Human Eval (≥30 câu), Qwen, Scale Test, 10 Case Study.
- [ ] **GĐ 5:** Hoàn thành Luận văn 80–100 trang khớp 100% `eval/ket-qua.csv`.
- [ ] **GĐ 6:** Slide + Video dự phòng + Tập phản biện 20 câu.
