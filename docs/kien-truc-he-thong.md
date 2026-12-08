# Kiến trúc Hệ thống — Agentic RAG Hỏi đáp Thủ tục Hành chính (PA 1)

- **Phiên bản kiến trúc:** PA 1 (PostgreSQL 16 `pgvector` + `.NET 10` Agentic RAG API + Next.js `assistant-ui`)
- **Kho mã nguồn:** `https://github.com/Lamdt198/vn-public-admin-agentic-rag`
- **Cập nhật:** 09/12/2026

---

## 1. Tổng quan Kiến trúc (PA 1 vs RAGFlow cũ)

Hệ thống áp dụng **Phương án 1 (PA 1)** — kiến trúc hộp trắng (white-box) gọn nhẹ gồm 3 dịch vụ container (`frontend`, `backend`, `postgres`), thay thế hoàn toàn RAGFlow:

| Tiêu chí | Kiến trúc cũ (RAGFlow) | Kiến trúc chốt (PA 1) |
| :--- | :--- | :--- |
| **Lưu trữ & Tìm kiếm** | Elasticsearch/Infinity + MySQL + MinIO + Redis + DB riêng cho `thu_tuc` | **1 PostgreSQL 16 duy nhất** (`pgvector` HNSW + `tsvector` GIN + `unaccent`/`pg_trgm` + bảng SQL quan hệ) |
| **Tài nguyên RAM local** | ~8–16 GB RAM, khởi động chậm | **< 2 GB RAM**, khởi động vài giây trên máy 32GB RAM (không cần GPU) |
| **Kiểm soát thuật toán** | Phụ thuộc API hộp đen của RAGFlow | **100% tự kiểm soát bằng `.NET 10`**: Chunking, Hybrid Search RRF, Intent Router, Planner 3 vòng, SQL Tools, Claim Verifier |
| **Hỗ trợ thực nghiệm Ablation** | Khó bật/tắt từng bước nội bộ | Chuyển đổi trực tiếp qua tham số `config` (`baseline-rag`, `agentic-gemini`, `agentic-no-rewrite`, `agentic-no-verify`, `agentic-qwen`) |

---

## 2. Sơ đồ Kiến trúc Thành phần (Component Architecture)

```mermaid
flowchart TB
    User["Công dân / Giám khảo / Script Đánh giá"]

    subgraph FE["Frontend Container — Next.js App Router (Port 3000)"]
        UI["Giao diện Hộ tịch (assistant-ui + Be Vietnam Pro)"]
        CfgSelect["Bộ chọn Cấu hình Thực nghiệm (config)"]
        TraceView["Hộp mở rộng: Xem các bước đã kiểm tra"]
    end

    subgraph BE["Backend Container — .NET 10 Web API (Host 5000 -> Container 8080)"]
        API["REST Controllers (/api/chat, /api/thu-tuc, /api/health)"]
        Orch["AgenticRagOrchestrator"]
        Router["IntentQueryRouter (4 nhãn ý định)"]
        Hybrid["PostgresHybridSearchService (Vector + FTS + RRF)"]
        SqlTool["PostgresThuTucRepository (TraPhiThoiHan / TraVanBanCanCu)"]
        Verifier["ClaimCitationVerifier (Kiểm chứng mệnh đề & Từ chối)"]
        LlmClient["GeminiLlmService & GeminiEmbeddingService (hỗ trợ Mock / Qwen)"]
    end

    subgraph DB["Database Container — PostgreSQL 16 + pgvector (Port 5432)"]
        TblThuTuc[("thu_tuc (Dữ liệu có cấu trúc)")]
        TblChunk[("tai_lieu_chunk (HNSW vector + GIN tsv/trgm)")]
        TblTest[("cau_hoi_test (100 câu benchmark)")]
        TblLog[("log_agent (Nhật ký đánh giá & độ trễ)")]
    end

    subgraph External["Nhà cung cấp Mô hình LLM"]
        Gemini["Google Gemini API (gemini-2.5-flash + text-embedding-004)"]
        Qwen["Qwen 2.5 Instruct (GĐ 4: GPU Cloud vLLM / OpenAI-compatible API)"]
    end

    subgraph Eval["Bộ công cụ Thực nghiệm (eval/)"]
        EvalScript["eval/chay_danh_gia.py -> ket-qua.csv"]
    end

    User --> UI
    UI --> CfgSelect
    UI --> TraceView
    UI -- "HTTP JSON (REST)" --> API
    EvalScript -- "POST /api/chat" --> API

    API --> Orch
    API --> SqlTool
    Orch --> Router
    Orch --> Hybrid
    Orch --> SqlTool
    Orch --> Verifier
    Orch --> LlmClient
    Router --> LlmClient
    Verifier --> LlmClient

    Hybrid -- "Npgsql (HNSW + FTS + RRF)" --> TblChunk
    SqlTool -- "Npgsql (SQL chính xác)" --> TblThuTuc
    Orch -- "Ghi log thực thi" --> TblLog
    EvalScript -. "Đọc bộ test" .-> TblTest

    LlmClient -- "HTTPS REST" --> Gemini
    LlmClient -. "So sánh GĐ 4" .-> Qwen
```

