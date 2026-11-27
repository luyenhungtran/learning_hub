# Bài 9: Kế thừa và đa hình

Bài 9 trả lời một câu hỏi thực tế: khi cần một loại đối tượng mới chỉ khác lớp cũ ở vài chi tiết, làm sao tái sử dụng mã của lớp cũ mà không chép lại? Bài học đi theo mạch logic:

1. Cho thấy ba cách làm thô đều có chỗ hỏng (chép lại cả lớp, quan hệ chứa kết hợp chuyển tiếp, viết lại từ đầu).
2. Giới thiệu quan hệ kế thừa như lời giải chính thức, kèm luật tìm phương thức (MRO).
3. Ranh giới chọn giữa kế thừa và quan hệ chứa.
4. Hai khái niệm nâng chương trình lên mức chuyên nghiệp: cài đè (override) và tính đa hình (polymorphism).

---

## 1. Đặt vấn đề: những chỗ hỏng khi mở rộng lớp theo cách thô

Xuất phát điểm là lớp `SinhVien` đã có từ Bài 7, gồm thuộc tính `ten`, `lop`, `diem` và các phương thức `them_diem()`, `diem_tb()`, `mo_ta()`. Bên trong `mo_ta()` gọi `self.diem_tb()` — lời gọi này là "cái chốt" làm tính đa hình chạy được ở cuối bài.

### Cách 1: Định nghĩa lớp mới `SinhVienCaoHoc` có `__init__` riêng chỉ gán thêm `nguoi_hd`.
- Hậu quả: `__init__` của lớp mới thay hẳn `__init__` của lớp cũ. Python chạy đúng một bản `__init__` duy nhất (bản của lớp mới), nên `ten`, `lop`, `diem` không bao giờ được tạo. Khi gọi `sv.mo_ta()` sẽ ném lỗi `AttributeError: 'SinhVienCaoHoc' object has no attribute 'ten'`.

### Cách 2: Quan hệ chứa (composition) kết hợp chuyển tiếp (delegation).
- `SinhVienCaoHoc` chứa `self._sv = SinhVien(ten, lop)` cùng `nguoi_hd`.
- Hậu quả: Các phương thức nằm ở đối tượng bên trong nên `ch.them_diem(8.5)` ném `AttributeError`. Phải viết thủ công từng phương thức chuyển tiếp (`def them_diem(self, d): self._sv.them_diem(d)`).
- Tệ hơn: Mọi mã đã viết cho `SinhVien` đều từ chối đối tượng mới (ví dụ hàm xếp hạng gọi `self.diem` bị lỗi, `isinstance(ch, SinhVien)` trả về `False`).

### Cách 3: Viết lại từ đầu (chép gần hết lớp cũ).
- Hậu quả: Tạo ra hai bản mã độc lập; sửa quy tắc tính điểm ở bản này thì bản kia vẫn chạy theo quy tắc cũ.

| Cách làm | Công sức | Chỗ hỏng |
|----------|----------|----------|
| Chép lại cả lớp | Phải viết thêm 12 dòng, 1 dòng mới | Hai bản độc lập; sửa một bản, bản kia vẫn chạy theo quy tắc cũ. |
| Quan hệ chứa, rồi chuyển tiếp | Phải viết một phương thức chuyển tiếp cho mỗi phương thức của `SinhVien` | `isinstance` cho `False`; mọi mã đã viết cho `SinhVien` đều từ chối đối tượng mới. |
| Kế thừa | Chỉ cần một cặp ngoặc, thêm `super().__init__(...)` | Lớp mới nhận cả những thứ nó không nên có (cần phân biệt ranh giới ở mục 3). |

> **Ghi nhớ:** Quan hệ chứa trả lời được câu "có một" nhưng không trả lời được câu "là một".

---

## 2. Quan hệ kế thừa: lớp con nhận tất cả của lớp cha

Khai một lớp mới từ một lớp đã có bằng cú pháp `class B(A):` thì lớp con `B` có ngay mọi thuộc tính và mọi phương thức của lớp cha `A`, được thêm phần riêng, và mọi đối tượng của `B` được Python coi là thuộc loại `A`.

- Ví dụ: `class SinhVienCaoHoc(SinhVien): pass` -> `sv.mo_ta()` chạy được ngay; `isinstance(sv, SinhVien)` cho `True`; `type(sv).__name__` là `"SinhVienCaoHoc"`.
- Vai trò cha - con là của quan hệ, không phải của lớp: cùng một lớp `B` là lớp cha trong `class C(B)` và là lớp con trong `class B(A)`. Chuỗi kế thừa có thể dài: `A -> B -> C`.

