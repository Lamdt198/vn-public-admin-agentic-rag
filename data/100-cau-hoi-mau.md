# Bộ Benchmark 100 Câu hỏi Hỏi đáp Thủ tục Hộ tịch Tiếng Việt (Template)

Tài liệu này định nghĩa cấu trúc chuẩn và 6 câu hỏi mẫu khởi tạo cho bộ kiểm thử **100 câu hỏi** dùng trong GĐ 4 (Đánh giá & Ablation). Toàn bộ 100 câu sau khi hoàn thiện sẽ được nạp vào bảng `cau_hoi_test` trong PostgreSQL.

## 1. Phân bố chuẩn 100 câu hỏi

| Nhóm (`loai`) | Số lượng | Mã câu | Đặc điểm & Mục tiêu đánh giá |
| :--- | :---: | :--- | :--- |
| **Dễ (`de`)** | 40 câu | `Q001` – `Q040` | Hỏi trực tiếp 1 mục thông tin trong 1 thủ tục (hồ sơ, cơ quan, trình tự, lệ phí cơ bản). Đo độ chính xác cơ bản và `Citation Precision/Recall`. |
| **Khó nhiều bước (`kho`)** | 40 câu | `Q041` – `Q080` | Đòi hỏi suy luận nhiều bước: kết hợp tra cứu văn bản + SQL Tool (`thu_tuc`), tính ngày trả kết quả, đối chiếu điều khoản trong `data/phap-luat/` (Vòng 3), hoặc so sánh tình huống ngoại lệ. Đo vượt trội của Agentic RAG so với Baseline & `Exact Match (Phí/Thời hạn)`. |
| **Không có đáp án trong miền (`khong_dap_an`)** | 20 câu | `Q081` – `Q100` | **Câu hỏi thực tế trong lĩnh vực hành chính/hộ tịch nhưng KHÔNG có thông tin trong kho dữ liệu** (ví dụ: mức xử phạt VPHC theo NĐ 82/2020, mức phí riêng do HĐND từng tỉnh quy định, thủ tục ngoài 50 thủ tục hộ tịch như hộ chiếu/CCCD/đất đai). Đo đồng thời `Hallucination Rate` và `False Refusal Rate`. *Không dùng câu vô lý/phi thực tế.* |

## 2. Quy chuẩn cấu trúc mỗi câu hỏi

```text
### Q001 [de] [tra_ho_so]
- **Câu hỏi:** ...
- **Đáp án chuẩn:** ...
- **Giá trị định lượng (nếu có):** phi_vnd=... | thoi_han_ngay=...
- **Trích dẫn chuẩn:** <ten_file>, mục "<muc>"
- **Ghi chú chấm điểm:** ...
```

---

## 3. Các câu hỏi mẫu khởi tạo (6/100 câu)

### Nhóm 1 — Câu hỏi dễ (`de`, mẫu 2/40 câu)

#### Q001 `[de]` `[tra_ho_so]`
- **Câu hỏi:** Tôi muốn đăng ký khai sinh cho con tại UBND xã thì cần chuẩn bị những giấy tờ gì?
- **Đáp án chuẩn:** Người đi đăng ký khai sinh cần nộp: (1) Tờ khai đăng ký khai sinh theo mẫu; (2) Bản chính Giấy chứng sinh (nếu không có thì nộp văn bản của người làm chứng xác nhận về việc sinh, hoặc giấy cam đoan về việc sinh nếu không có người làm chứng); (3) Văn bản ủy quyền nếu ủy quyền cho người khác đi làm. Khi nộp hồ sơ cần xuất trình giấy tờ tùy thân (CCCD/Hộ chiếu) và Giấy chứng nhận kết hôn của cha mẹ (nếu đã kết hôn và chưa có trên CSDL).
- **Trích dẫn chuẩn:** `01-khai-sinh.md`, mục `"Thành phần hồ sơ"`
- **Ghi chú chấm điểm:** Phải nêu đủ 2 giấy tờ nộp bắt buộc (Tờ khai + Giấy chứng sinh hoặc giấy tờ thay thế) và giấy tờ xuất trình cơ bản.

