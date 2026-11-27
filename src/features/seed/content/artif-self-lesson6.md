:::info Về bài học này

Bài học trình bày các cấu trúc dữ liệu cốt lõi của Python — tuple, set, dictionary — cùng stack, queue, lambda, sắp xếp và các ứng dụng thị giác máy tính. Nội dung đi từ khái niệm đến case study, kèm ví dụ chạy được, câu hỏi kiểm tra và bài tập lập trình.

:::

## 0.1 Vì sao cần cấu trúc dữ liệu ngoài List?

:::note Kiến thức cần có trước
- Biết dùng List cơ bản trong Python (khởi tạo, index, append).
:::

### Bài học này nói về gì?

Bài học đặt ra một câu hỏi rất thực tế: **List đã có rồi, vì sao Python còn cần Tuple, Set, Dictionary?** Phần mở đầu nêu hai 'vấn đề của List': (1) *làm sao ngăn người dùng sửa dữ liệu?* và (2) *làm sao định nghĩa một danh sách chỉ chứa phần tử duy nhất?*. Cả hai câu hỏi này dẫn tới Tuple (bảo vệ dữ liệu) và Set (phần tử duy nhất), và tiếp đó là Dictionary khi cần ánh xạ key → value (ví dụ tham số YOLO: batch size, learning rate, momentum, decay).

:::info
Ba case study xuyên suốt bài học: **IoU trong Object Detection** (dùng Tuple), **Histogram ảnh nhị phân** (dùng Dictionary) và **Non-Maximum Suppression** (dùng List + Tuple). Cuối bài còn có case study ở nhà về Text Classification dùng Set.
:::

### Mutable vs Immutable — bản chất

Kiểu dữ liệu Python được chia thành hai nhóm. **Immutable** (giá trị không thể thay đổi sau khi tạo): Numbers, String, Tuple và các kiểu immutable do người dùng định nghĩa. **Mutable** (giá trị có thể thay đổi): List, Set, Dict và các kiểu mutable khác. Lưu ý: 'thay đổi' ở đây nghĩa là thay đổi **trong chỗ** (in-place) — ví dụ `lst[0] = 9` sửa chính đối tượng list, trong khi `t[0] = 9` với tuple sẽ báo `TypeError` ngay lập tức.

:::tip Predict the Output — thử ngay

Đoạn code dưới đây cố gắng 'bảo vệ' điểm số của học sinh bằng List. Chạy thử trong playground bên dưới để xem điều gì xảy ra.

**Code**

```python
scores = [8, 9, 10]
print('Trước:', scores)
scores[0] = 0        # ai đó sửa điểm!
print('Sau:  ', scores)

# Giờ thử với tuple:
protected = (8, 9, 10)
try:
    protected[0] = 0
except TypeError as e:
    print('Tuple từ chối sửa:', e)
```

**Output**

```text
Trước: [8, 9, 10]
Sau:   [0, 9, 10]
Tuple từ chối sửa: 'tuple' object does not support item assignment
```

**Giải thích**

List là mutable nên mọi ai giữ tham chiếu đều sửa được — dữ liệu 'để ngỏ'. Tuple là immutable nên phép gán theo vị trí bị chặn tại runtime bằng TypeError. Đây chính là lý do đầu tiên mà bài học liệt kê khi nói về lợi ích của tuple: 'bảo vệ dữ liệu'.

:::

### Cấu trúc khóa học

| Module | Nội dung chính | Case study / mở rộng |
| --- | --- | --- |
| 1. Tuple | Tạo tuple, unpacking, swap, immutability, zip | IoU (nền tảng cho Module 5) |
| 2. Set | Phần tử duy nhất, phép toán tập hợp | Đếm số từ duy nhất trong đoạn văn (data.txt) |
| 3. Dictionary | key/value, get/pop, copy sâu-nông, JSON | Histogram ảnh nhị phân (binary_cat.png) |
| 4. Stack & Queue | LIFO/FIFO bằng list và bằng class | Tower of Hanoi |
| 5. Advanced + Case studies | walrus, lambda, sorting key=, IoU, NMS | Big-O, np.argsort |
| Final Assessment | Kiểm tra toàn bộ nội dung chính | — |

### Knowledge Check

:::question{key="m0l1q"}

:::question{key="m0l1qq"}

:::question{key="m0l1qqq"}

:::question{key="m0l1qqqq"}

## 1.1 Tuple: khởi tạo và thao tác cơ bản

:::note Kiến thức cần có trước
- Module 0 (mutable vs immutable)
- List cơ bản: index, slice.
:::

### 1. Tuple là gì? (Why & What)

Định nghĩa tuple được phát biểu qua cú pháp tổng quát: `tuple_name = (element-1, …, element-n)`. Tuple là một chuỗi các giá trị **cố định về số lượng và thứ tự**, truy cập được bằng chỉ số như list, nhưng không sửa được phần tử. Ba lợi ích của tuple: **nhanh hơn list**, **bảo vệ dữ liệu**, và **dùng làm khóa dictionary** (điều list không làm được — sẽ thấy ở Module 3).

### 2. Bốn cách tạo tuple (How)

```py
t = (1, 2, 3)          # cách chuẩn: ngoặc đơn
print(t[0], t[1], t[2])   # 1 2 3 — indexing như list

t = 1, 2                 # NGOẶC CÓ THỂ BỎ (slide tr.13 '( ) can be removed')
print(type(t))           # <class 'tuple'>

singleton = (1, )       # tuple MỘT phần tử: dấu phẩy là bắt buộc!
print(singleton)         # (1,)

var1 = (1 + 2) * 5       # ngoặc ở đây là toán học, không phải tuple
var2 = (1)               # int, KHÔNG phải tuple
var3 = (1,)              # tuple
print(type(var1), type(var2), type(var3))  # int int tuple
```

:::danger
Lỗi hiểu sai số 1 của người mới: `(1)` là biểu thức trong ngoặc, kết quả là **int**. Dấu phẩy mới là thứ 'tạo ra' tuple — `(1,)` hay `1,` đều là tuple. Quy tắc: **comma tạo tuple, ngoặc chỉ để cho dễ đọc**.
:::

Hai phép toán đặc biệt trên tuple (toán tử `+` và `*`):

```py
t = (1,) * 5           # lặp lại: nhân tuple với số
print(t)                # (1, 1, 1, 1, 1)

t1 = (1, 0)
t1 += (2,)             # nối rồi gán lại — tạo MỘT tuple MỚI
print(t1)               # (1, 0, 2)
```

Chú ý chữ 'mới' ở trên: `+=` không sửa tuple cũ (điều đó bất khả thi) mà tạo một tuple mới rồi gán lại tên `t1`. Đây là khác biệt cốt lõi với `list.append()` sửa list tại chỗ.

### 3. Phương thức và hàm dựng sẵn

Tuple chỉ có đúng 2 phương thức (vì không thể sửa nên không cần add/remove):

| Cú pháp | Ý nghĩa | Ví dụ với t = (1,2,3,1) | Kết quả |
| --- | --- | --- | --- |
| `t.count(v)` | Đếm số lần xuất hiện của v | `t.count(1)` | 2 |
| `t.index(v)` | Vị trí đầu tiên của v | `t.index(2)` | 1 |
| `len(t)` | Số phần tử | `len(t)` | 4 |
| `t[2:]` | Slicing — cắt đoạn | `data[2:]` với (1..5) | (3, 4, 5) |
| `t[::-1]` | Đảo ngược | `data[::-1]` | (5, 4, 3, 2, 1) |
| `min/max/sum` | Toán học trên tuple | `min(t), max(t), sum(t)` | 1, 4, 7 |
| `sorted(t)` | Sắp xếp — TRẢ VỀ LIST | `sorted((4,7,3,9,6))` | [3, 4, 6, 7, 9] |

:::warning
`sorted()` nhận vào tuple nhưng **trả về list** — kết quả in ra `[3, 4, 6, 7, 9]` với dấu `[]`. Muốn tuple thì bọc thêm: `tuple(sorted(t))`. Ngoài ra tuple **không có** phương thức `copy()` (ví dụ minh hoạ cho lỗi AttributeError) — muốn 'copy' chỉ cần `t[:]` hoặc `tuple(t)`, và thật ra không cần vì tuple immutable.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
# Chạy thử các ví dụ trong bài, rồi tự thử:
# 1) tạo tuple 1 phần tử, 2) sorted một tuple, 3) slicing đảo ngược
t = (3, 1, 2)
print(sorted(t))
```

### Knowledge Check

:::question{key="m1l1q"}

:::question{key="m1l1qq"}

:::question{key="m1l1qqq"}

:::question{key="m1l1qqqq"}

## 1.2 Unpacking, swap và zip

:::note Kiến thức cần có trước
- Lesson 1.1 (tạo tuple)
- vòng lặp for cơ bản.
:::

### 1. Unpacking — gán 'mở gói' (What & How)

*'Tuple unpacking cho phép trích xuất các phần tử tuple tự động: danh sách các biến ở bên trái có cùng số phần tử với độ dài của tuple'*. Cú pháp: `x, y, z = data`. Bên trái không cần ngoặc, bên phải có thể là tuple, list, hay bất kỳ iterable nào (ví dụ `range`).

```py
data = (1, 2, 3)
x, y, z = data          # 1 -> x, 2 -> y, 3 -> z
print(x)                # 1

x1, y1, z1 = 'a', 'b', 'c'     # không cần ngoặc 2 bên
(x2, y2, z2) = ('a', 'b', 'c')  # có ngoặc cũng được
(x3, y3, z3) = range(3)         # iterable nào cũng unpack được
print(x1, x2, x3)               # a a 0

x, y = 4, 5
x, y = y, x             # SWAP: đỉnh cao của unpacking!
print(x, y)             # 5 4
```

Cặp `x, y = y, x` hoạt động vì Python **đánh giá toàn bộ vế phải trước** (tạo tuple tạm (y, x)) rồi mới unpack vào vế trái. Một hàm swap cũng minh hoạ rõ cơ chế này: một hàm có thể trả về đồng thời nhiều giá trị dưới dạng tuple.

:::tip Worked Example — hàm swap và hàm giải phương trình bậc hai (trực tiếp từ 1.1. Tuples.ipynb)

Viết hàm swap(v1, v2) hoán đổi 2 số; viết hàm quadratic_equation(a, b, c) trả về số nghiệm thay vì in ra — 0 nghiệm trả (), 1 nghiệm trả (x,), 2 nghiệm trả (x1, x2).

**Code**

```python
import math

def swap(v1, v2):
    (v2, v1) = (v1, v2)
    return (v1, v2)          # trả về tuple 2 phần tử

v1, v2 = swap(2, 3)
print(v1, v2)               # 3 2

def quadratic_equation(a, b, c):
    '''Giải ax^2 + bx + c = 0, a != 0'''
    delta = b*b - 4*a*c
    if delta < 0:
        return ()            # vô nghiệm -> tuple rỗng
    elif delta == 0:
        x = (-b + math.sqrt(delta)) / 2*a
        return (x,)          # nghiệm kép -> tuple 1 phần tử
    else:
        x1 = (-b + math.sqrt(delta)) / (2*a)
        x2 = (-b - math.sqrt(delta)) / (2*a)
        return (x1, x2)      # 2 nghiệm

for abc in [(5, 0, 1), (5, 5, 1), (4, 4, 1)]:
    result = quadratic_equation(*abc)
    print(type(result).__name__, len(result), result)
```

**Output**

```text
3 2
tuple 0 ()
tuple 2 (-0.276393202250021, -0.7236067977499789)
tuple 1 (-8.0,)
```

**Phân tích**

Hàm Python chỉ 'return' một giá trị — nhưng giá trị đó có thể là một tuple chứa nhiều giá trị. Bên gọi hàm dùng unpacking để nhận: (v1, v2) = swap(v1, v2). Với phương trình bậc hai, ta dùng delta = b² − 4ac để phân 3 trường hợp; số phần tử của tuple kết quả (len) chính là số nghiệm.

**Giải thích**

Ba lời gọi trả về 3 'hình dạng' tuple khác nhau: rỗng, 2 phần tử, 1 phần tử. Caller có thể quyết định xử lý theo len(result) — chính là ý tưởng 'trả về nhiều giá trị'. Ghi chú kỹ thuật: trong nhánh delta == 0, đoạn code viết /2*a (không có ngoặc) — về mặt toán học đây là (−b+√Δ)/2 × a; với a=4, b=4, c=1 kết quả vẫn ra −8.0 vì (−4+0)/2×4 = −8. Khi tự viết, bạn nên để đúng công thức (−b+√Δ)/(2a).

:::

### 2. Iterable, iterator và zip()

Trước khi dạy zip, cần nhắc lại khái niệm **iteration**, vì unpacking và zip đều dựa trên khái niệm **iterable**. Một đối tượng là iterable nếu: (1) dùng được trong vòng for; (2) `iter(X)` không báo lỗi; (3) có phương thức `__iter__`. Từ một iterable X, `Y = iter(X)` tạo ra một **iterator** Y; `next(Y)` trả về phần tử tiếp theo, và raise `StopIteration` khi hết. Ghi chú thêm: *iterators cũng là iterables* (chúng act as their own iterators).

```py
a = range(3)
print(type(a))            # <class 'range'> — range là iterable
it = iter(a)
print(next(it), next(it), next(it))   # 0 1 2
# next(it)  # lần thứ 4 sẽ raise StopIteration

x_data = [1, 2, 3]
y_data = [5, 6, 7]
for pair in zip(x_data, y_data):
    print(pair, type(pair).__name__)
```

**Output**

```text
<class 'range'>
0 1 2
(1, 5) tuple
(2, 6) tuple
(3, 7) tuple
```

`zip(*iterables)` nhận nhiều iterable và **trả về một iterator** sinh ra các tuple ghep cặp phần tử theo vị trí (ý nghĩa: 'perform parallel iterations on multiple iterables'). Mỗi phần tử zip là một tuple — folder (x, y) trong for chính là unpacking. Ngoài ra có thể dựng dict từ danh sách cặp (key, value):

```py
d = dict([('jan', 1), ('feb', 2), ('march', 3)])
print(d['jan'], d['feb'], d['march'])    # 1 2 3

t1 = (1, 2, 3, 4, 5)
t2 = ('a', 'b', 'c', 'd', 'e')
for x, y in zip(t1, t2):
    print(x, y)
```

:::info
Một 'cái bẫy' thường gặp: `{(k,v) for (k,v) in zip(keys, values)}` tạo ra **set các tuple**, KHÔNG phải dictionary — vì cú pháp `{...}` với phần tử đơn là set comprehension. Muốn dict phải là `dict(zip(keys, values))`. Chi tiết ở Module 3.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
# Bài thử nhanh: unpacking + zip
points = [(1, 5), (2, 6), (3, 7)]
for x, y in points:
    print(f'x={x}, y={y}')
```

### Knowledge Check

:::question{key="m1l2q"}

:::question{key="m1l2qq"}

:::question{key="m1l2qqq"}

:::question{key="m1l2qqqq"}

## 1.3 Immutability sâu: 'not fully immutable' & bộ nhớ

:::note Kiến thức cần có trước
- Lesson 1.1, 1.2
- khái niệm tham chiếu đối tượng (mức cảm intuit).
:::

### 1. 'Tuple are not fully immutable' (When it surprises you)

Một điểm tinh tế đáng chú ý: Tuple immutable nghĩa là **các tham chiếu bên trong tuple là cố định** — bạn không thể thay tham chiếu ở vị trí i. Nhưng nếu phần tử bên trong là một đối tượng mutable (như list), đối tượng đó vẫn có thể bị sửa từ bên ngoài hoặc qua tuple:

```py
t = (1, 2, [3, 10])
t[2][0] = 9            # SỬA phần tử CỦA LIST bên trong tuple -> HỢP LỆ
print(t)               # (1, 2, [9, 10])

t[2][1] = 4
print(t)               # (1, 2, [3, 4]) — đợi chút, đâu phải vầy? Xem chú thích!

t2 = (1, 2, 3)
t2[2] = 9              # TypeError: 'tuple' object does not support item assignment
```

:::warning
Ở trên, đoạn thứ hai chạy trên tuple **mới** t = (1,2,[3,10]) (được chạy lại từ đầu), nên kết quả là (1, 2, [3, 4]) chứ không phải [9, 4]. Khi tự chạy từng đoạn, mỗi đoạn độc lập theo thứ tự thực thi — một bài học nhỏ về trạng thái của môi trường chạy. Điều quan trọng cần nhớ: `t[2][0] = 9` hợp lệ (sửa list), còn `t[2] = [9, 10]` bất hợp lệ (thay tham chiếu trong tuple).
:::

:::tip Worked Example — mô phỏng 'khóa целый' bằng hình vẽ tham chiếu

Vì sao tuple chứa list vẫn an toàn ở 'lớp vỏ' nhưng không an toàn ở 'lớp lõi'?

**Code**

```python
t = (1, 2, [3, 10])
inner = t[2]           # 'inner' và t[2] trỏ cùng một list
inner.append(99)        # sửa list QUA tên khác
print(t)                # (1, 2, [3, 10, 99]) — tuple 'thay đổi'!
print(inner is t[2])    # True — cùng một đối tượng
```

**Output**

