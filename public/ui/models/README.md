# Nhân vật của siêu thị 3D

Cửa hàng có **9 khách tự mua hàng và 1 thu ngân**. Mỗi khách dùng một tệp GLB riêng. Các nhân vật được tạo từ hình thái người trưởng thành của MakeHuman, không mô phỏng danh tính cụ thể. Cấu hình [profiles.py](../../../local/characters/profiles.py) điều chỉnh tuổi, tỷ lệ thân, gò má, hàm, mũi, miệng và mắt trước khi khớp tóc và trang phục.

Thứ tự dưới đây trùng với danh sách khách trong [assetLoader3.js](../assetLoader3.js). Chiều cao được đo ở tư thế gốc, gồm giày và tóc. Khi vào cửa hàng, nhân vật còn được điều chỉnh tỉ lệ theo [market3.js](../market3.js).

| Tệp | Đặc điểm | Trang phục | Cao | MiB | Tam giác |
|---|---|---|---:|---:|---:|
| [customer-female.glb](customer-female.glb) | Tóc ngắn lệch mái | Áo đỏ chấm bi, quần jean | 1,73 m | 1,70 | 34.586 |
| [customer-male.glb](customer-male.glb) | Tóc ngắn vuốt ngược | Áo thun sọc ngang xanh trắng | 1,72 m | 1,65 | 33.142 |
| [customer-mai.glb](customer-mai.glb) | Tóc bob dài ngang vai, màu tro | Sơ mi sọc vàng, chân váy | 1,71 m | 1,53 | 28.308 |
| [customer-an.glb](customer-an.glb) | Tóc nâu cắt ngắn, đeo kính | Sơ mi xanh thẫm sơ vin | 1,73 m | 1,81 | 41.206 |
| [customer-linh.glb](customer-linh.glb) | Tóc buộc đuôi ngựa, đeo kính | Áo xanh ngọc, quần short jean | 1,71 m | 1,80 | 35.568 |
| [customer-minh.glb](customer-minh.glb) | Tóc đen chải lệch | Com lê xanh đậm và cà vạt | 1,72 m | 1,58 | 36.346 |
| [customer-vy.glb](customer-vy.glb) | Tóc tết bím, đeo kính | Sơ mi sọc dọc xanh trắng | 1,71 m | 1,77 | 32.082 |
| [customer-khoa.glb](customer-khoa.glb) | Tóc xoăn ngắn | Áo khoác xanh ô liu có túi hộp | 1,74 m | 1,55 | 29.752 |
| [customer-thu.glb](customer-thu.glb) | Tóc dài màu nâu đỏ | Áo dài tay màu cam đất | 1,71 m | 1,47 | 28.728 |
| [cashier.glb](cashier.glb) | Thu ngân đội mũ xanh | Áo trắng và yếm xanh | 1,71 m | 1,62 | 35.466 |

Tổng dung lượng tệp là 17.288.296 byte (16,49 MiB). WebGL 2 tải tối đa ba vai cùng lúc từ chính trang web, ưu tiên thu ngân và hai khách đầu. Mỗi vai chuyển từ hình nhân dự phòng sang GLB khi sẵn sàng. Nếu một tệp bị lỗi, các vai khác vẫn hiển thị bình thường. Bản CPU và hai vai người chơi giữ hệ khớp gốc.

Da dùng bản đồ màu 1536 px, bản đồ pháp tuyến và độ nhám 512 px cùng bóng ở hốc mắt, mũi và cổ tính trên hình học. Tóc dùng thẻ có mặt nạ alpha. Đuôi tóc dài có thêm trọng số từ cột sống để chuyển động theo vai. Vải dùng ảnh màu 1024 px và bản đồ vật liệu 512 px. Hình dạng bổ sung `stride` trên váy được điều khiển theo góc hai đùi. Các phần trên cùng một người chia sẻ ma trận xương đã tải lên GPU.

## Nguồn và quyền sử dụng

