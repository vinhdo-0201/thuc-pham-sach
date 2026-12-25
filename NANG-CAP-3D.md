# Siêu thị 3D · Hướng dẫn và kết quả kiểm thử

Nhánh `upgrade/pho-viet-mu-3d` phát triển từ `525485b` ngày bàn giao 25/12/2026. Mở **Góc nhìn** để xem **Bảo vệ và xe đẩy**, **Dãy xe mua sắm**, **Theo dõi khách áo MU** hoặc **Xem TV**. Dùng **Về nhân vật** hoặc Esc để tiếp tục đi mua hàng.

![Hình thử từ cảnh 3D và bốn mô hình mặc áo](kiem-thu-3d.jpg)

Các hình trên được dựng bằng CPU. Cảnh dùng nhân vật dự phòng, riêng hai ảnh áo dùng trực tiếp các lưới GLB đã gắn xương. Hình trên TV là một khung hình giải mã từ video mẫu.

## 1. Kết quả và mức xác minh

| Trạng thái | Kết quả |
| --- | --- |
| [ĐÃ PHÂN TÍCH] | Đã đọc lịch sử gần nhất, mã nguồn, tệp khóa, quy trình Pages và định dạng mô hình. Ứng dụng chính dùng Vinext 1.0.0-beta.5, Vite 8.0.13, React 19.2.6, Next 16.3.4, Workers/D1. Máy chủ Node cục bộ dùng SQLite. Trình 3D dùng Three.js r180 nội bộ, WebGL2 cho cảnh, Three cho nhân vật GLB, có đường dựng CPU. |
| [ĐÃ CHỈNH SỬA] | Mở rộng lòng nhà từ 20,24 lên 30,24 m giữa hai tường bên, sâu 23,25 m. Diện tích trong mô hình tăng từ khoảng 471 lên 703 m². Có 9 khách mua hàng, 4 khách đẩy xe bổ sung, thu ngân, bảo vệ và nhân vật điều khiển. 8 quầy thực phẩm có 72 mã hàng thử. |
| [ĐÃ BIÊN DỊCH] | Đã dựng lại bản tĩnh trong `docs` bằng Node 24.24.0. Cả ba cặp shader cảnh, bóng và quầng sáng biên dịch và liên kết được qua OpenGL ES 3.2 Mesa llvmpipe. |
| [ĐÃ KIỂM THỬ] | 93/93 bài Node đạt. Đã kiểm cú pháp JS/MJS, tra 320 đường dẫn nhập mô-đun tương đối ở hai cây nguồn và bản tĩnh, thử giải nén gói cục bộ. HTTP cục bộ trả 200 cho trang và danh sách, 206 cho đầu/cuối phim, 416 cho vùng vượt tệp, 405 cho POST, PUT, DELETE tới đường dẫn phim. |
| [ĐÃ MÔ PHỎNG] | Thử chuyển động trong 5 phút ở bước 1/6, 1/24 và 1/60 giây. Kiểm tra góc máy 16:9 và 390 × 690, đường xe hai bên, hai cổ tay, UV áo, kiểm kê 72 mã và sự kiện kết thúc/tua/lỗi trên hai phần tử media giả lập. Box3 tổng hợp 9 cụm quầy có sai lệch chân đế dưới 0,001 m. |
| [CHƯA KIỂM CHỨNG] | Trang Pages đang chạy mở được trên Chrome và vẫn dùng giao diện cũ. Chưa triển khai nhánh mới lên trang công khai. Chưa đo FPS, bộ nhớ GPU, khôi phục ngữ cảnh trên thiết bị, hoặc phát MP3 và video dài đồng thời trong trình duyệt thật. |
| [CÒN TỒN TẠI LỖI] | Bản dựng ứng dụng đầy đủ bằng npm bị chặn vì thiếu Vinext. Bộ nhớ đệm cài đặt ngoại tuyến thiếu gói zod. Dự án không khai báo lệnh lint hay typecheck riêng. Chưa xác nhận TypeScript toàn ứng dụng. |