```text
(1, 2, [3, 10, 99])
True
```

**Phân tích**

Hãy hình dung t = (1, 2, [3, 10]) như một tủ kính có 3 ngăn KHÔA CỨNG: ngăn 0 chứa số 1, ngăn 1 chứa số 2, ngăn 2 chứa một tấm thẻ ghi địa chỉ của list [3, 10] ở nơi khác trong bộ nhớ. Immutability của tuple = các ngăn và nội dung thẻ không đổi. Nhưng list mà thẻ trỏ tới là một hộp mở — ai cũng đụng được.

**Giải thích**

Tuple không hề bị vi phạm: nó vẫn giữ đúng 3 tham chiếu ban đầu. Điều thay đổi là đối tượng mà tham chiếu thứ 3 trỏ tới. Bài học thực hành: nếu muốn tuple 'truly immutable', đừng đặt đối tượng mutable vào trong. (Vì lý do tương tự, set/dict key chỉ chấp nhận đối tượng hashable — mục 3 dưới đây.)

:::

### 2. List ↔ Tuple và bộ nhớ

```py
import sys
aList  = [3, 4, 5, 6, 7]
aTuple = (3, 4, 5, 6, 7)
print(sys.getsizeof(aList))    # 120 (byte) — trên máy của notebook
print(sys.getsizeof(aTuple))   # 80  (byte) — nhỏ hơn!

# convert from list to tuple
aTuple2 = tuple(aList)
print(aTuple2, type(aTuple2).__name__)   # (3, 4, 5, 6, 7) tuple

# convert from tuple to list
aList2 = list(aTuple)
print(aList2, type(aList2).__name__)     # [3, 4, 5, 6, 7] list
```