---

## 3. Sơ đồ Luồng Xử lý Agentic RAG 3 Vòng & Kiểm chứng

```mermaid
flowchart TD
    Start(["Nhận POST /api/chat { question, config }"]) --> CheckCfg{"config == baseline-rag?"}

    CheckCfg -- "Có (Baseline)" --> BaseRet["Hybrid Search 1 vòng (nguon_loai = thu_tuc, top-5)"]
    BaseRet --> BaseGen["LLM sinh câu trả lời trực tiếp"]
    BaseGen --> LogOut["Ghi bảng log_agent & Trả ChatResponse"]

    CheckCfg -- "Không (Agentic)" --> StepRouter["Bước 1: IntentQueryRouter phân loại ý định"]
    StepRouter --> CheckScope{"intent == ngoai_pham_vi và confidence >= 0.7?"}

    CheckScope -- "Có" --> RefuseScope["Từ chối lịch sự (refused = true)"]
    RefuseScope --> LogOut

    CheckScope -- "Không" --> CheckTool{"intent là tra_phi_thoi_han hoặc tra_can_cu_phap_ly?"}
    CheckTool -- "Có" --> CallSql["Bước 2: Gọi SQL Tool (TraPhiThoiHan / TraVanBanCanCu trên thu_tuc)"]
    CheckTool -- "Không" --> Round1
    CallSql --> Round1

    Round1["Vòng 1: Hybrid Search (thu_tuc, top-5, RRF)"] --> Ev1{"Đủ bằng chứng và không cần tra sâu luật?"}
    Ev1 -- "Đủ" --> GenDraft["Bước 4: LLM tổng hợp câu trả lời kèm trích dẫn"]

    Ev1 -- "Thiếu" --> CheckNoRewrite{"config == agentic-no-rewrite?"}
    CheckNoRewrite -- "Có (Ablation B1)" --> Round3
    CheckNoRewrite -- "Không" --> Round2["Vòng 2: LLM viết lại câu hỏi (Query Rewrite) -> Hybrid Search lại (thu_tuc)"]
    Round2 --> Ev2{"Đủ bằng chứng và intent != tra_can_cu_phap_ly?"}

    Ev2 -- "Đủ" --> GenDraft
    Ev2 -- "Thiếu / Cần căn cứ luật" --> Round3["Vòng 3: Mở rộng Hybrid Search sang nguon_loai = phap_luat"]
    Round3 --> Ev3{"Có ít nhất 1 bằng chứng hợp lệ (Chunk hoặc SQL)?"}

    Ev3 -- "Không" --> RefuseEmpty["Trả từ chối (refused = true): Không tìm thấy trong tài liệu"]
    RefuseEmpty --> LogOut

    Ev3 -- "Có" --> GenDraft
    GenDraft --> CheckNoVerify{"config == agentic-no-verify?"}
    CheckNoVerify -- "Có (Ablation B2)" --> LogOut

    CheckNoVerify -- "Không" --> Verify["Bước 5: ClaimCitationVerifier kiểm chứng từng mệnh đề với nguồn"]
    Verify --> VerifyOk{"Các mệnh đề cốt lõi được chứng minh?"}
    VerifyOk -- "Có" --> CleanAns["Giữ mệnh đề có căn cứ + gắn citations[] chuẩn hóa"]
    VerifyOk -- "Không" --> RefuseUnverified["Đánh dấu refused = true (chống ảo giác)"]

    CleanAns --> LogOut
    RefuseUnverified --> LogOut
```

### Chi tiết các cấu hình thực nghiệm (`config`)

| Giá trị `config` | Router | SQL Tool | Vòng 1 | Vòng 2 (Rewrite) | Vòng 3 (Pháp luật) | Claim Verifier | Mô hình LLM |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `baseline-rag` | Không | Không | Có | Không | Không | Không | Gemini |
| `agentic-gemini` | Có | Có | Có | Có | Có | Có | Gemini |
| `agentic-no-rewrite` | Có | Có | Có | **Tắt** | Có | Có | Gemini |
| `agentic-no-verify` | Có | Có | Có | Có | Có | **Tắt** | Gemini |
| `agentic-qwen` | Có | Có | Có | Có | Có | Có | Qwen (GĐ 4) |