### 2.1. `super().__init__()` — phần của cha để cha làm

Python không tự gọi bản `__init__` của cha giúp, vì không biết lớp con muốn gọi ở bước nào, với tham số gì. Dòng đầu tiên của `__init__` lớp con gần như luôn là `super().__init__(ten, lop)`.

```python
class SinhVienCaoHoc(SinhVien):
    def __init__(self, ten, lop, nguoi_hd):
        super().__init__(ten, lop)   # phan cua cha
        self.nguoi_hd = nguoi_hd     # phan rieng

sv = SinhVienCaoHoc("An", "24TTH", "TS. Binh")
sv.them_diem(8.5)
print(sv.mo_ta(), "|", sv.nguoi_hd)  # An (24TTH): 8.50 | TS. Binh
```

### 2.2. Python tìm phương thức theo thứ tự nào (MRO)

Luật MRO (Method Resolution Order): Gọi `x.chao()` thì tìm ở lớp của `x` trước; không thấy mới lên lớp cha, rồi lớp ông...; thấy bản đầu tiên là dừng. Thứ tự ấy lưu trong thuộc tính `__mro__`.

Với chuỗi `A -> B(A) -> C(B)` trong đó chỉ `A` và `C` có `chao`:
`print([k.__name__ for k in C.__mro__])` -> `['C', 'B', 'A', 'object']`

Kết quả gọi `chao()` trên `A()`, `B()`, `C()` lần lượt là: `A A C`.

### 2.3. `@classmethod` đi xuống lớp con thì `cls` là lớp của người gọi

Viết một lần ở lớp cha với thân hàm `return cls(ten, "24TTH")`:
- Gọi `SinhVien.tu_dong("An")` nhận đối tượng `SinhVien`.
- Gọi `SinhVienCaoHoc.tu_dong("Binh")` nhận đối tượng `SinhVienCaoHoc`.

Nếu viết cứng `return SinhVien(...)` thay cho `cls(...)` thì lớp con gọi vẫn ra đối tượng lớp cha — mất tính chất "lớp con tạo ra đối tượng lớp con".

---

## 3. Kế thừa hay quan hệ chứa?

- "B là một A" (sinh viên cao học là một sinh viên) -> Kế thừa: `class SinhVienCaoHoc(SinhVien):`
- "B có một A" / "B có nhiều A" (lớp học có nhiều sinh viên) -> Quan hệ chứa: `self._sv = []` hoặc `self.lop_hoc = lop_hoc`.
- Lưu ý: Kế thừa đặt sai chỗ chương trình vẫn chạy (ví dụ `class LopHoc(SinhVien)` không báo lỗi ngay, nhưng lớp học bỗng có tên, có lớp, có điểm trung bình).

### Điều kiện dùng Kế thừa (phải thỏa mãn CẢ BA điều):
1. Đọc thành lời "B là một A" xuôi nghĩa.
2. Mọi phương thức của `A` đều có nghĩa với `B`.
3. `B` dùng được ở mọi chỗ đang dùng `A` (trong danh sách trộn, hàm nhận `A`, phép `isinstance`).

### Điều kiện dùng Quan hệ chứa (chỉ cần MỘT trong các điều sau):
1. Đọc thành lời là "B có một A" hoặc "B dùng A".
2. `B` chỉ cần vài phương thức của `A`.
3. `B` và `A` là hai trách nhiệm khác nhau, đối tác với nhau.
4. `B` giữ nhiều `A` cùng lúc.

---

## 4. Cài đè (override): lớp con làm khác dưới đúng cái tên cũ

Cài đè là lớp con viết lại một phương thức trùng tên với phương thức của lớp cha; từ đó, gọi tên ấy trên đối tượng lớp con luôn lấy bản của lớp con. Muốn dùng lại phần chung của cha bên trong bản cài đè, gọi `super().mo_ta()`.

```python
class SinhVienCaoHoc(SinhVien):
    def __init__(self, ten, lop, nguoi_hd):
        super().__init__(ten, lop)
        self.nguoi_hd = nguoi_hd

    def mo_ta(self):  # cai de ban cua cha
        return super().mo_ta() + f" - HD: {self.nguoi_hd}"
```