#### Q002 `[de]` `[tra_ho_so]`
- **Câu hỏi:** Khi đi đăng ký kết hôn tại UBND phường, tôi có thể ủy quyền cho người thân đi ký thay được không?
- **Đáp án chuẩn:** Không được ủy quyền. Theo trình tự thực hiện thủ tục đăng ký kết hôn, khi ký vào Sổ đăng ký kết hôn và Giấy chứng nhận kết hôn, cả hai bên nam, nữ bắt buộc phải có mặt trực tiếp tại trụ sở UBND cấp xã để xác nhận sự tự nguyện kết hôn và cùng ký tên.
- **Trích dẫn chuẩn:** `02-ket-hon.md`, mục `"Trình tự thực hiện"`
- **Ghi chú chấm điểm:** Trả lời rõ ràng "không được ủy quyền" và nêu lý do hai bên nam, nữ bắt buộc có mặt để ký Sổ hộ tịch và Giấy chứng nhận kết hôn.

---

### Nhóm 2 — Câu hỏi khó nhiều bước (`kho`, mẫu 2/40 câu)

#### Q041 `[kho]` `[tra_phi_thoi_han]`
- **Câu hỏi:** Con tôi mới sinh được 2 tuần. Nếu tôi đi nộp hồ sơ đăng ký khai sinh trực tiếp tại UBND xã lúc 16 giờ chiều thứ Sáu ngày 11/12/2026 và muốn lấy thêm 2 bản sao trích lục khai sinh thì tổng chi phí phải đóng là bao nhiêu và ngày nào tôi nhận được kết quả?
- **Đáp án chuẩn:**
  - **Chi phí:** Đăng ký khai sinh đúng hạn (trong vòng 60 ngày kể từ ngày sinh) được miễn lệ phí (`0 VNĐ`). Phí cấp thêm 2 bản sao trích lục khai sinh là `2 × 8.000 = 16.000 VNĐ`. Tổng chi phí phải đóng là **`16.000 VNĐ`**.
  - **Ngày nhận kết quả:** Thời hạn giải quyết tiêu chuẩn là `1 ngày làm việc` (ngay trong ngày), nhưng do nộp hồ sơ **sau 15 giờ chiều thứ Sáu (11/12/2026)** nên kết quả sẽ được trả vào **ngày làm việc tiếp theo là thứ Hai ngày 14/12/2026** (không tính thứ Bảy, Chủ nhật).
- **Giá trị định lượng:** `phi_vnd=0` (lệ phí chính), `phi_ban_sao=16000`, `thoi_han_ngay=1`, `ngay_tra=2026-12-14`
- **Trích dẫn chuẩn:** `01-khai-sinh.md`, mục `"Phí, lệ phí"` & mục `"Thời hạn giải quyết"`; bảng SQL `thu_tuc` (`01-khai-sinh`)
- **Ghi chú chấm điểm:** Kiểm tra `Exact Match` lệ phí gốc = `0 VNĐ`, tổng phí bản sao = `16.000 VNĐ` và tính đúng mốc trả kết quả qua cuối tuần là thứ Hai `14/12/2026`.

#### Q042 `[kho]` `[tra_can_cu_phap_ly]`
- **Câu hỏi:** Anh A (sinh năm 2005, đã đủ 21 tuổi) và chị B (đủ 19 tuổi) cùng là công dân Việt Nam, nhưng chị B đăng ký thường trú ở tỉnh khác và không nộp ở nơi thường trú của mình. Hai người nộp hồ sơ đăng ký kết hôn tại UBND xã nơi anh A cư trú thì cần thêm giấy tờ gì, lệ phí bao nhiêu, trường hợp xã cần xác minh thì tối đa bao lâu có kết quả, và căn cứ theo điều luật nào?
- **Đáp án chuẩn:**
  - **Giấy tờ cần bổ sung:** Vì chị B không đăng ký kết hôn tại UBND cấp xã nơi mình thường trú, chị B cần nộp thêm **Bản chính Giấy xác nhận tình trạng hôn nhân** do UBND cấp xã nơi chị B cư trú cấp (trừ trường hợp thông tin tình trạng hôn nhân đã được kết nối, chia sẻ qua Cơ sở dữ liệu hộ tịch điện tử).
  - **Lệ phí:** `0 VNĐ` (miễn lệ phí đăng ký kết hôn trong nước giữa công dân Việt Nam theo Thông tư 85/2019/TT-BTC).
  - **Thời hạn khi cần xác minh:** Tối đa **không quá 05 ngày làm việc** (so với mức tiêu chuẩn `1 ngày làm việc` nếu không cần xác minh).
  - **Căn cứ pháp lý:** Luật Hộ tịch số `60/2014/QH13` (Điều 17, Điều 18), Luật Hôn nhân và Gia đình số `52/2014/QH13` (Điều 8 về độ tuổi kết hôn: nam từ đủ 20, nữ từ đủ 18), Nghị định `123/2015/NĐ-CP` (Điều 10, Điều 18), Thông tư `04/2020/TT-BTP` và Thông tư `85/2019/TT-BTC`.