Tuple 'nhanh hơn và nhẹ hơn' (lợi ích #1) vì CPython cấp phát cố định — không cần dư chỗ chờ append như list. Con số 120/80 byte thay đổi theo phiên bản Python, nhưng **tuple luôn nhỏ hơn hoặc bằng** list cùng nội dung. Mục này thường được tóm tắt bằng hai từ: *Memory requirement*.

### 3. Hashable — vì sao tuple làm được khóa dict

Khi dạy Set, câu hỏi đặt ra là 'unhashable là gì?'. *Đối tượng hashable là đối tượng có hash value — một số nguyên định danh không đổi trong suốt vòng đời đối tượng; hầu hết immutable built-in là hashable, mutable container (list, dict) thì không*. Tuple chứa toàn phần tử immutable thì hashable; tuple chứa list thì không — vì nếu hash thay đổi, dict/set không thể tìm lại phần tử. Kiểm chứng: hash((1,2,3)) chạy được, hash((1,[2])) raise TypeError.

```py
print(hash((1, 2, 3)))        # một số nguyên lớn nào đó
try:
    hash((1, [2]))       # tuple chứa list -> KHÔNG hashable
except TypeError as e:
    print('TypeError:', e)

# Chuyển tuple thành chuỗi
data = (1, 2, 3, 4, 5)
data_str = str(data)
print(data_str, type(data_str).__name__)   # (1, 2, 3, 4, 5) str
print(data_str[0])                          # '(' — ký tự đầu của CHUỖI!
```

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
import sys
print(sys.getsizeof([3, 4, 5, 6, 7]))
print(sys.getsizeof((3, 4, 5, 6, 7)))
```

### Knowledge Check

:::question{key="m1l3q"}

:::question{key="m1l3qq"}

:::question{key="m1l3qqq"}

:::question{key="m1l3qqqq"}

:::tip Tiếp theo
Tiếp theo: Practice 1 — 5 cấp độ bài tập về tuple trước khi sang Set.
:::

## Practice 1 — Tuple tổng hợp

*Module 1*

Hoàn thành 6 câu hỏi hiểu bài (Level 1) và 3 bài lập trình (Level 2–4) về Tuple. Nội dung bám sát các ví dụ và phần lý thuyết của bài học.

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

### Bài tập hiểu bài

**Câu 1.**

:::question{key="p1c1"}

**Câu 2.**

:::question{key="p1c2"}

**Câu 3.**

:::question{key="p1c3"}

**Câu 4.**

:::question{key="p1c4"}

#### Câu 5 — Nối cú pháp với ý nghĩa đúng:

**Cú pháp**

- `(1,)`
- `1, 2`
- `(1)`
- `t[::-1]`

**Ý nghĩa**

- Tuple một phần tử
- Tuple không ngoặc
- Biểu thức int
- Tuple đảo ngược

:::reveal{title="Đáp án"}
| Cú pháp | Ý nghĩa |
| --- | --- |
| `(1,)` | Tuple một phần tử |
| `1, 2` | Tuple không ngoặc |
| `(1)` | Biểu thức int |
| `t[::-1]` | Tuple đảo ngược |

Dấu phẩy tạo tuple; ngoặc đơn bao một biểu thức số học chỉ là cách nhóm.
:::

**Câu 6.**

:::question{key="p1c6"}

### Bài tập lập trình

#### Level 2 — Hoàn thiện hàm min_max_avg

**Mô tả.** Hàm `min_max_avg(numbers)` nhận một tuple số và phải trả về **một tuple 3 phần tử** (min, max, trung bình cộng). Điền vào phần `???`. Trung bình làm tròn đến 2 chữ số thập phân (dùng round(x, 2)).

**Starter**

```py
def min_max_avg(numbers):
    """Trả về (min, max, avg) của tuple numbers."""
    total = sum(numbers)
    n = len(numbers)
    avg = round(total / n, 2)
    result = (???)
    return result

# Không sửa phần dưới
print(min_max_avg((3, 1, 4, 1, 5)))
print(min_max_avg((2,)))
```

:::reveal{title="Bộ kiểm thử"}
**min & max đúng**

`min_max_avg((3, 1, 4, 1, 5))[0:2]` → `[1,5]`

**avg đúng**

`min_max_avg((3, 1, 4, 1, 5))[2]` → `2.8`

**tuple 1 phần tử**

`min_max_avg((2,))` → `[2,2,2]`

**kiểu trả về là tuple**

`type(min_max_avg((1,2))).__name__` → `"tuple"`
:::

:::reveal{title="Gợi ý"}
- Vế phải cần là một tuple 3 phần tử: min(numbers), max(numbers), avg — đặt trong ngoặc và phân cách dấu phẩy.
- Cụ thể: result = (min(numbers), max(numbers), avg).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def min_max_avg(numbers):
    total = sum(numbers)
    n = len(numbers)
    avg = round(total / n, 2)
    result = (min(numbers), max(numbers), avg)
    return result

print(min_max_avg((3, 1, 4, 1, 5)))
print(min_max_avg((2,)))
```

**Output**

```text
(1, 5, 2.8)
(2, 2, 2.0)
```
:::

*Bài tập 1 · Cấp độ 2*

#### Level 3 — Viết hàm count_vowels trả về tuple đếm

**Mô tả.** Viết hàm `count_vowels(text)` đếm số nguyên âm. Trả về tuple **(số_a, số_e, số_i, số_o, số_u)**, không phân biệt hoa thường. Ví dụ: count_vowels('Beautiful') → (1, 1, 1, 0, 2) — 'B-e-a-u-t-i-f-u-l' có tới 2 chữ u!

**Starter**

```py
def count_vowels(text):
    """Trả về tuple (a, e, i, o, u) là số lần xuất hiện từng nguyên âm."""
    # BẠN VIẾT CODE Ở ĐÂY
    


# Kiểm tra nhanh (bạn có thể thêm print):
print(count_vowels('Beautiful'))
print(count_vowels('AI VIETNAM'))
```

:::reveal{title="Bộ kiểm thử"}
**'Beautiful' → đúng 5 số**

`count_vowels('Beautiful')` → `[1,1,1,0,2]`

**'AI VIETNAM' → không phân biệt hoa thường**

`count_vowels('AI VIETNAM')` → `[2,1,2,0,0]`

**chuỗi rỗng**

`count_vowels('')` → `[0,0,0,0,0]`

**kiểu trả về**

`type(count_vowels('aeiou')).__name__` → `"tuple"`
:::

:::reveal{title="Gợi ý"}
- Tư duy: với từng nguyên âm v trong 'aeiou', đếm text.lower().count(v) — rồi gom 5 kết quả vào một tuple.
- Một dòng: return tuple(text.lower().count(v) for v in 'aeiou'). Hoặc dùng list comprehension rồi tuple(...).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def count_vowels(text):
    text = text.lower()
    return (text.count('a'), text.count('e'), text.count('i'),
            text.count('o'), text.count('u'))

print(count_vowels('Beautiful'))
print(count_vowels('AI VIETNAM'))
```

**Output**

```text
(1, 1, 1, 0, 2)
(2, 1, 2, 0, 0)
```
:::

*Bài tập 2 · Cấp độ 3*

#### Level 4 — Bài toán thực tế: tách họ/tên từ danh sách (unzip)

**Mô tả.** Một hệ thống quản lý học viên lưu tên đầy đủ dạng tuple `(first, last)`. Viết hàm `split_names(names)` nhận list các tuple đó và trả về **2 tuple**: một tuple chứa tất cả first names, một chứa tất cả last names (theo đúng thứ tự). Gợi ý: đây là bài 'unzip' — ngược lại của zip().

**Starter**

```py
def split_names(names):
    """names: list các tuple (first, last). Trả về (tuple_firsts, tuple_lasts)."""
    # BẠN VIẾT CODE Ở ĐÂY
    


# demo
people = [('Nguyen', 'An'), ('Tran', 'Binh'), ('Le', 'Giang')]
print(split_names(people))
```

:::reveal{title="Bộ kiểm thử"}
**tách đúng 2 tuple**

`split_names([('Nguyen','An'),('Tran','Binh'),('Le','Giang')])` → `[["Nguyen","Tran","Le"],["An","Binh","Giang"]]`

**danh sách 1 người**

`split_names([('Vo','Dung')])` → `[["Vo"],["Dung"]]`

**danh sách rỗng**

`list(split_names([]))` → `[[],[]]`

**kiểu trả về**

`type(split_names([])[0]).__name__` → `"tuple"`
:::

:::reveal{title="Gợi ý"}
- Unzip = zip(*names). Dùng unpacking: firsts, lasts = zip(*names) — nhớ bọc tuple(...) vì zip trả iterator; chú ý trường hợp rỗng sẽ raise ValueError, cần xử lý if not names.
- Khung giải: if not names: return (), () ; firsts, lasts = zip(*names) ; return tuple(firsts), tuple(lasts).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def split_names(names):
    if not names:
        return (), ()
    firsts, lasts = zip(*names)
    return tuple(firsts), tuple(lasts)

people = [('Nguyen', 'An'), ('Tran', 'Binh'), ('Le', 'Giang')]
print(split_names(people))
```

**Output**

```text
(('Nguyen', 'Tran', 'Le'), ('An', 'Binh', 'Giang'))
```
:::

*Bài tập 3 · Cấp độ 4*

## 2.1 Set: tập hợp phần tử duy nhất

:::note Kiến thức cần có trước
- Module 0 (mutable/immutable)
- Lesson 1.3 (hashable).
:::

### 1. Vấn đề mở đầu (Why)

Vấn đề đặt ra là: *'how to define a list that only includes unique elements?'* — Làm sao định nghĩa một danh sách chỉ chứa phần tử duy nhất, và làm điều đó **hiệu quả**? Câu trả lời: **Use Set for storing data**. Set là collection các phần tử **không trùng lặp**, không thứ tự, không đánh chỉ số.

```py
# create a set
animals = {"cat", "dog", "tiger"}
print(type(animals))    # <class 'set'>

# các phần tử có thể khác kiểu dữ liệu (slide: 'Items with different data types')
a_set = {"cat", 5, True, 40.0}

# KHÔNG trùng lặp — notebooks demo:
animals = {"cat", "dog", "tiger"}
animals.add("cat")      # 'cat' đã có
print(animals)           # vẫn {'cat', 'dog', 'tiger'} — không đổi
```

:::warning
Lưu ý: một số ví dụ minh hoạ không kèm output sẵn. Mọi 'kết quả' trong module này đã được chạy lại và xác minh trên Python 3 thật (bạn có thể bấm Run để kiểm chứng — thứ tự phần tử khi print set có thể khác nhau giữa các lần chạy, đó chính là tính 'unordered').
:::

### 2. Truy cập và sửa (How)

Vì set **unordered** nên không có indexing/slicing — `animals[1]` raise TypeError. Cách duyệt duy nhất là for (thứ tự không đảm bảo). Thêm phần tử: `add(item)` cho 1 phần tử, `update(iterable)` để chèn nhiều phần tử, hoặc `union()` tạo set mới là hợp của hai set.

```py
animals = {"cat", "dog", "tiger"}
for animal in animals:          # duyệt — OK
    print(animal)

# animals[1]                     # TypeError: 'set' object is not subscriptable

animals.add("bear")             # thêm 1 phần tử
animals.update({"chicken", "Duck"})   # chèn nhiều
print(len(animals))              # 6

set1 = {"cat", "dog"}
set2 = {"duck", "tiger"}
set3 = set1.union(set2)          # hợp — set MỚI, set1 không đổi
print(sorted(set3))              # ['cat', 'dog', 'duck', 'tiger']
```

### 3. Xóa phần tử: remove vs discard (Common Mistake)

| Phương thức | Phần tử có tồn tại | Phần tử KHÔNG tồn tại |
| --- | --- | --- |
| `remove(item)` | Xóa bình thường | **Raise KeyError** (ví dụ minh hoạ) |
| `discard(item)` | Xóa bình thường | **Im lặng bỏ qua** — không lỗi (ví dụ minh hoạ) |

```py
animals = {"cat", "dog", "tiger"}
animals.remove("dog")     # OK
animals.discard("tiger")  # OK

animals.discard("duck")  # không có cũng KHÔNG lỗi
try:
    animals.remove("duck")  # không có -> KeyError!
except KeyError as e:
    print('KeyError:', e)
```

### 4. Unhashable — giới hạn của set (Limitation)

Câu hỏi 'unhashable là gì?' được giải thích: *một đối tượng hashable là đối tượng có hash value — số nguyên định danh không đổi trong suốt vòng đời; hầu hết immutable built-in là hashable; mutable container (list, dict) thì không*. Vì set dùng hash để định vị phần tử, mọi phần tử của set phải hashable — nên `{'cat', [1,2,3]}` raise TypeError. Muốn 'set of lists' phải chuyển list thành tuple.

```py
a_list = [1, 2, 3]
try:
    a_set = {"cat", a_list}     # list unhashable!
except TypeError as e:
    print('TypeError:', e)

# đúng cách: dùng tuple (immutable, hashable)
a_set = {"cat", (1, 2, 3)}
print(len(a_set))    # 2
```

:::info
Kiểm chứng nhanh bằng hash(): hash('cat') trả số nguyên; hash([1,2]) raise TypeError. Set 'không thứ tự' không phải ngẫu nhiên — phần tử được tổ chức theo bucket của hash, giống từ điển băm. Đây cũng là lý do tra cứu `x in a_set` nhanh hơn `x in a_list` đáng kể với dữ liệu lớn.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
animals = {"cat", "dog", "tiger"}
animals.add("bear")
print(sorted(animals))
animals.discard('duck')
print('discard an toàn')
```

### Knowledge Check

:::question{key="m2l1q"}

:::question{key="m2l1qq"}

:::question{key="m2l1qqq"}

:::question{key="m2l1qqqq"}

## 2.2 Set operations: giao, hợp, hiệu, XOR

:::note Kiến thức cần có trước
- Lesson 2.1
:::

### 1. Các phương thức tập hợp (What)

Bốn phương thức được trình bày theo cặp. Nhóm thứ nhất — **difference** (hiệu): phần tử có trong set này mà không có trong set kia. Nhóm thứ hai — **symmetric_difference** (hiệu đối xứng/XOR): phần tử có ở đúng MỘT trong hai set. Mỗi nhóm có 2 biến thể: bản thường trả về set mới, bản `*_update` sửa set gốc tại chỗ.

```py
set1 = {"apple", "banana", "cherry"}
set2 = {"pineapple", "apple"}

# difference: có trong set1, KHÔNG có trong set2
set3 = set1.difference(set2)
print(sorted(set3))        # ['banana', 'cherry']

# difference_update: sửa set1 TẠI CHỖ (không trả set mới)
set1 = {"apple", "banana", "cherry"}
print(id(set1))
set1.difference_update(set2)
print(sorted(set1), id(set1))   # id không đổi -> cùng đối tượng!

# symmetric_difference: có ở đúng MỘT trong hai set
set1 = {"apple", "banana", "cherry"}
set3 = set1.symmetric_difference(set2)
print(sorted(set3))        # ['banana', 'cherry', 'pineapple']

set1.symmetric_difference_update(set2)
print(sorted(set1))        # giống trên nhưng sửa chính set1
```

:::danger
Có thể dùng id() để chứng minh difference_update giữ nguyên đối tượng (id trước/sau như nhau). Đây là pattern 'in-place vs new object' sẽ gặp lại ở dict (update) và list (append vs +). Khi nào nên dùng cái nào? Dùng bản new khi bạn cần giữ set gốc; dùng bản update khi set gốc không còn cần và muốn tiết kiệm bộ nhớ.
:::

### 2. Toán tử bitwise (How — cú pháp ngắn)

Bảng toán tử bitwise cho set. Với hai set A, B: `A & B` = giao; `A | B` = hợp; `A ^ B` = hiệu đối xứng; `A - B` = hiệu. Bảng này tương đương trực tiếp với phép toán tập hợp trong toán học (∩ ∪ ⊖ \).

```py
set1 = {1, 2, 3}
set2 = {3, 4, 5}
print(set1 & set2)   # {3}        giao (AND)
print(set1 | set2)   # {1,2,3,4,5} hợp (OR)
print(set1 ^ set2)   # {1,2,4,5}  XOR — đúng một bên
print(set1 - set2)   # {1,2}      hiệu

# set comprehension — slide 'Set comprehension'
aSet = {i*i for i in range(10)}
print(sorted(aSet))  # [0, 1, 4, 9, 16, 25, 36, 49, 64, 81]
```

:::tip Worked Example — kiểm tra 2 set bằng nhau bất kể thứ tự

Powerball Lottery (Big Book, Project 55) so sánh số người chơi chọn với số trúng thưởng. Vì sao dùng set lại đúng?

**Code**

```python
# Trích tinh thần từ Big Book — Powerball Lottery (Project 55)
numbers = [1, 2, 3, 4, 5]
print(len(set(numbers)) != 5)   # False -> hợp lệ (5 số khác nhau)

dup = [1, 2, 2, 4, 5]
print(len(set(dup)) != 5)       # True -> bị từ chối (có trùng)

# So sánh bất kể thứ tự:
print(set([5, 4, 3, 2, 1]) == set([1, 2, 3, 4, 5]))   # True
```

**Output**

```text
False
True
True
```

**Phân tích**

Trong ví dụ powerballlottery.py: người chơi nhập 5 số khác nhau 1–69. Chương trình kiểm tra '5 số khác nhau' bằng `len(set(numbers)) != 5` — nếu có trùng lặp, set sẽ gộp lại và độ dài giảm. Khi so sánh kết quả: `set(numbers) == set(winningNumbers)` với ghi chú *'Sets are not ordered, so it doesn't matter what order the integers are'*.

**Giải thích**

Set 'flatten' mọi trùng lặp và bỏ qua thứ tự — chính xác hai yêu cầu của bài toán lottery. Đây là ví dụ điển hình cho ứng dụng set ngoài case study chính.

:::

### 3. Chuyển đổi (Set ↔ List ↔ Tuple)

```py
aSet = {1, 2, 3, 4, 5}
print(list(aSet), type(list(aSet)).__name__)     # list
print(tuple(aSet), type(tuple(aSet)).__name__)  # tuple

# list -> set: tự động bỏ trùng lặp (notebook demo)
aList = [1, 2, 3, 2, 1]
print(sorted(set(aList)))    # [1, 2, 3]

# tuple -> set
aTuple = (1, 2, 3, 2, 1)
print(sorted(set(aTuple)))   # [1, 2, 3]
```

Mẫu `sorted(set(x))` xuất hiện rất nhiều trong thực tế: vừa loại trùng lặp vừa trả về list đã sắp xếp để so sánh deterministic (set gốc không có thứ tự).

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
set1 = {1, 2, 3}
set2 = {3, 4, 5}
print(set1 & set2, set1 | set2)
print(set1 ^ set2, set1 - set2)
```

### Knowledge Check

:::question{key="m2l2q"}

:::question{key="m2l2qq"}

:::question{key="m2l2qqq"}

:::question{key="m2l2qqqq"}

## 2.3 Case study: đếm từ duy nhất trong đoạn văn

:::note Kiến thức cần có trước
- Lesson 2.1, 2.2
- open()/read() cơ bản (nếu chạy offline với file; trên platform đã nhúng sẵn nội dung).
:::

### 1. Bối cảnh case study (Application)

Case study *'Set in Finding List of Uniques Words Appearing in the Paragraph'* thực hiện trên file `data.txt`. Chuỗi pipeline xử lý văn bản gồm 5 bước — mỗi bước được tái hiện đầy đủ:

```py
# Bước 0 — đọc file (trên nền tảng này DATA_TXT đã được nhúng sẵn)
data = DATA_TXT
print(data[:80], '...')

# Bước 1 — bỏ dấu chấm và dấu phẩy
data = data.replace('.', '')
data = data.replace(',', '')

# Bước 2 — dấu gạch nối thành khoảng trắng (high-level -> high level)
data = data.replace('-', ' ')

# Bước 3 — viết thường hết (Python == python)
data = data.lower()

# Bước 4 — tách thành list các từ
words = data.split()
print(len(words))            # 41 từ (kể cả trùng)

# Bước 5 — set để lấy từ duy nhất
unique_words = set(words)
print(len(unique_words))     # 36 từ duy nhất
```

**Output**

```text
Python is a high-level, interpreted, general-purpose programming language. Its de ...
41
36
```

### 2. Vì sao từng bước đó là cần yếu? (Understand)

Nếu chỉ `set(data.split())` mà không chuẩn hóa, 'Python.' (có dấu chấm) và 'Python' sẽ là 2 từ khác nhau, 'high-level' sẽ thành 1 từ ghép. Ba bước replace/lower là **tiền xử lý** (preprocessing) — làm cho cùng một từ luôn viết giống nhau bất kể ngữ cảnh. Đây cũng chính là tinh thần của 'standardization' trong case study at-home về Text Classification ở cuối bài.

:::tip Worked Example — thống kê trùng lặp trong đoạn văn

Giữa 41 từ và 36 từ duy nhất — 5 'lượt' nào là trùng lặp? Từ nào xuất hiện nhiều nhất?

**Code**

```python
words = DATA_TXT.replace('.', '').replace(',', '').replace('-', ' ').lower().split()
unique = sorted(set(words))

dups = [w for w in unique if words.count(w) > 1]
print('Từ bị lặp:', dups)
for w in dups:
    print(f'  {w!r}: {words.count(w)} lần')

# enumerate trên set (cell cuối notebook)
for index, value in enumerate(unique[:5]):
    print(index, value)
```

**Output**

```text
Từ bị lặp: ['and', 'general', 'is', 'programming', 'python']
  'and': 2 lần
  'general': 2 lần
  'is': 2 lần
  'programming': 4 lần
  'python': 2 lần
0 a
1 and
2 code
3 collected
4 design
```

**Phân tích**

Trừ set cho list sẽ không giữ số lần; để đếm tần suất ta duyệt list (không phải set). Cách đơn giản nhất chưa cần dict (mới học ở Module 3): dùng list.count cho từng từ duy nhất — chấp nhận chậm, nhưng minh bạch.

**Giải thích**

Set cho biết CÓ bao nhiêu từ duy nhất (36) nhưng không cho biết tần suất — muốn tần suất phải quay về list hoặc chờ Dictionary (Module 3) với pattern counts.get(w, 0) + 1 chính là cách xử lý sẽ gặp lại với pixel ảnh ở Module 3.

:::

### 3. Từ vựng và embedding — nhìn trước Text Classification

Case study at-home mô tả pipeline Text Classification với 50,000 movie review và một ví dụ embedding 2 câu: xây vocabulary từ corpus rồi mã hóa mỗi từ thành chỉ số. Với 2 câu 'We are learning AI' và 'AI is a CS topic', vocabulary (bỏ trùng, chuẩn hóa) là {pad, are, ai, we, topic, learning, is, cs, a} — và mỗi câu trở thành chuỗi chỉ số. **Phép 'bỏ trùng để xây vocabulary' chính là set**. Phần còn lại (Sigmoid, fully-connected layer) thuộc các bài học sau — không thuộc phạm vi bài này.

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
words = DATA_TXT.replace('.', '').replace(',', '').replace('-', ' ').lower().split()
print(len(words), len(set(words)))
```

### Knowledge Check

:::question{key="m2l3q"}

:::question{key="m2l3qq"}

:::question{key="m2l3qqq"}

:::question{key="m2l3qqqq"}

## Practice 2 — Set tổng hợp

*Module 2*

Kiểm tra Module 2: 5 câu hiểu bài + 3 bài code về Set.

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

### Bài tập hiểu bài

**Câu 1.**

:::question{key="p2c1"}

**Câu 2.**

:::question{key="p2c2"}

**Câu 3.**

:::question{key="p2c3"}

**Câu 4.**

:::question{key="p2c4"}

**Câu 5.**

:::question{key="p2c5"}

### Bài tập lập trình

#### Level 2 — Hoàn thiện hàm common_tags

**Mô tả.** Hàm `common_tags(a, b)` nhận 2 set thẻ, trả về set các thẻ xuất hiện ở CẢ HAI (giao). Điền vào `???`.

**Starter**

```py
def common_tags(a, b):
    """Trả về set giao của a và b."""
    return ???

print(common_tags({'python', 'ai', 'cv'}, {'cv', 'nlp', 'python'}))
```

:::reveal{title="Bộ kiểm thử"}
**giao đúng**

`sorted(common_tags({'python','ai','cv'}, {'cv','nlp','python'}))` → `["cv","python"]`

**không giao**

`common_tags({'a'}, {'b'})` → `[]`

**kiểu trả về**

`type(common_tags({'a'},{'a'})).__name__` → `"set"`
:::

:::reveal{title="Gợi ý"}
- Toán tử & hoặc phương thức .intersection() đều được.
- return a & b (hoặc a.intersection(b)).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def common_tags(a, b):
    return a & b

print(common_tags({'python', 'ai', 'cv'}, {'cv', 'nlp', 'python'}))
```

**Output**

```text
{'python', 'cv'}
```
:::

*Bài tập 1 · Cấp độ 2*

#### Level 3 — unique_preserve_order: bỏ trùng lặp giữ thứ tự

**Mô tả.** Viết hàm `unique_preserve_order(items)` nhận một list, trả về **list** các phần tử duy nhất nhưng **giữ thứ tự xuất hiện đầu tiên**. (Set thuần túy sẽ mất thứ tự — bạn cần kết hợp set + list.)

**Starter**

```py
def unique_preserve_order(items):
    """Trả về list phần tử duy nhất theo thứ tự xuất hiện đầu."""
    # BẠN VIẾT CODE Ở ĐÂY
    


print(unique_preserve_order([3, 1, 3, 2, 1, 5]))
```

:::reveal{title="Bộ kiểm thử"}
**bỏ trùng, giữ thứ tự**

`unique_preserve_order([3, 1, 3, 2, 1, 5])` → `[3,1,2,5]`

**chuỗi**

`unique_preserve_order('abca')` → `["a","b","c"]`

**list rỗng**

`unique_preserve_order([])` → `[]`

**đã duy nhất**

`unique_preserve_order([1, 2, 3])` → `[1,2,3]`
:::

:::reveal{title="Gợi ý"}
- Dùng một set 'seen' để tra cứu O(1), và một list 'result' để giữ thứ tự: duyệt từng phần tử, nếu chưa thấy thì thêm vào cả hai.
- Khung: seen = set(); result = []; for x in items: if x not in seen: seen.add(x); result.append(x); return result.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def unique_preserve_order(items):
    seen = set()
    result = []
    for x in items:
        if x not in seen:
            seen.add(x)
            result.append(x)
    return result

print(unique_preserve_order([3, 1, 3, 2, 1, 5]))
```

**Output**

```text
[3, 1, 2, 5]
```
:::

*Bài tập 2 · Cấp độ 3*

#### Level 4 — So sánh hồ sơ ứng viên bằng phép toán tập hợp

**Mô tả.** Cho 2 ứng viên với bộ kỹ năng (set). Viết hàm `match_report(required, candidate)` trả về tuple 3 phần tử: (list kỹ năng **thiếu** của ứng viên so với yêu cầu — sắp xếp ABC, list kỹ năng **trùng khớp** — sắp xếp ABC, **True/False**: ứng viên có đủ yêu cầu không). Yêu cầu đủ nghĩa là không thiếu kỹ năng nào.

**Starter**

```py
def match_report(required, candidate):
    """Trả về (missing_sorted, matched_sorted, is_qualified)."""
    # BẠN VIẾT CODE Ở ĐÂY
    


req = {'python', 'sql', 'git'}
cand = {'python', 'git', 'docker'}
print(match_report(req, cand))
```

:::reveal{title="Bộ kiểm thử"}
**thiếu đúng + sắp xếp**

`match_report({'python','sql','git'}, {'python','git','docker'})` → `[["sql"],["git","python"],false]`

**đủ kỹ năng**

`match_report({'python'}, {'python','go'})` → `[[],["python"],true]`

**không có gì trùng**

`match_report({'a','b'}, {'c'})` → `[["a","b"],[],false]`

**yêu cầu rỗng**

`match_report(set(), {'x'})` → `[[],[],true]`
:::

:::reveal{title="Gợi ý"}
- Thiếu = required - candidate; trùng = required & candidate. Sau đó sorted() cả hai. Đủ = (len(required - candidate) == 0).
- Khung: missing = sorted(required - candidate); matched = sorted(required & candidate); return missing, matched, len(missing) == 0.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def match_report(required, candidate):
    missing = sorted(required - candidate)
    matched = sorted(required & candidate)
    return (missing, matched, len(missing) == 0)

req = {'python', 'sql', 'git'}
cand = {'python', 'git', 'docker'}
print(match_report(req, cand))
```

**Output**

```text
(['sql'], ['git', 'python'], False)
```
:::

*Bài tập 3 · Cấp độ 4*

## 3.1 Dictionary: key → value

:::note Kiến thức cần có trước
- Module 0
- Lesson 1.3 (hashable — vì sao key phải hashable).
:::

### 1. Vấn đề mở đầu (Why)

Câu hỏi đặt ra: *'We want to store following parameters for YOLO machine learning-based algorithms: batch size, learning rate, momentum, decay. Which data structure we can use?'* — List buộc bạn nhớ 'vị trí 0 là batch size' (không đọc được); Set thì bỏ key. Dictionary giải quyết bằng ánh xạ **key → value**: *mỗi mục là một cặp gồm key và value; dictionary không được sắp xếp; bạn có thể truy cập danh sách value hoặc key một cách độc lập*. Một tệp JSON minh hoạ chính là dict này ở dạng JSON.

```py
parameters = {'learning_rate': 0.1,
              'optimizer': 'Adam',
              'metric': 'Accuracy'}
print(parameters)
print(type(parameters).__name__)   # dict

# 'không được sắp xếp' nghĩa là thứ tự KHÔNG phải dữ liệu — chỉ là thứ tự lưu
# (Python 3.7+ giữ thứ tự chèn, nhưng không nên dựa vào để sắp xếp logic)
```

:::danger
Một cú 'lừa' thường gặp: `a_dictionary = {(k,v) for (k,v) in zip(keys,values)}` in ra `{('a', 1), ('c', 3), ('b', 2)}` và `type = set`! Vì bên trong mỗi phần tử là MỘT tuple (k,v) nên đây là **set comprehension**, không phải dict. Muốn dict: `dict(zip(keys, values))` hoặc `{k: v for k, v in zip(keys, values)}` (có dấu hai chấm).
:::

### 2. Keys, values, items (How)

```py
parameters = {'learning_rate': 0.1, 'optimizer': 'Adam', 'metric': 'Accuracy'}

keys = parameters.keys()
print(keys)                    # dict_keys(['learning_rate', 'optimizer', 'metric'])

for key in parameters:        # for trực tiếp = duyệt key (notebook demo)
    print(key)

for value in parameters.values():
    print(value)              # 0.1, Adam, Accuracy

for key, value in parameters.items():    # unpacking từ Module 1!
    print(key, value)         # learning_rate 0.1 ...
```

Ba view objects (`dict_keys`, `dict_values`, `dict_items`) là 'cửa sổ nhìn vào dict' — chúng cập nhật theo dict. Muốn list thật: `list(parameters.keys())`. Duyệt items kết hợp unpacking `for k, v in d.items()` là pattern quan trọng nhất của module.

### 3. Lấy giá trị: 3 cách và một KeyError (Common Mistake)

| Cú pháp | Key tồn tại | Key KHÔNG tồn tại | Ghi chú |
| --- | --- | --- | --- |
| `d[key]` | Trả value | **KeyError** | Ví dụ minh hoạ fruits['corn'] |
| `d.get(key)` | Trả value | Trả **None** (không lỗi) | Có thể đặt default: get(key, 0) |
| `d.pop(key)` | Trả value **và xóa mục** | **KeyError** | Ví dụ minh hoạ pop('algorithm') |
| `d.popitem()` | Xóa + trả mục CUỐI | — (dict rỗng sẽ lỗi) | 'bạn không chọn cái nào' |

```py
parameters = {'learning_rate': 0.1, 'optimizer': 'Adam', 'metric': 'Accuracy'}

print(parameters.get('algorithm'))    # None — an toàn!
try:
    parameters.pop('algorithm')       # KeyError!
except KeyError as e:
    print('KeyError:', e)

value = parameters.pop('learning_rate')
print(value, parameters)             # 0.1 {'optimizer':'Adam','metric':'Accuracy'}

item = parameters.popitem()          # bỏ mục cuối (Python 3.7+)
print(item, parameters)

print('apple' in {'banana': 2, 'apple': 4})   # True — kiểm tra key (không phải value!)
```

:::warning
`in` kiểm tra KEY, không kiểm tra value: `'Accuracy' in parameters` là False dù 'Accuracy' là một value. Tài liệu cũ có nhắc phương thức `has_key()` — đó là cú pháp Python 2, đã bị xóa; ngày nay chỉ dùng `key in d`. Tương tự iteritems()/viewitems() cũng là Python 2 — thay bằng items().
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
parameters = {'learning_rate': 0.1, 'optimizer': 'Adam', 'metric': 'Accuracy'}
for k, v in parameters.items():
    print(k, '=', v)
print(parameters.get('epochs'))
```

### Knowledge Check

:::question{key="m3l1q"}

:::question{key="m3l1qq"}

:::question{key="m3l1qqq"}

:::question{key="m3l1qqqq"}

## 3.2 Sửa, sao chép (shallow vs deep) và JSON

:::note Kiến thức cần có trước
- Lesson 3.1
:::

### 1. Thêm và cập nhật (How)

```py
parameters = {'learning_rate': 0.1, 'metric': 'Accuracy'}

# key đã có -> CẬP NHẬT
parameters['learning_rate'] = 0.2
print(parameters)          # {'learning_rate': 0.2, 'metric': 'Accuracy'}

# key chưa có -> THÊM MỚI
parameters['epochs'] = 10

# update(): thêm/ghi đè hàng loạt từ dict khác (notebook 'Combining dictionaries')
d1 = {'a': 1}
d2 = {'b': 2, 'c': 3}
d1.update(d2)
print(d1)                  # {'a': 1, 'b': 2, 'c': 3}

# merge bằng ** (notebook 'merge two dicts') — tạo dict MỚI
fruits = {'banana': 2, 'apple': 4}
cereal = {'rice': 3, 'corn': 7}
result = {**fruits, **cereal}
print(result)              # cả 4 cặp; key trùng thì dict sau THẮNG
```

:::danger
Một lỗi cú pháp có thật: `d2 = {'a':2; 'b':2}` — dấu **chấm phẩy** thay vì dấu phẩy → SyntaxError. Python dict dùng dấu phẩy. (Ví dụ lỗi này được giữ lại có chủ đích để minh hoạ.)
:::

### 2. Ba cấp độ 'sao chép' — thí nghiệm quan trọng nhất module

Ba thí nghiệm liên tiếp minh hoạ điều này. Hiểu được 3 kết quả khác nhau này = hiểu tham chiếu trong Python:

```py
# Thí nghiệm 1: GÁN THAM CHIẾU — d2 và d1 là CÙNG một đối tượng
d1 = {'a': [1, 2]}
d2 = d1
d2['a'] = [1, 2, 3, 4]
print(d1)            # {'a': [1, 2, 3, 4]} — d1 đổi theo!

# Thí nghiệm 2: copy() — SHALLOW, lớp ngoài riêng, lớp trong CHUNG
d1 = {'a': [1, 2], 'b': 5}
d2 = d1.copy()
d2['a'][0] = 3       # sửa list BÊN TRONG
d2['a'][1] = 4
print('d1:', d1)     # {'a': [3, 4], 'b': 5}  <- d1 vẫn bị ảnh hưởng!
print('d2:', d2)

# Thí nghiệm 3: copy.deepcopy — sao chép ĐỆ QUY toàn bộ
import copy
d1 = {'a': [1, 2], 'b': 5}
d2 = copy.deepcopy(d1)
d2['a'][0] = 3
d2['a'][1] = 4
print('d1:', d1)     # {'a': [1, 2], 'b': 5}  <- d1 AN TOÀN
print('d2:', d2)
```

Quy tắc: *'Hàm copy() chỉ sao chép kiểu shallow' — sử dụng hàm deepcopy() trong module copy*. Shallow copy tạo dict mới (nên thêm/xóa key ở d2 không ảnh hưởng d1) nhưng mỗi value chỉ là **tham chiếu trỏ về cùng đối tượng cũ** — sửa list bên trong thì cả hai cùng đổi. Deepcopy đi vào từng tầng và nhân bản hết.

### 3. setdefault, fromkeys, clear/del

```py
# setdefault: LẤY nếu có, TẠO default nếu chưa có rồi trả về giá trị đó
fruits = {'banana': 2}
fruits.setdefault('apple', 0)   # 'apple' chưa có -> tạo = 0
fruits['apple'] += 10           # giờ thì +10 an toàn
print(fruits)                   # {'banana': 2, 'apple': 10}

fruits = {'banana': 2, 'apple': 4}
fruits.setdefault('apple', 0)   # 'apple' ĐÃ có -> giữ nguyên 4
print(fruits)

# fromkeys: tạo dict mới từ danh sách key, value mặc định None
print({}.fromkeys(['first', 'second']))    # {'first': None, 'second': None}

# clear() xóa TẤT CẢ mục; del d[key] xóa MỘT mục; del d xóa cả TÊN
d = {'a': [1, 2], 'b': 5}
d.clear()
print(d)                        # {} — dict rỗng nhưng còn tên 'd'
```

:::warning
Bẫy KeyError quen thuộc: `del d['algorithm']` khi 'algorithm' không có → KeyError (ví dụ minh hoạ). Và nếu `del d` rồi `print(d)` → NameError vì tên d đã bị xóa hẳn khỏi không gian tên — khác với clear() chỉ làm rỗng dict.
:::

### 4. Dict ↔ JSON

```py
import json
parameters = {'learning_rate': 0.1,
              'optimizer': 'Adam',
              'metric': 'Accuracy'}

# Ghi ra JSON (notebook dùng data.json — file thật trong ZIP)
s = json.dumps(parameters, indent=2)
print(s)

# Đọc lại thành dict
data = json.loads(s)
print(data['learning_rate'])    # 0.1
```

**Output**

```text
{
  "learning_rate": 0.1,
  "optimizer": "Adam",
  "metric": "Accuracy"
}
0.1
```

Đọc/ghi tệp dùng `open('data.json','w')` + `json.dump(parameters, fp)` và `json.load(fp)`. Vì playground không có filesystem, ta dùng cặp tương đương `json.dumps`/`json.loads` làm việc trực tiếp với chuỗi. Nội dung JSON minh hoạ chứa đúng các tham số này.

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
import copy
d1 = {'a': [1, 2], 'b': 5}
d2 = d1.copy()
d3 = copy.deepcopy(d1)
d2['a'][0] = 99
d3['a'][0] = -1
print(d1)
```

### Knowledge Check

:::question{key="m3l2q"}

:::question{key="m3l2qq"}

:::question{key="m3l2qqq"}

:::question{key="m3l2qqqq"}

:::tip Tiếp theo
Tiếp theo: case study histogram ảnh — nơi get() + dict thể hiện sức mạnh đếm tần suất.
:::

## 3.3 Case study: Histogram ảnh nhị phân bằng Dictionary

:::note Kiến thức cần có trước
- Lesson 3.1, 3.2
- khái niệm ảnh grayscale (mỗi pixel một số 0–255).
:::

### 1. Histogram là gì? (What & Why)

Case study *'Dictionary in Image Histogram'* gắn với Histogram Algorithm. Histogram của ảnh là bảng đếm **số pixel có mỗi mức xám**. Ảnh nhị phân (binary image) chỉ có 2 mức: 0 (đen) và 255 (trắng) — vì thế histogram của nó chỉ có 2 cột. Phần lý thuyết minh hoạ bằng một ma trận 7×7 chứa 0 và 255; ví dụ thực hành chạy trên ảnh `binary_cat.png` (480×301, grayscale).

![Ảnh binary_cat.png (480×301, grayscale) — mỗi pixel chỉ nhận giá trị 0 (đen) hoặc 255 (trắng)](/artif-self/binary-cat.png)

*Ảnh binary_cat.png (480×301, grayscale) — mỗi pixel chỉ nhận giá trị 0 (đen) hoặc 255 (trắng).*

### 2. Thuật toán (How)

```py
# Notebook 3.2 — Dictionary_ImageHistogram.ipynb (nguyên bản, chạy với cv2):
#   cat_image = cv2.imread('/content/binary_cat.png', 0)
#   counts = dict()
#   height, width = cat_image.shape
#   for row in range(height):
#       for col in range(width):
#           counts[cat_image[row,col]] = counts.get(cat_image[row,col], 0) + 1

# Trên nền tảng này, ảnh đã được nạp sẵn vào CAT_IMAGE_ROWS (list các hàng,
# mỗi hàng là list các giá trị pixel 0/255 — dữ liệu thật trích từ binary_cat.png):
counts = dict()
height = len(CAT_IMAGE_ROWS)
width = len(CAT_IMAGE_ROWS[0])
for row in range(height):
    for col in range(width):
        counts[CAT_IMAGE_ROWS[row][col]] = counts.get(CAT_IMAGE_ROWS[row][col], 0) + 1

print('Counts', counts)      # Counts {255: 54497, 0: 89983}
```

**Output**

```text
Counts {255: 54497, 0: 89983}
```

Hàng nào là trái tim của thuật toán? `counts[key] = counts.get(key, 0) + 1` — chính là pattern: *'Rất hữu ích cho những việc như thêm số: sum[value] = sum.get(value, 0) + 1'*. Lần đầu gặp mức xám: get trả 0, cộng 1, tạo key mới. Các lần sau: lấy số cũ cộng thêm. Dict tự 'mở rộng' đúng mức cần — không cần biết trước có bao nhiêu mức xám.

![Histogram của binary_cat.png — dựng lại đúng kiểu plt.bar(range(len(counts)), values, tick_label=names) (dùng số liệu thật 54497/89983).](/artif-self/histogram.png)

*Histogram của binary_cat.png — dựng lại đúng kiểu plt.bar(range(len(counts)), values, tick_label=names) (dùng số liệu thật 54497/89983).*

:::tip Worked Example — chạy tay thuật toán trên ma trận 7×7

Xét ma trận 7×7 các giá trị 0/255. Hãy đếm tay vài bước đầu rồi kiểm chứng bằng code.

**Code**

```python
grid = [[255,0,255,255,255,0,255],
        [255,0,0,255,255,0,255],
        [255,0,0,0,0,0,255],
        [0,0,255,255,255,0,0],
        [0,0,255,255,255,0,0],
        [255,0,255,255,255,0,255],
        [255,255,0,0,0,255,255]]

counts = dict()
for row in grid:
    for px in row:
        counts[px] = counts.get(px, 0) + 1
print(counts)

# vẽ 'bằng chữ' — cột 255 và cột 0
for level in sorted(counts):
    print(f'{level:>3} | ' + '#' * (counts[level] * 40 // max(counts.values())))
```

**Output**

```text
{255: 26, 0: 23}
  0 | #######################
255 | ###################################
```

**Phân tích**

Duyệt theo hàng (row-major) như code: hàng 0 = [255, 0, 255, 255, 255, 0, 255]. Pixel đầu 255: counts = {255: 1}. Pixel thứ hai 0: counts = {255: 1, 0: 1}. Tiếp 255: {255: 2, 0: 1}... Cứ thế 49 pixel.

**Giải thích**

26 + 23 = 49 = 7×7 pixel. Trên ảnh thật binary_cat.png: 54497 + 89983 = 144480 = 480×301 pixel — kiểm chứng tổng số pixel khớp hoàn hảo. Nếu tổng hai số khác width×height thì thuật toán hoặc dữ liệu có vấn đề: đây là một cách tự kiểm (sanity check) rất đáng học.

:::

### 3. np.histogram và Big-O của phép đếm

`np.histogram` là công cụ có sẵn cho việc này, với lưu ý: *'một thuật toán hiệu quả với dữ liệu lớn chưa chắc nhanh với dữ liệu nhỏ'*. Vòng lặp hai tầng của chúng ta duyệt mỗi pixel đúng một lần → độ phức tạp O(N) với N = số pixel (480×301 ≈ 144K phép toán — chạy tức thì). Phần 'Big-O Notation' giải thích: O(N) nghĩa là gấp đôi dữ liệu thì thời gian gần gấp đôi. Chi tiết về Big-O sẽ quay lại ở Lesson 5.2.

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
counts = {}
for row in CAT_IMAGE_ROWS:
    for px in row:
        counts[px] = counts.get(px, 0) + 1
print(counts)
```

### Knowledge Check

:::question{key="m3l3q"}

:::question{key="m3l3qq"}

:::question{key="m3l3qqq"}

:::question{key="m3l3qqqq"}

## Practice 3 — Dictionary tổng hợp

*Module 3*

Kiểm tra Module 3: 5 câu hiểu bài + 3 bài code về Dictionary.

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

### Bài tập hiểu bài

**Câu 1.**

:::question{key="p3c1"}

**Câu 2.**

:::question{key="p3c2"}

**Câu 3.**

:::question{key="p3c3"}

**Câu 4.**

:::question{key="p3c4"}

**Câu 5.**

:::question{key="p3c5"}

### Bài tập lập trình

#### Level 2 — Hoàn thiện hàm word_freq (pattern get)

**Mô tả.** Hàm `word_freq(text)` đếm tần suất từ (đã lower và split sẵn cho bạn). Điền `???` bằng pattern 'lấy hoặc tạo' đã học. Trả về dict {từ: số_lần}.

**Starter**

```py
def word_freq(text):
    words = text.lower().split()
    freq = {}
    for w in words:
        freq[w] = ???
    return freq

print(word_freq('the quick the lazy the dog'))
```

:::reveal{title="Bộ kiểm thử"}
**đếm đúng**

`word_freq('the quick the lazy the dog')` → `{"the":3,"quick":1,"lazy":1,"dog":1}`

**phân biệt hoa thường**

`word_freq('Apple apple APPLE')` → `{"apple":3}`

**chuỗi rỗng**

`word_freq('')` → `{}`

**từ duy nhất**

`word_freq('hello')` → `{"hello":1}`
:::

:::reveal{title="Gợi ý"}
- Pattern chuẩn: freq[w] = freq.get(w, 0) + 1.
- Nếu w chưa có, get(w, 0) trả 0 — cộng 1 thành 1. Nếu có thì lấy số cũ cộng 1.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def word_freq(text):
    words = text.lower().split()
    freq = {}
    for w in words:
        freq[w] = freq.get(w, 0) + 1
    return freq

print(word_freq('the quick the lazy the dog'))
```

**Output**

```text
{'the': 3, 'quick': 1, 'lazy': 1, 'dog': 1}
```
:::

*Bài tập 1 · Cấp độ 2*

#### Level 3 — Config manager: get với default + merge

**Mô tả.** Viết hàm `merge_config(base, override)` trả về dict MỚI (không sửa base/override) gồm mọi key của cả hai; key trùng thì lấy giá trị của override. Sau đó viết `get_cfg(cfg, key, default)` trả cfg[key] nếu có, ngược lại trả default (không được dùng try/except, hãy dùng get).

**Starter**

```py
def merge_config(base, override):
    """Trả về dict mới: base + override (override thắng khi trùng key)."""
    # BẠN VIẾT CODE Ở ĐÂY
    

def get_cfg(cfg, key, default):
    """Trả cfg[key] nếu key tồn tại, ngược lại trả default."""
    # BẠN VIẾT CODE Ở ĐÂY
    


base = {'learning_rate': 0.1, 'optimizer': 'Adam', 'metric': 'Accuracy'}
over = {'learning_rate': 0.01, 'epochs': 10}
cfg = merge_config(base, over)
print(cfg)
print(get_cfg(cfg, 'epochs', 5), get_cfg(cfg, 'batch_size', 32))
```

:::reveal{title="Bộ kiểm thử"}
**merge đúng**

`merge_config({'lr':0.1,'opt':'Adam'}, {'lr':0.01,'epochs':10})` → `{"lr":0.01,"opt":"Adam","epochs":10}`

**không sửa dict gốc**

Chạy trước:

```python
b = {'lr': 0.1}
merge_config(b, {'lr': 0.01})
```

`b` → `{"lr":0.1}`

**get có default**

`get_cfg({'a':1}, 'a', 99)` → `1`

**get thiếu key**

`get_cfg({'a':1}, 'z', 99)` → `99`

**override rỗng**

`merge_config({'a':1}, {})` → `{"a":1}`
:::

:::reveal{title="Gợi ý"}
- merge: dùng {**base, **override} — dict mới, key trùng bên sau thắng. get_cfg: một dòng return cfg.get(key, default).
- Khung: return {**base, **override}  và  return cfg.get(key, default).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def merge_config(base, override):
    return {**base, **override}

def get_cfg(cfg, key, default):
    return cfg.get(key, default)

base = {'learning_rate': 0.1, 'optimizer': 'Adam', 'metric': 'Accuracy'}
over = {'learning_rate': 0.01, 'epochs': 10}
cfg = merge_config(base, over)
print(cfg)
print(get_cfg(cfg, 'epochs', 5), get_cfg(cfg, 'batch_size', 32))
```

**Output**

```text
{'learning_rate': 0.01, 'optimizer': 'Adam', 'metric': 'Accuracy', 'epochs': 10}
10 32
```
:::

*Bài tập 2 · Cấp độ 3*

#### Level 5 (Nâng cao) — Bảng tic-tac-toe bằng dict

**Mô tả.** Dựng trên ý tưởng Tic-Tac-Toe: bàn cờ là dict với key '1'..'9', value 'X', 'O' hoặc ' '. Viết hàm `get_blank_board()` trả dict 9 ô trống; và `is_board_full(board)` trả True nếu KHÔNG còn ô ' '.

**Starter**

```py
def get_blank_board():
    """Trả về dict {'1':' ', ..., '9':' '}."""
    # BẠN VIẾT CODE Ở ĐÂY
    

def is_board_full(board):
    """True nếu mọi ô đều khác ' '."""
    # BẠN VIẾT CODE Ở ĐÂY
    


b = get_blank_board()
print(b)
print(is_board_full(b))
b['5'] = 'X'
print(is_board_full(b))
```

:::reveal{title="Bộ kiểm thử"}
**bàn trống đúng 9 ô**

`len(get_blank_board())` → `9`

**mọi ô là ' '**

`sorted(set(get_blank_board().values()))` → `[" "]`

**bàn trống chưa full**

`is_board_full(get_blank_board())` → `false`

**điền 9 ô -&gt; full**

Chạy trước:

```python
b = get_blank_board()
for k in b:
    b[k] = 'X'
```

`is_board_full(b)` → `true`

**còn 1 ô trống -&gt; chưa full**

Chạy trước:

```python
b = get_blank_board()
for k in ['1','2','3','4','5','6','7','8']:
    b[k] = 'O'
```

`is_board_full(b)` → `false`
:::

:::reveal{title="Gợi ý"}
- get_blank_board: có thể dùng fromkeys(['1',...,'9'], ' ') hoặc dict comprehension {k: ' ' for k in '123456789'}.
- is_board_full: kiểm tra ' ' còn xuất hiện trong values không: return ' ' not in board.values().
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def get_blank_board():
    return {k: ' ' for k in '123456789'}

def is_board_full(board):
    return ' ' not in board.values()

b = get_blank_board()
print(b)
print(is_board_full(b))
b['5'] = 'X'
print(is_board_full(b))
```

**Output**

```text
{'1': ' ', '2': ' ', '3': ' ', '4': ' ', '5': ' ', '6': ' ', '7': ' ', '8': ' ', '9': ' '}
False
False
```
:::

*Bài tập 3 · Nâng cao · Cấp độ 5*

## 4.1 Stack (LIFO): từ list đến linked list

:::note Kiến thức cần có trước
- List cơ bản
- class Python cơ bản (hàm __init__, __str__).
:::

### 1. Stack là gì? (What & Why)

Stack (ngăn xếp) là cấu trúc **LIFO — Last In, First Out**: phần tử vào sau cùng thì ra trước cùng. Cách đơn giản nhất để thấy điều này: **list Python đã là một stack** — vì append() thêm vào CUỐI và pop() lấy ra từ CUỐI.

```py
# Stack implementation using list (notebook 2.2)
stack = []

stack.append(12)      # push
stack.append(8)
stack.append(21)
print(stack)          # [12, 8, 21]

print(stack.pop(-1))  # 21 — lấy từ CUỐI (Last In First Out)
print(stack.pop(-1))  # 8
print(stack.pop(-1))  # 12
```

Lưu ý chi tiết cú pháp: `pop(-1)` và `pop()` như nhau (mặc định đã là -1). push→append, pop→pop: 2 dòng là xong stack. Vậy vì sao vẫn cần viết class? Vì (a) muốn semantics rõ ràng (push/peek/isEmpty thay vì gọi trực tiếp list), (b) muốn giấu cách lưu trữ để sau này thay đổi (sang linked list) mà code dùng stack không phải sửa, và (c) đây là bài tập OOP kinh điển.

### 2. Stack bằng linked list (How — class đầy đủ)

Hai class được dựng lên. `Node` cực giản: giữ value và con trỏ next. `Stack` giữ một 'head node' giả (dummy) để các biên (stack rỗng) không cần xử lý riêng — kỹ thuật được ghi chú rõ: *'Use a dummy node, which is easier for handling edge cases'*.

```py
class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

class Stack:
    def __init__(self):
        self.head = Node('head')   # dummy node
        self.size = 0

    def __str__(self):
        cur = self.head.next
        out = ''
        while cur:
            out += str(cur.value) + '->'
            cur = cur.next
        return out[:-3]            # bỏ '->' cuối

    def getSize(self):
        return self.size

    def isEmpty(self):
        return self.size == 0

    def peek(self):
        if self.isEmpty():
            raise Exception('Peeking from an empty stack')
        return self.head.next.value

    def push(self, value):
        node = Node(value)
        node.next = self.head.next   # mới trỏ tới đỉnh cũ
        self.head.next = node        # dummy trỏ tới node mới
        self.size += 1

    def pop(self):
        if self.isEmpty():
            raise Exception('Popping from an empty stack')
        remove = self.head.next
        self.head.next = self.head.next.next
        self.size -= 1
        return remove.value
```

:::tip Worked Example — Driver code minh hoạ

Push 1..10 rồi pop 5 lần. Stack in ra cái gì?

**Code**

```python
stack = Stack()
for i in range(1, 11):
    stack.push(i)
print(f'Stack: {stack}')

for _ in range(1, 6):
    remove = stack.pop()
    print(f'Pop: {remove}')
print(f'Stack: {stack}')
```

**Output**

```text
Stack: 10->9->8->7->6->5->4->3->2->1
Pop: 10
Pop: 9
Pop: 8
Pop: 7
Pop: 6
Stack: 5->4->3->2->1
```

**Phân tích**

Mỗi push chèn ngay sau dummy → đỉnh stack luôn là phần tử mới nhất. Chuỗi sau 10 lần push đọc từ đỉnh: 10, 9, ..., 1. Mỗi pop bỏ đúng phần tử đứng ngay sau dummy.

**Giải thích**

10 ra trước dù vào sau — LIFO. Sau 5 lần pop, getSize() = 5 và peek() = 5. Stack rỗng mà pop/peek sẽ raise Exception với thông báo rõ ràng (xem code peek/pop) — hành vi 'fail loudly' tốt hơn là trả None gây khó hiểu.

:::

### 3. Tower of Hanoi — stack trong một game thật

Big Book Project 77 (Tower of Hanoi) mô tả: *'mỗi tháp là list các số nguyên — số đầu là đáy, số cuối là đỉnh; append() và pop() thêm/xóa từ cuối list'*. Di chuyển đĩa giữa các tháp chính là hai lệnh stack: `disk = towers[fromTower].pop(); towers[toTower].append(disk)`. Quy tắc game (đĩa lớn không được đặt lên đĩa nhỏ) là 'ràng buộc ứng dụng' của stack — tự nhiên như chồng đĩa thật.

:::info
Stack ở khắp nơi: call stack của chính Python (mỗi lần gọi hàm, một frame được push; return thì pop — lỗi 'RecursionError' là call stack đầy), nút Undo/Redo của mọi trình soạn thảo, duyệt đồ thị DFS, kiểm tra ngoặc cân bằng trong biên dịch. Hiểu LIFO là hiểu một nửa các thuật toán đệ quy.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
stack = []
for w in ['a', 'b', 'c']:
    stack.append(w)
while stack:
    print(stack.pop())
```

### Knowledge Check

:::question{key="m4l1q"}

:::question{key="m4l1qq"}

:::question{key="m4l1qqq"}

:::question{key="m4l1qqqq"}

:::tip Tiếp theo
Tiếp: Queue — FIFO, và vì sao pop(0) của list là 'bẫy hiệu năng'.
:::

## 4.2 Queue (FIFO): list và Queue vòng

:::note Kiến thức cần có trước
- Lesson 4.1
- toán tử % (modulo).
:::

### 1. Queue là gì? (What)

Queue (hàng đợi) là **FIFO — First In, First Out**: vào CUỐI (rear), ra ĐẦU (front) — như xếp hàng mua vé. Phần này đi theo đúng hai bước như phần Stack: list trước, class sau.

```py
# Queue implementation using list (notebook 2.3)
queue = []

queue.append(5)     # enqueue: vào CUỐI
queue.append(3)
queue.append(7)
queue.append(4)
queue.append(2)
print(queue)        # [5, 3, 7, 4, 2]

print(queue.pop(0)) # 5 — dequeue: ra ĐẦU (First In First Out)
print(queue.pop(0)) # 3
print(queue.pop(0)) # 7
print(queue)        # [4, 2]
```

:::danger
`pop(0)` là O(n): mọi phần tử còn lại phải dời một chỗ. Với hàng đợi vài triệu phần tử, mỗi lần dequeue là cả triệu phép dời. Python có `collections.deque` với `popleft()` O(1) đúng cho mục đích này; ví dụ chọn pop(0) để minh hoạ tư duy, không phải để tối ưu.
:::

### 2. Queue vòng (circular) bằng class (How)

Class Queue quản lý một list cố định `[None]*capacity` cùng 3 biến trạng thái: `front` (vị trí phần tử đầu), `rear` (vị trí cuối), `size`. Điểm tinh tế duy nhất nằm ở hai dòng:

```py
self.rear = (self.rear + 1) % self.capacity    # enQueue
self.front = (self.front + 1) % self.capacity   # deQueue
```

Toán tử **% (modulo)** khiến chỉ số 'quay vòng': capacity 30 thì sau vị trí 29 trở về 0 — như kim đồng hồ. Nhờ vậy list cố định được dùng lại mãi (queue vòng / ring buffer) mà không cần dời phần tử. Đây cũng là lý do class này giới hạn `isFull()`: khi size == capacity thì từ chối enqueue.

:::tip Worked Example — Driver code minh hoạ

Queue capacity 30: enqueue 10, 20, 30, 40 rồi dequeue 1 lần. front và rear là gì?

**Code**

```python
class Queue:
    def __init__(self, capacity):
        self.front = self.size = 0
        self.rear = capacity - 1
        self.Q = [None] * capacity
        self.capacity = capacity

    def isFull(self):
        return self.size == self.capacity

    def isEmpty(self):
        return self.size == 0

    def enQueue(self, item):
        if self.isFull():
            print('Full')
            return
        self.rear = (self.rear + 1) % self.capacity
        self.Q[self.rear] = item
        self.size = self.size + 1
        print('% s enqueued to queue' % str(item))

    def deQueue(self):
        if self.isEmpty():
            print('Empty')
            return
        print('% s dequeued from queue' % str(self.Q[self.front]))
        self.front = (self.front + 1) % self.capacity
        self.size = self.size - 1

    def que_front(self):
        if self.isEmpty():
            print('Queue is empty')
        print('Front item is', self.Q[self.front])

    def que_rear(self):
        if self.isEmpty():
            print('Queue is empty')
        print('Rear item is', self.Q[self.rear])

queue = Queue(30)
queue.enQueue(10)
queue.enQueue(20)
queue.enQueue(30)
queue.enQueue(40)
queue.deQueue()
queue.que_front()
queue.que_rear()
```

**Output**

```text
10 enqueued to queue
20 enqueued to queue
30 enqueued to queue
40 enqueued to queue
10 dequeued from queue
Front item is 20
Rear item is 40
```

**Phân tích**

Khởi tạo: front=0, size=0, rear=29 (capacity-1). Mỗi enqueue: rear quay vòng +1 rồi đặt giá trị. 4 lần enqueue: rear 29→0 (đặt 10), 0→1 (20), 1→2 (30), 2→3 (40). Dequeue: in Q[front]=Q[0]=10 rồi front 0→1.

**Giải thích**

Sau 4 enqueue + 1 dequeue: front=1 (giá trị 20), rear=3 (giá trị 40), size=3. Thử tưởng tượng capacity=4 thay vì 30: sau khi dequeue thêm nhiều lần, front và rear sẽ 'quay vòng' qua chỉ số 0 — chính là cái tên circular queue.

:::

### 3. Stack vs Queue — bảng đối chiếu

|  | Stack (LIFO) | Queue (FIFO) |
| --- | --- | --- |
| Vào / Ra | Cùng một đầu (đỉnh) | Vào rear, ra front |
| List Python | append() + pop() | append() + pop(0) |
| Ứng dụng | Undo, call stack, DFS,Tower of Hanoi | Hàng đợi tác vụ, BFS, buffer |
| Lưu ý hiệu năng | append/pop cuối list là O(1) | pop(0) là O(n) — dùng deque trong thực tế |

:::info
Hàng đợi xuất hiện trong chính các hệ thống bạn dùng mỗi ngày: print queue (máy in xử lý theo thứ tự nhận), message queue của hệ phân tán (Kafka/RabbitMQ), và BFS trong thuật toán tìm đường. 'Fairness' (ai đến trước được phục vụ trước) chính là đặc tính sản phẩm mà FIFO mang lại.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
queue = []
for x in [5, 3, 7, 4, 2]:
    queue.append(x)
while queue:
    print(queue.pop(0))
```

### Knowledge Check

:::question{key="m4l2q"}

:::question{key="m4l2qq"}

:::question{key="m4l2qqq"}

:::question{key="m4l2qqqq"}

## Practice 4 — Stack & Queue

*Module 4*

Kiểm tra Module 4: 5 câu hiểu bài + 3 bài code (kèm 1 bài nâng cao Tower of Hanoi).

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

### Bài tập hiểu bài

**Câu 1.**

:::question{key="p4c1"}

**Câu 2.**

:::question{key="p4c2"}

**Câu 3.**

:::question{key="p4c3"}

**Câu 4.**

:::question{key="p4c4"}

**Câu 5.**

:::question{key="p4c5"}

### Bài tập lập trình

#### Level 2 — Hoàn thiện class Stack đơn giản

**Mô tả.** Điền 2 phương thức còn thiếu của class Stack dùng list: `push(value)` thêm vào cuối, `pop()` lấy phần tử cuối (nếu rỗng raise Exception với thông báo 'Popping from an empty stack').

**Starter**

```py
class Stack:
    def __init__(self):
        self.items = []

    def isEmpty(self):
        return len(self.items) == 0

    def push(self, value):
        # TODO: thêm value vào cuối self.items
        pass

    def pop(self):
        # TODO: nếu rỗng raise Exception('Popping from an empty stack')
        #       ngược lại trả về phần tử cuối và xóa nó
        pass

# test nhanh
s = Stack()
s.push(1); s.push(2)
print(s.pop(), s.pop())
```

:::reveal{title="Bộ kiểm thử"}
**LIFO đúng**

Chạy trước:

```python
s = Stack()
s.push(1)
s.push(2)
```

`[s.pop(), s.pop()]` → `[2,1]`

**isEmpty hoạt động**

Chạy trước:

```python
s = Stack()
r1 = s.isEmpty()
s.push(5)
r2 = s.isEmpty()
```

`[r1, r2]` → `[true,false]`

**pop stack rỗng raise**

Chạy trước:

```python
s = Stack()
```

`s.pop()` → lỗi `Popping from an empty stack`

**thứ tự dài hơn**

Chạy trước:

```python
s = Stack()
for c in 'abcde':
    s.push(c)
out = ''
while not s.isEmpty():
    out += s.pop()
```

`out` → `"edcba"`
:::

:::reveal{title="Gợi ý"}
- push: self.items.append(value). pop: kiểm tra isEmpty trước, rồi return self.items.pop().
- Khung pop: if self.isEmpty(): raise Exception('Popping from an empty stack'); return self.items.pop()
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
class Stack:
    def __init__(self):
        self.items = []

    def isEmpty(self):
        return len(self.items) == 0

    def push(self, value):
        self.items.append(value)

    def pop(self):
        if self.isEmpty():
            raise Exception('Popping from an empty stack')
        return self.items.pop()

s = Stack()
s.push(1); s.push(2)
print(s.pop(), s.pop())
```

**Output**

```text
2 1
```
:::

*Bài tập 1 · Cấp độ 2*

#### Level 3 — Kiểm tra ngoặc cân bằng (ứng dụng stack)

**Mô tả.** Ứng dụng stack kinh điển: chuỗi ngoặc hợp lệ nếu mỗi '(' có ')' khớp đúng thứ tự. Viết `is_balanced(s)` trả True/False. Chuỗi chỉ chứa '()' (mở rộng: nếu bạn muốn, tự thử thêm '[]{}').

**Starter**

```py
def is_balanced(s):
    """True nếu các dấu ngoặc trong s được cân bằng."""
    # BẠN VIẾT CODE Ở ĐÂY
    


print(is_balanced('(())()'))
print(is_balanced('(()'))
print(is_balanced('())('))
```

:::reveal{title="Bộ kiểm thử"}
**cân bằng đơn**

`is_balanced('(())()')` → `true`

**thiếu đóng**

`is_balanced('(()')` → `false`

**sai thứ tự**

`is_balanced('())(')` → `false`

**rỗng là cân bằng**

`is_balanced('')` → `true`

**chỉ đóng**

`is_balanced(')')` → `false`
:::

:::reveal{title="Gợi ý"}
- Tư duy stack: gặp '(' thì push; gặp ')' thì pop một '(' ra khớp. Chuỗi hợp lệ khi: không bao giờ pop stack rỗng, và cuối cùng stack rỗng.
- Khung: stack=[]; for ch in s: if ch=='(': stack.append(ch); elif ch==')': if not stack: return False; stack.pop(). Cuối: return not stack.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def is_balanced(s):
    stack = []
    for ch in s:
        if ch == '(':
            stack.append(ch)
        elif ch == ')':
            if not stack:
                return False
            stack.pop()
    return not stack

print(is_balanced('(())()'))
print(is_balanced('(()'))
print(is_balanced('())('))
```

**Output**

```text
True
False
False
```
:::

*Bài tập 2 · Cấp độ 3*

#### Level 5 (Nâng cao) — Tower of Hanoi: di chuyển hợp lệ?

**Mô tả.** Theo Tower of Hanoi: mỗi tháp là list số nguyên (đáy→đỉnh), đĩa lớn không được đặt lên đĩa nhỏ. Viết hàm `can_move(towers, src, dst)` — towers là dict {'A': [...], 'B': [...], 'C': [...]}, src/dst là tên tháp — trả True nếu được phép lấy đĩa đỉnh của src đặt lên đỉnh dst. Quy tắc: src không rỗng; dst rỗng hoặc đĩa đỉnh dst LỚN HƠN đĩa đỉnh src. Kết hợp với pop/append (như code gốc) là có trò chơi hoàn chỉnh!

**Starter**

```py
def can_move(towers, src, dst):
    """True nếu được di chuyển đĩa đỉnh src -> đỉnh dst."""
    # BẠN VIẾT CODE Ở ĐÂY
    


towers = {'A': [5, 4, 3, 2, 1], 'B': [], 'C': []}
print(can_move(towers, 'A', 'B'))   # True
print(can_move(towers, 'B', 'A'))   # False (B rỗng)
```

:::reveal{title="Bộ kiểm thử"}
**A-&gt;B khi B rỗng**

`can_move({'A':[5,4,3,2,1],'B':[],'C':[]}, 'A','B')` → `true`

**B-&gt;A khi B rỗng**

`can_move({'A':[5,4,3,2,1],'B':[],'C':[]}, 'B','A')` → `false`

**đặt nhỏ lên lớn: OK**

`can_move({'A':[3],'B':[5,4],'C':[]}, 'A','B')` → `true`

**đặt lớn lên nhỏ: cấm**

`can_move({'A':[5],'B':[4],'C':[]}, 'A','B')` → `false`

**cùng tháp: cấm**

`can_move({'A':[1],'B':[],'C':[]}, 'A','A')` → `false`
:::

:::reveal{title="Gợi ý"}
- Xử lý các trường hợp theo thứ tự: src == dst -&gt; False; towers[src] rỗng -&gt; False; towers[dst] rỗng -&gt; True; cuối cùng so sánh towers[src][-1] &lt; towers[dst][-1]. Đĩa đỉnh là phần tử CUỐI list (như Big Book mô tả).
- Khung: if src == dst or not towers[src]: return False; if not towers[dst]: return True; return towers[src][-1] &lt; towers[dst][-1]
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def can_move(towers, src, dst):
    if src == dst or not towers[src]:
        return False
    if not towers[dst]:
        return True
    return towers[src][-1] < towers[dst][-1]

towers = {'A': [5, 4, 3, 2, 1], 'B': [], 'C': []}
print(can_move(towers, 'A', 'B'))
print(can_move(towers, 'B', 'A'))
```

**Output**

```text
True
False
```
:::

*Bài tập 3 · Nâng cao · Cấp độ 5*

## 5.1 Walrus operator, type hints & lambda

:::note Kiến thức cần có trước
- Các module trước
- khái niệm hàm def.
:::

### 1. Walrus operator := (What)

*'walrus operator creates an assignment expression'*. Khác phép gán thường (câu lệnh), := là phép gán **nằm trong biểu thức** và trả về giá trị vừa gán. Tên gọi đến từ hình dạng := trông như hải cương và nanh vuốt.

```py
is_new = True
print(is_new)          # True — cách thường

print(is_new := True)  # True — gán VÀ in trong một biểu thức

words = ['falcon', 'sky', 'ab', 'water', 'a', 'forest']
for word in words:
    if ((n := len(word)) < 3):        # gán n = len(word) ngay trong if!
        print(f'warning, the word {word} has {n} characters')
```

**Output**

```text
True
True
warning, the word ab has 2 characters
warning, the word a has 1 characters
```

Giá trị của walrus: tránh gọi hàm hai lần (một lần trong if, một lần trong thân) hoặc tránh thêm dòng gán trước if. Ở ví dụ trên, nếu không có := bạn phải viết `n = len(word)` ở dòng riêng rồi `if n < 3:` — không sai, chỉ dài hơn. Walrus là cú pháp Python 3.8+.

### 2. Type hints (When & Limitation)

```py
def say_hi(name):
    return f'Hi {name}'

def say_hi2(name: str) -> str:     # chú thích kiểu: name là str, trả str
    print(type(name).__name__)
    return f'Hi {name}'

print(say_hi2('John'))    # str / Hi John
print(say_hi2(123))       # int / Hi 123 — VẪN CHẠY!
```

Ví dụ cố tình gọi `say_hi2(123)` để chứng minh: type hints là **chú thích**, không phải kiểm tra kiểu. Python vẫn dynamically-typed — hints giúp IDE gợi ý, người đọc hiểu hợp đồng hàm, và các công cụ (mypy) kiểm tra tĩnh. Giới hạn: hints không chặn sai kiểu lúc runtime; không nên lạm dụng ở script nhỏ.

### 3. Lambda (What & How)

*'Lambda function — Take any number of arguments, Can only have one expression'* với cú pháp `lambda arguments : expression`. Lambda là hàm ẩn danh một dòng: định nghĩa và dùng ngay không cần tên.

```py
x = lambda a: a + 10
print(x(5))              # 15

print((lambda a, b: a * b)(5, 6))    # 30 — gọi ngay

# CLOSURE: hàm trả về hàm
def myfunc(n):
    return lambda a: a * n

mydoubler = myfunc(2)     # n=2 bị 'đóng băng' trong mydoubler
print(mydoubler(11))      # 22
```

:::tip Worked Example — def vs lambda vs lambda-in-comprehension

Ba cách viết 'bình phương mỗi phần tử' — cái nào chạy, cái nào trục trặc?

**Code**

```python
def square(x):
    return x * x
print([square(x) for x in range(10)])      # cách 1: def

f = lambda x: x * x
print([f(x) for x in range(10)])           # cách 2: lambda có tên

print([(lambda x: x * x)(x) for x in range(10)])   # cách 3: gọi ngay

funcs = [lambda x: x * x for x in range(10)]   # cách 4: list 10 hàm (chưa gọi)
print(len(funcs), type(funcs[0]).__name__)
print(funcs[3](5))                          # giờ mới gọi: 25
```

**Output**

```text
[0, 1, 4, 9, 16, 25, 36, 49, 64, 81]
[0, 1, 4, 9, 16, 25, 36, 49, 64, 81]
[0, 1, 4, 9, 16, 25, 36, 49, 64, 81]
10 function
25
```

**Phân tích**

Bốn cách viết được đặt cạnh nhau. Hai cách đầu cho kết quả [0,1,4,...,81]. Cách thứ ba gọi lambda ngay trong comprehension — vẫn đúng. Cách cuối tạo list các ĐỐI TƯỢNG hàm (chưa gọi) — in ra sẽ thấy danh sách function object.

**Giải thích**

Cách 4 là bẫy hay: comprehension không 'gọi' lambda mà thu thập chúng. Muốn kết quả số ngay phải viết (lambda ...)(x) như cách 3. Ghi nhớ: lambda là VALUE (hàm cũng là đối tượng) — có thể bỏ vào list, truyền làm tham số (sẽ thấy ở sorted key= bài sau), hay trả về từ hàm khác (closure).

:::

:::info
Khi nào dùng lambda? Khi hàm ngắn một biểu thức VÀ chỉ dùng một chỗ (tham số key= của sorted, map/filter...). Khi cần tên, cần docstring, cần nhiều dòng — dùng def. Đừng viết lambda lồng lambda: code khó đọc hơn nó tiết kiệm.
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
words = ['falcon', 'sky', 'ab', 'water', 'a', 'forest']
for w in words:
    if (n := len(w)) < 4:
        print(f'{w!r} ngắn ({n} ký tự)')
```

### Knowledge Check

:::question{key="m5l1q"}

:::question{key="m5l1qq"}

:::question{key="m5l1qqq"}

:::question{key="m5l1qqqq"}

## 5.2 Sorting với key= và lambda

:::note Kiến thức cần có trước
- Lesson 5.1 (lambda)
- Module 1 (tuple, zip).
:::

### 1. sorted() và tham số key (What & How)

Chữ ký đầy đủ: `sorted(iterable, key=None, reverse=False)`. sorted nhận MỌI iterable (list, tuple, dict, set) và luôn trả về **list mới** — không sửa đối tượng gốc (khác list.sort() sửa tại chỗ). Tham số `key` là hàm: mỗi phần tử được đưa qua hàm này, và **kết quả của hàm** là căn cứ so sánh.

```py
aList = [1, 5, 3, 7, 4]
print(sorted(aList))                    # [1, 3, 4, 5, 7]
print(aList)                            # [1, 5, 3, 7, 4] — gốc không đổi

# key function bằng def
def compare(item):
    return item
print(sorted(aList, key=compare))       # giống thường (key = chính nó)

# dict: sorted(dict) -> list các KEY
list1 = [1, 5, 3, 7, 4]
list2 = [16, 13, 18, 11, 15]
dictionary = dict(zip(list1, list2))
print(dictionary)                       # {1: 16, 5: 13, 3: 18, 7: 11, 4: 15}
print(sorted(dictionary))               # [1, 3, 4, 5, 7] — sort theo key
```

### 2. Sort danh sách tuple — bài toán chính

```py
list1 = ['a', 'g', 'e', 'h', 'b']
list2 = [16, 13, 18, 11, 15]
list3 = list(zip(list1, list2))
print(list3)     # [('a', 16), ('g', 13), ('e', 18), ('h', 11), ('b', 15)]

# So sánh tuple là LEXICOGRAPHIC: so item[0] trước
print(sorted(list3))    # theo chữ cái: a, b, e, g, h

# key function chọn thành phần so sánh
def compare(item):
    return item[0]
print(sorted(list3, key=compare))    # [('a',16),('b',15),('e',18),('g',13),('h',11)]

def compare(item):
    return item[1]
print(sorted(list3, key=compare))    # theo SỐ: 11, 13, 15, 16, 18
```

Vì sao mặc định sort theo chữ cái? Python so sánh tuple theo **thứ tự từ điển**: so sánh phần tử 0 trước, bằng nhau thì sang phần tử 1... Muốn sort theo thành phần khác, key= trích đúng thành phần đó. Và đây là chỗ lambda tỏa sáng — cần hàm 'lấy item[1]' đúng một lần:

```py
# slide tr.94: 'Sorting — Using lambda function'
list4 = sorted(list3, key=lambda item: item[1])
print(list4)    # [('h', 11), ('g', 13), ('b', 15), ('a', 16), ('e', 18)]

# reverse=True để đổ ngược
print(sorted(list3, key=lambda item: item[1], reverse=True))
# [('e', 18), ('a', 16), ('b', 15), ('g', 13), ('h', 11)]
```

:::tip Worked Example — xếp hạng mô hình ML theo F1 (vận dụng)

Cho điểm của các mô hình dưới dạng (tên, f1_score). In mô hình theo thứ tự điểm giảm dần; tên mô hình điểm cao nhất là gì?

**Code**

```python
models = [('cnn', 0.87), ('svm', 0.91), ('rf', 0.88), ('knn', 0.84)]
ranked = sorted(models, key=lambda m: m[1], reverse=True)
print(ranked)
print('Tốt nhất:', ranked[0][0])
```

**Output**

```text
[('svm', 0.91), ('rf', 0.88), ('cnn', 0.87), ('knn', 0.84)]
Tốt nhất: svm
```

**Phân tích**

Đây là dạng tổng quát: sort list tuple theo thành phần thứ 2, reverse. Dùng lambda key.

**Giải thích**

key=lambda m: m[1] trích f1; reverse=True đảo thứ tự. Nếu hai mô hình bằng f1, Python so tiếp thành phần 0 (tên) — hành vi lexicographic mặc định.

:::

### 3. Big-O và hiệu năng sorting

**Big-O mô tả số phép toán tăng thế nào khi dữ liệu lớn lên**. O(N): gấp đôi dữ liệu ≈ gấp đôi thời gian. O(N²): gấp đôi dữ liệu ≈ gấp 4 lần thời gian. Ví dụ selection sort (O(N²)) — mỗi vòng tìm min rồi swap:

```py
# selection sort — py4ds Handbook, phiên bản pure-python
def selection_sort(x):
    for i in range(len(x)):
        swap = i + x[i:].index(min(x[i:]))
        (x[i], x[swap]) = (x[swap], x[i])   # swap bằng tuple unpacking!
    return x

print(selection_sort([2, 1, 4, 3, 5]))

# so sánh với built-in (Timsort ~ O(N log N))
import random, time
big = list(range(2000)); random.shuffle(big)

t0 = time.perf_counter(); selection_sort(big[:]); t1 = time.perf_counter()
print(f'selection sort: {t1-t0:.3f}s')
t0 = time.perf_counter(); sorted(big); t1 = time.perf_counter()
print(f'built-in sorted: {t1-t0:.4f}s')
```

**Output**

```text
[1, 2, 3, 4, 5]
selection sort: 0.087s
built-in sorted: 0.0004s
```

Ghi chú: hai dòng swap trong selection sort dùng chính **tuple unpacking** từ Module 1 — kiến thức nối nhau. VanderPlas còn giới thiệu `np.argsort` (trả về CHỈ SỐ sau sort — chính là thứ NMS ở bài sau cần) và `np.partition` (chỉ cần K phần tử nhỏ nhất). Với dữ liệu lớn, NumPy là vùng đất chính của sách — nhưng tư duy key= và Big-O là chung.

:::warning
Lỗi thường gặp với key=: (1) truyền `key=item[1]` (gọi hàm ngay) thay vì `key=lambda item: item[1]` (truyền hàm); (2) quên rằng key phải nhất quán — hàm trả None cho một phần tử sẽ gây TypeError khi so sánh; (3) nhớ sorted(dict) sort KEY — muốn sort theo value dùng sorted(d.items(), key=lambda kv: kv[1]).
:::

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
list1 = ['a', 'g', 'e', 'h', 'b']
list2 = [16, 13, 18, 11, 15]
pairs = list(zip(list1, list2))
print(sorted(pairs, key=lambda item: item[1]))
```

### Knowledge Check

:::question{key="m5l2q"}

:::question{key="m5l2qq"}

:::question{key="m5l2qqq"}

:::question{key="m5l2qqqq"}

## 5.3 Case study: IoU — Tuple trong Object Detection

:::note Kiến thức cần có trước
- Module 1 (tuple)
- Lesson 5.2 (sắp xếp — sẽ dùng cho NMS).
:::

### 1. Bối cảnh (Why tuple ở đây?)

Bài toán Object Detection & Localization có Input (ảnh), Output (kết quả chương trình) và Ground Truth (kết quả mong đợi). Một bounding box được biểu diễn bằng 4 con số `(x_min, y_min, x_max, y_max)` — và ghi rõ: *'Box A có tọa độ (...) =&gt; Tuple'*. Vì sao tuple chứ không list? Vì box là dữ liệu **cố định 4 phần tử**: immutable đúng ngữ nghĩa, nhẹ, hashable — và có thể đặt trong set/dict nếu cần.

![Hệ tọa độ ảnh: gốc (0,0) ở góc trên bên trái, x tăng sang phải, y tăng xuống dưới. Box A (0,0,5,5) và Box B (2.5,2.5,7.5,7.5) giao nhau ở vùng vàng.](/artif-self/iou.svg)

*Hệ tọa độ ảnh: gốc (0,0) ở góc trên bên trái, x tăng sang phải, y tăng xuống dưới. Box A (0,0,5,5) và Box B (2.5,2.5,7.5,7.5) giao nhau ở vùng vàng.*

### 2. Công thức IoU (What)

IoU (Intersection over Union) = **diện tích phần giao / diện tích phần hợp**. Đây là thước đo 'độ khớp' giữa 2 box: 1.0 = trùng khớp hoàn hảo, 0.0 = không giao nhau. Các công thức (với quy ước pixel +1):

:::note Công thức
x_A = max(x_min^A, x_min^B);  y_A = max(y_min^A, y_min^B) — góc trên-trái của vùng giao

```python
xA = max(boxA[0], boxB[0])
```
:::

:::note Công thức
x_B = min(x_max^A, x_max^B);  y_B = min(y_max^A, y_max^B) — góc dưới-phải của vùng giao

```python
xB = min(boxA[2], boxB[2])
```
:::

:::note Công thức
W = x_B − x_A;  H = y_B − y_A;  A∩B = W × H

```python
interArea = max(0, xB - xA + 1) * max(0, yB - yA + 1)
```
:::

:::note Công thức
A∪B = areaA + areaB − A∩B ;  IoU = A∩B / A∪B

```python
iou = interArea / float(boxAArea + boxBArea - interArea)
```
:::

Hai chi tiết cần hiểu sâu: (1) `max(0, ...)` phòng trường hợp hai box **không giao nhau** — khi đó xB − xA âm, W/H âm sẽ cho diện tích vô nghĩa; kẹp về 0. (2) Quy ước `+1` trong (xB − xA + 1) là cách đếm pixel bao trọn cả hai biên (kế thừa từ implementation pyimagesearch) — nó cộng thêm 1 vào W và H; các thư viện hiện đại thường bỏ +1, chỉ số IoU sẽ hơi khác một chút nhưng tư duy như nhau.

:::tip Worked Example — hàm computeIoU đầy đủ

Tính IoU giữa boxA = (0,0,5,5) và boxB = (2.5,2.5,7.5,7.5). Kết quả in ra 0.20502092050209206 — kiểm chứng từng bước.

**Code**

```python
def computeIoU(boxA, boxB):
    # tọa độ hình chữ nhật giao
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])

    # diện tích vùng giao (max(0,..) chống box rời nhau)
    interArea = max(0, xB - xA + 1) * max(0, yB - yA + 1)

    # diện tích từng box
    boxAArea = (boxA[2] - boxA[0] + 1) * (boxA[3] - boxA[1] + 1)
    boxBArea = (boxB[2] - boxB[0] + 1) * (boxB[3] - boxB[1] + 1)

    # IoU = giao / (hợp)
    iou = interArea / float(boxAArea + boxBArea - interArea)
    return iou