### 4.1. Truy vết một lời gọi: `sv.mo_ta()` với `sv` là `SinhVienCaoHoc`

- Bước 1: Tìm `mo_ta` bắt đầu từ lớp của đối tượng -> thấy ngay ở `SinhVienCaoHoc`, dùng bản đó (`self` chính là `sv`).
- Bước 2: Thân bản đó gọi `super().mo_ta()` -> tìm tiếp từ lớp đứng sau `SinhVienCaoHoc` trong MRO, tức bản của `SinhVien`.
- Bước 3: Bản của `SinhVien` chạy và gọi `self.diem_tb()` -> lần tìm này bắt đầu lại từ đầu danh sách MRO của `sv`, không phải từ `SinhVien`.
- Bước 4: `SinhVienCaoHoc` không có `diem_tb` nên lấy bản của `SinhVien`.

**Kết luận:** Mọi lời gọi qua dấu chấm đều đo theo đúng danh sách MRO của đối tượng, từ trái sang phải.

### 4.2. Cài đè một `@property` và hai cám bẫy khi cài đè

- Cài đè `@property` giữ nguyên `@property`, trùng tên, khi gọi không có cặp ngoặc; dùng lại bản cha bằng `super().diem_tb` (cũng không ngoặc).
- **Cám bẫy 1:** Gõ nhầm tên (viết `mo_tai` thay vì `mo_ta`) -> Python lặng lẽ thêm phương thức mới, bản cài đè không bao giờ được gọi và không báo lỗi.
- **Cám bẫy 2:** Đặt tên khác (ví dụ `diem_tb_bo_thap`) -> `mo_ta()` của cha vẫn gọi `self.diem_tb()` nên vẫn ra kết quả cũ.

---

## 5. Tính đa hình: một lời gọi, nhiều bản cài đặt

Đa hình: Cùng một lời gọi tên phương thức chạy trên các đối tượng thuộc lớp khác nhau sẽ cho ra các bản cài đặt khác nhau — **lớp của đối tượng quyết định**, không phải mã gọi.

### 5.1. Hai cách viết cùng một hàm và bài toán thêm lớp con

- Viết theo phân loại (`isinstance`): Khi thêm lớp con mới (ví dụ `SinhVienDuThin`), hàm vẫn chạy không báo lỗi nhưng in thiếu phần riêng của lớp mới, buộc phải sửa code thêm nhánh `elif`.
- Viết theo đa hình (`for sv in ds: print(sv.mo_ta())`): Thêm lớp con mới không phải sửa một dòng nào của mã gọi mà vẫn in đúng.

### 5.2. Gọi thẳng bản của lớp cha vẫn ra kết quả của lớp con

Gọi `SinhVien.mo_ta(b)` với `b` là `SinhVienTaiNang` -> kết quả vẫn tính điểm theo quy tắc của `SinhVienTaiNang`. Vì bên trong `mo_ta` của `SinhVien` gọi `self.diem_tb()`, và `self` đo lại từ đầu MRO của `b`.

### 5.3. Gọi bằng tên lớp thì mất đa hình

Trong thân phương thức `them()` của `ChamDiem`, nếu viết `ChamDiem.hop_le(d)` (gọi bằng tên lớp) thì bản cài đè `hop_le` ở lớp con `ChamNguyen` bị bỏ qua. Phải gọi qua `self.hop_le(d)`.

### 5.4. Đa hình không đòi phải kế thừa (Duck Typing)

Hàm `in_het(ds)` chỉ gọi `x.mo_ta()`. Nếu truyền danh sách trộn `SinhVien` và `MayTinh` (không kế thừa gì nhưng có phương thức `mo_ta`), chương trình vẫn chạy bình thường.

### 5.5. Hỏi loại thật thì dùng `isinstance`, đừng dùng `type ==`

- `type(sv) == SinhVien` cho `False` với lớp con `SinhVienCaoHoc` vì đòi hỏi chính xác lớp đó.
- `isinstance(sv, SinhVien)` cho `True` vì nhận cả lớp con (đúng tinh thần quan hệ "là một").

### 5.6. Lớp cha cho khung, lớp con điền chỗ trống (Template Method Pattern)

Lớp cha `BoDoc` định nghĩa `doc()` chỉ có `raise NotImplementedError` để bắt buộc lớp con cài đè, còn `tom_tat()` viết một lần ở cha và gọi `self.doc()`.

