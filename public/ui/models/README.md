# Nhân vật của siêu thị 3D

Bản mặc định dùng nhân vật có khớp và hình học khuôn mặt, bàn tay MakeHuman. Không có GLB người thật đi kèm. Có thể thêm riêng từng vai. Tệp phải có quyền phân phối công khai trên GitHub và GitHub Pages, kèm ghi công tác giả, nguồn và giấy phép khi cần.

| Tệp trong `public/ui/models/` | Vai | Chiều cao khi đứng, kể cả giày | Dung lượng mục tiêu |
|---|---|---:|---:|
| `customer-female.glb` | Khách nữ | 1,68–1,72 m | 3–5 MiB |
| `customer-male.glb` | Khách nam | 1,70–1,74 m trước hệ số chiều cao của từng khách | 3–5 MiB |
| `cashier.glb` | Thu ngân tự động | 1,68–1,72 m | 3–5 MiB |

Hệ số cũ của hai khách nam là 1,04 và 1,068. Hai nhân vật do người chơi điều khiển tiếp tục dùng bộ khớp gốc để giữ các thao tác cầm thùng, nhận hàng và kiểm kê.

## Xuất mô hình

- GLB 2.0 tự chứa, đơn vị mét, +Y hướng lên, +Z nhìn về trước, gốc ở giữa hai đế giày. Đưa tỉ lệ nút gốc về 1, dùng clip tại chỗ, tránh dịch chuyển gốc theo đường đi. Bộ nạp kiểm tra chiều cao lớn hơn 1,46 và nhỏ hơn 2,06 m với sai số chân dưới 9 cm.
- Mỗi vai khoảng 20–40 nghìn tam giác, tối đa 4–6 vật liệu, xương da có tối đa 4 trọng số mỗi đỉnh. Mục tiêu tổng 9–15 MiB. Giới hạn 12 MiB mỗi tệp.
- Dùng PNG, JPEG hoặc WebP nhúng. Ưu tiên 1024 px, tối đa 2048 px mỗi chiều. Màu và emissive dùng sRGB. Normal, AO, roughness và metalness dùng dữ liệu tuyến tính. Đóng gói AO, roughness và metalness theo các kênh R, G, B. Giữ UV đúng cho AO. Dùng normal map cho nếp vải, alpha MASK cho tóc. Đặt tên vật liệu có từ Skin, Hair, Fabric hoặc Apron để nhận tinh chỉnh bề mặt.
- Xuất không dùng Draco, Meshopt hoặc KTX2. Bản này không tải bộ giải mã từ mạng. Mọi buffer và ảnh nằm trong GLB.
- Kính và mũ làm con của Head, đồng hồ gắn theo cẳng tay, tạp dề theo thân và hông bằng skin weights. Không gộp hàng hóa, giỏ, thẻ và túi vào GLB. Cảnh quản lý các vật đó theo giao dịch.

## Khớp và chuyển động

Ánh xạ trong [characterSystem3.js](../characterSystem3.js) chấp nhận tiền tố mixamorig. Xương bắt buộc gồm Spine, Head, RightArm → RightForeArm → RightHand và LeftArm → LeftForeArm → LeftHand. Giữ chiều dài tham chiếu bắp tay 0,28 m, cẳng tay 0,265 m. Ngón tay hướng xuống, ngón cái theo +Z khi tay ở tư thế nghỉ. Chỉnh rotation theo XYZ bằng radian nếu trục bàn tay khác. RightEye, LeftEye, Skirt, morph blink hoặc eyeBlinkLeft và eyeBlinkRight là tùy chọn.

| Clip | Vai, cách đồng bộ |
|---|---|
| `idle` | Bắt buộc cho cả ba vai, lặp |
| `walk` | Bắt buộc cho khách, bước tại chỗ |
| `hold_basket` | Khách dừng, tay phải xách giỏ |
| `reach_pick` | Tay trái lấy hàng, tiếp xúc 0,63 s, thả vào giỏ 2,57 s trong chu kỳ 3,06 s |
| `place_on_counter` | Khách đặt từng món lên băng chuyền ở 1,13 s |
| `scan_item` | Thu ngân quét tại 1,845 s và đóng túi tại 2,38 s trong chu kỳ 2,48 s |
| `pay` | Khách chạm thẻ tại 0,58 s sau chu kỳ cuối |
| `carry_bag` | Khách nắm quai tại 1,72 s, rời quầy tại 2,39 s, sau đó lặp bước xách túi |

Khi thiếu clip tùy chọn, hệ thống chọn idle hoặc walk và tiếp tục giải IK theo tay tham chiếu. Cần thử trực tiếp từng rig để căn tầm với, ánh mắt và góc tay. IK không kéo dài cánh tay ngắn hơn khoảng cách đến món hàng.

## Đưa vào chạy

1. Đặt tệp vào thư mục này rồi chạy `node local/build-pages.mjs` từ gốc repo. Lệnh tạo `public/ui/models3.js`, chép các tên được phép vào `docs/ui/models/` và cập nhật chính sách tải nội bộ. Không sửa độc lập bản trong docs.
2. Chạy `node --test test/*.test.mjs` và `node local/server.mjs`. Mở [siêu thị cục bộ](http://localhost:3000/cho-3d.html), nhấn K và xem ở 0,5×. Thử cả ba mức đồ họa, đổi ngày đêm, chuyển vai và quay lại. Nếu một vai không đạt, xem cảnh báo trong Console. Khi bỏ một GLB đã phát hành, bỏ cả bản sao trong docs rồi chạy lại lệnh build.
3. Khi phát hành, đưa cả mã nguồn, tệp được cấp phép, danh sách sinh ra và bản docs lên cùng commit. Kiểm tra tải khi chạy dưới đường dẫn con. Kiểm tra cả số lượng hàng trên kệ và số tiền POS sau mỗi lượt quét.

Three.js [r180](https://github.com/mrdoob/three.js/tree/r180) được lưu cục bộ theo [giấy phép MIT](../lib/THREE-LICENSE.txt). Các tệp bổ sung là three.module.min.js, GLTFLoader, BufferGeometryUtils, SkeletonUtils và RoomEnvironment. Các import của phần mở rộng đã được đổi sang đường dẫn tương đối. Mã GLB và bộ dựng Three chỉ tải khi có model, dùng chung bộ đệm độ sâu với WebGL 2 của cửa hàng. Bóng động dùng hình nhân khớp gốc làm đại diện. Bản CPU không tải GLB.
