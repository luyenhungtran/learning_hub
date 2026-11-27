## Vì sao AI cần xác suất?

Một tác nhân (agent) thông minh hầu như không bao giờ nhìn thấy toàn bộ thế giới. Cảm biến thì nhiễu, dữ liệu thì thiếu, và cùng một hành động có thể dẫn tới nhiều kết quả khác nhau. Logic cổ điển chỉ nói được **đúng** hoặc **sai**; xác suất cho phép tác nhân biểu diễn *mức độ tin tưởng* và vẫn hành động hợp lý khi chưa chắc chắn.

:::info Ba nguồn của bất định
1. **Quan sát không đầy đủ** — agent không thấy hết trạng thái môi trường.
2. **Mô hình không chính xác** — quy luật ta dùng chỉ là xấp xỉ thực tế.
3. **Nhiễu ngẫu nhiên** — bản thân quá trình có tính ngẫu nhiên.
:::

## Không gian mẫu và các tiên đề

Một phép thử ngẫu nhiên có **không gian mẫu** $\Omega$ gồm các kết cục cơ bản. Một **biến cố** $A$ là tập con của $\Omega$. Xác suất là hàm $P: 2^{\Omega} \to [0,1]$ thoả ba tiên đề Kolmogorov:

$$
P(A) \ge 0, \qquad P(\Omega) = 1, \qquad
P\!\left(\bigcup_{i} A_i\right) = \sum_i P(A_i) \ \text{ khi các } A_i \text{ xung khắc}
$$

Từ ba tiên đề này suy ra quy tắc cộng tổng quát:

$$
P(A \cup B) = P(A) + P(B) - P(A \cap B)
$$

Phần $P(A \cap B)$ bị trừ đi vì nó đã được đếm hai lần. Nếu $A$ và $B$ xung khắc thì $P(A \cap B) = 0$ và công thức trở về tiên đề thứ ba.

| Ký hiệu | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| $\Omega$ | Không gian mẫu | $\{1,2,3,4,5,6\}$ của một con xúc xắc |
| $A$ | Biến cố | "đổ được số chẵn" $=\{2,4,6\}$ |
| $P(A)$ | Xác suất của $A$ | $0.5$ với xúc xắc cân đối |
| $\neg A$ | Biến cố bù | "không chẵn", $P(\neg A) = 1 - P(A)$ |
| $A \cap B$ | Đồng thời xảy ra | "chẵn **và** lớn hơn 3" $=\{4,6\}$ |

## Xác suất có điều kiện

Khi đã biết $B$ xảy ra, không gian mẫu hiệu dụng co lại còn $B$. Xác suất của $A$ trong không gian mới đó là:

$$
P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B) > 0
$$

Đọc là "xác suất của $A$ **khi đã biết** $B$". Nhân chéo hai vế ta được **quy tắc nhân**:

$$
P(A \cap B) = P(A \mid B)\, P(B) = P(B \mid A)\, P(A)
$$

:::warning $P(A \mid B) \ne P(B \mid A)$
Đây là nhầm lẫn phổ biến nhất khi học xác suất. "Xác suất bị bệnh khi xét nghiệm dương tính" rất khác "xác suất xét nghiệm dương tính khi bị bệnh". Nhầm hai đại lượng này gọi là *base rate fallacy*.
:::

Hai biến cố được gọi là **độc lập** khi việc biết $B$ không thay đổi niềm tin về $A$:

$$
A \perp B \iff P(A \cap B) = P(A)P(B) \iff P(A \mid B) = P(A)
$$

:::question{key="prob-conditional"}
:::

## Định lý Bayes

Đặt hai biểu thức của quy tắc nhân bằng nhau rồi chia cho $P(B)$:

$$
P(A \mid B) = \frac{P(B \mid A)\, P(A)}{P(B)}
$$

Trong ngôn ngữ suy luận, viết $H$ là giả thuyết (hypothesis) và $E$ là bằng chứng (evidence):

$$
\underbrace{P(H \mid E)}_{\text{posterior}} =
\frac{\overbrace{P(E \mid H)}^{\text{likelihood}} \cdot \overbrace{P(H)}^{\text{prior}}}
{\underbrace{P(E)}_{\text{evidence}}}
$$

Mẫu số thường được khai triển bằng **định luật xác suất toàn phần**:

$$
P(E) = P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H)
$$

### Ví dụ kinh điển: bài toán xét nghiệm

Một bệnh có tỉ lệ mắc trong dân số là $1\%$. Xét nghiệm có độ nhạy $99\%$ (dương tính khi có bệnh) và độ đặc hiệu $95\%$ (âm tính khi không có bệnh). Một người ngẫu nhiên xét nghiệm **dương tính**. Xác suất người đó thực sự mắc bệnh là bao nhiêu?