---

## 4. Thiết kế Cơ sở dữ liệu (PostgreSQL 16 + `pgvector`)

Hệ thống sử dụng một cơ sở dữ liệu duy nhất `luan_van_rag` với 3 tiện ích mở rộng bắt buộc:
- `vector` (`pgvector`): lưu trữ vector 768 chiều (`text-embedding-004`) và chỉ mục tìm kiếm gần đúng `HNSW`.
- `unaccent`: chuẩn hóa bỏ dấu tiếng Việt cho tìm kiếm từ khóa linh hoạt.
- `pg_trgm`: tìm kiếm mờ theo trigram xử lý lỗi gõ hoặc mã văn bản pháp luật.

### Sơ đồ Quan hệ Thực thể (ERD)

```mermaid
erDiagram
    thu_tuc {
        serial id PK
        varchar_50 ma_thu_tuc UK "Mã định danh, vd: 01-khai-sinh"
        text ten "Tên đầy đủ thủ tục"
        varchar_50 linh_vuc "Mặc định: ho-tich"
        text co_quan "Cơ quan thực hiện"
        integer phi_vnd "Lệ phí chính thức (VNĐ)"
        integer thoi_han_ngay "Thời hạn giải quyết (ngày làm việc)"
        text van_ban_can_cu "Danh sách văn bản pháp luật căn cứ"
        text url_goc "Đường dẫn Cổng DVCQG"
        date ngay_tai "Ngày thu thập dữ liệu"
    }

    tai_lieu_chunk {
        serial id PK
        varchar_50 ma_thu_tuc FK "Liên kết lỏng tới thu_tuc (nullable với phap_luat)"
        varchar_30 nguon_loai "thu_tuc hoặc phap_luat"
        text ten_file "Tên file nguồn, vd: 01-khai-sinh.md"
        text muc "Tên mục hoặc Điều/Khoản"
        text noi_dung "Nội dung văn bản đoạn chunk"
        vector_768 embedding "Vector 768 chiều (HNSW cosine)"
        tsvector tsv "GENERATED ALWAYS STORED (GIN)"
    }

    cau_hoi_test {
        serial id PK
        varchar_20 ma_cau UK "Mã câu hỏi, vd: Q001"
        text cau_hoi "Nội dung câu hỏi tiếng Việt"
        varchar_30 loai "de | kho | khong_dap_an"
        text dap_an_chuan "Đáp án chuẩn để đối chiếu"
        text trich_dan "File và mục trích dẫn chuẩn"
    }

    log_agent {
        serial id PK
        text cau_hoi "Câu hỏi đầu vào"
        varchar_50 cau_hinh "Cấu hình chạy (baseline-rag, agentic-gemini...)"
        varchar_50 router_intent "tra_ho_so | tra_phi_thoi_han | tra_can_cu_phap_ly | ngoai_pham_vi"
        double_precision router_confidence "Độ tin cậy của Router (0.0 - 1.0)"
        integer vong_retrieve "Số vòng truy xuất đã chạy (1 - 3)"
        text tool_goi "Danh sách SQL tool đã kích hoạt"
        boolean bi_tu_choi "Trạng thái từ chối (refused)"
        integer thoi_gian_ms "Tổng thời gian xử lý (ms)"
        integer tong_token "Tổng số token tiêu thụ"
        text ket_qua "Nội dung câu trả lời cuối"
        timestamptz created_at "Thời điểm ghi log"
    }

    thu_tuc ||--o{ tai_lieu_chunk : "ma_thu_tuc"
```

### Chỉ mục & Công thức Hybrid Search (RRF)

- **Chỉ mục Vector:** `CREATE INDEX ... ON tai_lieu_chunk USING hnsw (embedding vector_cosine_ops);`
- **Chỉ mục Full-Text Search:** `CREATE INDEX ... ON tai_lieu_chunk USING gin (tsv);`
- **Chỉ mục Trigram:** `CREATE INDEX ... ON tai_lieu_chunk USING gin (noi_dung gin_trgm_ops);`
- **Hợp nhất Reciprocal Rank Fusion (RRF):**
  $$\text{Score}_{\text{RRF}}(d) = \frac{1}{k + r_{\text{vec}}(d)} + \frac{1}{k + r_{\text{fts}}(d)}, \quad k = 60$$
  Trong trường hợp chế độ thử nghiệm (`USE_MOCK_LLM=true`) hoặc chunk chưa có vector embedding (`embedding IS NULL`), dịch vụ tự động chuyển mượt sang nhánh Keyword Search (`tsvector` + `pg_trgm`) để hệ thống vẫn vận hành bình thường.