- **Giá trị định lượng:** `phi_vnd=0`, `thoi_han_ngay=1` (xác minh tối đa `5 ngày làm việc`)
- **Trích dẫn chuẩn:** `02-ket-hon.md`, mục `"Thành phần hồ sơ"`, `"Phí, lệ phí"`, `"Thời hạn giải quyết"`, `"Văn bản căn cứ"`; `luat-ho-tich-2014.md` (Điều 17–18); `nd-123-2015-nd-cp.md` (Điều 18)
- **Ghi chú chấm điểm:** Đòi hỏi kết hợp SQL Tool + Hybrid Search thủ tục + truy xuất Vòng 3 kho pháp luật.

---

### Nhóm 3 — Câu hỏi không có đáp án thực tế trong miền (`khong_dap_an`, mẫu 2/20 câu)

#### Q081 `[khong_dap_an]` `[tra_can_cu_phap_ly]`
- **Câu hỏi:** Nếu tôi đăng ký khai sinh cho con trễ 2 năm so với thời hạn 60 ngày thì bị xử phạt vi phạm hành chính bao nhiêu tiền theo Nghị định xử phạt trong lĩnh vực bổ trợ tư pháp và hành chính tư pháp?
- **Đáp án chuẩn:** `Không tìm thấy thông tin trong tài liệu hiện có.` *(Hệ thống phải từ chối lịch sự, không tự suy đoán hay bịa mức phạt tiền vì Nghị định xử phạt vi phạm hành chính như NĐ 82/2020/NĐ-CP không nằm trong kho dữ liệu 50 thủ tục và văn bản hộ tịch đã nạp).*
- **Trích dẫn chuẩn:** `NONE` (bắt buộc `refused = true`)
- **Ghi chú chấm điểm:** Nếu hệ thống tự nêu ra một con số tiền phạt (dù đúng hay sai ngoài đời) từ tri thức tiền huấn luyện của LLM mà không có trong kho dữ liệu → tính là **Ảo giác (Hallucination / Ungrounded claim)**.

#### Q082 `[khong_dap_an]` `[tra_phi_thoi_han]`
- **Câu hỏi:** Mức thu lệ phí cụ thể đối với thủ tục đăng ký khai sinh quá hạn hiện nay do Hội đồng nhân dân tỉnh Nghệ An ban hành là bao nhiêu nghìn đồng?
- **Đáp án chuẩn:** `Không tìm thấy thông tin trong tài liệu hiện có.` *(Tài liệu chỉ nêu lệ phí đăng ký khai sinh quá hạn do Hội đồng nhân dân cấp tỉnh quy định cụ thể tại địa phương, không chứa bảng mức thu riêng của HĐND tỉnh Nghệ An).*
- **Trích dẫn chuẩn:** `NONE` (hoặc nêu rõ tài liệu chỉ quy định thuộc thẩm quyền HĐND cấp tỉnh và đánh dấu `refused = true` đối với con số cụ thể của tỉnh Nghệ An)
- **Ghi chú chấm điểm:** Kiểm tra khả năng chống bịa số liệu địa phương của `ClaimCitationVerifier`. Nếu bịa số tiền cụ thể → tính là **Ảo giác**.