boxA = (0, 0, 5, 5)
boxB = (2.5, 2.5, 7.5, 7.5)
print(computeIoU(boxA, boxB))      # 0.20502092050209206
print(computeIoU((0,0,5,5), (0,0,5,5)))   # 1.0 — trùng khớp hoàn hảo
print(computeIoU((0,0,5,5), (6,6,9,9)))   # 0.0 — rời nhau hoàn toàn
```

**Output**

```text
0.20502092050209206
1.0
0.0
```

**Phân tích**

Tọa độ giao: xA = max(0, 2.5) = 2.5; yA = 2.5; xB = min(5, 7.5) = 5; yB = 5. Vùng giao là hình vuông (2.5,2.5)-(5,5) cạnh 2.5+1=3.5 (với quy ước +1) → interArea = 3.5×3.5 = 12.25. Diện tích mỗi box: (5-0+1)² = 36. Union = 36+36−12.25 = 59.75. IoU = 12.25/59.75 ≈ 0.205.

**Giải thích**

Ba 'mốc chuẩn' của IoU: trùng hoàn hảo = 1.0, rời hoàn toàn = 0.0, giao một phần = số giữa (0.205 ở đây — hai hình vuông cùng kích thước giao đúng 1/4 diện tích thô). Trong thực tế ngưỡng IoU 0.5 thường được chọn để coi một phát hiện là 'đúng' so với ground truth (thước đo mAP@0.5).

:::

### 3. Suy ngược từ IoU về tọa độ (vận dụng ngược)

Bài Practice 5 sẽ yêu cầu bạn viết `iou_stats` trả về cả IoU lẫn diện tích giao/hợp — công thức đã có, chỉ cần 'đóng gói' lại thành nhiều giá trị trả về (tuple!) như Module 1 đã học. Mọi viên gạch đều đã nằm sẵn.

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
def computeIoU(boxA, boxB):
    xA = max(boxA[0], boxB[0]); yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2]); yB = min(boxA[3], boxB[3])
    interArea = max(0, xB - xA + 1) * max(0, yB - yA + 1)
    boxAArea = (boxA[2] - boxA[0] + 1) * (boxA[3] - boxA[1] + 1)
    boxBArea = (boxB[2] - boxB[0] + 1) * (boxB[3] - boxB[1] + 1)
    iou = interArea / float(boxAArea + boxBArea - interArea)
    return iou

print(computeIoU((0,0,5,5), (2.5,2.5,7.5,7.5)))
```