## 2. Vấn đề ở bản gốc và phương án chọn

1. Khách đã có xương và hoạt ảnh, nhưng trang phục cố định. Áo in chung cả hai mặt dễ bị ngược chữ. Tách nửa trước và sau theo tam giác, giữ nguyên trọng số xương.
2. Một số ô kệ lặp cùng mã. Dùng chín vị trí mỗi quầy, thêm nhãn, chủng loại và dáng bao bì.
3. Lối đi sát tường thiếu chỗ quay xe. Dời tường, đèn, trần, tủ và giới hạn di chuyển, giữ trục quầy ở giữa.
4. Hàng xe cũ là vật trang trí. Dựng bãi xe có biển, chỗ bảo vệ và hai đường vòng có điểm dừng tránh người.
5. Góc xa thiếu chiều sâu. Dùng nhà liền kề, vỉa hè, xe máy, đèn, cây, sương và bầu trời.
6. Chỉ có hai thời điểm chiếu sáng. Bổ sung chiều vàng, đồng bộ màu nhân vật và cảnh.
7. Khó quan sát một nhân vật cụ thể hoặc chi tiết trên cao. Bổ sung góc đặt sẵn, đổi mặt áo, giới hạn xoay và cắt vật chắn.
8. Trang tĩnh không đọc được danh sách thư mục và trình phát cũ không có luồng TV. Sinh danh sách khi dựng Pages, đọc trực tiếp khi chạy cục bộ và cập nhật texture của màn hình khi cần.

Điểm kỹ thuật dự kiến theo thang 5, không phải số đo hiệu năng. Điểm cao ở cột rủi ro nghĩa là ít rủi ro.

| Phương án | Chân thực 35% | Độ mượt 30% | Ít rủi ro 20% | Bảo trì 15% | Tổng |
| --- | ---: | ---: | ---: | ---: | ---: |
| Giữ GLB, áo Canvas, ghép hình học và dựng trực tiếp | 5 | 4 | 4 | 4 | 4,35 |
| Dựng lại toàn bộ người bằng hình học | 3 | 4 | 3 | 3 | 3,30 |
| Thay hệ dựng và thêm hậu kỳ toàn màn hình | 5 | 2 | 2 | 3 | 3,20 |

Chọn phương án đầu. Dùng lại PMREM, RoomEnvironment, ACES, bóng có bộ đệm, bộ điều khiển xoay sẵn có, hoạt ảnh và cơ chế dự phòng. Bốn khách đẩy xe dùng lại rig với màu áo riêng. Bảo vệ dùng khớp phân cấp. Không thêm gói npm hay tải tài sản 3D từ website khác.

## 3. Thay đổi theo tệp

Các mô-đun 3D dưới đây ở `public/ui/`. Bản tương ứng ở `docs/ui/` do chương trình dựng tạo ra, gồm cả thay đổi phiên bản trong các lệnh import.

