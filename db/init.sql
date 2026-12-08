-- =============================================================================
-- Khởi tạo cơ sở dữ liệu PostgreSQL + pgvector cho hệ thống Agentic RAG
-- Đề tài: Nghiên cứu phương pháp Agentic RAG giảm ảo giác trong hỏi đáp
--         thủ tục hành chính tiếng Việt — Thí điểm 50 thủ tục hộ tịch
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Bảng thủ tục hành chính có cấu trúc (dùng cho SQL Tool tra cứu chính xác)
CREATE TABLE IF NOT EXISTS thu_tuc (
    id SERIAL PRIMARY KEY,
    ma_thu_tuc VARCHAR(50) UNIQUE NOT NULL,
    ten TEXT NOT NULL,
    linh_vuc VARCHAR(50) NOT NULL,
    co_quan TEXT NOT NULL,
    phi_vnd INTEGER NOT NULL DEFAULT 0,
    thoi_han_ngay INTEGER NOT NULL DEFAULT 0,
    van_ban_can_cu TEXT,
    url_goc TEXT,
    ngay_tai DATE
);

CREATE INDEX IF NOT EXISTS idx_thu_tuc_linh_vuc ON thu_tuc (linh_vuc);
CREATE INDEX IF NOT EXISTS idx_thu_tuc_ten_trgm ON thu_tuc USING gin (ten gin_trgm_ops);

-- 2. Bảng đoạn văn bản tài liệu (Hybrid Search: pgvector HNSW + FTS + pg_trgm)
CREATE TABLE IF NOT EXISTS tai_lieu_chunk (
    id SERIAL PRIMARY KEY,
    ma_thu_tuc VARCHAR(50),
    nguon_loai VARCHAR(30) NOT NULL,
    ten_file TEXT NOT NULL,
    muc TEXT,
    noi_dung TEXT NOT NULL,
    embedding vector(768),
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce(muc, '') || ' ' || noi_dung)) STORED
);

CREATE INDEX IF NOT EXISTS idx_tai_lieu_chunk_embedding_hnsw
    ON tai_lieu_chunk USING hnsw (embedding vector_cosine_ops);

CREATE INDEX IF NOT EXISTS idx_tai_lieu_chunk_tsv_gin
    ON tai_lieu_chunk USING gin (tsv);