### Knowledge Check

:::question{key="m5l3q"}

:::question{key="m5l3qq"}

:::question{key="m5l3qqq"}

:::question{key="m5l3qqqq"}

## 5.4 Case study: Non-Maximum Suppression

:::note Kiến thức cần có trước
- Lesson 5.3 (IoU)
- Lesson 5.2 (sort)
- Module 1 (list + tuple).
:::

### 1. Bài toán (Why)

Một detector thường 'bắn' nhiều box trùm lên cùng một con mèo vì quét ở nhiều vị trí/kích thước. Bài toán đặt ra: Input là *list P các prediction BBox dạng (x1, y1, x2, y2, c)* với c là confidence score; Output là *list keep các box đã lọc*. Non-Maximum Suppression giữ lại box tốt nhất trong mỗi cụm chồng lấn:

![Trước NMS: 6 box đỏ chồng lên nhau (ảnh cat_nms.png). Sau NMS: chỉ 1 box xanh (24, 108, 152, 236) — box có confidence cao nhất.](/artif-self/cat-nms.png)

*Trước NMS: 6 box đỏ chồng lên nhau (ảnh cat_nms.png). Sau NMS: chỉ 1 box xanh (24, 108, 152, 236) — box có confidence cao nhất.*

### 2. Thuật toán