| Tệp | Trước → sau |
| --- | --- |
| `plan3.js`, `navigation3.js`, `life3.js` | Sàn hẹp → hai lối bên, vùng chặn bãi xe và chốt bảo vệ, hãm tránh người và điều chỉnh chân tại lối vào. |
| `market3.js`, `storeEnvironment3.js`, `shelf3.js` | Kệ và tủ cũ → mở rộng mặt bằng, tăng tủ, cân điện tử, chân kê, nhãn, sọt và vị trí hàng. |
| `assortment3.js`, `store3.js`, `demo3.js` | 33 mã → thêm 39 mã thử, hình minh họa nội bộ, đồng bộ chi tiết hàng và giỏ. |
| `arrival3.js`, `street3.js` | Cửa kính và xe tĩnh → mái sọc, mặt đường, nhà phố, cây xanh, biển và xe máy. |
| `carts3.js`, `people3.js`, `characterSystem3.js` | Giỏ xách → thêm bảo vệ ngồi, sáu xe chờ, bốn khách đẩy xe với hai tay bám thanh ngang, tái sử dụng GLB. |
| `manutdKits3.js`, `jersey3.js` | Màu áo có sẵn → bốn kiểu áo, huy hiệu tự vẽ, chữ số, giày và phụ kiện. |
| `crowd3.js`, `timing3.js`, `watch3.js` | Theo dõi tuần tự → thêm hành vi đầu lượt, lọc khách MU và đảo góc quan sát. |
| `mesh3.js`, `lighting3.js`, `render3.js` | Hai trạng thái sáng → ba thời điểm, vật liệu phố, bóng, cập nhật khung hình TV và đường dựng CPU. |
| `views3.js`, `tour3.js`, `tour3.css` | Camera cũ → góc nhanh, chọn bằng tia, điều khiển phát, dừng khi mất WebGL và tạo lại trình dựng sau khôi phục. |
| `media3.js`, `public/media/` | Thêm TV 4,64 × 2,61 m, nhạc và danh sách độc lập, phim minh họa tại chỗ. |
| `local/media.mjs`, `local/server.mjs`, `local/build-pages.mjs`, `local/bundle.mjs` | Tệp tĩnh → quét thư mục, phục vụ theo khoảng byte, xuất Pages, loại nhạc và video cá nhân khỏi gói mã cục bộ. |
| `app/page.tsx`, `public/index.html`, `public/cho-3d.html`, `shop.js` | Cập nhật phiên bản tải trang và đường dẫn tài nguyên. |
| `test/tour.test.mjs`, `test/inspection.test.mjs`, `test/upgrade-3d.test.mjs` | Mở rộng kiểm kê và kiểm thử bộ phát, tay lái, camera, trang phục và thư mục. |

## 4. Đổi tên áo, video và nhạc

Sửa [manutdKits3.js](public/ui/manutdKits3.js). Thay `name` và `number`, giữ nguyên `id` và `role`. Đây là chữ trên áo của khách mô phỏng. Góc **Theo dõi khách áo MU** cho đổi người và xem cả hai mặt.

| Áo | Hành vi đầu lượt |
| --- | --- |
| CANTONA 7 | Áo đỏ, xách giỏ tới rau củ |
| BECKHAM 7 | Áo đỏ retro, giày đỏ trắng, ghé quầy lạnh hải sản |
| ROONEY 10 | Áo kem, chai nước bên giỏ, lấy một món rồi tới thu ngân |
| SCHOLES 18 | Áo đỏ viền vàng, đeo túi chéo, đi dọc mặt tiền |

Quản trị viên chép thủ công vào [public/media/tv](public/media/tv) hoặc [public/media/music](public/media/music). Video nhận MP4, M4V, WebM. Nên dùng MP4 H.264/AAC. Nhạc nhận MP3. Có thể đánh số 01, 02 để sắp xếp. Khi có video riêng, hệ thống bỏ qua `Cho-tuoi.mp4` dài 7,5 giây. Chưa kèm bản nhạc nào.

Cục bộ, tải lại trang để nhận tệp mới. Trên Pages, chạy lệnh dựng rồi chuyển cả thư mục `docs/media` đã cập nhật lên nhánh phát hành. Nếu triển khai ứng dụng chính cũng cần cập nhật `public/media/playlist.json`. Không chỉnh thủ công bản trong `docs`.

TV tự thử phát tắt tiếng. Mở **TV & nhạc**, nhấn **Phát** ở nhạc nền để nghe song song. Từng kênh mặc định lặp một tệp. Khi có nhiều tệp, nhấn **Lặp một tệp** để chuyển sang **Lặp danh sách**. Trình phát căn trọn khung, có thể có viền đen. Mặt TV dùng texture 960 × 540. Mã không chặn theo thời lượng, nhưng codec, bộ giải mã, dung lượng lưu trữ và giới hạn nơi triển khai vẫn áp dụng.

Không có nút, biểu mẫu hay API tải lên. Quyền thêm phụ thuộc quyền ghi thư mục, kho Git và nhánh phát hành. Chỉ cấp các quyền này cho quản trị viên phụ trách. Vai Nhân viên trong trò mô phỏng không cấp quyền ghi. Khách truy cập có thể đọc các tệp đã phát hành. Chỉ dùng nội dung được phép chia sẻ.