---

## 5. Hợp đồng REST API (REST API Contract)

Mọi payload JSON sử dụng chuẩn **camelCase**. Backend cho phép CORS từ Frontend (`http://localhost:3000`).

### 5.1. Kiểm tra sức khỏe hệ thống — `GET /api/health`

- **Response (`200 OK`):**
```json
{
  "status": "ok",
  "database": "connected",
  "mode": "gemini"
}
```
> Giá trị `database`: `"connected"` hoặc `"disconnected"`. Giá trị `mode`: `"gemini"` hoặc `"mock"`.

### 5.2. Danh sách thủ tục theo lĩnh vực — `GET /api/thu-tuc?linh_vuc=ho-tich`

- **Query Parameter:** `linh_vuc` (mặc định `"ho-tich"`).
- **Response (`200 OK`):**
```json
[
  {
    "maThuTuc": "01-khai-sinh",
    "ten": "Đăng ký khai sinh",
    "linhVuc": "ho-tich",
    "coQuan": "Ủy ban nhân dân cấp xã nơi cư trú của người cha hoặc người mẹ",
    "phiVnd": 0,
    "thoiHanNgay": 1,
    "vanBanCanCu": "Luật Hộ tịch số 60/2014/QH13; Nghị định 123/2015/NĐ-CP; Thông tư 04/2020/TT-BTP",
    "urlGoc": "https://dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.001193"
  }
]
```

### 5.3. Hỏi đáp Agentic RAG — `POST /api/chat`

- **Request Body:**
```json
{
  "question": "Làm giấy khai sinh cho con cần những giấy tờ gì và lệ phí bao nhiêu?",
  "config": "agentic-gemini"
}
```
- **Response (`200 OK`):**
```json
{
  "answer": "Để đăng ký khai sinh tại UBND cấp xã, bạn cần chuẩn bị:\n1. Tờ khai đăng ký khai sinh theo mẫu.\n2. Giấy chứng sinh (hoặc văn bản thay thế theo quy định).\n3. Xuất trình CCCD/Hộ chiếu và Giấy chứng nhận kết hôn (nếu cha mẹ đã đăng ký kết hôn).\n- Lệ phí: 0 VNĐ (miễn lệ phí đăng ký khai sinh đúng hạn).\n- Thời hạn giải quyết: 1 ngày làm việc.",
  "refused": false,
  "confidence": 0.94,
  "citations": [
    {
      "sourceFile": "01-khai-sinh.md",
      "section": "Thành phần hồ sơ",
      "snippet": "Tờ khai đăng ký khai sinh theo mẫu; Bản chính Giấy chứng sinh...",
      "score": 0.89
    }
  ],
  "steps": [
    {
      "step": "Router",
      "detail": "Phân loại ý định: tra_phi_thoi_han (confidence=0.92)",
      "durationMs": 120
    },
    {
      "step": "SQL Tool",
      "detail": "TraPhiThoiHan('01-khai-sinh') -> phi_vnd=0, thoi_han_ngay=1",
      "durationMs": 8
    },
    {
      "step": "Retrieval Round 1",
      "detail": "Hybrid Search (thu_tuc): tìm thấy 4 đoạn liên quan",
      "durationMs": 45
    },
    {
      "step": "Citation Verifier",
      "detail": "Xác minh 5/5 mệnh đề bám sát nguồn, không phát hiện ảo giác",
      "durationMs": 210
    }
  ],
  "totalDurationMs": 890,
  "totalTokens": 1240
}
```
- **Trường hợp từ chối (`refused: true`):**
  - `answer`: `"Không tìm thấy thông tin trong tài liệu hiện có."` (kèm gợi ý ngắn gọn).
  - `refused`: `true`.
  - Frontend hiển thị banner cảnh báo rõ ràng để người dùng phân biệt với câu trả lời có căn cứ.

---

## 6. Triển khai Docker & Biến môi trường

| Service (`docker-compose.yml`) | Image / Build Context | Port Mapping | Biến môi trường chính |
| :--- | :--- | :--- | :--- |
| `postgres` | `pgvector/pgvector:pg16` | `5432:5432` | `POSTGRES_DB=luan_van_rag`, `POSTGRES_USER=postgres`, `POSTGRES_PASSWORD=postgres` |
| `backend` | `./backend` (`.NET 10`) | `5000:8080` | `ConnectionStrings__DefaultConnection`, `Rag__GeminiApiKey`, `Rag__ChatModel`, `Rag__EmbeddingModel`, `Rag__UseMockLlm` |
| `frontend` | `./frontend` (`Next.js`) | `3000:3000` | `NEXT_PUBLIC_API_URL=http://localhost:5000` |