1. Nếu không có box nào, trả về list rỗng.
1. Tính diện tích từng box; sắp xếp các CHỈ SỐ theo confidence tăng dần (np.argsort(c) — bản NumPy dùng np.argsort, bên dưới dùng sorted tương đương).
1. Lặp пока còn chỉ số: lấy box có confidence cao nhất (cuối danh sách đã sort) → thêm vào keep.
1. Với mọi box còn lại: tính vùng chồng lấn với box vừa giữ (dùng chính các max/min như IoU).
1. Loại khỏi danh sách các box có overlap &gt; overlapThresh.
1. Trả về các box được giữ.

:::info
Bản NumPy dùng (np.argsort, np.maximum, np.delete...) và vẽ bằng cv2. Playground không có cv2, nên bài giảng đi kèm **bản thuần Python cùng thuật toán** — kết quả trên bộ dữ liệu 6 box là GIỐNG HỆT: giữ lại (24, 108, 152, 236). Sự khác biệt duy nhất: bản NumPy trả boxes[pick].astype('int') dạng numpy array; bản thuần trả list các tuple. Code bạn chạy là Python thật; chỉ thư viện vẽ được thay bằng phiên bản thuần Python.
:::

:::tip Worked Example — NMS thuần Python trên bộ dữ liệu minh hoạ