## 5. Phần được bảo toàn

Giữ 33 sản phẩm gốc, ảnh và mô hình hiện hữu, quyền người mua/nhân viên, giỏ, đơn thử, nhập hàng, kiểm kê, quét hàng, thanh toán, phím tắt, bản đồ, góc nhìn thứ nhất và phần đăng nhập, dữ liệu, đơn hàng thật. Giá và tồn của 39 món mới chỉ dùng trong mô phỏng. Không sửa dữ liệu sản xuất.

## 6. Nguồn

[So sánh với bản gốc](https://github.com/vinhdo-0201/thuc-pham-sach/compare/525485b25e2ea627f8afbab2d8b716ea9116b90b...upgrade/pho-viet-mu-3d) · [Mã cảnh và giao diện](public/ui/) · [Kiểm thử](test/upgrade-3d.test.mjs). Hai mốc mã chính là `ed71007` và `c60302c`.

## 7. Hạn chế cần kiểm tiếp

Bốn khách xe đẩy đi theo hai đường vòng, có hàng minh họa trong xe. Chín khách cũ thực hiện quy trình chọn hàng và thanh toán. Xe đẩy không tự trừ tồn. Tủ có kính và tay nắm, khách ghé nhìn và với lấy hàng ở kệ lạnh hở. Chưa có hoạt ảnh kéo cánh kính. Ảnh của 39 mặt hàng mới là minh họa. Kiểm thử khớp và đường đi không chứng minh mọi tư thế đều hết xuyên hình. Nên thử phát liên tục bằng tệp thực tế, thay đổi kích thước, đổi nhanh góc máy, mất/khôi phục WebGL trên điện thoại và laptop trước khi phát hành.

## 8. Chạy, dựng và hoàn tác

Dùng Node 24. Mở hai cửa sổ dòng lệnh nếu cần chạy kiểm thử khi máy chủ còn mở.

```bash
git clone --branch upgrade/pho-viet-mu-3d https://github.com/vinhdo-0201/thuc-pham-sach.git
cd thuc-pham-sach
node local/server.mjs
```

Mở [trang thử cục bộ](http://localhost:3000/cho-3d.html). Máy chủ này không yêu cầu cài thêm gói. Với GitHub Pages, chạy từ gốc kho mã.

```bash
node local/build-pages.mjs
node --test test/*.test.mjs
git status --short
git add public/media docs/media
git diff --cached --stat
git commit -m "Cập nhật nội dung TV và nhạc"
git push origin HEAD
```

Các lệnh ghi tệp trên chỉ áp dụng khi đã thêm nội dung muốn công khai. Để phát hành Pages theo cấu hình hiện có, xét duyệt và hợp nhất nhánh nâng cấp vào nhánh phát hành dùng thư mục `/docs`. Trang 3D nằm ở `/thuc-pham-sach/cho-3d/`. Nhánh nâng cấp riêng chưa thay đổi bản công khai.

Ứng dụng Vinext đầy đủ cần mạng tải gói và môi trường tương ứng.

```bash
npm run install:ci
npm run build
```

Để kiểm tra bản gốc trên một nhánh riêng, dùng `git switch -c xem-ban-cu 525485b`. Để hoàn tác hai thay đổi mã trên nhánh có lịch sử tương ứng, bắt đầu từ cây làm việc sạch và tạo nhánh mới.

```bash
git switch -c hoan-tac-3d
git revert --no-commit c60302c ed71007
git diff --cached --stat
git commit -m "Hoàn tác nâng cấp siêu thị 3D"
```

Nếu đã gộp bằng squash, hoàn tác commit squash thực tế thay cho hai mã trên. Nếu có xung đột, kiểm tra kỹ hoặc dùng `git revert --abort` khi thao tác đang diễn ra. Không cần ghi đè lịch sử.