- [Dữ liệu MakeHuman hm08](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) cung cấp `3dobjs/base.obj`, `rigs/default.mhskel`, `rigs/default_weights.mhw`, các hình thái `asian-{female,male}-{young,old}`, các nhóm `head`, `chin`, `cheek`, `nose`, `mouth`, `eyes` cùng biểu cảm `mouth-corner-puller`, `eye-left-closure` và `eye-right-closure`. Các tác giả gồm Manuel Bastioni, Data Collection AB, Joel Palmius và Jonas Hauquier.
- [Bộ MakeHuman System Assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) của MakeHuman Community cung cấp da `{young,middleage}_asian_{female,male}`, mắt `high-poly` với ảnh `brown` và `brownlight`, mi `eyelashes01`, bộ lông mày, tóc, quần áo và giày. Tên từng mẫu được ghi trong [profiles.py](../../../local/characters/profiles.py). Số lông mày và giày lần lượt ứng với tên như `eyebrow003` và `shoes05`.
- Tất cả tài nguyên MakeHuman được dùng ở đây đều được phát hành theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Xem [chính sách giấy phép của MakeHuman](https://static.makehumancommunity.org/about/license.html). Danh sách trong `packs/makehuman_system_assets.json` của gói nguồn ghi giấy phép của từng mục.
- Dự án tự căn lại tỷ lệ cơ thể, quần áo và màu đồng phục, ghép xương, tạo các clip từ chuyển động mua hàng. Mũ xanh, kính và đồng hồ dùng lại thiết kế có trong [people3.js](../people3.js). Các ảnh và bộ đệm đều được nhúng trong GLB. Không cần kết nối MakeHuman khi chạy.

## Tạo lại GLB từ dữ liệu gốc

Có thể chạy website ngay bằng các tệp có sẵn. Chỉ cần thực hiện phần này khi muốn thay đổi hình học hoặc xuất lại clip.

1. Tải bản MakeHuman ở commit liên kết bên trên và giải nén bộ System Assets CC0 vào một thư mục khác, bên ngoài repo. SHA-256 của tệp ZIP dùng cho bản này là `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`.
2. Dùng Node.js 24 và Python 3.12. Bản xuất được kiểm tra với NumPy 2.3.5, SciPy 1.17.0 và Pillow 13.0.0.
3. Chạy các lệnh sau từ gốc dự án với hai đường dẫn đã thay bằng thư mục thực tế. Lệnh đầu ghi đè cả mười GLB trong `public/ui/models/`.

```sh
python -B local/characters/build.py /path/to/makehuman/data /path/to/unpacked-system-assets
node local/build-pages.mjs
node --test test/*.test.mjs
```

Có thể thêm `--only mai linh` vào cuối lệnh Python để xuất lại riêng hai người. Hai khóa `female` và `male` giữ tên tệp cũ cho hai khách đầu.

Bộ xuất trong [local/characters](../../../local/characters/) đọc trọng số của MakeHuman, chỉnh trang phục theo các đỉnh tham chiếu trong tệp mhclo và lấy mẫu chuyển động ở khoảng 24 khung hình/giây. Mỗi vai có 49 xương. Dấu `marketRig: 1` trên Hips dành riêng cho bộ xương có tỷ lệ và hướng khớp trùng với các khớp điều khiển trong cửa hàng. Không thêm dấu này vào một rig khác. Khi chạy, hệ thống dùng pha bước chân thật, vị trí mặt sàn, hướng nhìn và điểm chạm của từng sản phẩm để hiệu chỉnh kết quả từ AnimationMixer.

## Nếu thay bằng mô hình khác

- GLB 2.0 tự chứa, đơn vị mét, +Y hướng lên, +Z nhìn về trước, gốc ở giữa hai đế giày. Đưa tỉ lệ nút gốc về 1, dùng clip tại chỗ, tránh dịch chuyển gốc theo đường đi. Bộ nạp kiểm tra chiều cao lớn hơn 1,46 và nhỏ hơn 2,06 m với sai số chân dưới 9 cm.
- Mỗi vai khoảng 20–45 nghìn tam giác, ưu tiên ít vật liệu dùng chung, xương da có tối đa 4 trọng số mỗi đỉnh. Ưu tiên dưới 2 MiB mỗi người để hạn chế lưu lượng khi tải đủ 10 vai. Giới hạn 12 MiB mỗi tệp.
- Dùng PNG, JPEG hoặc WebP nhúng. Ưu tiên 1024 px, tối đa 2048 px mỗi chiều. Màu và emissive dùng sRGB. Normal, AO, roughness và metalness dùng dữ liệu tuyến tính. Đóng gói AO, roughness và metalness theo các kênh R, G, B. Giữ UV đúng cho AO. Dùng normal map cho nếp vải, alpha MASK cho tóc. Đặt tên vật liệu có từ Skin, Hair, Fabric hoặc Apron để nhận tinh chỉnh bề mặt.
- Xuất không dùng Draco, Meshopt hoặc KTX2. Bản này không tải bộ giải mã từ mạng. Mọi buffer và ảnh nằm trong GLB.
- Kính và mũ làm con của Head, đồng hồ gắn theo cẳng tay, tạp dề theo thân và hông bằng skin weights. Không gộp hàng hóa, giỏ, thẻ và túi vào GLB. Cảnh quản lý các vật đó theo giao dịch.

## Khớp và chuyển động

Ánh xạ trong [characterSystem3.js](../characterSystem3.js) chấp nhận tiền tố mixamorig. Xương bắt buộc gồm Spine, Head, RightArm → RightForeArm → RightHand và LeftArm → LeftForeArm → LeftHand. Giữ chiều dài tham chiếu bắp tay 0,28 m, cẳng tay 0,265 m. Ngón tay hướng xuống, ngón cái theo +Z khi tay ở tư thế nghỉ. Chỉnh rotation theo XYZ bằng radian nếu trục bàn tay khác. RightEye, LeftEye, Skirt, morph blink hoặc eyeBlinkLeft và eyeBlinkRight là tùy chọn.

| Clip | Vai, cách đồng bộ |
|---|---|
| `idle` | Bắt buộc cho tất cả các vai, lặp |
| `walk` | Bắt buộc cho khách, bước tại chỗ |
| `hold_basket` | Khách dừng, tay phải xách giỏ |
| `reach_pick` | Tay trái lấy hàng, tiếp xúc 0,63 s, thả vào giỏ 2,57 s trong chu kỳ 3,06 s |
| `place_on_counter` | Khách đặt từng món lên băng chuyền ở 1,13 s |
| `scan_item` | Thu ngân quét tại 1,845 s và đóng túi tại 2,38 s trong chu kỳ 2,48 s |
| `pay` | Khách chạm thẻ tại 0,58 s sau chu kỳ cuối |
| `carry_bag` | Khách nắm quai tại 1,72 s, rời quầy tại 2,39 s, sau đó lặp bước xách túi |

Khách dùng bảy clip ngoài scan_item. Thu ngân dùng idle và scan_item. Khi thiếu clip tùy chọn, hệ thống chọn idle hoặc walk và tiếp tục giải IK theo tay tham chiếu. Cần thử trực tiếp từng rig để căn tầm với, ánh mắt và góc tay. IK không kéo dài cánh tay ngắn hơn khoảng cách đến món hàng.

## Đưa vào chạy

1. Đặt tệp vào thư mục này rồi chạy `node local/build-pages.mjs` từ gốc repo. Lệnh tạo `public/ui/models3.js`, chép các tên được phép vào `docs/ui/models/` và cập nhật chính sách tải nội bộ. Không sửa độc lập bản trong docs.
2. Chạy `node --test test/*.test.mjs` và `node local/server.mjs`. Mở [siêu thị cục bộ](http://localhost:3000/cho-3d.html), nhấn K và xem ở 0,5×. Thử cả ba mức đồ họa, đổi ngày đêm, chuyển vai và quay lại. Nếu một vai không đạt, xem cảnh báo trong Console. Khi bỏ một GLB đã phát hành, bỏ cả bản sao trong docs rồi chạy lại lệnh build.
3. Khi phát hành, đưa cả mã nguồn, tệp được cấp phép, danh sách sinh ra và bản docs lên cùng commit. Kiểm tra tải khi chạy dưới đường dẫn con. Kiểm tra cả số lượng hàng trên kệ và số tiền POS sau mỗi lượt quét.

Three.js [r180](https://github.com/mrdoob/three.js/tree/r180) được lưu cục bộ theo [giấy phép MIT](../lib/THREE-LICENSE.txt). Các tệp bổ sung là three.module.min.js, GLTFLoader, BufferGeometryUtils, SkeletonUtils và RoomEnvironment. Các import của phần mở rộng đã được đổi sang đường dẫn tương đối. Bộ nạp GLB và bộ dựng Three chỉ tải khi có model, dùng chung bộ đệm độ sâu với WebGL 2 của cửa hàng. Bóng động dùng hình nhân khớp gốc làm đại diện. Bản CPU không tải GLB.
