## Vì sao vectorization quan trọng?

Trong Python thuần, để cộng hai danh sách số bạn phải viết một vòng lặp. Vòng lặp đó chạy trong **interpreter**: mỗi phần tử phải được kiểm tra kiểu, cấp phát object, rồi mới cộng. NumPy loại bỏ toàn bộ chi phí đó bằng cách lưu dữ liệu trong một khối nhớ liên tục, kiểu đồng nhất, và đẩy vòng lặp xuống tầng C đã được biên dịch.

> **Vectorization** là viết phép toán trên *toàn bộ mảng* thay vì trên từng phần tử, để vòng lặp diễn ra bên trong NumPy chứ không phải trong Python.

:::info Định nghĩa hình thức
Cho hai vector $a, b \in \mathbb{R}^n$, phép cộng vectorized được định nghĩa là
$$
c_i = a_i + b_i, \quad i = 1, \dots, n
$$
và được thực hiện bằng một lệnh duy nhất `c = a + b`. Không có vòng lặp Python nào được thực thi.
:::

![So sánh bố cục bộ nhớ của Python list và NumPy ndarray](/illustrations/vectorization.svg)

### So sánh trực tiếp

```python
import numpy as np
import time

n = 1_000_000
py_list = list(range(n))
np_array = np.arange(n)

# Cách 1: vòng lặp Python
start = time.perf_counter()
squared_py = [x * x for x in py_list]
py_time = time.perf_counter() - start

# Cách 2: vectorized
start = time.perf_counter()
squared_np = np_array ** 2
np_time = time.perf_counter() - start

print(f"Python loop : {py_time * 1000:.2f} ms")
print(f"NumPy       : {np_time * 1000:.2f} ms")
print(f"Tăng tốc    : {py_time / np_time:.1f}x")
```

Kết quả điển hình trên máy cá nhân (con số sẽ khác nhau tuỳ phần cứng):

| Cách viết | Thời gian cho 10⁶ phần tử | Tăng tốc |
| --- | --- | --- |
| List comprehension | ~90 ms | 1× |
| `np.array ** 2` | ~2 ms | ~45× |
| `np.square(np_array)` | ~2 ms | ~45× |

:::warning Đừng dùng vòng lặp để "tối ưu"
Nếu bạn thấy mình viết `for i in range(len(arr)):` để tính toán số học trên `ndarray`, gần như chắc chắn có một hàm NumPy làm việc đó nhanh hơn và ngắn hơn. Vòng lặp chỉ nên xuất hiện khi thao tác mang tính *tuần tự phụ thuộc* (kết quả bước sau cần bước trước).
:::

## Các phép toán element-wise

Mọi toán tử số học trên `ndarray` đều là element-wise: `+`, `-`, `*`, `/`, `//`, `%`, `**`.

```python
a = np.array([1, 2, 3, 4])
b = np.array([10, 20, 30, 40])

print(a + b)     # [11 22 33 44]
print(a * b)     # [10 40 90 160]
print(b / a)     # [10. 10. 10. 10.]
print(a ** 2)    # [ 1  4  9 16]
print(np.sqrt(b))# [3.16 4.47 5.48 6.32]
```

Các hàm như `np.sqrt`, `np.exp`, `np.log`, `np.sin` được gọi là **ufunc** (universal function): chúng áp dụng một phép toán lên từng phần tử và hỗ trợ các tham số `out=`, `where=` để tránh cấp phát bộ nhớ tạm.

### Chuẩn hoá dữ liệu bằng vectorization

Công thức chuẩn hoá z-score cho một mẫu dữ liệu $x$:

$$
z_i = \frac{x_i - \mu}{\sigma}, \qquad
\mu = \frac{1}{n}\sum_{i=1}^{n} x_i, \qquad
\sigma = \sqrt{\frac{1}{n}\sum_{i=1}^{n}(x_i - \mu)^2}
$$

Trong đó $\mu$ là trung bình và $\sigma$ là độ lệch chuẩn của mẫu. Toàn bộ công thức này chỉ mất một dòng NumPy:

```python
data = np.array([2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0])

mu = data.mean()
sigma = data.std()          # ddof=0 -> độ lệch chuẩn tổng thể
z = (data - mu) / sigma

print(f"mu = {mu}, sigma = {sigma}")
print(np.round(z, 3))
```

