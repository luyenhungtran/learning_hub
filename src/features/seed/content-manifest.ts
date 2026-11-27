/**
 * Content fingerprints used by the safe seed-content sync.
 *
 * The workspace stores lesson markdown in the database, so editing the seed
 * files alone does not update an existing installation. `syncSeedContent()`
 * therefore only rewrites a lesson when its current markdown still matches one
 * of the hashes below — i.e. the learner has not edited that lesson. Any
 * learner modification makes the hash differ and the lesson is left untouched.
 *
 * Hashes are SHA-256 of the exact markdown shipped before the standalone
 * textbook revision. Add a new entry whenever a future revision must also be
 * able to upgrade installations seeded from this revision.
 */
export const LEGACY_CONTENT_HASHES: Record<string, string[]> = {
  'Vectorization': ['e4e9237db791014504f3a2fcfb82a0b6f30953b70c555d4f74d5e9a474db1a49'],
  'Probability foundations': ['bb82a5da86d9dfdb2b51c046690a3c31ed6f07f41f5df0b6798f1cefc38be8be'],
  'Bài 6 — Data Structures: Tuple, Set & Dictionary': [
    '8cee194598dff9715c6db8f6d05c8faa64c51e046a779885271fb5716819942e',
  ],
};

/**
 * Old descriptions that contained source-dependent wording. They are only
 * replaced together with a successful content upgrade, never on their own.
 */
export const LEGACY_DESCRIPTIONS: Record<string, string[]> = {
  'Bài 6 — Data Structures: Tuple, Set & Dictionary': [
    'Toàn bộ nội dung của tài liệu gốc Bài 5: tuple, set, dictionary, stack/queue, lambda, sắp xếp và ứng dụng IoU/NMS — kèm quiz và bài tập lập trình trong cùng một bài học.',
  ],
};

/**
 * Source-dependent question prose that may still exist in an already-seeded
 * workspace. Keys are exact legacy strings; values are the standalone wording.
 * Only prompt_markdown / explanation_markdown fields matching a key verbatim
 * are updated — ids, options, answer keys and attempt history are untouched.
 */
