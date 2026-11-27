import type { QuestionType, QuestionDifficulty } from '@/types/database';

/**
 * Ngân hàng 50 câu tự luyện cho Bài 9: Kế thừa và đa hình.
 * 30 câu trắc nghiệm (single) + 20 câu trả lời ngắn (short).
 */

export const INHERITANCE_POLYMORPHISM_QUESTIONS: Array<{
  key: string;
  type: QuestionType;
  prompt: string;
  explanation: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  options?: Array<{ label: string; correct?: boolean }>;
  accepted?: string[];
}> = [

  // ===========================================================================
  // PHẦN A: 30 CÂU TRẮC NGHIỆM (Câu 1–30)
  // ===========================================================================

  {
    key: 'inh-q01',
    type: 'single',
    prompt:
      'Lớp SinhVienCaoHoc kế thừa SinhVien nhưng định nghĩa __init__ riêng chỉ gán self.nguoi_hd mà không gọi super().__init__(). Sau khi tạo sv = SinhVienCaoHoc("An", "24TTH", "TS. Binh"), dòng print(sv.mo_ta()) sẽ xảy ra điều gì?',
    explanation:
      '__init__ của lớp con thay hẳn __init__ của lớp cha nên ten, lop, diem không bao giờ được tạo. Python không tự gọi bản của cha giúp, nên mo_ta() tìm self.ten và ném AttributeError ở một dòng rất xa chỗ khai báo.',
    difficulty: 'easy',
    tags: ['ke-thua', 'init', 'super', 'cam-bat-im-lang'],
    options: [
      { label: 'In ra "An (24TTH): 0.00" vì danh sách điểm rỗng' },
      { label: 'Báo lỗi SyntaxError ngay tại dòng định nghĩa lớp' },
      { label: "Báo lỗi AttributeError: 'SinhVienCaoHoc' object has no attribute 'ten'", correct: true },
      { label: 'In ra "TS. Binh (24TTH): 0.00"' },
    ],
  },
  {
    key: 'inh-q02',
    type: 'single',
    prompt: 'Quan hệ chứa (composition) giữa hai lớp được phát biểu đúng nhất là:',
    explanation:
      'Quan hệ chứa: một lớp có thuộc tính là đối tượng của lớp khác (ví dụ LopHoc có self._sv là danh sách SinhVien). Đọc thành lời là "có một" / "có nhiều", và isinstance cho False.',
    difficulty: 'easy',
    tags: ['quan-he-chua', 'composition', 'isinstance'],
    options: [
      { label: 'Lớp mới có một thuộc tính là đối tượng của lớp khác', correct: true },
      { label: 'Lớp mới nhận ngay mọi phương thức của lớp cũ' },
      { label: 'Mọi đối tượng của lớp mới được Python coi là thuộc loại lớp cũ' },
      { label: 'Hai lớp dùng chung một phương thức __init__' },
    ],
  },
  {
    key: 'inh-q03',
    type: 'single',
    prompt:
      'Với quan hệ chứa (SinhVienCaoHoc có self._sv = SinhVien(ten, lop) mà lớp chưa viết phương thức chuyển tiếp), lời gọi ch.them_diem(8.5) sẽ:',
    explanation:
      'Trong quan hệ chứa, lớp mới chỉ nhận được những gì nó tự viết. them_diem nằm ở đối tượng bên trong nên lớp chứa không có phương thức này; Python không tự chuyển tiếp.',
    difficulty: 'medium',
    tags: ['quan-he-chua', 'chuyen-tiep', 'delegation'],
    options: [
      { label: 'Chạy bình thường vì lớp mới nhận mọi phương thức của SinhVien' },
      { label: 'Chạy nhưng cho kết quả sai' },
      { label: 'Báo lỗi AttributeError vì them_diem nằm ở đối tượng bên trong, không nằm ở lớp chứa', correct: true },
      { label: 'Tự động chuyển tiếp lời gọi xuống self._sv' },
    ],
  },
  {
    key: 'inh-q04',
    type: 'single',
    prompt: 'Với quan hệ chứa (không kế thừa), kết quả của isinstance(ch, SinhVien) là:',
    explanation:
      'isinstance hỏi "đối tượng có thuộc loại SinhVien không". Lớp chứa không kế thừa SinhVien nên Python trả lời False — đây là chỗ hỏng mà việc viết phương thức chuyển tiếp không chữa được.',
    difficulty: 'easy',
    tags: ['quan-he-chua', 'isinstance'],
    options: [
      { label: 'True' },
      { label: 'False', correct: true },
      { label: 'Báo lỗi TypeError' },
      { label: 'True nếu đã viết đủ các phương thức chuyển tiếp' },
    ],
  },
  {
    key: 'inh-q05',
    type: 'single',
    prompt: 'Nhược điểm cố hữu của cách "chuyển tiếp" (delegation) là gì?',
    explanation:
      'Chuyển tiếp phải viết một phương thức cho mỗi phương thức của SinhVien, và thêm phương thức mới vào SinhVien thì lớp chứa phải viết tiếp. Quan trọng hơn: isinstance vẫn False và hàm viết sẵn cho SinhVien vẫn từ chối đối tượng mới.',
    difficulty: 'medium',
    tags: ['chuyen-tiep', 'delegation', 'isinstance'],
    options: [
      { label: 'Phải viết từng phương thức chuyển tiếp bằng tay, và mọi mã đã viết cho SinhVien (ví dụ hàm xếp hạng dùng isinstance) vẫn từ chối đối tượng mới', correct: true },
      { label: 'Python cấm dùng quan hệ chứa cho lớp có phương thức' },
      { label: 'Đối tượng bên trong bị hủy khi lớp chứa bị hủy' },
      { label: 'Chương trình luôn chạy chậm gấp đôi' },
    ],
  },
  {
    key: 'inh-q06',
    type: 'single',
    prompt: 'Phát biểu đúng về kế thừa trong Python:',
    explanation:
      'Đây là phát biểu chuẩn của bài (slide 13). Ba vế: nhận ngay toàn bộ của cha, thêm được phần riêng, và đối tượng lớp con được coi là thuộc loại lớp cha (isinstance cho True).',
    difficulty: 'easy',
    tags: ['ke-thua', 'class-B-A'],
    options: [
      { label: 'Lớp con phải chép lại toàn bộ mã của lớp cha' },
      { label: 'class B(A): khiến B có ngay mọi thuộc tính và phương thức của A, được thêm phần riêng, và mọi đối tượng của B được Python coi là thuộc loại A', correct: true },
      { label: 'Kế thừa chỉ truyền được thuộc tính, không truyền được phương thức' },
      { label: 'Đối tượng của B không thể dùng ở nơi chương trình đang dùng A' },
    ],
  },
  {
    key: 'inh-q07',
    type: 'single',
    prompt:
      'Cho class SinhVienCaoHoc(SinhVien): pass và sv = SinhVienCaoHoc("An", "24TTH"). Dòng print(isinstance(sv, SinhVien), type(sv).__name__) in ra:',
    explanation:
      'isinstance nhận cả lớp con (quan hệ "là một") nên True; type(sv).__name__ cho tên lớp thật của đối tượng là SinhVienCaoHoc. pass nghĩa là chưa thêm gì riêng nhưng mọi phương thức của cha vẫn dùng được.',
    difficulty: 'easy',
    tags: ['isinstance', 'type', 'pass', 'ke-thua'],
    options: [
      { label: 'False SinhVien' },
      { label: 'True SinhVien' },
      { label: 'True SinhVienCaoHoc', correct: true },
      { label: 'False SinhVienCaoHoc' },
    ],
  },
  {
    key: 'inh-q08',
    type: 'single',
    prompt: '"Vai cha hay con là của quan hệ, không phải của lớp" — câu này nghĩa là gì?',
    explanation:
      'Vai trò cha/con gắn với quan hệ giữa hai lớp chứ không phải thuộc tính cố định của một lớp: B là cha trong class C(B) và là con trong class B(A). Chuỗi kế thừa A -> B -> C cho thấy B đóng cả hai vai.',
    difficulty: 'medium',
    tags: ['vai-tro-cha-con', 'chuoi-ke-thua'],
    options: [
      { label: 'Lớp cha luôn phải khai báo trước lớp con trong tệp' },
      { label: 'Một lớp không thể vừa là cha của lớp này vừa là con của lớp khác' },
      { label: 'Cùng một lớp B có thể là lớp cha trong class C(B) và là lớp con trong class B(A)', correct: true },
      { label: 'Lớp con luôn mạnh hơn lớp cha' },
    ],
  },
  {
    key: 'inh-q09',
    type: 'single',
    prompt: 'Tại sao Python không tự động gọi __init__ của lớp cha khi lớp con định nghĩa __init__ riêng?',
    explanation:
      'Slide 15: Python không tự gọi bản của cha giúp, vì nó không biết lớp con muốn gọi ở bước nào với tham số gì. Vì vậy lớp con tự nói điều đó qua super().__init__(...).',
    difficulty: 'medium',
    tags: ['super', 'init', 'ke-thua'],
    options: [
      { label: 'Vì Python không biết lớp con muốn gọi bản của cha ở bước nào, với tham số gì', correct: true },
      { label: 'Vì __init__ của lớp cha đã bị xóa bỏ' },
      { label: 'Vì Python đã tự động gọi __init__ của lớp cha rồi' },
      { label: 'Vì __init__ chỉ dành cho lớp không có lớp con' },
    ],
  },
  {
    key: 'inh-q10',
    type: 'single',
    prompt: 'Dòng đầu tiên gần như luôn có trong __init__ của lớp con là:',
    explanation:
      'Slide 15 chốt: lớp con cần __init__ riêng thì câu đầu tiên gần như luôn là super().__init__(...) — phần của cha để cha làm, phần riêng để con gán.',
    difficulty: 'easy',
    tags: ['super', 'init', 'dau-dau'],
    options: [
      { label: 'self.__init__()' },
      { label: 'super().__init__(...) với đúng các tham số phần chung', correct: true },
      { label: 'TenLopCha.__init__()' },
      { label: 'return super()' },
    ],
  },
  {
    key: 'inh-q11',
    type: 'single',
    prompt: 'Nếu __init__ của lớp con quên gọi super().__init__(), hậu quả đúng nhất là:',
    explanation:
      'Không có lỗi lúc định nghĩa — thuộc tính của cha chỉ là chưa được tạo. Khi mo_ta() tìm self.ten thì lỗi mới nổ ra, ở chỗ rất xa chỗ gõ nhầm. Đây là cám bẫy im lặng số 1.',
    difficulty: 'medium',
    tags: ['super', 'cam-bat-im-lang', 'loi-xa'],
    options: [
      { label: 'Chương trình báo lỗi ngay tại dòng định nghĩa lớp' },
      { label: 'Lớp con mất toàn bộ phương thức kế thừa từ cha' },
      { label: 'Python sẽ tự gọi super().__init__() khi in đối tượng' },
      { label: 'Thuộc tính của cha không bao giờ được tạo; lỗi chỉ lộ ra ở một dòng khác (ví dụ khi gọi mo_ta())', correct: true },
    ],
  },
  {
    key: 'inh-q12',
    type: 'single',
    prompt: 'Khi thực hiện lời gọi x.chao(), Python tìm bản phương thức theo thứ tự nào?',
    explanation:
      'Luật tìm (đã lưu trong __mro__): bắt đầu từ lớp của đối tượng, lần lượt lên các lớp cha theo danh sách MRO, lấy bản đầu tiên tìm thấy và dừng.',
    difficulty: 'easy',
    tags: ['MRO', 'tim-phuong-thuc'],
    options: [
      { label: 'Tìm trong toàn bộ chương trình, chọn bản được định nghĩa cuối cùng' },
      { label: 'Tìm ở lớp của x trước; không thấy mới lên lớp cha, rồi nữa; thấy bản đầu tiên là dừng', correct: true },
      { label: 'Tìm ở lớp cha trước, sau đó mới đến lớp của x' },
      { label: 'Tìm ngẫu nhiên trong các lớp có phương thức cùng tên' },
    ],
  },
  {
    key: 'inh-q13',
    type: 'single',
    prompt:
      'Cho ba lớp A, B(A), C(B) khai báo kế tiếp nhau. Biểu thức [k.__name__ for k in C.__mro__] cho kết quả:',
    explanation:
      '__mro__ liệt kê thứ tự tìm phương thức: từ lớp hiện tại (C), qua lớp cha (B), lớp ông (A), rồi lớp gốc object — đúng thứ tự kế thừa, luôn kết thúc bằng object.',
    difficulty: 'easy',
    tags: ['MRO', '__mro__'],
    options: [
      { label: "['C', 'B', 'A', 'object']", correct: true },
      { label: "['A', 'B', 'C', 'object']" },
      { label: "['C', 'A', 'object']" },
      { label: "['C', 'B']" },
    ],
  },
  {
    key: 'inh-q14',
    type: 'single',
    prompt:
      'Cho class A có chao() trả về "A"; class B(A) không định nghĩa chao; class C(B) định nghĩa chao() trả về "C". Lời gọi print(A().chao(), B().chao(), C().chao()) in ra:',
    explanation:
      'A() dùng bản của A; B() không có chao nên theo MRO lấy bản của A; C() có bản riêng nên lấy bản của C. Thấy bản đầu tiên là dừng — bản của A không được gọi tới ở C. Kết quả: A A C.',
    difficulty: 'medium',
    tags: ['MRO', 'chao', 'ke-thua'],
    options: [
      { label: 'A C C' },
      { label: 'A A A' },
      { label: 'C C C' },
      { label: 'A A C', correct: true },
    ],
  },
  {
    key: 'inh-q15',
    type: 'single',
    prompt:
      'Classmethod tu_dong(cls, ten) viết một lần ở SinhVien với thân hàm return cls(ten, "24TTH"). Khi gọi SinhVienCaoHoc.tu_dong("Binh"), đối tượng trả về thuộc lớp nào?',
    explanation:
      'cls là lớp của người gọi: gọi qua tên lớp nào thì cls là lớp đó, nên trả về đối tượng của lớp con. Đây là cách để "lớp con tạo ra đối tượng lớp con" mà không phải chép lại classmethod.',
    difficulty: 'medium',
    tags: ['classmethod', 'cls', 'lop-con-tao-lop-con'],
    options: [
      { label: 'SinhVien, vì thân hàm được viết ở lớp cha' },
      { label: 'object' },
      { label: 'SinhVienCaoHoc, vì cls là lớp của người gọi', correct: true },
      { label: 'Báo lỗi vì thiếu tham số lop' },
    ],
  },
  {
    key: 'inh-q16',
    type: 'single',
    prompt: 'Nếu trong classmethod viết return SinhVien(...) thay cho return cls(...), hệ quả là:',
    explanation:
      'Viết cứng tên lớp cha khiến lời gọi luôn tạo đối tượng lớp cha bất kể ai gọi. Slide 17 cảnh báo đúng câu này: đó là cách "mất tính chất ấy".',
    difficulty: 'medium',
    tags: ['classmethod', 'cls', 'mat-tinh-chat'],
    options: [
      { label: 'Lớp con gọi phương thức ấy vẫn nhận về đối tượng lớp cha — mất tính chất "lớp con tạo đối tượng lớp con"', correct: true },
      { label: 'Không có gì thay đổi vì SinhVien là lớp cha của mọi lớp gọi' },
      { label: 'Chương trình báo lỗi NameError' },
      { label: 'Python tự thay SinhVien bằng cls' },
    ],
  },
  {
    key: 'inh-q17',
    type: 'single',
    prompt: '"Sinh viên cao học là một sinh viên" — quan hệ nào và viết thế nào?',
    explanation:
      '"Là một" (is-a) -> kế thừa. "Có một" (has-a) mới là quan hệ chứa. Đây là quy tắc đọc thành lời để chọn quan hệ.',
    difficulty: 'easy',
    tags: ['la-mot', 'is-a', 'ke-thua'],
    options: [
      { label: 'Chứa: self._sv = SinhVien(ten, lop)' },
      { label: 'Kế thừa: class SinhVienCaoHoc(SinhVien):', correct: true },
      { label: 'Chuyển tiếp: viết lại từng phương thức' },
      { label: 'Không biểu diễn được trong Python' },
    ],
  },
  {
    key: 'inh-q18',
    type: 'single',
    prompt: '"Lớp học có nhiều sinh viên" — quan hệ nào và viết thế nào?',
    explanation:
      '"Có nhiều" là quan hệ chứa: lớp giữ một danh sách đối tượng. Kế thừa ở phương án A là sai chỗ — lớp học không phải là một sinh viên.',
    difficulty: 'easy',
    tags: ['co-nhieu', 'has-many', 'quan-he-chua'],
    options: [
      { label: 'Kế thừa: class LopHoc(SinhVien):' },
      { label: 'Classmethod của LopHoc' },
      { label: 'Phép isinstance trong thân phương thức' },
      { label: 'Chứa: thuộc tính self._sv = [] là danh sách các SinhVien', correct: true },
    ],
  },
  {
    key: 'inh-q19',
    type: 'single',
    prompt: 'Theo bài học, kế thừa chỉ nên dùng khi CẢ BA điều nào sau cùng đúng?',
    explanation:
      'Slide 22: kế thừa cần cả ba điều sau cùng đúng; thiếu một điều thì không được kế thừa. Còn quan hệ chứa chỉ cần một trong bốn điều (có một / dùng A, chỉ cần vài phương thức, hai trách nhiệm khác nhau, giữ nhiều A).',
    difficulty: 'medium',
    tags: ['dieu-kien-ke-thua', 'ba-dieu-kien'],
    options: [
      { label: 'B nhanh hơn A; B gọn hơn A; B mới hơn A' },
      { label: 'Đọc thành lời "B là một A" xuôi nghĩa; mọi phương thức của A đều có nghĩa với B; B dùng được ở mọi chỗ đang dùng A (kể cả isinstance)', correct: true },
      { label: 'B có nhiều thuộc tính hơn A; B ghi đè được A; B chứa được A' },
      { label: 'A là lớp trừu tượng; A có ít nhất ba phương thức; B định nghĩa lại mọi phương thức của A' },
    ],
  },
  {
    key: 'inh-q20',
    type: 'single',
    prompt: 'Cho class LopHoc(SinhVien) — kế thừa đặt sai chỗ. Điều gì xảy ra?',
    explanation:
      'Kế thừa đặt sai chỗ vẫn chạy: lớp học bỗng có tên, có lớp, có điểm trung bình và không báo lỗi nào. Chỗ hỏng chỉ lộ ra khi thêm sinh viên — quan hệ đúng ở đây là chứa (self._sv = []).',
    difficulty: 'medium',
    tags: ['ke-thua-sai-cho', 'lop-hoc', 'cam-bat'],
    options: [
      { label: 'Python báo lỗi ngay khi định nghĩa lớp' },
      { label: 'Python tự đổi thành quan hệ chứa' },
      { label: 'Lỗi xảy ra ngay khi gọi si_so()' },
      { label: 'Chương trình vẫn chạy; chỗ hỏng chỉ lộ ra khi cần thêm sinh viên vào lớp', correct: true },
    ],
  },
  {
    key: 'inh-q21',
    type: 'single',
    prompt: 'Cài đè (override) được phát biểu đúng là:',
    explanation:
      'Slide 24: cài đè = viết lại trùng tên; từ đó gọi tên ấy trên đối tượng lớp con luôn lấy bản của lớp con. Đặt tên mới thì quy tắc mới không có hiệu lực trong mã lớp cha đã viết.',
    difficulty: 'easy',
    tags: ['cai-de', 'override', 'trung-ten'],
    options: [
      { label: 'Lớp con viết lại một phương thức trùng tên với phương thức của lớp cha; từ đó gọi tên ấy trên đối tượng lớp con luôn lấy bản của lớp con', correct: true },
      { label: 'Lớp con thêm một phương thức với tên hoàn toàn mới' },
      { label: 'Lớp cha viết lại phương thức của lớp con' },
      { label: 'Xóa bỏ phương thức của lớp cha khỏi chương trình' },
    ],
  },
  {
    key: 'inh-q22',
    type: 'single',
    prompt:
      'Trong bản cài đè mo_ta() ở lớp con, muốn lấy lại kết quả của bản lớp cha rồi thêm phần riêng, viết thế nào?',
    explanation:
      'super().mo_ta() tìm tiếp từ lớp đứng sau lớp hiện tại trong MRO, tức bản của lớp cha, rồi bản cài đè cộng thêm phần riêng. Sửa lớp cha là lớp con theo luôn.',
    difficulty: 'easy',
    tags: ['super', 'mo-ta', 'cai-de'],
    options: [
      { label: 'SinhVien.mo_ta()' },
      { label: 'self.super().mo_ta()' },
      { label: 'super().mo_ta()', correct: true },
      { label: 'cha().mo_ta()' },
    ],
  },
  {
    key: 'inh-q23',
    type: 'single',
    prompt:
      'sv là SinhVienCaoHoc; bản mo_ta cài đè ở lớp con gọi super().mo_ta(). Ở bước đó, Python tìm bản của lớp nào?',
    explanation:
      'super() không tìm lại từ đầu danh sách mà tìm tiếp từ lớp đứng sau lớp hiện hành trong MRO, nên lấy được bản của cha mà không gọi vòng chính nó.',
    difficulty: 'medium',
    tags: ['super', 'MRO', 'tim-tiep'],
    options: [
      { label: 'Tìm tiếp từ lớp đứng sau SinhVienCaoHoc trong danh sách MRO — tức bản của SinhVien', correct: true },
      { label: 'Tìm từ đầu danh sách MRO, nên lại lấy bản của SinhVienCaoHoc' },
      { label: 'Tìm ở lớp object' },
      { label: 'Không cần tìm vì super() đã biết trước bản phải gọi' },
    ],
  },
  {
    key: 'inh-q24',
    type: 'single',
    prompt:
      'Trong thân mo_ta() của lớp cha SinhVien có lời gọi self.diem_tb(). Khi sv là SinhVienCaoHoc (không cài đè diem_tb), lần tìm diem_tb bắt đầu từ đâu?',
    explanation:
      'Mọi lời gọi qua dấu chấm (self.diem_tb()) đều đo theo MRO của lớp của đối tượng, từ trái sang phải. Đây là chỗ chốt làm đa hình chạy được ngay cả khi gọi thẳng bản của lớp cha.',
    difficulty: 'medium',
    tags: ['self', 'diem-tb', 'da-hinh', 'MRO-cua-doi-tuong'],
    options: [
      { label: 'Từ lớp SinhVien cố định' },
      { label: 'Từ lớp object' },
      { label: 'Từ module đang chạy' },
      { label: 'Từ đầu danh sách MRO của lớp của đối tượng', correct: true },
    ],
  },
  {
    key: 'inh-q25',
    type: 'single',
    prompt: 'Cài đè một @property ở lớp con khác cài đè phương thức thường ở điểm nào?',
    explanation:
      'Slide 26: cài đè @property y như cài đè phương thức thường (trùng tên, bản lớp con thắng), chỉ khác chỗ gọi — không có cặp ngoặc ở cả lời gọi lẫn super().diem_tb.',
    difficulty: 'medium',
    tags: ['property', 'cai-de-property', 'khong-ngoac'],
    options: [
      { label: 'Không thể cài đè một @property' },
      { label: 'Phải thêm tham số cls vào định nghĩa' },
      { label: 'Khi gọi không có cặp ngoặc; dùng lại bản cha bằng super().diem_tb (cũng không ngoặc)', correct: true },
      { label: 'Phải xóa @property của lớp cha trước' },
    ],
  },
  {
    key: 'inh-q26',
    type: 'single',
    prompt: 'Lớp con định nghĩa mo_tai() (gõ nhầm so với mo_ta() của cha). Python phản ứng thế nào?',
    explanation:
      'Tên gõ nhầm không trùng tên nào của lớp cha nên Python chỉ thêm một phương thức mới hoàn toàn. Cách phát hiện: gọi thử phương thức ấy trên đối tượng của lớp ngay khi viết.',
    difficulty: 'medium',
    tags: ['go-nham-ten', 'cam-bat', 'khong-bao-loi'],
    options: [
      { label: 'Báo lỗi NameError khi định nghĩa lớp' },
      { label: 'Lặng lẽ thêm một phương thức mới; bản "cài đè" không bao giờ được gọi và không có báo cáo lỗi nào', correct: true },
      { label: 'Cảnh báo mỗi lần gọi mo_ta()' },
      { label: 'Tự động đổi tên mo_tai thành mo_ta' },
    ],
  },
  {
    key: 'inh-q27',
    type: 'single',
    prompt: 'Phát biểu đúng về tính đa hình trong bài học:',
    explanation:
      'Phát biểu chuẩn của slide 29. Mã gọi chỉ cần gọi một tên phương thức; lớp của đối tượng quyết định bản cài đặt nào chạy.',
    difficulty: 'easy',
    tags: ['da-hinh', 'lop-cua-doi-tuong-quyet-dinh'],
    options: [
      { label: 'Mã gọi phải hỏi loại từng đối tượng rồi rẽ nhánh bằng isinstance' },
      { label: 'Cùng một lời gọi tên phương thức chạy trên các đối tượng thuộc lớp khác nhau cho ra các bản cài đặt khác nhau — lớp của đối tượng quyết định, không phải mã gọi', correct: true },
      { label: 'Mọi lớp trong một danh sách phải kế thừa trực tiếp từ object' },
      { label: 'Lớp cha quyết định bản phương thức nào được chạy' },
    ],
  },
  {
    key: 'inh-q28',
    type: 'single',
    prompt: 'Thêm một lớp con mới SinhVienDuThin. Hàm in_bang(ds) viết theo kiểu đa hình (chỉ print(sv.mo_ta())) cần làm gì?',
    explanation:
      'Đó là giá trị của đa hình: thêm lớp con không phải sửa mã gọi. Ngược lại, hàm phân loại bằng isinstance vẫn chạy, không báo lỗi nhưng in thiếu phần riêng của lớp mới.',
    difficulty: 'easy',
    tags: ['da-hinh', 'khong-sua-ma', 'them-lop-con'],
    options: [
      { label: 'Thêm một nhánh isinstance cho lớp mới' },
      { label: 'Phải viết lại toàn bộ hàm' },
      { label: 'Không phải sửa một dòng nào — vẫn in đúng', correct: true },
      { label: 'Phải đổi tên hàm thành in_bang_2' },
    ],
  },
  {
    key: 'inh-q29',
    type: 'single',
    prompt:
      'Trong thân phương thức them() của ChamDiem, gọi ChamDiem.hop_le(d) thay vì self.hop_le(d) gây hậu quả gì?',
    explanation:
      'Gọi bằng tên lớp đi thẳng vào bản của lớp đó, bỏ qua MRO của đối tượng. Kết quả: 8.5 bị chối ở cn.hop_le(8.5) nhưng vẫn được chấm qua ở cn.them(8.5) — hai dòng lệch nhau mà không báo lỗi.',
    difficulty: 'medium',
    tags: ['goi-ten-lop', 'mat-da-hinh', 'self-hop-le'],
    options: [
      { label: 'Bản hop_le của lớp con bị bỏ qua — mất đa hình, luật mới của ChamNguyen không có hiệu lực', correct: true },
      { label: 'Chương trình báo lỗi ngay' },
      { label: 'Không khác gì vì hop_le là staticmethod' },
      { label: 'self bị gán lại thành ChamDiem' },
    ],
  },
  {
    key: 'inh-q30',
    type: 'single',
    prompt: 'sv là SinhVienCaoHoc. Phát biểu đúng về type(sv) == SinhVien và isinstance(sv, SinhVien):',
    explanation:
      'type(sv) == SinhVien đòi đúng lớp đó nên loại nhầm mọi lớp con; isinstance hỏi "có phải một loại này không" nên nhận cả lớp con — đúng tinh thần quan hệ "là một". Khi cần hỏi loại thật, dùng isinstance.',
    difficulty: 'easy',
    tags: ['type', 'isinstance', 'la-mot'],
    options: [
      { label: 'Cả hai đều cho True' },
      { label: 'type(sv) == SinhVien cho True; isinstance cho False' },
      { label: 'Cả hai đều cho False' },
      { label: 'type(sv) == SinhVien cho False vì đòi đúng lớp; isinstance cho True vì nhận cả lớp con', correct: true },
    ],
  },

  // ===========================================================================
  // PHẦN B: 20 CÂU TRẢ LỜI NGẮN (Câu 31–50)
  // ===========================================================================

  {
    key: 'inh-q31',
    type: 'short',
    prompt:
      'Hoàn thành __init__ của lớp con để phần chung được lớp cha lo, phần riêng do lớp con gán:\nclass SinhVienCaoHoc(SinhVien):\n    def __init__(self, ten, lop, nguoi_hd):\n        __________\n        self.nguoi_hd = nguoi_hd',
    explanation:
      'Dòng đầu của __init__ lớp con gần như luôn là super().__init__(...) với đúng các tham số phần chung. Không gọi dòng này thì ten, lop, diem không bao giờ được tạo và lỗi nổ khi gọi mo_ta().',
    difficulty: 'easy',
    tags: ['super', 'init', 'dien-code'],
    accepted: ['super().__init__(ten, lop)'],
  },
  {
    key: 'inh-q32',
    type: 'short',
    prompt:
      'Trong bản cài đè mo_ta() dưới đây, điền lời gọi để dùng lại phần mô tả của lớp cha rồi mới thêm phần riêng:\ndef mo_ta(self):  # cài đè bản của cha\n    return __________ + f" - HD: {self.nguoi_hd}"',
    explanation:
      'super().mo_ta() tìm tiếp từ lớp đứng sau SinhVienCaoHoc trong MRO (tức bản của SinhVien) — sửa lớp cha là lớp con theo luôn phần mô tả chung.',
    difficulty: 'easy',
    tags: ['super', 'mo-ta', 'dien-code'],
    accepted: ['super().mo_ta()'],
  },
  {
    key: 'inh-q33',
    type: 'short',
    prompt:
      'Điền một từ để classmethod giữ đúng tính chất: lớp nào gọi thì tạo ra đối tượng của lớp đó:\nclass SinhVien:\n    @classmethod\ndef tu_dong(cls, ten):\n        return _____(ten, "24TTH")\n\nclass SinhVienCaoHoc(SinhVien):\n    pass',
    explanation:
      'cls là lớp của người gọi: SinhVien.tu_dong("An") cho đối tượng SinhVien, SinhVienCaoHoc.tu_dong("Binh") cho đối tượng SinhVienCaoHoc. Viết return SinhVien(...) thay cho cls(...) là mất tính chất ấy.',
    difficulty: 'medium',
    tags: ['classmethod', 'cls', 'lop-con-tao-lop-con'],
    accepted: ['cls'],
  },
  {
    key: 'inh-q34',
    type: 'short',
    prompt:
      'Lớp SinhVienTaiNang tính điểm trung bình theo quy tắc riêng: bỏ điểm thấp nhất rồi mới lấy trung bình. Điền biểu thức còn thiếu (bỏ phần tử đầu của danh sách đã sắp):\nclass SinhVienTaiNang(SinhVien):\n    def diem_tb(self):  # cài đè: bỏ điểm thấp nhất\n        if len(self.diem) < 2:\n            return super().diem_tb()\n        con_lai = __________\n        return sum(con_lai) / len(con_lai)',
    explanation:
      'sorted(self.diem)[1:] bỏ điểm thấp nhất ở vị trí 0. Với [4.0, 9.0, 8.0] còn [8.0, 9.0] nên trung bình 8.5. Nếu ít hơn hai điểm thì nhờ lại super().diem_tb() tránh chia cho 0.',
    difficulty: 'medium',
    tags: ['sorted', 'bo-diem-thap-nhat', 'cai-de-diem-tb'],
    accepted: ['sorted(self.diem)[1:]'],
  },
  {
    key: 'inh-q35',
    type: 'short',
    prompt:
      'ChamNguyen đã cài đè hop_le (chỉ chấp nhận điểm nguyên) nhưng them() của ChamDiem đang gọi bằng tên lớp nên mất đa hình. Điền một từ để sửa:\nclass ChamDiem:\n    @staticmethod\ndef hop_le(d):\n        return 0.0 <= d <= 10.0\n\n    def them(self, d):\n        return ______.hop_le(d)  # gọi sao cho lớp con còn hiệu lực',
    explanation:
      'Gọi self.hop_le(d) thì lời gọi đi theo MRO của đối tượng và bản cài đè của lớp con có hiệu lực. Gọi ChamDiem.hop_le(d) là bỏ qua lớp con — 8.5 bị chối ở dòng trên mà vẫn được chấm ở dòng dưới.',
    difficulty: 'medium',
    tags: ['self', 'hop-le', 'da-hinh', 'dien-mot-tu'],
    accepted: ['self'],
  },
  {
    key: 'inh-q36',
    type: 'short',
    prompt:
      '"Lớp học có nhiều sinh viên" là quan hệ chứa. Điền dòng còn thiếu trong phương thức thêm sinh viên của LopHoc:\nclass LopHoc:\n    def __init__(self, ma):\n        self.ma = ma\n        self._sv = []  # một lớp học CÓ NHIỀU sinh viên\n\n    def them(self, sv):\n        __________',
    explanation:
      'Quan hệ "có nhiều" viết bằng thuộc tính là list: self._sv = [] và thêm phần tử bằng append. Kế thừa LopHoc(SinhVien) ở đây là sai chỗ — lớp học không phải là một sinh viên.',
    difficulty: 'easy',
    tags: ['co-nhieu', 'append', 'quan-he-chua'],
    accepted: ['self._sv.append(sv)'],
  },
  {
    key: 'inh-q37',
    type: 'short',
    prompt:
      'Lớp SinhVienCaoHoc CHỨA một SinhVien (chưa kế thừa). Điền dòng chuyển tiếp cho phương thức diem_tb() để hàm trả về điểm trung bình của đối tượng bên trong:\nclass SinhVienCaoHoc:  # CHỨA một SinhVien\n    def __init__(self, ten, lop, nguoi_hd):\n        self._sv = SinhVien(ten, lop)\n        self.nguoi_hd = nguoi_hd\n\n    def diem_tb(self):  # chuyển tiếp\n        return __________',
    explanation:
      'Chuyển tiếp (delegation): phương thức của lớp chứa chỉ làm mỗi việc chuyển lời gọi xuống đối tượng bên trong. Phải viết bằng tay cho từng phương thức — và isinstance vẫn cho False.',
    difficulty: 'medium',
    tags: ['chuyen-tiep', 'delegation', 'self-sv'],
    accepted: ['self._sv.diem_tb()'],
  },
  {
    key: 'inh-q38',
    type: 'short',
    prompt:
      'Lớp cha BoDoc cho khung chung: tom_tat() đã viết sẵn và chỉ gọi self.doc(). Điền một dòng vào thân doc() để nói rõ "lớp con cần phải cài đặt phương thức này":\nclass BoDoc:\n    def doc(self, chuoi):\n        __________\n\n    def tom_tat(self, chuoi):\n        ds = self.doc(chuoi)\n        return len(ds), ds[0]',
    explanation:
      'raise NotImplementedError là cách lớp cha đánh dấu chỗ trống bắt lớp con điền. Lớp con nào quên cài đè doc() thì tom_tat() sẽ nổ lỗi rõ ràng ngay khi chạy.',
    difficulty: 'easy',
    tags: ['template-method', 'NotImplementedError', 'khung'],
    accepted: ['raise NotImplementedError'],
  },
  {
    key: 'inh-q39',
    type: 'short',
    prompt:
      'Lớp TaiNangP muốn cài đè thuộc tính tính toán diem_tb của lớp cha SinhVienP. Điền bộ trang trí (decorator) còn thiếu:\nclass TaiNangP(SinhVienP):\n    __________\ndef diem_tb(self):  # cài đè: bỏ điểm thấp nhất\n        con = sorted(self._ds)[1:]\n        return sum(con) / len(con)',
    explanation:
      'Cài đè một @property làm y như cài đè phương thức thường: giữ nguyên @property, trùng tên, bản lớp con thắng. Khi gọi không có cặp ngoặc; dùng lại bản cha bằng super().diem_tb (cũng không ngoặc).',
    difficulty: 'medium',
    tags: ['property', 'decorator', 'cai-de-property'],
    accepted: ['@property'],
  },
  {
    key: 'inh-q40',
    type: 'short',
    prompt:
      'Trong hàm in bảng viết theo kiểu phân loại, điền tên hàm chuẩn để hỏi "sv là một SinhVien không?" — hỏi sao cho nhận cả lớp con (đừng dùng type(sv) ==):\ndef in_bang_phan_loai(ds):\n    for sv in ds:\n        dong = f"{sv.ten} ({sv.lop}): {sv.diem_tb():.2f}"\n        if __________(sv, SinhVienCaoHoc):  # "sv là một SinhVienCaoHoc"?\n            dong += " (cao học)"\n        print(dong)',
    explanation:
      'isinstance(sv, SinhVien) hỏi "có phải một loại này không" nên nhận cả lớp con — đúng tinh thần quan hệ "là một". type(sv) == SinhVien đòi đúng lớp và loại nhầm mọi lớp con.',
    difficulty: 'easy',
    tags: ['isinstance', 'phan-loai', 'la-mot'],
    accepted: ['isinstance'],
  },
  {
    key: 'inh-q41',
    type: 'short',
    prompt:
      'Lớp con chưa thêm gì riêng nhưng vẫn chạy được mọi thứ của cha. Đoán chính xác hai dòng in ra:\nclass SinhVienCaoHoc(SinhVien):\n    pass\n\nsv = SinhVienCaoHoc("An", "24TTH")\nsv.them_diem(8.5)\nprint(sv.mo_ta())\nprint(isinstance(sv, SinhVien))',
    explanation:
      'pass nghĩa là chưa thêm gì riêng: lớp con nhận ngay __init__, them_diem, mo_ta của cha. isinstance(sv, SinhVien) cho True — điều mà quan hệ chứa không bao giờ làm được (chứa cho False).',
    difficulty: 'easy',
    tags: ['dien-inket-qua', 'pass', 'isinstance'],
    accepted: ['An (24TTH): 8.50', 'True'],
  },
  {
    key: 'inh-q42',
    type: 'short',
    prompt:
      'Điền chính xác danh sách thứ tự tìm phương thức của lớp C:\nclass A:\n    def chao(self):\n        return "A"\n\nclass B(A):\n    pass\n\nclass C(B):\n    def chao(self):\n        return "C"\n\nprint([k.__name__ for k in C.__mro__])',
    explanation:
      'MRO đi từ lớp hiện tại xuống chuỗi cha theo đúng thứ tự khai báo và luôn kết thúc bằng object: C -> B -> A -> object.',
    difficulty: 'easy',
    tags: ['dien-inket-qua', 'MRO', '__mro__'],
    accepted: ["['C', 'B', 'A', 'object']"],
  },
  {
    key: 'inh-q43',
    type: 'short',
    prompt:
      'Vẫn ba lớp A, B(A), C(B) như câu 42 (A có chao trả "A", C có chao trả "C", B không định nghĩa gì). Điền kết quả in ra:\nprint(B().chao(), C().chao())',
    explanation:
      'B không tự viết chao nên theo MRO lấy bản của A; C có bản riêng nên lấy bản của C. Thấy bản đầu tiên là dừng — bản của A không được gọi tới ở C.',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'MRO', 'chao'],
    accepted: ['A C'],
  },
  {
    key: 'inh-q44',
    type: 'short',
    prompt:
      'Điền chính xác dòng in ra:\nclass SinhVienCaoHoc(SinhVien):\n    def __init__(self, ten, lop, nguoi_hd):\n        super().__init__(ten, lop)\n        self.nguoi_hd = nguoi_hd\n\n    def mo_ta(self):  # cài đè bản của cha\n        return super().mo_ta() + f" - HD: {self.nguoi_hd}"\n\nsv = SinhVienCaoHoc("An", "24TTH", "TS. Binh")\nsv.them_diem(8.5)\nprint(sv.mo_ta())',
    explanation:
      'super().mo_ta() cho "An (24TTH): 8.50" rồi bản cài đè nối thêm " - HD: TS. Binh". Lưu ý diem_tb được tìm từ đầu MRO nên lấy bản của SinhVien (lớp con không cài đè).',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'super', 'cai-de', 'mo-ta'],
    accepted: ['An (24TTH): 8.50 - HD: TS. Binh'],
  },
  {
    key: 'inh-q45',
    type: 'short',
    prompt:
      'Danh sách trộn hai loại sinh viên, cùng nạp điểm [4.0, 9.0, 8.0]. Điền chính xác hai dòng in ra:\nclass SinhVienTaiNang(SinhVien):\n    def diem_tb(self):  # bỏ điểm thấp nhất\n        if len(self.diem) < 2:\n            return super().diem_tb()\n        con_lai = sorted(self.diem)[1:]\n        return sum(con_lai) / len(con_lai)\n\nds = [SinhVien("An", "24TTH"), SinhVienTaiNang("Binh", "24TTH")]\nfor sv in ds:\n    for d in [4.0, 9.0, 8.0]:\n        sv.them_diem(d)\n\nfor sv in ds:\n    print(sv.mo_ta())',
    explanation:
      'Cùng một lời gọi sv.mo_ta() nhưng lớp của đối tượng quyết định bản chạy: An dùng diem_tb của SinhVien ((4+9+8)/3 = 7.0), Binh dùng bản cài đè bỏ điểm thấp nhất ((8+9)/2 = 8.5). Đó là đa hình.',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'da-hinh', 'sinh-vien-tai-nang'],
    accepted: ['An (24TTH): 7.00', 'Binh (24TTH): 8.50'],
  },
  {
    key: 'inh-q46',
    type: 'short',
    prompt:
      'Gọi THẲNG bản của lớp cha nhưng kết quả vẫn của lớp con. Điền dòng in ra (vẫn hai lớp như câu 45, cùng nạp [4.0, 9.0, 8.0], với b là SinhVienTaiNang("Binh", "24TTH")):\nprint(SinhVien.mo_ta(b))  # b là SinhVienTaiNang',
    explanation:
      'Bản mo_ta đang chạy là bản của SinhVien, nhưng bên trong nó self.diem_tb() vẫn đo lại từ lớp của đối tượng nên bản của SinhVienTaiNang được gọi. Đây là chỗ chốt làm đa hình chạy được.',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'goi-thang-ban-cha', 'da-hinh'],
    accepted: ['Binh (24TTH): 8.50'],
  },
  {
    key: 'inh-q47',
    type: 'short',
    prompt:
      'sv là SinhVienCaoHoc (kế thừa SinhVien, có __init__ gọi super đúng cách). Điền chính xác ba dòng in ra:\nprint(type(sv) == SinhVien)\nprint(isinstance(sv, SinhVien))\nprint(isinstance(sv, SinhVienCaoHoc))',
    explanation:
      'type(sv) == SinhVien đòi đúng lớp nên loại nhầm mọi lớp con (False). isinstance hỏi "có phải một loại này không" nên nhận cả lớp con (True) — đúng tinh thần quan hệ "là một".',
    difficulty: 'easy',
    tags: ['dien-inket-qua', 'type', 'isinstance'],
    accepted: ['False', 'True', 'True'],
  },
  {
    key: 'inh-q48',
    type: 'short',
    prompt:
      'Với bộ lớp BoDoc / DocChamPhay ở mục 5.6 (DocChamPhay tách chuỗi theo dấu chấm phẩy), điền kết quả in ra:\nprint(DocChamPhay().tom_tat("An; Binh; Chi"))',
    explanation:
      'tom_tat viết một lần ở lớp cha, chỉ gọi self.doc() nên bản của lớp con được dùng: tách "An; Binh; Chi" thành 3 phần, in tuple (số phần tử, phần tử đầu tiên).',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'template-method', 'tom-tat', 'DocChamPhay'],
    accepted: ["(3, 'An')"],
  },
  {
    key: 'inh-q49',
    type: 'short',
    prompt:
      'SinhVienP có @property diem_tb (trung bình toàn bộ); TaiNangP cài đè @property đó (bỏ điểm thấp nhất). Điền chính xác hai dòng in ra:\nds = [4.0, 9.0, 8.0]\nprint(SinhVienP(ds).diem_tb)\nprint(TaiNangP(ds).diem_tb)',
    explanation:
      '(4+9+8)/3 = 7.0; bỏ điểm thấp nhất còn (9+8)/2 = 8.5. Cài đè @property khác phương thức thường chỉ ở chỗ gọi không có cặp ngoặc.',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'property', 'diem-tb'],
    accepted: ['7.0', '8.5'],
  },
  {
    key: 'inh-q50',
    type: 'short',
    prompt:
      'Kế thừa đặt sai chỗ vẫn chạy và in ra kết quả rất lạ. Điền chính xác hai dòng in ra:\nclass LopHoc(SinhVien):\n    def si_so(self):\n        return len(self.diem)\n\nlh = LopHoc("24TTH", "24TTH")\nlh.them_diem(8.5)\nprint(lh.si_so())\nprint(lh.mo_ta())',
    explanation:
      'Lớp học thừa hưởng nguyên bộ của SinhVien nên "sĩ số" là số điểm của chính nó (1) và mo_ta in "24TTH (24TTH): 8.50" — lớp học bỗng có tên, có lớp, có điểm trung bình. Quan hệ đúng ở đây là chứa: self._sv = [].',
    difficulty: 'medium',
    tags: ['dien-inket-qua', 'ke-thua-sai-cho', 'lop-hoc'],
    accepted: ['1', '24TTH (24TTH): 8.50'],
  },
];