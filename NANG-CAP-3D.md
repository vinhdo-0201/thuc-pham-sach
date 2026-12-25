# Siêu thị 3D · Hướng dẫn và kết quả kiểm thử

Bản ngày 25/12/2026 trên `main` tiếp nối `280668e`. [Mở siêu thị 3D](https://vinhdo-0201.github.io/thuc-pham-sach/cho-3d/) rồi chọn **Vào siêu thị**. TV nằm trên quầy **02 · Trái cây**, phía trên bên phải khi nhìn từ lối vào. Bấm **Xem TV** hoặc phím **T** để xem gần. Nhấn **T**, **Esc** hoặc **Về nhân vật** để quay lại.

![Góc nhìn sau khi đi qua cửa. TV phía trên quầy Trái cây và bộ chọn tốc độ ở mép trên](xem-tv-3d.jpg)

Ảnh chụp trong Chrome với chế độ dựng CPU, video đang phát trên màn hình trong cảnh 3D. [Ảnh thử ở bản trước](kiem-thu-3d.jpg) có bốn kiểu áo MU.

## Điều khiển và tốc độ

- Kéo chuột hoặc vuốt **lên** để nhìn trần, **xuống** để cúi, **ngang** để xoay. Trên bàn phím dùng **Page Up**, **Page Down**, **J**, **L**. Nhấn **Home** để đưa góc dọc về mặc định. **C** chuyển giữa góc thứ nhất và thứ ba.
- Chọn **Tốc độ** ở mép trên của khung 3D. Trên điện thoại, nút hiển thị hệ số. **0,5×** phát chậm, **1×** bình thường, **2×** và **3×** phát nhanh. Hệ số áp dụng cho chuyển động và hoạt động trong siêu thị. TV và MP3 dùng đồng hồ riêng của trình duyệt ở 1×. Khi thoát theo dõi khách, tốc độ trở về mức trước khi theo dõi.
- Trong **Góc nhìn** có **Bảo vệ và xe đẩy**, **Dãy xe mua sắm** và **Theo dõi khách áo MU**. Nhấn **K** để theo một khách bất kỳ.

## Lấy xe và đi mua sắm

1. Chọn **Người mua** rồi nhấn **G**, bấm **Lấy xe đẩy** hoặc chạm dãy xe cạnh bảo vệ. Nhân vật tự đi tới bãi. Đứng gần bãi cũng có thể bấm **E**.
2. Chọn **Vào siêu thị**. Điều khiển bằng WASD, cần điều khiển, chạm sàn hoặc nhấn **M** và chọn quầy. Xe giữ khoảng trống để quay đầu và tìm đường tránh hàng chờ. Dùng **C** để đổi góc nhìn.
3. Chọn món rồi mở **Giỏ thử**. Xe dùng lại mô hình từng mã từ kệ, hiển thị tối đa 24 đơn vị trên hai lớp. Giỏ thử vẫn tính đủ mọi món. Mua hàng, bớt món hoặc đặt đơn sẽ cập nhật hình trong xe.
4. Nhấn **G** hoặc **Trả xe** để tự đưa xe về bãi. Nhấn **Esc** dừng tự đi. Đổi vai hoặc nhấn **R** tự trả xe, giữ các món trong giỏ. Chỉ đặt đơn mới trừ tồn của người chơi trong kho mô phỏng.

## 1. Kết quả và mức xác minh

| Trạng thái | Kết quả |
| --- | --- |
| [ĐÃ PHÂN TÍCH] | Đã đọc lịch sử gần nhất, mã nguồn, tệp khóa, quy trình Pages và định dạng mô hình. Ứng dụng chính dùng Vinext 1.0.0-beta.5, Vite 8.0.13, React 19.2.6, Next 16.3.4, Workers/D1. Máy chủ Node cục bộ dùng SQLite. Trình 3D dùng Three.js r180 nội bộ, WebGL2 cho cảnh, Three cho nhân vật GLB, có đường dựng CPU. |
| [ĐÃ CHỈNH SỬA] | Mở rộng lòng nhà từ 20,24 lên 30,24 m giữa hai tường bên, sâu 23,25 m. Diện tích trong mô hình tăng từ khoảng 471 lên 703 m². Có 9 khách mua hàng, 4 khách đẩy xe bổ sung, thu ngân, bảo vệ và nhân vật điều khiển. 8 quầy thực phẩm có 72 mã hàng thử. |
| [ĐÃ BIÊN DỊCH] | Node 24.24.0 dựng thành công GitHub Pages và ứng dụng Vinext. Kiểm tra TypeScript bằng `tsc --noEmit` đạt. |
| [ĐÃ KIỂM THỬ] | Đạt 111/111 bài Node. Đã kiểm tra cú pháp JavaScript, 346 tham chiếu mô-đun và worker tương đối ở nguồn và bản tĩnh cùng các liên kết nội bộ trên ba trang. Kho chưa khai báo lệnh lint riêng. |
| [ĐÃ KIỂM THỬ] | Trong Chrome chạy không giao diện, đã lấy xe, vào cửa, thêm hai món, thanh toán, trả xe, đổi vai, kéo chuột nhìn trần, đổi camera, theo dõi áo MU và xem TV. WebGL2 qua SwiftShader tải 10 tệp GLB và vẽ tiếp sau khi khôi phục ngữ cảnh. |
| [ĐÃ KIỂM THỬ] | Thêm, thay và gỡ tệp từ vai Nhân viên trên bản Pages chạy cục bộ. Danh sách tồn tại sau tải lại. Đã chạy lặp video mẫu 7,5 giây và MP3 thử im lặng 2,5 giây, tạm dừng độc lập và kiểm tra `playbackRate` của cả hai ở 1 khi đổi đủ bốn tốc độ. Tệp MP3 thử không đi kèm bản phát hành. |
| [ĐÃ KIỂM THỬ] | Trong Chrome, dùng MP3 im lặng để đo mức âm lượng của trình phát khi nhân vật đi qua cửa, tới quầy Trái cây, qua quầy Trứng & Gạo và ra ngoài. Đổi camera không làm đổi mức âm lượng. |
| [ĐÃ MÔ PHỎNG] | Thử lộ trình có xe đi qua tám quầy, tránh hàng chờ và về bãi với bước 1/12, 1/24 và 1/60 giây. Chiếu bốn góc TV ở tám tỷ lệ màn hình. Thử vuốt cảm ứng bằng mô phỏng trên Chrome. |
| [CHƯA KIỂM CHỨNG] | Chưa đo FPS và bộ nhớ GPU trên máy thật, chưa chạy video nhiều giờ hoặc kiểm tra mọi bộ giải mã trên điện thoại. |
| [CÒN TỒN TẠI LỖI] | Chưa ghi nhận bài kiểm thử thất bại trong bộ trên. Giới hạn phạm vi mô phỏng được nêu ở mục 7. |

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

Các thay đổi tiếp theo sau `280668e` gồm `pushCart3.js` cho thao tác lấy, đẩy và trả xe, `carts3.js` và `market3.js` để vẽ hàng từ giỏ. `plan3.js`, `motion3.js`, `navigation3.js` và `crowd3.js` tính khoảng trống khi có xe. `characterSystem3.js` dùng rig GLB cho người mua. `tour3.js` và `tour3.css` bổ sung nút, phím tắt và góc nhìn. `jersey3.js` hạ tên áo dưới phần tóc dài. `local/sync-media.mjs` và `package.json` tự đồng bộ danh sách trước khi chạy Vinext. `test/push-cart.test.mjs` kiểm tra đường đi, va chạm, dữ liệu và chuyển vai.

Trong bản hoàn thiện, `media3.js` và `market3.js` chuyển TV từ sau quầy sang phía trên quầy Trái cây, dời dây đèn và đèn thả chắn tầm nhìn. `views3.js` tách độ cao camera khỏi góc ngẩng. `tour3.js` và `tour3.css` nhận thao tác vuốt dọc, phím T và bộ chọn tốc độ. `watch3.js` chỉ nhân bước thời gian mô phỏng. `deviceMedia3.js` quản lý tệp cục bộ bằng IndexedDB và giải phóng địa chỉ tạm. `local/build-pages.mjs` cho phép trình phát 3D đọc tệp cục bộ. `test/camera-media.test.mjs`, `test/upgrade-3d.test.mjs` và `test/shopping.test.mjs` kiểm tra các thay đổi này.

## 4. Đổi tên áo, video và nhạc

Sửa [manutdKits3.js](public/ui/manutdKits3.js). Thay `name` và `number`, giữ nguyên `id` và `role`. Đây là chữ trên áo của khách mô phỏng. Góc **Theo dõi khách áo MU** cho đổi người và xem cả hai mặt.

| Áo | Hành vi đầu lượt |
| --- | --- |
| CANTONA 7 | Áo đỏ, xách giỏ tới rau củ |
| BECKHAM 7 | Áo đỏ retro, giày đỏ trắng, ghé quầy lạnh hải sản |
| ROONEY 10 | Áo kem, chai nước bên giỏ, lấy một món rồi tới thu ngân |
| SCHOLES 18 | Áo đỏ viền vàng, đeo túi chéo, đi dọc mặt tiền |

### Thử tệp riêng trong trình duyệt

1. Chọn **Nhân viên → Thêm nhạc & video**. Nhấn **Thêm video** hoặc **Thêm nhạc** và chọn một hay nhiều tệp. Tệp đầu tiên sẽ phát nếu trình duyệt cho phép.
2. Dùng danh sách của từng kênh hoặc nút trước và sau để đổi tệp. Mục **Trên máy** là tệp riêng của trình duyệt. Thêm lại cùng tên sẽ thay bản riêng trước đó. **Gỡ** loại bản riêng khỏi danh sách và bộ nhớ của trang, giữ nguyên tệp gốc trên máy.
3. Đổi về **Người mua** để tiếp tục đi chợ. Các nút thêm và gỡ sẽ ẩn. Các kênh đang phát vẫn chạy. Nếu tải lại trang, có thể cần nhấn **Phát** để bật nhạc.

Tệp lưu trong IndexedDB của trình duyệt hiện tại. Ai dùng cùng hồ sơ trình duyệt trên máy đó đều có thể xem chúng. Nếu trình duyệt chặn lưu hoặc hết chỗ, tệp vẫn có thể phát tạm trong trang hiện tại. Xóa dữ liệu trang sẽ xóa danh sách riêng. Không có API tải tệp lên máy chủ từ vai mô phỏng.

### Phát hành nội dung chung cho mọi khách

1. Chọn **Nhân viên → Thêm nhạc & video**. Trong phần **Phát chung qua GitHub**, mở [Đăng nhạc](https://github.com/vinhdo-0201/thuc-pham-sach/upload/main/docs/media/music) để thêm MP3 vào [docs/media/music](docs/media/music), hoặc [Đăng video](https://github.com/vinhdo-0201/thuc-pham-sach/upload/main/docs/media/tv) để thêm video vào [docs/media/tv](docs/media/tv).
2. Dùng tài khoản GitHub có quyền ghi, chọn tệp và xác nhận **Commit changes** vào `main`. Vai nhân viên trong mô phỏng không cấp quyền ghi GitHub. Mọi tệp đăng vào kho đều công khai. Chỉ đăng nội dung bạn có quyền chia sẻ. Ưu tiên MP4 H.264/AAC. Đặt số 01, 02 ở đầu tên để sắp xếp. Video riêng sẽ thay phim mẫu `Cho-tuoi.mp4` trong danh sách. Đã nhận tệp nhạc 01.mp3.
3. Chờ GitHub Pages triển khai rồi chọn **Làm mới**. Trang 3D đang mở ở thẻ hiện hành tự kiểm tra lại sau mỗi 5 phút. Trình phát đọc tên tệp từ GitHub và phát tệp từ chính GitHub Pages. Khi GitHub giới hạn truy vấn, trang dùng danh sách đã lưu hoặc `docs/media/playlist.json` của bản dựng gần nhất. Mỗi người có thể điều khiển phát riêng. Không đồng bộ từng giây giữa các thiết bị.

Khi chạy cục bộ, chép vào [public/media/tv](public/media/tv) hoặc [public/media/music](public/media/music). Với Vinext, `npm run dev` và `npm run build` tự tạo lại `public/media/playlist.json`. Lệnh `npm run build:pages` cập nhật cả danh sách dự phòng từ các tệp công khai. Dùng tên khác với tệp nguồn để tránh bị ghi đè khi dựng lại.

### Video trên TV 3D

Trình phát giữ nguyên tỷ lệ video ngang, vuông hoặc dọc. TV và trình chọn tệp riêng cùng nhận 62 đuôi tệp trong [videoFormats3.js](public/ui/videoFormats3.js). Đuôi MP4 có thể chứa H.264, H.265 hoặc các chuẩn hình khác. Khả năng phát phụ thuộc vào bộ giải mã của thiết bị.

- Nếu có bản tương thích cho đúng nội dung video, TV đọc bản đó từ `docs/media/compat`. Khi thay tệp cùng tên, TV kiểm tra mã đối tượng Git để tránh phát bản cũ. Tên có dấu và dấu cách được giữ nguyên.
- Với tệp khác, trình duyệt thử phát gốc. Nếu không đọc được hoặc chỉ có âm thanh mà thiếu hình, TV tự thử chuyển trong một worker trên thiết bị. Nút **Sửa lỗi hình hoặc tiếng** chạy chuyển đổi thủ công khi bản gốc bị lỗi. Có thể hủy hoặc đổi video trong lúc chờ. Danh sách giữ tối đa hai bản chuyển trong bộ nhớ tạm.
- Lần đầu cần chuyển, worker tải bộ giải mã [FFmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) `@ffmpeg/core 0.12.10` từ jsDelivr hoặc unpkg, khoảng 32 MB, kiểm tra tính toàn vẹn trước khi chạy. Tệp riêng nằm trên máy người dùng. Bộ chuyển có thể không đọc được tệp hỏng, có DRM, cần bộ giải mã đặc biệt hoặc vượt bộ nhớ thiết bị.
- Với video dài, có thể chuẩn bị sẵn MP4 H.264/AAC trên máy có FFmpeg. Từ gốc kho đã cập nhật, chạy `node local/prepare-tv.mjs "ten-video.mkv"`, rồi đưa `docs/media/playlist.json` và bản MP4 mới trong `docs/media/compat` lên cùng nhánh. Bỏ tham số để chuẩn bị cả thư mục. Khi gỡ nội dung công khai, kiểm tra cả bản tương thích và các tên trùng nội dung.

**[ĐÃ KIỂM THỬ]** Chrome chạy không giao diện đã hiện video dọc HEVC của người dùng bằng bản MP4 H.264/AAC chuẩn bị sẵn, tua gần cuối và tự lặp ở tốc độ thường khi mô phỏng 3×. Đã thử bộ chuyển trong trình duyệt với mười tệp mẫu gồm MP4/HEVC, AVI, FLV, MKV, MOV, MPG, OGV, TS, WebM và WMV. Chưa thử trực tiếp trên Cốc Cốc của người dùng.

### Nghe nhạc trong siêu thị

TV khởi động ở chế độ tắt tiếng. Nhạc thử phát sau thao tác đầu tiên. Khi nhân vật ở ngoài, cả hai kênh đều im lặng. Đi vào trong và đến gần TV để nghe to hơn. Thanh âm lượng đặt mức tối đa cho từng kênh. Thay đổi góc nhìn hoặc tốc độ mô phỏng không ảnh hưởng tới tốc độ phát. Nếu trình duyệt chặn tự phát, mở **TV & nhạc** rồi nhấn **Phát** ở nhạc nền.

Từng kênh mặc định lặp một tệp. Khi có nhiều tệp, nhấn **Lặp một tệp** để chuyển sang **Lặp danh sách**. Trình phát căn trọn khung, có thể có viền đen. Mặt TV dùng texture 960 × 540. Mã không chặn theo thời lượng, nhưng codec, bộ giải mã, dung lượng lưu trữ và giới hạn nơi triển khai vẫn áp dụng.

Quyền phát hành nội dung chung phụ thuộc quyền ghi thư mục, kho Git và nhánh phát hành. Chỉ cấp các quyền này cho quản trị viên phụ trách. Vai Nhân viên trong trò mô phỏng không cấp quyền ghi. Khách truy cập có thể đọc các tệp đã phát hành. Chỉ dùng nội dung được phép chia sẻ.

## 5. Phần được bảo toàn

Giữ 33 sản phẩm gốc, ảnh và mô hình hiện hữu, quyền người mua/nhân viên, giỏ, đơn thử, nhập hàng, kiểm kê, quét hàng, thanh toán, phím tắt, bản đồ, góc nhìn thứ nhất và phần đăng nhập, dữ liệu, đơn hàng thật. Giá và tồn của 39 món mới chỉ dùng trong mô phỏng. Không sửa dữ liệu sản xuất.

## 6. Nguồn

[So sánh với bản gốc](https://github.com/vinhdo-0201/thuc-pham-sach/compare/525485b25e2ea627f8afbab2d8b716ea9116b90b...main) · [Mã cảnh và giao diện](public/ui/) · [Các bộ kiểm thử](test/). Bản nâng cấp kế thừa `ed71007`, `c60302c` và `280668e`.

## 7. Hạn chế cần kiểm tiếp

Bốn khách xe đẩy đi theo hai đường vòng, có hàng minh họa trong xe. Chín khách cũ thực hiện quy trình chọn hàng và thanh toán. Xe đẩy không tự trừ tồn. Tủ có kính và tay nắm, khách ghé nhìn và với lấy hàng ở kệ lạnh hở. Chưa có hoạt ảnh kéo cánh kính. Ảnh của 39 mặt hàng mới là minh họa. Kiểm thử khớp và đường đi không chứng minh mọi tư thế đều hết xuyên hình. Nên thử phát liên tục bằng tệp thực tế và kiểm tra giới hạn lưu trữ trên các máy dùng để trình diễn.

## 8. Chạy, dựng và hoàn tác

Dùng Node 24. Mở hai cửa sổ dòng lệnh nếu cần chạy kiểm thử khi máy chủ còn mở.

```bash
git clone --branch main https://github.com/vinhdo-0201/thuc-pham-sach.git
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

Các lệnh ghi tệp trên chỉ áp dụng khi đã thêm nội dung muốn công khai. Pages dùng thư mục `/docs` trên nhánh phát hành. Trang 3D nằm ở `/thuc-pham-sach/cho-3d/`. Có thể dùng `npm run build:pages` để dựng thư mục này.

Ứng dụng Vinext đầy đủ cần mạng tải gói và môi trường tương ứng.

```bash
npm run install:ci
node_modules/.bin/tsc --noEmit
npm run build
```

Để kiểm tra bản trước khi thêm xe cho người chơi, dùng `git switch -c xem-ban-cu 280668e`. Để hoàn tác cả đợt nâng cấp trên một nhánh riêng, kiểm tra cây làm việc sạch, tìm đúng commit bổ sung xe trên `main` rồi chạy các lệnh sau. Kiểm tra danh sách commit trước khi hoàn tác. Không cần ghi đè lịch sử.

```bash
git log --oneline 525485b..main
git switch -c hoan-tac-3d main
xe=$(git log -1 --format=%H -- public/ui/pushCart3.js)
git log --oneline 525485b.."$xe"
# Chỉ tiếp tục nếu danh sách đúng bốn commit của đợt nâng cấp.
git revert --no-commit 525485b.."$xe"
git diff --cached --stat
git commit -m "Hoàn tác đợt nâng cấp siêu thị 3D"
```

Nếu gặp xung đột, xử lý rồi tiếp tục hoặc dùng `git revert --abort`.