export const LEGACY_QUESTION_PROSE: Record<string, string> = {
  "Theo slide tr.5, kiểu nào sau đây thuộc nhóm IMMUTABLE?": "Kiểu nào sau đây thuộc nhóm IMMUTABLE?",
  "Slide ghi rõ nhóm immutable gồm: Numbers, String, Tuple và các kiểu immutable do người dùng định nghĩa.": "Nhóm immutable gồm: Numbers, String, Tuple và các kiểu immutable do người dùng định nghĩa.",
  "Slide 'Solve by Tuples' — tuple bảo vệ dữ liệu khỏi bị sửa in-place.": "Tuple bảo vệ dữ liệu khỏi bị sửa in-place.",
  "Đúng theo slide tr.5.": "Đúng. Numbers, String và Tuple đều thuộc nhóm immutable.",
  "Đúng — slide ghi rõ 'the iterators are also iterables which act as their own iterators'.": "Đúng — iterators cũng là iterables: 'the iterators are also iterables which act as their own iterators'.",
  "Trong notebook, sys.getsizeof của [3,4,5,6,7] và (3,4,5,6,7) lần lượt là 120 và 80. Điều đó minh họa điều gì?": "sys.getsizeof của [3,4,5,6,7] và (3,4,5,6,7) lần lượt là 120 và 80. Điều đó minh họa điều gì?",
  "Tuple được cấp phát cố định nên nhỏ hơn — một trong các lý do 'nhanh hơn list' trong notebook.": "Tuple được cấp phát cố định nên nhỏ hơn — một trong các lý do 'nhanh hơn list'.",
  "Sai — notebook demo lỗi AttributeError: 'tuple' object has no attribute 'copy'.": "Sai — tuple không có phương thức copy(): AttributeError: 'tuple' object has no attribute 'copy'.",
  "discard 'Remove an item from the set if it is present' — ghi chú trong slide.": "discard: 'Remove an item from the set if it is present' — không báo lỗi nếu phần tử không tồn tại.",
  "Set cho phép khác kiểu miễn là hashable — slide 'Items with different data types'.": "Set cho phép các phần tử thuộc kiểu khác nhau miễn là chúng hashable — 'Items with different data types'.",
  "Notebook chứng minh bằng id() trước/sau không đổi.": "id() trước và sau không đổi, chứng minh đối tượng được giữ nguyên.",
  "Sau pipeline chuẩn hóa của notebook, data.txt cho ra bao nhiêu từ và bao nhiêu từ duy nhất?": "Sau pipeline chuẩn hóa của ví dụ, data.txt cho ra bao nhiêu từ và bao nhiêu từ duy nhất?",
  "Đúng — cell cuối notebook 1.2 dùng enumerate để đánh số khi duyệt set.": "Đúng — có thể dùng enumerate để đánh số khi duyệt set.",
  "Sai — list là unhashable, set không chứa được (TypeError trong notebook).": "Sai — list là unhashable, set không chứa được phần tử list (TypeError).",
  "'Sự khác biệt giữa get và pop là pop cũng loại bỏ mục tương ứng' — notebook 2.1.": "'Sự khác biệt giữa get và pop là pop cũng loại bỏ mục tương ứng'.",
  "Shallow copy chỉ nhân bản 'lớp vỏ' — value là tham chiếu chung. Notebook chứng minh d1 thành {'a': [3, 4], 'b': 5}.": "Shallow copy chỉ nhân bản 'lớp vỏ' — value là tham chiếu chung. d1 vì thế trở thành {'a': [3, 4], 'b': 5}.",
  "setdefault tạo 'apple'=0, sau đó +=10 → 10. Chính là demo cuối notebook.": "setdefault tạo 'apple'=0, sau đó +=10 → 10.",
  "Ảnh binary_cat.png có bao nhiêu pixel trắng (255) theo notebook?": "Ảnh binary_cat.png có bao nhiêu pixel trắng (255)?",
  "'popitem loại bỏ và trả về một cặp (key, value); bạn không chọn cái nào' — notebook 2.1 (Python 3.7+ là mục cuối).": "'popitem loại bỏ và trả về một cặp (key, value); bạn không chọn cái nào' (Python 3.7+ là mục cuối).",
  "Đây chính là cell 'remove empty items' của notebook — lọc bỏ value None.": "Đây chính là bước 'remove empty items' — lọc bỏ value None.",
  "{**d1, **d2}: key trùng thì dict ĐẶT SAU thắng — result['rice'] = 7 (pattern merge của notebook).": "{**d1, **d2}: key trùng thì dict ĐẶT SAU thắng — result['rice'] = 7 (pattern merge).",
  "Đúng — sorted(dict) mặc định sort keys: [1, 3, 5] (notebook 'Iterables and Sorting').": "Đúng — sorted(dict) mặc định sort keys: [1, 3, 5].",
  "Vì sao class Stack trong notebook dùng dummy head node?": "Vì sao class Stack dùng dummy head node?",
  "Comment trong notebook: 'Use a dummy node, which is easier for handling edge cases'.": "'Use a dummy node, which is easier for handling edge cases' — dummy node giúp xử lý các trường hợp biên.",
  "Đúng — thiết kế chủ đích của notebook.": "Đúng — đây là thiết kế có chủ đích.",
  "Sai — notebook in 'Full' và return, không raise. Khác với Stack notebook (dùng raise Exception).": "Sai — ví dụ in 'Full' rồi return, không raise. Khác với Stack (dùng raise Exception).",
  "Slide: 'Can only have one expression'.": "Lambda: 'Can only have one expression'.",
  "Sai — notebook demo say_hi(123) vẫn chạy; hints chỉ là chú thích tĩnh.": "Sai — say_hi(123) vẫn chạy; hints chỉ là chú thích tĩnh.",
  "List các key đã sắp xếp — notebook 'Iterables and Sorting'.": "List các key đã sắp xếp — 'Iterables and Sorting'.",
  "computeIoU((0,0,5,5), (2.5,2.5,7.5,7.5)) theo notebook bằng (viết 4 chữ số thập phân đầu):": "computeIoU((0,0,5,5), (2.5,2.5,7.5,7.5)) bằng (viết 4 chữ số thập phân đầu):",
  "np.argsort(c) trong notebook; mỗi vòng lấy last = confidence cao nhất còn lại.": "np.argsort(c) sắp xếp theo confidence; mỗi vòng lấy last = confidence cao nhất còn lại.",
  "Với overlapThresh = 0.3 và 6 box của notebook, NMS giữ lại mấy box?": "Với overlapThresh = 0.3 và 6 box của ví dụ, NMS giữ lại mấy box?",
  "Đúng — 'delete all indexes from the index list that have overlap &gt; overlapThresh' (comment notebook).": "Đúng — 'delete all indexes from the index list that have overlap &gt; overlapThresh'.",
  "Chính là tiêu chí suppress của notebook.": "Chính là tiêu chí suppress của thuật toán NMS.",
  "Bảng tổng kết slide tr.85: cấu trúc nào vừa Ordered vừa Mutable?": "Trong bảng tổng kết các cấu trúc dữ liệu, cấu trúc nào vừa Ordered vừa Mutable?",
  "Slide tr.84 'Usability': tuple hashable — được; list unhashable — không.": "'Usability': tuple hashable — được; list unhashable — không.",
  "Đúng — notebook 1.2 + slide case study.": "Đúng — đây là kết quả của pipeline chuẩn hóa trong case study.",
};
