// Câu hỏi chuẩn bị cho từng bài: [câu hỏi, [các lựa chọn], số thứ tự đáp án đúng (từ 0), giải thích]
const QUIZ=[
[
['LM35 cho 10 mV/°C. Slope trong Custom Scale (từ V sang °C) phải nhập bao nhiêu?',['0.01','10','100','1000'],2,'0.01 V ứng 1 °C nên nhân 100 để đổi V sang °C.'],
['Card đọc kiểu RSE, 13 bit, tầm ±10 V. LM35 phân giải được khoảng bao nhiêu độ?',['0.012 °C','0.24 °C','2.4 °C','1 °C'],1,'20 V chia 2¹³ là 2.44 mV, ứng với 0.244 °C.'],
['Lấy trung bình 1000 mẫu thì nhiễu ngẫu nhiên giảm khoảng mấy lần?',['1000 lần','100 lần','10 lần','32 lần'],3,'Nhiễu ngẫu nhiên giảm √N lần, √1000 ≈ 31.6.'],
['Nối dây xong, thứ tự nào an toàn nhất?',['Nguồn, tín hiệu, GND','GND, tín hiệu, nguồn sau cùng','Tín hiệu, nguồn, GND','Thứ tự nào cũng được'],1,'GND trước, nguồn sau cùng, và tắt nguồn trong lúc cắm.'],
['Muốn dừng VI đúng cách thì làm gì?',['Bấm Abort','Rút cáp USB','Bấm nút Stop nối vào Loop Condition','Tắt LabVIEW'],2,'Nút Stop để vòng lặp kết thúc bình thường, lệnh Clear Task được chạy và trả card.']],
[
['Vì sao mạch chia áp trong bài đo cả áp trên Rr lẫn trên cảm biến?',['Để lấy tỷ số, không cần biết đúng áp nguồn','Để tăng độ nhạy gấp đôi','Để bù nhiệt độ phòng','Vì card không đọc được một kênh'],0,'Cùng một dòng chạy qua hai điện trở nên R = Rr·V1/V2, áp nguồn tự triệt tiêu.'],
['Calib thermistor theo Steinhart–Hart cần ít nhất mấy điểm nhiệt độ?',['1','2','5','3'],3,'Có 3 ẩn a, b, c nên cần 3 điểm. Hai điểm chỉ đủ cho mô hình β.'],
['Vì sao Pt100 nên dùng nguồn 2.5 V thay vì 5 V?',['Card không đọc được 5 V','Để cảm biến ít tự nóng','Để Pt100 tuyến tính hơn','Vì Rr chịu tối đa 2.5 V'],1,'Công suất tỷ lệ bình phương áp: 18.8 mW ở 5 V còn 4.7 mW ở 2.5 V.'],
['Điện trở 100 kΩ nối từ dây âm cặp nhiệt xuống GND để làm gì?',['Tăng độ lợi IA','Lọc nhiễu 50 Hz','Tạo đường về cho dòng phân cực của IA','Bù đầu nguội'],2,'Cặp nhiệt để hở thì ngõ vào IA trôi dần tới bão hòa.'],
['VI mẫu cộng 0.001203 V vào áp cặp nhiệt. Số này là gì?',['Trôi zero của IA','E(30 °C), tức bù đầu nguội ở 30 °C','Sai số của card','Sức điện động ở 100 °C'],1,'Nếu hộp nối không ở 30 °C thì phải đo Tref và sửa lại, lệch 5 °C là kết quả lệch khoảng 5 °C.']],
[
['Encoder 2500 PPR, đếm trong 60 ms được 100 xung. Vận tốc là bao nhiêu vòng/phút?',['40','100','25','250'],0,'n = 60·ΔN/(2500·0.06) = ΔN/2.5 = 40 vòng/phút.'],
['Lấy mẫu 20 kS/s, muốn thấy rõ dạng xung (khoảng 10 mẫu mỗi chu kỳ) thì quay tối đa bao nhiêu?',['480 vòng/phút','4.8 vòng/phút','48 vòng/phút','4800 vòng/phút'],2,'f tối đa 2 kHz, chia 2500 xung/vòng được 0.8 vòng/s, tức 48 vòng/phút.'],
['Vì sao cần cả xung A và xung B?',['Để tăng áp ra','Để biết chiều quay','Để bù nhiệt','Để thay xung Z'],1,'A và B lệch 90°. Xung nào đi trước cho biết chiều quay.'],
['Quay lùi mà số đếm vẫn tăng, vì sao?',['Encoder hỏng','Bước vít sai','Nguồn yếu','Bộ đếm một xung không biết chiều'],3,'ctr0 chỉ đếm cạnh của một xung. Muốn biết chiều phải giải mã A/B.'],
['Đưa vật vào dưới 4 cm thì cảm biến khoảng cách hồng ngoại ra sao?',['Áp giảm trở lại nên đọc sai','Áp tăng mãi','Áp bằng 0','Không đổi'],0,'Một điện áp ứng với hai khoảng cách, nên chỉ dùng từ khoảng 5 cm trở lên.']],
[
['Cảm biến 4–20 mA qua điện trở 980 Ω. Ở 4 mA áp là bao nhiêu?',['0 V','19.6 V','3.92 V','0.98 V'],2,'0.004 × 980 = 3.92 V. Đây là mức zero của cảm biến.'],
['Đọc được 0 V ở ngõ ra I→V, khả năng cao nhất là gì?',['Bồn cạn','Vòng dòng bị hở hoặc cắm ngược cực','Bồn đầy','Card hỏng'],1,'Bồn cạn vẫn phải có 4 mA. 0 mA nghĩa là đứt dây hoặc ngược cực, đó là ưu điểm của chuẩn 4–20 mA.'],
['Vì sao phải dùng hai cảm biến áp suất để đo mức?',['Để tăng dòng','Để đo nhanh hơn','Để dự phòng','Để trừ áp suất khí quyển'],3,'10 cm nước chỉ 9.8 mbar, còn khí quyển thay đổi vài mbar theo thời tiết.'],
['VI tính h = span·V + span·zero. Calib ra h = c·V + d thì đặt zero bằng gì?',['d/c','d','c/d','c·d'],0,'span = c, còn span·zero = d nên zero = d/c.'],
['Cảm biến lưu lượng cấp nhầm 12 V thì sao?',['Đo nhanh hơn','Có thể hỏng cảm biến','Không ảnh hưởng','Số xung giảm một nửa'],1,'Cảm biến này dùng 5 V. Lỗ 12 V nằm sát bên nên phải dò lại trước khi bật nguồn.']],
[
['Load cell 2 mV/V, kích 10 V. Ở tải định mức cầu cho ra bao nhiêu?',['2 mV','200 mV','20 mV','5 mV'],2,'2 mV/V × 10 V = 20 mV.'],
['Đo Ω: đỉnh–đáy ra 350 Ω, hai nút kề nhau ra bao nhiêu?',['262 Ω','350 Ω','700 Ω','175 Ω'],0,'Một nhánh 350 Ω song song với ba nhánh còn lại 1050 Ω: 0.75R = 262 Ω.'],
['Đặt quả cân lên mà điện áp giảm, xử lý thế nào?',['Tăng nguồn lên 12 V','Thay load cell','Đảo chân AI0 với AI1','Đảo hai dây V+ và V− của IA'],3,'Hai dây tín hiệu bị ngược cực.'],
['Cùng G = 250, vì sao dầm 3 kg nhạy hơn chữ S 20 kg?',['Vì nguồn khác nhau','Cùng 20 mV ở tải định mức nhưng tải định mức nhỏ hơn','Vì điện trở cầu lớn hơn','Vì IA khác nhau'],1,'5 V trải trên 3 kg là 1.67 V/kg, trải trên 20 kg chỉ còn 0.25 V/kg.'],
['Không đặt gì mà vẫn đọc khoảng 1.4 V ở load cell dầm, vì sao?',['Khối lượng đế và offset của mạch','Load cell hỏng','Chập nguồn','Do nhiễu 50 Hz'],0,'Đó là hệ số b khi calib. Trừ bằng d trong công thức m = cV + d.']],
[
['Payload {"value":"29.4"}. So sánh "9.50" > "32.14" trong JavaScript ra gì?',['false','true','Báo lỗi','NaN'],1,'Hai chuỗi so theo từng ký tự, "9" lớn hơn "3". Phải parseFloat trước.'],
['Byte RSSI bằng 0xF3 là bao nhiêu dBm?',['243','−243','−13','13'],2,'Số có dấu 8 bit: 243 − 256 = −13 dBm.'],
['Muốn nhận mọi topic của zigbee2mqtt thì đăng ký topic nào?',['zigbee2mqtt','zigbee2mqtt/all','*','zigbee2mqtt/#'],3,'Dấu # thay cho mọi cấp phía sau.'],
['Vì sao trước khối function phải có khối json?',['Payload đang là chuỗi, chưa phải object','Để nén dữ liệu','Để nối broker','Để vẽ đồ thị'],0,'Chưa đổi sang object thì msg.payload.value là undefined.'],
['RSSI nào cho thấy sóng mạnh hơn?',['−85 dBm','−60 dBm','−13 dBm','−100 dBm'],2,'Càng gần 0 càng mạnh.']]
];