Gọi $D$ = "có bệnh", $+$ = "xét nghiệm dương tính". Ta có:

- $P(D) = 0.01$ (prior)
- $P(+ \mid D) = 0.99$ (độ nhạy)
- $P(+ \mid \neg D) = 1 - 0.95 = 0.05$ (dương tính giả)

$$
P(D \mid +) = \frac{0.99 \times 0.01}{0.99 \times 0.01 + 0.05 \times 0.99}
= \frac{0.0099}{0.0594} \approx 0.1667
$$

Chỉ khoảng **16.7%** — dù xét nghiệm "chính xác 99%". Lý do: số người không bệnh lớn gấp 99 lần, nên lượng dương tính giả áp đảo số ca bệnh thật.

![Sơ đồ diện tích minh hoạ tỉ lệ dương tính thật và dương tính giả](/illustrations/bayes-areas.svg)

:::tip Trực giác bằng tần số
Hãy tưởng tượng 10.000 người: 100 người có bệnh (99 người dương tính), 9.900 người không bệnh (495 người dương tính giả). Tổng dương tính là 594, trong đó chỉ 99 người thật sự bệnh: $99/594 \approx 16.7\%$.
:::

```python
def bayes(prior: float, sensitivity: float, specificity: float) -> float:
    """Posterior P(bệnh | dương tính) theo định lý Bayes."""
    false_positive = 1.0 - specificity
    evidence = sensitivity * prior + false_positive * (1.0 - prior)
    return sensitivity * prior / evidence

print(f"{bayes(0.01, 0.99, 0.95):.4f}")   # 0.1667
print(f"{bayes(0.10, 0.99, 0.95):.4f}")   # 0.6875
print(f"{bayes(0.50, 0.99, 0.95):.4f}")   # 0.9519
```

Bảng dưới đây cho thấy prior quyết định kết quả mạnh đến mức nào:

| Prior $P(D)$ | Posterior $P(D \mid +)$ |
| --- | --- |
| 0.1% | 1.94% |
| 1% | 16.67% |
| 10% | 68.75% |
| 50% | 95.19% |

:::question{key="prob-bayes"}
:::

## Kiểm chứng bằng mô phỏng

Một cách tốt để tin vào công thức là mô phỏng lại hiện tượng bằng số ngẫu nhiên.

```python
import numpy as np

rng = np.random.default_rng(seed=42)
n = 1_000_000

has_disease = rng.random(n) < 0.01
positive = np.where(
    has_disease,
    rng.random(n) < 0.99,   # độ nhạy
    rng.random(n) < 0.05,   # dương tính giả
)

posterior = has_disease[positive].mean()
print(f"Mô phỏng: {posterior:.4f}")   # xấp xỉ 0.1667
```

:::note Đây là tư duy cốt lõi của AI hiện đại
Mô hình học máy, bộ lọc Kalman, mạng Bayes, hay suy luận trong mô hình ngôn ngữ đều là những cách khác nhau để cập nhật niềm tin khi có bằng chứng mới. Định lý Bayes là bộ khung chung của tất cả.
:::

:::reveal{title="Bài tập tự luyện: hai xét nghiệm liên tiếp"}
Sau lần dương tính thứ nhất, posterior là $0.1667$. Người đó xét nghiệm lần hai (độc lập có điều kiện theo bệnh) và lại dương tính. Hãy dùng posterior cũ làm prior mới:

$$
P(D \mid ++) = \frac{0.99 \times 0.1667}{0.99 \times 0.1667 + 0.05 \times 0.8333} \approx 0.7981
$$

```python
p = bayes(0.01, 0.99, 0.95)
p = bayes(p, 0.99, 0.95)
print(f"{p:.4f}")   # 0.7981
```

Hai bằng chứng độc lập chồng lên nhau đẩy niềm tin từ 1% lên gần 80%. Đây chính là **cập nhật Bayes tuần tự**.
:::

:::question{key="prob-independence"}
:::

## Những lỗi tư duy cần tránh

1. **Đảo ngược điều kiện** — coi $P(A \mid B)$ như $P(B \mid A)$.
2. **Bỏ qua prior** — chỉ nhìn độ chính xác của phép kiểm tra mà quên tỉ lệ nền.
3. **Cộng xác suất của các biến cố không xung khắc** — quên trừ phần giao.
4. **Giả định độc lập sai** — nhân $P(A)P(B)$ khi hai biến cố thực sự tương quan.
