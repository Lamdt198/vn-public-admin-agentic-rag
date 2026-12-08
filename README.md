# Trợ lý Hỏi đáp Thủ tục Hành chính Tiếng Việt (Agentic RAG)

> **Đề tài luận văn Thạc sĩ:** *Nghiên cứu phương pháp Agentic RAG giảm ảo giác trong hỏi đáp thủ tục hành chính tiếng Việt — Thí điểm 50 thủ tục hộ tịch.*

Hệ thống hỏi đáp thủ tục hành chính ứng dụng kiến trúc **Agentic RAG** với mục tiêu giảm thiểu hiện tượng ảo giác (hallucination), đảm bảo câu trả lời có trích dẫn nguồn rõ ràng ở mức khẳng định (claim-level verification) và biết từ chối an toàn khi thông tin không nằm trong kho dữ liệu.

## Kiến trúc tổng quan (Phương án 1)

Hệ thống được thiết kế gọn nhẹ, tách biệt rõ ràng, không phụ thuộc các nền tảng nặng nề bên thứ ba:

```text
Next.js (assistant-ui)  ──▶  .NET 10 Agentic RAG Web API  ──▶  PostgreSQL 16 (pgvector + FTS + SQL)
        │                                │
        │                                ├──▶ Gemini API (mặc định: gemini-2.5-flash + text-embedding-004)
        │                                └──▶ Qwen (đối chiếu thực nghiệm Giai đoạn 4)
        ▼
  Giao diện tra cứu &
  xem các bước kiểm chứng
```

### Các thành phần chính
- **Frontend (`frontend/`)**: Next.js (App Router, TypeScript, Tailwind CSS) tích hợp `@assistant-ui/react`, hỗ trợ chọn cấu hình RAG (`agentic-gemini`, `baseline-rag`, các cấu hình ablation), hiển thị danh sách trích dẫn và bảng bước kiểm chứng có thể thu gọn.
- **Backend (`backend/`)**: `.NET 10` Web API cài đặt đầy đủ pipeline Agentic RAG:
  - **Intent Query Router**: phân loại ý định (`tra_ho_so`, `tra_phi_thoi_han`, `tra_can_cu_phap_ly`, `ngoai_pham_vi`).
  - **Hybrid Search + RRF**: kết hợp tìm kiếm vector (`pgvector` HNSW cosine similarity) và tìm kiếm từ khóa (`tsvector` + `pg_trgm` + `unaccent`) bằng Reciprocal Rank Fusion.
  - **3-Round Planner**: Vòng 1 truy xuất `thu_tuc` → Vòng 2 viết lại truy vấn (query rewrite) → Vòng 3 mở rộng sang văn bản `phap_luat`.
  - **SQL Database Tool**: tra cứu chính xác lệ phí, thời hạn giải quyết, văn bản căn cứ từ bảng có cấu trúc `thu_tuc`.
  - **Claim-level Citation Verifier**: kiểm chứng từng khẳng định so với bằng chứng truy xuất, từ chối an toàn khi thiếu căn cứ.
- **Database (`db/init.sql`)**: Một instance **PostgreSQL 16** duy nhất (`pgvector/pgvector:pg16`) chứa đồng thời bảng thủ tục có cấu trúc (`thu_tuc`), kho đoạn tài liệu vector + FTS (`tai_lieu_chunk`), bộ câu hỏi kiểm thử (`cau_hoi_test`) và nhật ký thực thi (`log_agent`).
- **Evaluation (`eval/`)**: Bộ script Python chạy thực nghiệm so sánh `baseline-rag`, `agentic-gemini` và các cấu hình ablation (`agentic-no-rewrite`, `agentic-no-verify`, `agentic-qwen`).

## Khởi chạy nhanh (Quickstart)

### Cách 1: Chạy 1 lệnh với Docker Compose (Khuyến nghị)

1. Tạo file `.env` từ mẫu:
   ```bash
   cp .env.example .env
   ```
   > Mặc định `USE_MOCK_LLM=true` giúp toàn bộ hệ thống chạy thử end-to-end mà **không cần Gemini API Key**. Khi chạy thực tế với Gemini, điền `GEMINI_API_KEY` và đặt `USE_MOCK_LLM=false`.

2. Build và khởi chạy 3 service (`postgres`, `backend`, `frontend`):
   ```bash
   docker compose up --build
   ```

3. Truy cập:
   - Giao diện người dùng (Frontend): `http://localhost:3000`
   - Backend API Health Check: `http://localhost:5000/api/health`
   - PostgreSQL: `localhost:5432` (DB: `luan_van_rag`, user/pass: `postgres`/`postgres`)

### Cách 2: Chạy phát triển cục bộ (Local Dev)

Yêu cầu: Docker Desktop, `.NET SDK 10.0+`, `Node.js 20+`, `Python 3.10+` (nếu chạy benchmark).

1. Khởi chạy PostgreSQL (`pgvector`):
   ```bash
   docker compose up -d postgres
   ```
2. Chạy Backend (`.NET 10`):
   ```bash
   cd backend/LuanVanRag.Api
   dotnet run
   ```
   Backend lắng nghe mặc định tại `http://localhost:5000`.
3. Chạy Frontend (`Next.js`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend lắng nghe tại `http://localhost:3000`.

## Cấu trúc thư mục

```text
.
├── backend/                  # .NET 10 Agentic RAG Web API + Dockerfile
├── frontend/                 # Next.js + assistant-ui Web App + Dockerfile
├── db/
│   └── init.sql              # Schema PostgreSQL (pgvector, FTS, SQL tables) & dữ liệu mẫu
├── data/
│   ├── thu-tuc/              # Dữ liệu thủ tục hành chính hộ tịch & danh-muc.csv
│   ├── phap-luat/            # Văn bản quy phạm pháp luật căn cứ (Luật Hộ tịch, NĐ 123, TT 04)
│   └── 100-cau-hoi-mau.md    # Bộ câu hỏi benchmark
├── eval/                     # Script chạy thực nghiệm & ablation benchmark (Python)
├── docs/                     # Tài liệu kế hoạch, kiến trúc hệ thống, danh sách task
├── docker-compose.yml        # Cấu hình 3 service: postgres, backend, frontend
├── .env.example              # Biến môi trường mẫu
└── README.md
```

## Tài liệu chi tiết

- [Kế hoạch triển khai chi tiết từng giai đoạn](docs/ke-hoach-chi-tiet.md)
- [Kiến trúc hệ thống & đặc tả API / CSDL](docs/kien-truc-he-thong.md)
- [Danh sách công việc theo Sprint / Phase](docs/danh-sach-task.md)
- [Hướng dẫn chạy đánh giá & Ablation Study](eval/README.md)