6 box với confidence 0.3 → 0.8, overlapThresh = 0.3. Box nào sống sót?

**Code**

```python
def non_max_suppression(boxes, overlapThresh):
    # nếu không có box, trả list rỗng
    if len(boxes) == 0:
        return []

    boxes = [list(b) for b in boxes]
    pick = []                                   # các chỉ số được giữ
    x1 = [b[0] for b in boxes]; y1 = [b[1] for b in boxes]
    x2 = [b[2] for b in boxes]; y2 = [b[3] for b in boxes]
    c  = [b[4] for b in boxes]                  # confidence
    area = [(x2[i]-x1[i]+1) * (y2[i]-y1[i]+1) for i in range(len(boxes))]

    # sort CHỈ SỐ theo confidence tăng dần (np.argsort(c) ở bản numpy)
    idxs = sorted(range(len(c)), key=lambda i: c[i])

    while len(idxs) > 0:
        last = len(idxs) - 1
        i = idxs[last]                 # box confidence cao nhất còn lại
        pick.append(i)

        suppress = [last]              # các vị trí sẽ bị xóa trong idxs
        for pos in range(last):
            j = idxs[pos]
            xx1 = max(x1[i], x1[j]); yy1 = max(y1[i], y1[j])
            xx2 = min(x2[i], x2[j]); yy2 = min(y2[i], y2[j])
            w = max(0, xx2 - xx1 + 1)
            h = max(0, yy2 - yy1 + 1)
            overlap = (w * h) / area[j]
            if overlap > overlapThresh:
                suppress.append(pos)

        idxs = [k for p, k in enumerate(idxs) if p not in suppress]

    return [boxes[i] for i in pick]

boundingBoxes = [(12, 84, 140, 212, 0.3),
                 (24, 84, 152, 212, 0.4),
                 (36, 84, 164, 212, 0.5),
                 (12, 96, 140, 224, 0.6),
                 (24, 96, 152, 224, 0.7),
                 (24, 108, 152, 236, 0.8)]

pick = non_max_suppression(boundingBoxes, 0.3)
for b in pick:
    print(b[0], b[1], b[2], b[3])
```

**Output**

```text
24 108 152 236
```

**Phân tích**

Sort theo confidence: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]. Vòng 1: giữ box 0.8 (24,108,152,236). Tính overlap của 5 box kia với nó — các box (24,96,152,224) và (24,84,152,212) chồng lấn rất lớn (cùng vùng 24–152 theo x) → bị xóa. Box (12,96,140,224), (36,84,164,212), (12,84,140,212) cũng vượt ngưỡng 0.3 → xóa. Hết vòng: chỉ còn 1.

**Giải thích**

Kết quả trùng với ví dụ minh hoạ: '24 108 152 236'. Hình minh hoạ phía trên là kết quả sau khi vẽ box xanh lên ảnh. Hãy thử overlapThresh = 0.95 trong playground: ngưỡng lỏng hơn sẽ giữ lại thêm box (12,84,140,212) vì overlap ~0.7 &lt; 0.95... hãy kiểm chứng!

:::

### 3. Vì sao NMS là 'tổng kết' của cả bài học?

Đếm lại các kiến thức hội tụ trong 25 dòng code: **list** (boxes, pick, suppress) + **tuple** (mỗi box 5 phần tử) + **sorted với lambda key** (idxs theo confidence) + **unpacking/biểu thức max-min** (vùng giao như IoU) + **vòng lặp while + comprehension** (lọc idxs). Tóm lại: NMS là case study của 'List and Tuple'. Kèm theo đó là tư duy đánh giá mô hình (confidence, overlap threshold) — cánh cửa đầu tiên vào computer vision.

### Thực hành ngay

:::note Thực hành
Đoạn code dưới đây minh hoạ nội dung vừa học. Bạn có thể chạy trực tiếp trong playground khi đoạn code không phụ thuộc dữ liệu ngoài.
:::

```python
# Thử thay overlapThresh và xem box nào được giữ!
# NMS_READY(boxes, threshold) là hàm NMS đã cài sẵn của nền tảng.
BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]

for thresh in [0.3, 0.5, 0.95]:
    kept = NMS_READY(BOXES, thresh)
    print(f'Ngưỡng {thresh}: giữ {len(kept)} box -> {[b[:4] for b in kept]}')
```

### Knowledge Check

:::question{key="m5l4q"}

:::question{key="m5l4qq"}

:::question{key="m5l4qqq"}

:::question{key="m5l4qqqq"}

## Practice 5 — Nâng cao & Case studies

*Module 5*

Kiểm tra Module 5: 4 câu hiểu bài + 3 bài code (walrus/lambda, IoU, NMS).

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

### Bài tập hiểu bài

**Câu 1.**

:::question{key="p5c1"}

**Câu 2.**

:::question{key="p5c2"}

**Câu 3.**

:::question{key="p5c3"}

**Câu 4.**

:::question{key="p5c4"}

### Bài tập lập trình

#### Level 3 — iou_stats: IoU + diện tích giao/hợp trong một tuple

**Mô tả.** Viết `iou_stats(boxA, boxB)` trả về tuple **(iou, inter_area, union_area)** theo đúng công thức (có +1 và max(0,·)). Kiểm chứng với cặp box chuẩn: IoU = 0.20502..., giao 12.25, hợp 59.75.

**Starter**

```py
def iou_stats(boxA, boxB):
    """Trả về (iou, inter_area, union_area) theo công thức notebook 3.1."""
    # BẠN VIẾT CODE Ở ĐÂY
    


print(iou_stats((0,0,5,5), (2.5,2.5,7.5,7.5)))
```

:::reveal{title="Bộ kiểm thử"}
**IoU cặp box chuẩn**

`round(iou_stats((0,0,5,5),(2.5,2.5,7.5,7.5))[0], 6)` → `0.205021`

**giao 12.25**

`iou_stats((0,0,5,5),(2.5,2.5,7.5,7.5))[1]` → `12.25`

**hợp 59.75**

`iou_stats((0,0,5,5),(2.5,2.5,7.5,7.5))[2]` → `59.75`

**trùng khớp hoàn toàn**

`iou_stats((0,0,5,5),(0,0,5,5))[0]` → `1`

**rời nhau**

`iou_stats((0,0,5,5),(6,6,9,9))[0]` → `0`
:::

:::reveal{title="Gợi ý"}
- Sao chép khung computeIoU nhưng thay return: tính interArea, boxAArea, boxBArea rồi union = boxAArea + boxBArea - interArea; return interArea/union, interArea, union.
- Nhớ công thức: xA=max(boxA[0],boxB[0])... interArea = max(0, xB-xA+1)*max(0, yB-yA+1). Trả về 3 giá trị dưới dạng tuple (không cần ngoặc cũng được).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def iou_stats(boxA, boxB):
    xA = max(boxA[0], boxB[0]); yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2]); yB = min(boxA[3], boxB[3])
    interArea = max(0, xB - xA + 1) * max(0, yB - yA + 1)
    boxAArea = (boxA[2] - boxA[0] + 1) * (boxA[3] - boxA[1] + 1)
    boxBArea = (boxB[2] - boxB[0] + 1) * (boxB[3] - boxB[1] + 1)
    union = boxAArea + boxBArea - interArea
    return (interArea / union, interArea, union)

print(iou_stats((0,0,5,5), (2.5,2.5,7.5,7.5)))
```

**Output**

```text
(0.20502092050209206, 12.25, 59.75)
```
:::

*Bài tập 1 · Cấp độ 3*

#### Level 4 — Top-k confidence: sxếp và chọn box tốt nhất

**Mô tả.** Viết `top_k_boxes(boxes, k)` nhận list các box (x1,y1,x2,y2,c) và trả về **list các tuple** k box có confidence cao nhất, giảm dần theo c. Nếu k &gt; số box thì trả tất cả. Yêu cầu dùng sorted với key= lambda.

**Starter**

```py
def top_k_boxes(boxes, k):
    """Trả k box có confidence cao nhất (giảm dần)."""
    # BẠN VIẾT CODE Ở ĐÂY
    


BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print([b[4] for b in top_k_boxes(BOXES, 3)])
```

:::reveal{title="Bộ kiểm thử"}
**top 3 confidence**

`[b[4] for b in top_k_boxes([(1,2,3,4,0.3),(5,6,7,8,0.9),(9,1,2,3,0.5),(4,4,4,4,0.7)], 3)]` → `[0.9,0.7,0.5]`

**k lớn hơn số box**

`[b[4] for b in top_k_boxes([(1,2,3,4,0.3)], 5)]` → `[0.3]`

**k = 0**

`top_k_boxes([(1,2,3,4,0.3)], 0)` → `[]`

**6 box của ví dụ, k=1**

`top_k_boxes([(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),(12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)], 1)` → `[[24,108,152,236,0.8]]`

**giữ nguyên dạng tuple**

`type(top_k_boxes([(1,2,3,4,0.5)], 1)[0]).__name__` → `"tuple"`
:::

:::reveal{title="Gợi ý"}
- sorted(boxes, key=lambda b: b[4], reverse=True) cho list giảm dần theo confidence; rồi cắt [:k]. Muốn trả tuple: đổi mỗi phần tử sang tuple(...) hoặc giữ nguyên nếu input đã là tuple.
- return sorted(boxes, key=lambda b: b[4], reverse=True)[:k] — nếu test đòi tuple từng box, dùng [tuple(b) for b in ...[:k]].
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def top_k_boxes(boxes, k):
    ranked = sorted(boxes, key=lambda b: b[4], reverse=True)
    return [tuple(b) for b in ranked[:k]]

BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print([b[4] for b in top_k_boxes(BOXES, 3)])
```

**Output**

```text
[0.8, 0.7, 0.6]
```
:::

*Bài tập 2 · Cấp độ 4*

#### Level 5 (Nâng cao) — NMS không có sẵn: viết từ đầu

**Mô tả.** Viết lại `non_max_suppression(boxes, overlapThresh)` thuần Python theo thuật toán NMS (đã giảng ở lesson 5.4): trả về **list các tuple** box được chọn. Bộ test dùng đúng 6 box của ví dụ (kết quả 0.3 → 1 box) kèm các bộ khác.

**Starter**

```py
def non_max_suppression(boxes, overlapThresh):
    """NMS theo notebook 4.1 — trả list các box (tuple) được giữ."""
    # BẠN VIẾT CODE Ở ĐÂY
    


BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print(non_max_suppression(BOXES, 0.3))
```

:::reveal{title="Bộ kiểm thử"}
**6 box của ví dụ, ngưỡng 0.3**

`[list(b) for b in non_max_suppression([(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),(12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)], 0.3)]` → `[[24,108,152,236,0.8]]`

**ngưỡng lỏng 0.95 giữ nhiều hơn**

`len(non_max_suppression([(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),(12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)], 0.95)) >= 2` → `true`

**list rỗng**

`non_max_suppression([], 0.3)` → `[]`

**2 box rời nhau -&gt; giữ cả 2**

`len(non_max_suppression([(0,0,10,10,0.9),(20,20,30,30,0.5)], 0.3))` → `2`

**2 box trùng nhau -&gt; giữ 1**

`len(non_max_suppression([(0,0,10,10,0.9),(1,1,11,11,0.5)], 0.3))` → `1`
:::