---

## 6. Năm cám bẫy im lặng trong bài này

1. `__init__` của lớp con không gọi `super().__init__()`: Thuộc tính của cha không bao giờ được tạo; lỗi nổ ở một dòng khác rất xa.
2. Gõ nhầm tên phương thức khi cài đè: Bản của lớp con không bao giờ được gọi; không báo lỗi gì.
3. Kế thừa cho quan hệ vốn là quan hệ chứa: Lớp con nhận cả những thứ không nên có; hỏng lộ về sau.
4. Phân loại bằng `isinstance` thay vì gọi một tên phương thức: Thêm lớp con phải sửa nhánh; thiếu nhánh thì in thiếu mà không báo lỗi.
5. Trong thân phương thức gọi `TenLop.f(...)` thay cho `self.f(...)`: Bản của lớp con bị bỏ qua, mất đa hình.

---

## 7. Bảng cú pháp tóm tắt của cả bài

- Khai lớp con: `class SinhVienCaoHoc(SinhVien):`
- Gọi khởi tạo của lớp cha: `super().__init__(ten, lop)` (dòng đầu của `__init__`)
- Cài đè một phương thức: viết lại `def mo_ta(self):` trong lớp con
- Dùng lại bản cha: `super().mo_ta()` bên trong bản cài đè
- Hỏi có phải một loại không: `isinstance(sv, SinhVien)` (không dùng `type(sv) ==`)
- Xem thứ tự tìm phương thức: `SinhVienCaoHoc.__mro__`
- Quan hệ "là một": kế thừa `class B(A):`
- Quan hệ "có một": thuộc tính `self.lop_hoc = lop_hoc`
- Quan hệ "có nhiều": thuộc tính là list `self._sv = []`
- Chuyển tiếp một phương thức: `def diem_tb(self): return self._sv.diem_tb()`
- Dùng đa hình: gọi `x.mo_ta()`, đừng phân loại bằng `isinstance`
- Lớp con tạo ra đối tượng lớp con: `@classmethod def tu_dong(cls, ...): return cls(...)`
- Cài đè một `@property`: viết lại `@property def diem_tb(self):` ở lớp con (không cặp ngoặc)
- Dùng bản `@property` của cha: `super().diem_tb` (không cặp ngoặc)
- Gọi sao cho lớp con còn hiệu lực: `self.hop_le(d)`, không phải `ChamDiem.hop_le(d)`

---

## 8. Lớp nền dùng cho các câu tự luyện

```python
class SinhVien:
    def __init__(self, ten, lop):
        self.ten = ten
        self.lop = lop
        self.diem = []

    def them_diem(self, d):
        self.diem.append(d)

    def diem_tb(self):
        if not self.diem:
            return 0.0
        return sum(self.diem) / len(self.diem)

    def mo_ta(self):
        return f"{self.ten} ({self.lop}): {self.diem_tb():.2f}"
```

---

## 9. Tóm tắt 4 ý cốt lõi

1. **Kế thừa (`is-a`):** Lớp con nhận toàn bộ thuộc tính và phương thức của cha; dòng đầu `__init__` gần như luôn là `super().__init__(...)` để cha lo phần chung, con gán phần riêng. Mọi đối tượng lớp con được Python coi là thuộc loại lớp cha (`isinstance` cho `True`).
2. **Cài đè & đa hình:** Cùng một lời gọi tên phương thức, lớp của đối tượng quyết định bản cài đặt nào chạy. Trong thân phương thức, luôn gọi `self.f()` (không phải `TenLop.f()`) để giữ đa hình; `super().f()` dùng để lấy lại bản của cha bên trong bản cài đè.
3. **Khi nào kế thừa, khi nào chứa:** "B là một A" -> kế thừa; "B có một/có nhiều A" -> chứa. Kế thừa cần thỏa mãn cả ba điều: đọc thành lời "là một" xuôi nghĩa, mọi phương thức của cha đều có nghĩa với con, con dùng được ở mọi chỗ dùng cha.
4. **Tránh năm cám bẫy im lặng:** (1) Quên `super().__init__()`; (2) Gõ nhầm tên phương thức khi override; (3) Kế thừa sai chỗ (quan hệ vốn là chứa); (4) Phân loại bằng `isinstance` thay vì gọi tên phương thức; (5) Gọi `TenLop.f()` thay vì `self.f()` trong thân phương thức.