CREATE INDEX IF NOT EXISTS idx_tai_lieu_chunk_noi_dung_trgm
    ON tai_lieu_chunk USING gin (noi_dung gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_tai_lieu_chunk_nguon_loai
    ON tai_lieu_chunk (nguon_loai);

CREATE INDEX IF NOT EXISTS idx_tai_lieu_chunk_ma_thu_tuc
    ON tai_lieu_chunk (ma_thu_tuc);

-- 3. Bảng bộ câu hỏi kiểm thử (benchmark)
CREATE TABLE IF NOT EXISTS cau_hoi_test (
    id SERIAL PRIMARY KEY,
    ma_cau VARCHAR(20) UNIQUE,
    cau_hoi TEXT NOT NULL,
    loai VARCHAR(30) NOT NULL,
    dap_an_chuan TEXT NOT NULL,
    trich_dan TEXT
);

-- 4. Bảng ghi log chi tiết các bước thực thi Agentic RAG
CREATE TABLE IF NOT EXISTS log_agent (
    id SERIAL PRIMARY KEY,
    cau_hoi TEXT NOT NULL,
    cau_hinh VARCHAR(50),
    router_intent VARCHAR(50),
    router_confidence DOUBLE PRECISION,
    vong_retrieve INTEGER,
    tool_goi TEXT,
    bi_tu_choi BOOLEAN,
    thoi_gian_ms INTEGER,
    tong_token INTEGER,
    ket_qua TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_log_agent_created_at ON log_agent (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_log_agent_cau_hinh ON log_agent (cau_hinh);

-- =============================================================================
-- Dữ liệu mẫu khởi tạo (Seed data) để hệ thống chạy smoke test ngay lập tức
-- =============================================================================

INSERT INTO thu_tuc (
    ma_thu_tuc, ten, linh_vuc, co_quan, phi_vnd, thoi_han_ngay,
    van_ban_can_cu, url_goc, ngay_tai
)
VALUES
(
    '01-khai-sinh',
    'Đăng ký khai sinh',
    'ho-tich',
    'UBND cấp xã nơi cư trú của người cha hoặc người mẹ',
    0,
    1,
    'Luật Hộ tịch số 60/2014/QH13; Nghị định 123/2015/NĐ-CP; Thông tư 04/2020/TT-BTP',
    'https://dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.001193',
    CURRENT_DATE
),
(
    '02-ket-hon',
    'Đăng ký kết hôn',
    'ho-tich',
    'UBND cấp xã nơi cư trú của một trong hai bên nam, nữ',
    0,
    1,
    'Luật Hộ tịch số 60/2014/QH13; Luật Hôn nhân và Gia đình số 52/2014/QH13; Nghị định 123/2015/NĐ-CP; Thông tư 04/2020/TT-BTP',
    'https://dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.000894',
    CURRENT_DATE
)
ON CONFLICT (ma_thu_tuc) DO NOTHING;

-- Chèn 4 chunk mẫu (2 chunk thủ tục + 2 chunk pháp luật), embedding = NULL
-- để tìm kiếm từ khóa (FTS/pg_trgm) và chế độ mock hoạt động ngay khi khởi động.
INSERT INTO tai_lieu_chunk (ma_thu_tuc, nguon_loai, ten_file, muc, noi_dung, embedding)
SELECT v.ma_thu_tuc, v.nguon_loai, v.ten_file, v.muc, v.noi_dung, NULL::vector(768)
FROM (
    VALUES
    (
        '01-khai-sinh',
        'thu_tuc',
        '01-khai-sinh.md',
        'Thành phần hồ sơ, lệ phí và thời hạn giải quyết',
        'Thủ tục Đăng ký khai sinh tại UBND cấp xã nơi cư trú của cha hoặc mẹ. Thành phần hồ sơ gồm: (1) Tờ khai đăng ký khai sinh theo mẫu; (2) Giấy chứng sinh do cơ sở y tế cấp (nếu không có thì nộp văn bản của người làm chứng xác nhận về việc sinh, trường hợp không có người làm chứng phải có giấy cam đoan về việc sinh). Khi nộp hồ sơ cần xuất trình bản chính giấy tờ tùy thân (CCCD/CMND/Hộ chiếu) và Giấy chứng nhận kết hôn nếu cha mẹ đã đăng ký kết hôn. Lệ phí: Miễn lệ phí (0 đồng) đối với đăng ký khai sinh đúng hạn. Thời hạn giải quyết: Ngay trong ngày làm việc; trường hợp tiếp nhận hồ sơ sau 15 giờ mà không giải quyết được ngay thì trả kết quả trong ngày làm việc tiếp theo.'
    ),
    (
        '02-ket-hon',
        'thu_tuc',
        '02-ket-hon.md',
        'Thành phần hồ sơ, lệ phí và thời hạn giải quyết',
        'Thủ tục Đăng ký kết hôn tại UBND cấp xã nơi cư trú của một trong hai bên nam, nữ. Thành phần hồ sơ gồm: Tờ khai đăng ký kết hôn theo mẫu có đầy đủ thông tin của hai bên nam, nữ (có thể khai chung một tờ khai). Khi đến đăng ký, hai bên nam, nữ phải có mặt và xuất trình bản chính giấy tờ tùy thân (CCCD/CMND/Hộ chiếu còn giá trị sử dụng); nếu không đăng ký tại nơi thường trú hoặc chưa có thông tin trong Cơ sở dữ liệu quốc gia về dân cư thì nộp thêm Giấy xác nhận tình trạng hôn nhân. Lệ phí: Miễn lệ phí (0 đồng) đối với công dân Việt Nam cư trú ở trong nước. Thời hạn giải quyết: Ngay sau khi nhận đủ giấy tờ hợp lệ; trường hợp cần xác minh điều kiện kết hôn thì thời hạn giải quyết không quá 05 ngày làm việc.'
    ),
    (
        '01-khai-sinh',
        'phap_luat',
        'luat-ho-tich-2014.md',
        'Điều 11, Điều 15 và Điều 16 Luật Hộ tịch 2014 - Đăng ký khai sinh',
        'Theo Điều 15 Luật Hộ tịch số 60/2014/QH13, trong thời hạn 60 ngày kể từ ngày sinh con, cha hoặc mẹ có trách nhiệm đăng ký khai sinh cho con; trường hợp cha, mẹ không thể đăng ký khai sinh cho con thì ông hoặc bà hoặc người thân thích khác hoặc cá nhân, tổ chức đang nuôi dưỡng trẻ em có trách nhiệm đăng ký khai sinh cho trẻ em. Theo Điều 16 Luật Hộ tịch 2014, ngay sau khi nhận đủ giấy tờ hợp lệ, công chức tư pháp - hộ tịch ghi nội dung khai sinh vào Sổ hộ tịch, cập nhật vào Cơ sở dữ liệu hộ tịch điện tử, Cơ sở dữ liệu quốc gia về dân cư để lấy Số định danh cá nhân và trình Chủ tịch UBND cấp xã ký Giấy khai sinh. Theo Điều 11 Luật Hộ tịch 2014, miễn lệ phí hộ tịch cho việc đăng ký khai sinh đúng hạn.'
    ),
    (
        '02-ket-hon',
        'phap_luat',
        'luat-ho-tich-2014.md',
        'Điều 17 và Điều 18 Luật Hộ tịch 2014 - Đăng ký kết hôn',
        'Theo Điều 17 Luật Hộ tịch số 60/2014/QH13, UBND cấp xã nơi cư trú của một trong hai bên nam, nữ thực hiện đăng ký kết hôn. Theo Điều 18 Luật Hộ tịch 2014, hai bên nam, nữ nộp tờ khai đăng ký kết hôn theo mẫu quy định cho cơ quan đăng ký hộ tịch và cùng có mặt khi đăng ký kết hôn; khi xét thấy hai bên đủ điều kiện kết hôn theo quy định của Luật Hôn nhân và Gia đình số 52/2014/QH13 (nam từ đủ 20 tuổi trở lên, nữ từ đủ 18 tuổi trở lên, tự nguyện và không thuộc trường hợp cấm kết hôn), công chức tư pháp - hộ tịch ghi việc kết hôn vào Sổ hộ tịch, cùng hai bên nam, nữ ký tên vào Sổ hộ tịch và Giấy chứng nhận kết hôn.'
    )
) AS v(ma_thu_tuc, nguon_loai, ten_file, muc, noi_dung)
WHERE NOT EXISTS (
    SELECT 1
    FROM tai_lieu_chunk t
    WHERE t.ma_thu_tuc = v.ma_thu_tuc
      AND t.nguon_loai = v.nguon_loai
      AND t.ten_file = v.ten_file
      AND t.muc = v.muc
);