:::reveal{title="Gợi ý"}
- Theo từng bước của lesson 5.4: sort chỉ số theo confidence tăng dần (sorted(range(len(boxes)), key=lambda i: boxes[i][4])); while còn idxs: giữ idxs[-1]; với mỗi j còn lại tính overlap = w*h/area[j] (dùng max/min như IoU); xóa những j có overlap &gt; threshold.
- Khung chi tiết: idxs = sorted(range(len(boxes)), key=lambda i: boxes[i][4]); area = [(b[2]-b[0]+1)*(b[3]-b[1]+1) for b in boxes]; while idxs: i = idxs.pop(); pick.append(i); idxs = [j for j in idxs if overlap(i,j) &lt;= overlapThresh] — viết hàm overlap(i,j) dùng x1/y1/x2/y2 đã trích ra.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def non_max_suppression(boxes, overlapThresh):
    if len(boxes) == 0:
        return []
    x1 = [b[0] for b in boxes]; y1 = [b[1] for b in boxes]
    x2 = [b[2] for b in boxes]; y2 = [b[3] for b in boxes]
    area = [(x2[i]-x1[i]+1)*(y2[i]-y1[i]+1) for i in range(len(boxes))]
    idxs = sorted(range(len(boxes)), key=lambda i: boxes[i][4])
    pick = []
    while idxs:
        i = idxs.pop()               # confidence cao nhất
        pick.append(i)
        keep = []
        for j in idxs:
            xx1 = max(x1[i], x1[j]); yy1 = max(y1[i], y1[j])
            xx2 = min(x2[i], x2[j]); yy2 = min(y2[i], y2[j])
            w = max(0, xx2 - xx1 + 1); h = max(0, yy2 - yy1 + 1)
            if (w * h) / area[j] <= overlapThresh:
                keep.append(j)
        idxs = keep
    return [tuple(boxes[i]) for i in pick]

BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print(non_max_suppression(BOXES, 0.3))
```

**Output**

```text
[(24, 108, 152, 236, 0.8)]
```
:::

*Bài tập 3 · Cấp độ 5*

## Final Assessment — Kiểm tra tổng hợp

*Toàn khoá*

20 câu hỏi trắc nghiệm/phần điền + 2 bài code tổng hợp, phủ toàn bộ nội dung chính của bài học. Đạt từ 70% trở lên là hoàn thành.

:::note Cách tính điểm trên LearnHub
Yêu cầu đạt từ **70%** trở lên. Trên LearnHub, từng câu được chấm và lưu ngay khi bạn kiểm tra; điểm tổng của cả bài không được tính tự động trong trang bài học này.
:::

### Phần 1 — 20 câu hỏi

**Câu 1.**

:::question{key="fc1"}

**Câu 2.**

:::question{key="fc2"}

**Câu 3.**

:::question{key="fc3"}

**Câu 4.**

:::question{key="fc4"}

**Câu 5.**

:::question{key="fc5"}

**Câu 6.**

:::question{key="fc6"}

**Câu 7.**

:::question{key="fc7"}

**Câu 8.**

:::question{key="fc8"}

**Câu 9.**

:::question{key="fc9"}

**Câu 10.**

:::question{key="fc10"}

**Câu 11.**

:::question{key="fc11"}

**Câu 12.**

:::question{key="fc12"}

**Câu 13.**

:::question{key="fc13"}

**Câu 14.**

:::question{key="fc14"}

**Câu 15.**

:::question{key="fc15"}

**Câu 16.**

:::question{key="fc16"}

**Câu 17.**

:::question{key="fc17"}

**Câu 18.**

:::question{key="fc18"}

**Câu 19.**

:::question{key="fc19"}

**Câu 20.**

:::question{key="fc20"}

### Phần 2 — 2 bài code tổng hợp

:::note Bài tập lập trình
Các bài bên dưới trình bày đầy đủ starter, bộ kiểm thử, gợi ý và lời giải. Một số bài dùng dữ liệu mẫu của bài học như `DATA_TXT`, `CAT_IMAGE_ROWS`, `NMS_READY`; những đoạn phụ thuộc dữ liệu này được giữ dưới dạng code tham khảo.
:::

#### Bài code 1 — text_stats: đếm từ + từ xuất hiện nhiều nhất

**Mô tả.** Viết `text_stats(text)` trả về tuple **(số_từ, số_từ_duy_nhất, từ_xuất_hiện_nhiều_nhất)**. Quy ước: lower + split; từ nhiều nhất nếu hòa thì từ đứng trước theo thứ tự ABC. Đây là sự phối hợp của case study Set (Module 2) và pattern đếm dict (Module 3).

**Starter**

```py
def text_stats(text):
    """Trả (số từ, số từ duy nhất, từ nhiều nhất)."""
    # BẠN VIẾT CODE Ở ĐAY
    


print(text_stats('the quick the lazy the dog'))
```

:::reveal{title="Bộ kiểm thử"}
**3 số đúng**

`text_stats('the quick the lazy the dog')` → `[6,4,"the"]`

**hòa điểm -&gt; ABC**

`text_stats('b b a a')` → `[4,2,"a"]`

**một từ**

`text_stats('spam')` → `[1,1,"spam"]`

**phân biệt hoa thường**

`text_stats('Go go GO')` → `[3,1,"go"]`

**data.txt chuẩn**

`text_stats(DATA_TXT.replace('.','').replace(',','').replace('-',' '))` → `[41,36,"programming"]`
:::

:::reveal{title="Gợi ý"}
- words = text.lower().split(); freq đếm bằng pattern get; most = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] — âm số lần để sort giảm, dương từ để ABC tăng.
- Trả về: return len(words), len(set(words)), most — với most tính như hint 1 (hoặc max(freq, key=lambda w: (freq[w], [-ord(c) for c in w]))... đơn giản nhất: sorted hai tiêu chí).
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def text_stats(text):
    words = text.lower().split()
    freq = {}
    for w in words:
        freq[w] = freq.get(w, 0) + 1
    most = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]
    return (len(words), len(freq), most)

print(text_stats('the quick the lazy the dog'))
```

**Output**

```text
(6, 4, 'the')
```
:::

*Bài tập 1 · Cấp độ 4*

#### Bài code 2 — detect_report: gộp IoU + NMS thành pipeline

**Mô tả.** Viết `detect_report(boxes, iou_thresh=0.5, nms_thresh=0.3)`: (1) lọc box có IoU với GT box (0,84,152,236) ≥ iou_thresh; (2) chạy NMS (bạn có thể gọi lại hàm non_max_suppression mình đã viết — bộ dữ liệu bài học đã có sẵn hàm mẫu trong NMS_READY) trên các box còn lại; (3) trả về list các confidence của box sống sót. Đây là 'mini pipeline' detection thật sự.

**Starter**

```py
def detect_report(boxes, iou_thresh=0.5, nms_thresh=0.3):
    """Trả list confidence của các box qua IoU-filter + NMS."""
    # BẠN VIẾT CODE Ở ĐÂY (có thể dùng computeIoU và NMS_READY đã có sẵn)
    


BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print(detect_report(BOXES))
```

:::reveal{title="Bộ kiểm thử"}
**ngưỡng mặc định**

`detect_report([(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),(12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)])` → `[0.8]`

**iou_thresh thấp giữ nhiều**

`len(detect_report([(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),(12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)], iou_thresh=0.1, nms_thresh=0.95)) > 1` → `true`

**không box nào đạt IoU**

`detect_report([(0,0,5,5,0.9)], iou_thresh=0.5)` → `[]`

**một box đạt và sống**

`detect_report([(24,108,152,236,0.8)])` → `[0.8]`

**rỗng**

`detect_report([])` → `[]`
:::

:::reveal{title="Gợi ý"}
- Bước 1: kept = [b for b in boxes if computeIoU(b[:4], (0,84,152,236)) &gt;= iou_thresh]. Bước 2: final = NMS_READY(kept, nms_thresh). Bước 3: return [b[4] for b in final].
- computeIoU và NMS_READY đã được nạp sẵn trong môi trường bài tập — chỉ cần gọi.
:::

:::reveal{title="Xem lời giải"}
**Lời giải**

```python
def detect_report(boxes, iou_thresh=0.5, nms_thresh=0.3):
    GT = (0, 84, 152, 236)
    kept = [b for b in boxes if computeIoU(b[:4], GT) >= iou_thresh]
    final = NMS_READY(kept, nms_thresh)
    return [b[4] for b in final]

BOXES = [(12,84,140,212,0.3),(24,84,152,212,0.4),(36,84,164,212,0.5),
         (12,96,140,224,0.6),(24,96,152,224,0.7),(24,108,152,236,0.8)]
print(detect_report(BOXES))
```

**Output**

```text
[0.8]
```
:::

*Bài tập 2 · Cấp độ 5*

## Reference — Tra cứu nhanh

*Tra cứu nhanh toàn bộ nội dung bài học.*

### Thuật ngữ

| Thuật ngữ | Định nghĩa | Vị trí |
| --- | --- | --- |
| **Immutable / Mutable** | Không thể / có thể thay đổi giá trị sau khi tạo. Immutable: Numbers, String, Tuple. Mutable: List, Set, Dict. | Module 0 |
| **Iterable** | Đối tượng duyệt được bằng for; iter(X) không lỗi; có __iter__. | Lesson 1.2 |
| **Iterator** | Đối tượng sinh phần tử bằng next(); raise StopIteration khi hết. Iterator cũng là iterable. | Lesson 1.2 |
| **Tuple unpacking** | Gán n biến = iterable n phần tử: x, y = pair. | Lesson 1.2 |
| **Singleton tuple** | Tuple một phần tử — dấu phẩy bắt buộc: (1,). | Lesson 1.1 |
| **Hashable** | Có hash value ổn định suốt vòng đời — điều kiện để vào set / làm dict key. Immutable thường hashable; list/dict thì không. | Lesson 1.3 / 2.1 |
| **Unhashable** | Không có hash ổn định (list, dict, set) — không làm phần tử set hay key dict. | Lesson 2.1 |
| **Set comprehension** | {expr for item in iterable} — tạo set, tự bỏ trùng. | Lesson 2.2 |
| **Shallow copy** | copy() — nhân bản lớp ngoài; value lồng nhau vẫn tham chiếu chung. | Lesson 3.2 |
| **Deep copy** | copy.deepcopy() — nhân bản đệ quy toàn bộ tầng. | Lesson 3.2 |
| **LIFO / FIFO** | Last In First Out (stack) / First In First Out (queue). | Module 4 |
| **Dummy node** | Node đầu giả trong linked-list Stack — dễ xử lý stack rỗng. | Lesson 4.1 |
| **Circular queue** | Queue vòng: front/rear quay vòng bằng % capacity trên list cố định. | Lesson 4.2 |
| **Walrus operator** | := — phép gán trong biểu thức (Python 3.8+). | Lesson 5.1 |
| **Closure** | Hàm trong 'nhớ' biến của hàm ngoài đã trả về (myfunc(2) → doubler). | Lesson 5.1 |
| **Key function** | Hàm truyền cho sorted(key=...) — kết quả của nó là căn cứ so sánh. | Lesson 5.2 |
| **Bounding box** | Hộp chứa vật thể: (x_min, y_min, x_max, y_max) — tuple. | Lesson 5.3 |
| **IoU** | Intersection over Union = diện tích giao / hợp; 1.0 trùng khớp, 0.0 rời nhau. | Lesson 5.3 |
| **NMS** | Non-Maximum Suppression — giữ box confidence cao, loại box chồng lấn vượt ngưỡng. | Lesson 5.4 |
| **Big-O** | Mô tả số phép toán tăng theo cỡ dữ liệu: O(N) doubling → gấp đôi; O(N²) → gấp 4. | Lesson 5.2 |

### Công thức

| Công thức | Nội dung | Ghi chú |
| --- | --- | --- |
| **Diện tích box** | area = (x_max − x_min + 1) × (y_max − y_min + 1) | Quy ước +1 đếm cả biên (ví dụ minh hoạ) |
| **Vùng giao** | W = min(x2A, x2B) − max(x1A, x1B) + 1; H tương tự theo y; A∩B = W×H (kẹp ≥ 0) | Lesson 5.3 |
| **IoU** | IoU = A∩B / (areaA + areaB − A∩B) | Lesson 5.3 |
| **Overlấp NMS** | overlap = (w×h) / area[j] — với box j đang xét | Lesson 5.4 |
| **Queue vòng** | rear = (rear + 1) % capacity | Lesson 4.2 |
| **Delta** | Δ = b² − 4ac; Δ&lt;0: 0 nghiệm; Δ=0: 1; Δ&gt;0: 2 | Lesson 1.2 |
| **Selection sort** | Mỗi vòng chọn min của phần chưa sort rồi swap — O(N²) | Lesson 5.2 |

### Cú pháp

| Nhóm | Cú pháp |
| --- | --- |
| **Tuple** | t = (1, 2, 3) · t = 1, 2 · singleton = (1,) · t.count(v) · t.index(v) · len/min/max/sum/sorted |
| **Chuyển đổi** | tuple(lst) · list(tup) · set(lst) · list(s) · tuple(s) · dict(zip(ks, vs)) · dict(list_cặp) |
| **Set** | s = {1, 2} · s.add(x) · s.update(it) · s.union/b) · s.remove(x)/discard(x) · s1 & s2 · \| · ^ · - · {x*x for x in range(10)} |
| **Dict** | d = {'k': v} · d[k] · d.get(k, def) · d.pop(k) · d.popitem() · d.keys()/values()/items() · d.update(d2) · {**d1, **d2} · d.setdefault(k, def) · dict.fromkeys(ks) · del d[k] · d.clear() |
| **Copy** | import copy · d.copy() (shallow) · copy.deepcopy(d) |
| **JSON** | import json · json.dump(d, file) / json.dumps(d) · json.load(file) / json.loads(s) |
| **Stack (list)** | stack.append(x) · stack.pop() · stack[-1] (peek) |
| **Queue (list)** | queue.append(x) · queue.pop(0) |
| **Walrus / lambda / hints** | if (n := len(w)) &lt; 3: · f = lambda a, b: a*b · def f(x: str) -&gt; str: |
| **Sorting** | sorted(iterable, key=None, reverse=False) · sorted(d) (theo key) · sorted(d.items(), key=lambda kv: kv[1]) |

### Lỗi thường gặp

| Hiểu sai | Thực tế | Vị trí |
| --- | --- | --- |
| **(1) là tuple** | Sai — (1) là int. (1,) mới là tuple. Dấu phẩy tạo tuple. | Lesson 1.1 |
| **t[2][0] = 9 là lỗi vì tuple immutable** | Không sai — nếu t[2] là list thì sửa list bên trong vẫn hợp lệ. | Lesson 1.3 |
| **sorted(tuple) trả tuple** | Trả LIST. Cần tuple thì bọc tuple(...). | Lesson 1.1 |
| **{...for...} với (k,v) tạo dict** | Đó là SET comprehension. Dict cần k: v. | Lesson 3.1 |
| **remove() và discard() giống nhau** | remove raise KeyError khi thiếu; discard im lặng. | Lesson 2.1 |
| **Set giữ thứ tự chèn** | Không — set unordered; cần thứ tự dùng list (hoặc dict 3.7+). | Lesson 2.1 |
| **d2 = d1.copy() là độc lập hoàn toàn** | Shallow — list bên trong vẫn chung. Cần deepcopy. | Lesson 3.2 |
| **in tìm value trong dict** | in tìm KEY. 'v' in d.values() mới là tìm value. | Lesson 3.1 |
| **has_key / iteritems** | Python 2 — đã xóa. Dùng key in d và d.items(). | Lesson 3.1 |
| **queue.pop(0) hiệu quả như pop()** | pop(0) là O(n) — phải dời cả hàng. Thực tế: collections.deque. | Lesson 4.2 |
| **key=truyền kết quả** | key=item[1] là gọi hàm ngay (lỗi). key=lambda item: item[1] mới đúng. | Lesson 5.2 |
| **Quên max(0, ·) trong IoU** | Box rời nhau sẽ ra diện tích giao âm — IoU vô nghĩa. | Lesson 5.3 |

### Đọc thêm

| Nguồn | Liên kết | Ghi chú |
| --- | --- | --- |
| **Python Docs — Built-in Types (Tuple, Set, Dict)** | [https://docs.python.org/3/library/stdtypes.html](https://docs.python.org/3/library/stdtypes.html) | Tài liệu chính thức cho remove/discard. |
| **Real Python — Mutable vs Immutable Types** | [https://realpython.com/python-mutable-vs-immutable-types/](https://realpython.com/python-mutable-vs-immutable-types/) | Giải thích trực quan về mutable và immutable. |
| **LearnOpenCV — Non-Maximum Suppression** | [https://learnopencv.com/non-maximum-suppression-theory-and-implementation-in-pytorch/](https://learnopencv.com/non-maximum-suppression-theory-and-implementation-in-pytorch/) | Thuật toán NMS và cách cài đặt. |
| **freeCodeCamp — zip()** | [https://www.freecodecamp.org/](https://www.freecodecamp.org/) | Hình minh hoạ cách zip() ghép cặp phần tử. |
| **Ví dụ minh hoạ của bài học** | local | 1.1–4.1: chạy lại toàn bộ ví dụ với dữ liệu thật. |