Ở đây `data - mu` là một phép toán giữa mảng và một số vô hướng. NumPy tự động "nhân bản" `mu` cho khớp hình dạng của `data` — đó chính là **broadcasting**, cơ chế sẽ được học kỹ ở bài tiếp theo.

:::tip Quy tắc đọc công thức thành code
Hãy đọc công thức toán từ ngoài vào trong và dịch trực tiếp: $\frac{x - \mu}{\sigma}$ trở thành `(x - mu) / sigma`. Nếu bạn phải viết vòng lặp để dịch một công thức toán, thường là bạn đang bỏ sót một ufunc.
:::

## Phép toán tổng hợp (reduction)

Reduction biến một mảng thành một giá trị (hoặc mảng nhỏ hơn) bằng cách "gộp" dọc theo một trục.

```python
m = np.array([[1, 2, 3],
              [4, 5, 6]])

print(m.sum())          # 21  -> toàn bộ
print(m.sum(axis=0))    # [5 7 9]   -> gộp theo hàng, còn lại cột
print(m.sum(axis=1))    # [ 6 15]   -> gộp theo cột, còn lại hàng
print(m.mean(axis=1))   # [2. 5.]
print(m.max(axis=0))    # [4 5 6]
```

:::note Ghi nhớ `axis`
`axis=k` là **trục bị khử đi**, không phải trục được giữ lại. Với mảng shape `(2, 3)`, `sum(axis=0)` cho kết quả shape `(3,)`.
:::

Tích vô hướng của hai vector là một reduction đặc biệt:

$$
a \cdot b = \sum_{i=1}^{n} a_i b_i
$$

```python
a = np.array([1, 2, 3])
b = np.array([4, 5, 6])

print(np.dot(a, b))     # 32
print(a @ b)            # 32  (toán tử ma trận)
print((a * b).sum())    # 32  (viết tường minh)
```

:::question{key="vec-meaning"}
:::

## Ví dụ thực tế: tính khoảng cách Euclid

Khoảng cách giữa hai điểm $p, q \in \mathbb{R}^n$:

$$
d(p, q) = \lVert p - q \rVert_2 = \sqrt{\sum_{i=1}^{n} (p_i - q_i)^2}
$$

```python
def euclidean(p: np.ndarray, q: np.ndarray) -> float:
    diff = p - q
    return float(np.sqrt(np.sum(diff ** 2)))

p = np.array([1.0, 2.0, 3.0])
q = np.array([4.0, 6.0, 3.0])
print(euclidean(p, q))          # 5.0
print(np.linalg.norm(p - q))    # 5.0 - cách gọn hơn
```

:::question{key="vec-axis"}
:::

:::reveal{title="Bài tập tự luyện: chuẩn hoá theo cột"}
Cho ma trận điểm thi `scores` shape `(4, 3)` — 4 sinh viên, 3 môn. Hãy chuẩn hoá z-score **theo từng môn** (tức theo cột).

```python
scores = np.array([[7, 8, 6],
                   [9, 6, 8],
                   [5, 9, 7],
                   [8, 7, 9]], dtype=float)

mu = scores.mean(axis=0)      # shape (3,)
sigma = scores.std(axis=0)    # shape (3,)
z = (scores - mu) / sigma     # broadcasting (4,3) với (3,)
print(np.round(z, 2))
```

Điểm mấu chốt: `axis=0` khử trục sinh viên, giữ lại trục môn học, nên `mu` và `sigma` có shape `(3,)` và tự broadcast đúng theo cột.
:::

:::question{key="vec-speed"}
:::

## Sai lầm thường gặp

1. **Dùng `np.append` trong vòng lặp.** Mỗi lần gọi sẽ cấp phát lại toàn bộ mảng. Hãy tạo list rồi `np.array(...)` một lần, hoặc tiền cấp phát bằng `np.empty`.
2. **Nhầm `*` với nhân ma trận.** `A * B` là element-wise; nhân ma trận là `A @ B`.
3. **Quên kiểu dữ liệu.** `np.array([1, 2, 3]) / 2` cho float, nhưng `arr //= 2` trên mảng int sẽ cắt phần thập phân.
4. **Bỏ qua `ddof`.** `np.std` mặc định `ddof=0` (tổng thể); Pandas `.std()` mặc định `ddof=1` (mẫu). Kết quả lệch nhau là chuyện bình thường.
