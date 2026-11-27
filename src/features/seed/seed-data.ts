import type { Difficulty, QuestionDifficulty, QuestionType } from '@/types/database';
import probabilityFoundations from './content/probability-foundations.md?raw';
import artifSelfLesson6Content from './content/artif-self-lesson6.md?raw';
import inheritancePolymorphismContent from './content/inheritance-polymorphism.md?raw';
import inheritancePolymorphismQuizContent from './content/inheritance-polymorphism-quiz.md?raw';
import { INHERITANCE_POLYMORPHISM_QUESTIONS } from './content/inheritance-polymorphism-questions';
import { ARTIF_SELF_LESSON6_QUESTIONS } from './artif-self-questions';

/**
 * Initial workspace content. This is SEED DATA, not application content: it is
 * inserted into PostgreSQL on first run and is fully editable afterwards.
 * Nothing here is referenced by any React component.
 */

export interface SeedOption {
  label: string;
  correct?: boolean;
}

export interface SeedQuestion {
  key?: string;
  type: QuestionType;
  prompt: string;
  explanation: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  options?: SeedOption[];
  accepted?: string[];
}

export interface SeedLesson {
  title: string;
  description: string;
  status?: 'draft' | 'published';
  content?: string;
  objectives?: string[];
  keyConcepts?: string[];
  summary?: string;
  minutes?: number;
  questions?: SeedQuestion[];
}

export interface SeedChapter {
  title: string;
  description: string;
  lessons: SeedLesson[];
}

export interface SeedQuiz {
  title: string;
  description: string;
  chapterTitle?: string;
  questions: SeedQuestion[];
}

export interface SeedSubject {
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  color: string;
  icon: string;
  chapters: SeedChapter[];
  quizzes: SeedQuiz[];
}

const draft = (title: string, description: string): SeedLesson => ({
  title,
  description,
  status: 'draft',
});

// ===========================================================================
// COURSE 1 — Python for Data Science
// ===========================================================================
const pythonCourse: SeedSubject = {
  title: 'Python for Data Science',
  description:
    'Khoá học có cấu trúc bao phủ lập trình Python và hệ sinh thái của nó cho phân tích dữ liệu và khoa học dữ liệu.',
  category: 'Data Science',
  difficulty: 'beginner',
  color: 'emerald',
  icon: 'terminal',
  chapters: [
    {
      title: 'Tuần 1',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 2',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 3',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 4',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 5',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 6',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 7',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 8',
      description: 'Nội dung đang được cập nhật.',
      lessons: [],
    },
    {
      title: 'Tuần 9: Kế thừa và đa hình',
      description:
        'Tái sử dụng mã qua quan hệ kế thừa, chọn ranh giới giữa kế thừa và quan hệ chứa, cài đè phương thức và tính đa hình.',
      lessons: [
        {
          title: 'Bài 9.1 — Lý thuyết: Kế thừa và đa hình',
          description:
            'Toàn bộ kiến thức lý thuyết: tóm tắt, ví dụ code minh họa, bảng cú pháp, 5 cám bẫy im lặng và phần tóm tắt bài học. Không có câu hỏi trắc nghiệm.',
          status: 'published',
          minutes: 30,
          content: inheritancePolymorphismContent,
          objectives: [
            'Phân biệt được ba cách làm thô khi mở rộng lớp và hiểu tại sao kế thừa là lời giải chính thức.',
            'Viết đúng `super().__init__(...)` làm dòng đầu của `__init__` lớp con.',
            'Dùng `super().mo_ta()` để tái thêm phần của lớp cha bên trong bản cài đè.',
            'Phân biệt rõ khi nào dùng kế thừa ("là một") so với quan hệ chứa ("có một / có nhiều").',
            'Áp dụng tính đa hình: gọi `x.mo_ta()` thay vì phân loại bằng `isinstance`.',
            'Tránh năm cám bẫy im lặng: quên `super().__init__()`, gõ nhầm tên, kế thừa sai chỗ, gọi `TenLop.f()` thay vì `self.f()`.',
          ],
          keyConcepts: [
            'Kế thừa (is-a)',
            'Quan hệ chứa (has-a / has-many)',
            'super().__init__()',
            'MRO — Method Resolution Order',
            'Cài đè (override)',
            'Đa hình (polymorphism) & Duck Typing',
            'isinstance vs type(sv) ==',
            '@classmethod và cls',
            'Template Method Pattern',
            '5 cám bẫy im lặng',
          ],
          summary:
            'Kế thừa cho phép lớp con nhận toàn bộ của lớp cha, thêm phần riêng và được coi là thuộc loại lớp cha. Dòng đầu `__init__` của lớp con gần như luôn là `super().__init__(...)`. Cùng một lời gọi tên phương thức chạy khác nhau tùy lớp của đối tượng — đó là đa hình. Luôn gọi `self.f()` thay vì `TenLop.f()` để giữ đa hình, và dùng `isinstance` khi cần hỏi loại thật.',
        },
        {
          title: 'Bài 9.2 — Luyện tập & Kiểm tra (50 câu hỏi)',
          description:
            'Ngân hàng 50 câu hỏi tự luyện: 30 câu trắc nghiệm + 20 câu trả lời ngắn, kèm đáp án và giải thích chi tiết.',
          status: 'published',
          minutes: 45,
          content: inheritancePolymorphismQuizContent,
          objectives: [
            'Làm bài đủ 30 câu trắc nghiệm và kiểm tra đáp án ngay tại chỗ.',
            'Hoàn thành 20 câu trả lời ngắn (điền code, điền kết quả in ra).',
            'Đọc giải thích chi tiết để khắc phục các lỗi thường gặp.',
          ],
          keyConcepts: [
            'Trắc nghiệm: kế thừa, MRO, super, đa hình',
            'Điền code: super().__init__(), cls, sorted()[1:]',
            'Điền kết quả in ra',
            'Đánh dấu hoàn thành bài học riêng',
          ],
          summary:
            '50 câu hỏi bao quát toàn bộ bài 9: kế thừa, quan hệ chứa, super(), MRO, classmethod, cài đè @property, đa hình và các cám bẫy im lặng. Làm bài và đọc giải thích để củng cố kiến thức.',
          questions: INHERITANCE_POLYMORPHISM_QUESTIONS,
        },
      ],
    },
  ],
  quizzes: [
    {
      title: 'Kiểm tra nền tảng Python & NumPy',
      description: 'Ôn tập cú pháp Python cốt lõi và tư duy vectorized của NumPy.',
      questions: [
        {
          type: 'single',
          prompt: 'Hàm NumPy nào tính **trung bình** của một mảng?',
          explanation: '`np.mean()` trả về trung bình cộng. `np.median()` là trung vị, `np.sum()` là tổng, còn `np.average_sum()` không tồn tại.',
          difficulty: 'easy',
          tags: ['numpy', 'basics'],
          options: [
            { label: '`np.sum()`' },
            { label: '`np.mean()`', correct: true },
            { label: '`np.average_sum()`' },
            { label: '`np.median()`' },
          ],
        },
        {
          type: 'single',
          prompt: 'Kết quả của `len({"a": 1, "b": 2, "a": 3})` là bao nhiêu?',
          explanation: 'Khoá trong dict là duy nhất. Giá trị `"a"` bị ghi đè thành 3, nên dict chỉ còn 2 khoá: `{"a": 3, "b": 2}`.',
          difficulty: 'easy',
          tags: ['python', 'dict'],
          options: [{ label: '1' }, { label: '2', correct: true }, { label: '3' }, { label: 'Báo lỗi trùng khoá' }],
        },
        {
          type: 'boolean',
          prompt: 'Tuple trong Python là bất biến (immutable), nên không thể gán lại phần tử của nó.',
          explanation: 'Đúng: `t[0] = 5` sẽ raise `TypeError`. Lưu ý nếu tuple chứa một list thì bản thân list đó vẫn thay đổi được — tính bất biến chỉ áp dụng cho các tham chiếu mà tuple giữ.',
          difficulty: 'easy',
          tags: ['python', 'tuple'],
          options: [{ label: 'Đúng', correct: true }, { label: 'Sai' }],
        },
        {
          type: 'multiple',
          prompt: 'Những cách nào tạo ra một `ndarray` hợp lệ? (chọn nhiều)',
          explanation: '`np.array([1,2,3])`, `np.zeros((2,3))` và `np.arange(5)` đều tạo ndarray. `np.list(5)` không phải là hàm của NumPy.',
          difficulty: 'medium',
          tags: ['numpy', 'array-creation'],
          options: [
            { label: '`np.array([1, 2, 3])`', correct: true },
            { label: '`np.zeros((2, 3))`', correct: true },
            { label: '`np.arange(5)`', correct: true },
            { label: '`np.list(5)`' },
          ],
        },
        {
          type: 'short',
          prompt: 'Tham số nào của `np.std` quyết định dùng độ lệch chuẩn mẫu ($n-1$) thay vì tổng thể ($n$)?',
          explanation: 'Đó là `ddof` (delta degrees of freedom). `np.std(x, ddof=1)` chia cho $n-1$; mặc định `ddof=0` chia cho $n$.',
          difficulty: 'medium',
          tags: ['numpy', 'statistics'],
          accepted: ['ddof', 'ddof=1'],
        },
      ],
    },
  ],
};

// ===========================================================================
// COURSE 2 — Introduction to Artificial Intelligence
// ===========================================================================
const aiCourse: SeedSubject = {
  title: 'Introduction to Artificial Intelligence',
  description:
    'Khoá nhập môn bao phủ các khái niệm nền tảng, cơ sở toán học, các phương pháp AI cổ điển và tổng quan về AI hiện đại.',
  category: 'Artificial Intelligence',
  difficulty: 'intermediate',
  color: 'indigo',
  icon: 'brain',
  chapters: [
    {
      title: 'Chapter 1: Introduction to Artificial Intelligence',
      description: 'AI là gì, đến từ đâu và được dùng vào việc gì.',
      lessons: [
        draft('Definition of AI', 'Các định nghĩa theo tư duy/hành vi và theo con người/hợp lý.'),
        draft('History of AI', 'Từ Dartmouth 1956, các mùa đông AI tới bùng nổ học sâu.'),
        draft('Types of AI', 'AI hẹp, AI tổng quát và các cách phân loại khác.'),
        draft('Applications of AI', 'Ứng dụng thực tế trong y tế, giao thông, ngôn ngữ, sản xuất.'),
      ],
    },
    {
      title: 'Chapter 2: Intelligent Agents',
      description: 'Khung tác nhân – môi trường, nền tảng của mọi hệ thống AI.',
      lessons: [
        draft('Agents and environments', 'Cảm biến, cơ cấu chấp hành và vòng lặp nhận thức–hành động.'),
        draft('Rational agents', 'Tính hợp lý, hàm hiệu năng và giới hạn của tri thức sẵn có.'),
        draft('PEAS representation', 'Mô tả bài toán bằng Performance, Environment, Actuators, Sensors.'),
        draft('Agent architectures', 'Tác nhân phản xạ, có trạng thái, theo mục tiêu và theo lợi ích.'),
      ],
    },
    {
      title: 'Chapter 3: Problem Solving and Search',
      description: 'Biểu diễn bài toán và các chiến lược tìm kiếm mù.',
      lessons: [
        draft('Problem formulation', 'Trạng thái, hành động, chuyển trạng thái, đích và chi phí.'),
        draft('Uninformed search', 'Đặc điểm chung và tiêu chí so sánh các thuật toán tìm kiếm mù.'),
        draft('Breadth-First Search', 'Duyệt theo chiều rộng, tính đầy đủ và tối ưu khi chi phí đều.'),
        draft('Depth-First Search', 'Duyệt theo chiều sâu, bộ nhớ thấp và rủi ro nhánh vô hạn.'),
        draft('Uniform Cost Search', 'Mở rộng theo chi phí luỹ kế $g(n)$ và tính tối ưu.'),
      ],
    },
    {
      title: 'Chapter 4: Informed Search',
      description: 'Dùng tri thức bổ sung để tìm kiếm hiệu quả hơn.',
      lessons: [
        draft('Heuristic functions', 'Heuristic, tính chấp nhận được và tính nhất quán.'),
        draft('Greedy Best-First Search', 'Tham lam theo $h(n)$ và vì sao nó không tối ưu.'),
        draft('A* Search', 'Hàm $f(n) = g(n) + h(n)$, điều kiện tối ưu và cách chứng minh.'),
        draft('Search complexity', 'Độ phức tạp thời gian/không gian và hệ số nhánh hiệu dụng.'),
      ],
    },
    {
      title: 'Chapter 5: Knowledge Representation and Reasoning',
      description: 'Biểu diễn tri thức bằng logic và suy diễn tự động.',
      lessons: [
        draft('Propositional logic', 'Cú pháp, ngữ nghĩa, bảng chân trị và dạng chuẩn.'),
        draft('Predicate logic', 'Lượng từ, vị từ, hàm và biểu diễn tri thức phức tạp.'),
        draft('Knowledge bases', 'Cơ sở tri thức, tính nhất quán và truy vấn.'),
        draft('Logical inference', 'Modus ponens, resolution, hợp nhất và suy diễn tiến/lùi.'),
      ],
    },
    {
      title: 'Chapter 6: Reasoning Under Uncertainty',
      description: 'Suy luận hợp lý khi thông tin không đầy đủ hoặc nhiễu.',
      lessons: [
        {
          title: 'Probability foundations',
          description:
            'Tiên đề xác suất, xác suất có điều kiện và định lý Bayes — bộ khung toán học của suy luận dưới bất định.',
          status: 'published',
          minutes: 22,
          content: probabilityFoundations,
          objectives: [
            'Phát biểu ba tiên đề Kolmogorov và suy ra quy tắc cộng xác suất.',
            'Tính và diễn giải xác suất có điều kiện $P(A \\mid B)$.',
            'Áp dụng định lý Bayes để cập nhật niềm tin khi có bằng chứng mới.',
            'Giải thích vì sao prior (tỉ lệ nền) quyết định posterior mạnh đến vậy.',
          ],
          keyConcepts: [
            'Không gian mẫu $\\Omega$',
            'Tiên đề Kolmogorov',
            'Xác suất có điều kiện',
            'Quy tắc nhân',
            'Định lý Bayes',
            'Prior / Likelihood / Posterior',
            'Base rate fallacy',
          ],
          summary:
            'Xác suất cho phép tác nhân biểu diễn **mức độ tin tưởng** thay vì chỉ đúng/sai. Quy tắc cộng $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$ và định lý Bayes $P(H \\mid E) = \\frac{P(E \\mid H)P(H)}{P(E)}$ là hai công cụ dùng nhiều nhất. Luôn nhớ: $P(A \\mid B) \\ne P(B \\mid A)$, và prior quan trọng không kém độ chính xác của bằng chứng.',
          questions: [
            {
              key: 'prob-conditional',
              type: 'single',
              prompt:
                'Cho $P(A \\cap B) = 0.12$ và $P(B) = 0.4$. Giá trị của $P(A \\mid B)$ bằng bao nhiêu?',
              explanation:
                'Theo định nghĩa $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{0.12}{0.4} = 0.3$. Lưu ý mẫu số là $P(B)$ — biến cố đã biết, không phải $P(A)$.',
              difficulty: 'easy',
              tags: ['probability', 'conditional'],
              options: [{ label: '$0.048$' }, { label: '$0.3$', correct: true }, { label: '$0.52$' }, { label: '$3.33$' }],
            },
            {
              key: 'prob-bayes',
              type: 'single',
              prompt:
                'Một bệnh có tỉ lệ mắc $1\\%$. Xét nghiệm có độ nhạy $99\\%$ và độ đặc hiệu $95\\%$. Một người ngẫu nhiên dương tính. Xác suất người đó thật sự mắc bệnh xấp xỉ bao nhiêu?',
              explanation:
                '$P(D \\mid +) = \\frac{0.99 \\times 0.01}{0.99 \\times 0.01 + 0.05 \\times 0.99} = \\frac{0.0099}{0.0594} \\approx 16.7\\%$. Vì người không bệnh đông gấp 99 lần, số dương tính giả (495/10.000) áp đảo số ca thật (99/10.000).',
              difficulty: 'hard',
              tags: ['probability', 'bayes', 'base-rate'],
              options: [
                { label: '$\\approx 99\\%$' },
                { label: '$\\approx 95\\%$' },
                { label: '$\\approx 16.7\\%$', correct: true },
                { label: '$\\approx 1\\%$' },
              ],
            },
            {
              key: 'prob-independence',
              type: 'boolean',
              prompt: 'Nếu $A$ và $B$ độc lập thì $P(A \\cap B) = P(A) \\cdot P(B)$.',
              explanation:
                'Đúng — đây chính là định nghĩa của độc lập về mặt thống kê. Tương đương với $P(A \\mid B) = P(A)$ khi $P(B) > 0$. Cần phân biệt với *xung khắc* (mutually exclusive): khi đó $P(A \\cap B) = 0$, và hai biến cố xung khắc có xác suất dương thì KHÔNG độc lập.',
              difficulty: 'medium',
              tags: ['probability', 'independence'],
              options: [{ label: 'Đúng', correct: true }, { label: 'Sai' }],
            },
          ],
        },
        draft('Bayesian reasoning', 'Cập nhật tuần tự, odds form và suy luận với nhiều bằng chứng.'),
        draft('Bayesian networks', 'Đồ thị có hướng không chu trình, độc lập có điều kiện và suy luận.'),
        draft('Decision making under uncertainty', 'Lợi ích kỳ vọng, MEU và cây quyết định.'),
      ],
    },
    {
      title: 'Chapter 7: Introduction to Machine Learning',
      description: 'Các mô hình học và những bài toán cơ bản của học máy.',
      lessons: [
        draft('Supervised learning', 'Học từ dữ liệu có nhãn, hàm mất mát và tổng quát hoá.'),
        draft('Unsupervised learning', 'Tìm cấu trúc trong dữ liệu không nhãn.'),
        draft('Classification', 'Bài toán phân lớp, ranh giới quyết định và độ đo.'),
        draft('Regression', 'Dự đoán giá trị liên tục và các giả định của hồi quy.'),
        draft('Clustering', 'k-means, phân cụm phân cấp và chọn số cụm.'),
      ],
    },
    {
      title: 'Chapter 8: Neural Networks',
      description: 'Từ một neuron nhân tạo tới mạng nhiều tầng.',
      lessons: [
        draft('Artificial neurons', 'Mô hình $y = f(\\sum w_i x_i + b)$ và ý nghĩa hình học.'),
        draft('Perceptrons', 'Perceptron, giới hạn tuyến tính và bài toán XOR.'),
        draft('Activation functions', 'sigmoid, tanh, ReLU và vấn đề triệt tiêu gradient.'),
        draft('Feedforward networks', 'Lan truyền xuôi, tầng ẩn và năng lực biểu diễn.'),
        draft('Backpropagation overview', 'Quy tắc chuỗi, gradient và cập nhật trọng số.'),
      ],
    },
    {
      title: 'Chapter 9: AI Evaluation and Applications',
      description: 'Đánh giá mô hình đúng cách và nhìn nhận giới hạn của AI.',
      lessons: [
        draft('Evaluation metrics', 'Accuracy, precision, recall, F1, ROC-AUC và khi nào dùng gì.'),
        draft('Model limitations', 'Overfitting, thiên lệch dữ liệu và phân phối dịch chuyển.'),
        draft('AI ethics', 'Công bằng, minh bạch, riêng tư và trách nhiệm.'),
        draft('Real-world applications', 'Case study triển khai AI và bài học thực tế.'),
      ],
    },
  ],
  quizzes: [
    {
      title: 'Kiểm tra nền tảng AI',
      description: 'Tác nhân, tìm kiếm và suy luận xác suất — những khái niệm trụ cột.',
      questions: [
        {
          type: 'single',
          prompt: 'Trong tìm kiếm A*, hàm đánh giá $f(n)$ được định nghĩa thế nào?',
          explanation:
            'A* dùng $f(n) = g(n) + h(n)$: chi phí thực đã đi từ gốc tới $n$ cộng ước lượng chi phí còn lại tới đích. Chỉ dùng $h(n)$ là Greedy Best-First; chỉ dùng $g(n)$ là Uniform Cost Search.',
          difficulty: 'medium',
          tags: ['search', 'a-star'],
          options: [
            { label: '$f(n) = h(n)$' },
            { label: '$f(n) = g(n)$' },
            { label: '$f(n) = g(n) + h(n)$', correct: true },
            { label: '$f(n) = g(n) \\cdot h(n)$' },
          ],
        },
        {
          type: 'multiple',
          prompt: 'Những thành phần nào thuộc mô tả PEAS của một tác nhân? (chọn nhiều)',
          explanation:
            'PEAS = Performance measure, Environment, Actuators, Sensors. "Heuristic" là thành phần của thuật toán tìm kiếm, không thuộc PEAS.',
          difficulty: 'easy',
          tags: ['agents', 'peas'],
          options: [
            { label: 'Performance measure', correct: true },
            { label: 'Environment', correct: true },
            { label: 'Actuators', correct: true },
            { label: 'Heuristic function' },
          ],
        },
        {
          type: 'boolean',
          prompt: 'Breadth-First Search luôn tìm ra nghiệm có chi phí thấp nhất, kể cả khi chi phí các bước khác nhau.',
          explanation:
            'Sai. BFS tối ưu theo **số bước**, chỉ trùng với chi phí thấp nhất khi mọi bước có chi phí bằng nhau. Với chi phí khác nhau phải dùng Uniform Cost Search hoặc A* với heuristic chấp nhận được.',
          difficulty: 'medium',
          tags: ['search', 'bfs'],
          options: [{ label: 'Đúng' }, { label: 'Sai', correct: true }],
        },
        {
          type: 'single',
          prompt: 'Định lý Bayes phát biểu đúng là biểu thức nào?',
          explanation:
            '$P(H \\mid E) = \\frac{P(E \\mid H) P(H)}{P(E)}$. Đáp án đảo $P(E \\mid H)$ thành $P(H \\mid E)$ là lỗi nhầm điều kiện rất phổ biến.',
          difficulty: 'medium',
          tags: ['probability', 'bayes'],
          options: [
            { label: '$P(H \\mid E) = \\frac{P(E \\mid H) P(H)}{P(E)}$', correct: true },
            { label: '$P(H \\mid E) = P(E \\mid H) P(E)$' },
            { label: '$P(H \\mid E) = \\frac{P(H)}{P(E \\mid H)}$' },
            { label: '$P(H \\mid E) = P(H) + P(E)$' },
          ],
        },
        {
          type: 'short',
          prompt: 'Tên của tính chất mà một heuristic phải có để A* đảm bảo tối ưu (không bao giờ ước lượng vượt chi phí thật)?',
          explanation:
            'Đó là tính **chấp nhận được** (admissible): $h(n) \\le h^*(n)$ với mọi $n$. Tính nhất quán (consistent) là điều kiện mạnh hơn, đảm bảo tối ưu cho bản graph-search.',
          difficulty: 'hard',
          tags: ['search', 'heuristic'],
          accepted: ['admissible', 'admissibility', 'chấp nhận được', 'tính chấp nhận được'],
        },
      ],
    },
  ],
};

// ===========================================================================
// COURSE 3 — Artif_Self (original 10-chapter structure restored)
// All of the original Bài 5 HTML content lives in Chapter 1 → Lesson 6 as
// internal markdown sections. No extra chapters, modules or lessons.
// ===========================================================================
const artifSelfCourse: SeedSubject = {
  title: 'Artif_Self',
  description:
    'Lộ trình tự học 10 chương, kết hợp bài giảng tương tác, quiz và bài tập lập trình để xây dựng nền tảng khoa học máy tính vững chắc.',
  category: 'Computer Science',
  difficulty: 'intermediate',
  color: 'violet',
  icon: 'sparkles',
  chapters: [
    {
      title: 'Chapter 1: Data Structures',
      description: 'Cấu trúc dữ liệu cốt lõi trong Python: tuple, set, dictionary và các ứng dụng thực tế.',
      lessons: [
        draft('Bài 1 — Giới thiệu lộ trình Artif_Self', 'Mục tiêu, cách học và bản đồ 10 chương của môn học.'),
        draft('Bài 2 — Ôn tập Python căn bản', 'Biến, kiểu dữ liệu, điều kiện, vòng lặp và hàm.'),
        draft('Bài 3 — List, chuỗi và vòng lặp', 'Thao tác trên list, chuỗi và các mẫu duyệt dữ liệu thường gặp.'),
        draft('Bài 4 — Hàm, module và xử lý lỗi', 'Đóng gói logic, tái sử dụng code và xử lý ngoại lệ.'),
        draft('Bài 5 — Phân tích độ phức tạp thuật toán', 'Big-O, chi phí thời gian/bộ nhớ và cách đọc hiệu năng code.'),
        {
          title: 'Bài 6 — Data Structures: Tuple, Set & Dictionary',
          description:
            'Tuple, set, dictionary, stack/queue, lambda, sắp xếp và ứng dụng IoU/NMS — kèm quiz và bài tập lập trình trong cùng một bài học.',
          status: 'published',
          minutes: 90,
          content: artifSelfLesson6Content,
          objectives: [
            'Phân biệt cấu trúc dữ liệu bất biến (immutable) và khả biến (mutable).',
            'Sử dụng thành thạo tuple, set và dictionary trong các bài toán thực tế.',
            'Hiểu vai trò của tính hashable và cách bảng băm hoạt động ở mức khái niệm.',
            'Cài đặt stack, queue vòng và các phép toán tập hợp bằng Python.',
            'Áp dụng lambda, key function và sắp xếp để xử lý dữ liệu có cấu trúc.',
            'Vận dụng tuple để biểu diễn bounding box và tính IoU/NMS trong bài toán phát hiện đối tượng.',
          ],
          keyConcepts: [
            'Tuple & immutability',
            'Set & phép toán tập hợp',
            'Dictionary & hash table',
            'Hashable / unhashable',
            'Stack & Queue',
            'Lambda & key function',
            'Big-O',
            'IoU & NMS',
          ],
          summary:
            'Tuple phù hợp cho dữ liệu cố định và làm khóa dictionary; set cho phép loại trùng và các phép toán tập hợp; dictionary là ánh xạ key–value dựa trên bảng băm. Nắm chắc ba cấu trúc này cùng stack, queue, lambda và sắp xếp sẽ giúp bạn viết code Python ngắn gọn, đúng và hiệu quả hơn.',
          questions: ARTIF_SELF_LESSON6_QUESTIONS,
        },
      ],
    },
    { title: 'Chapter 2', description: 'Chương 2 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 3', description: 'Chương 3 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 4', description: 'Chương 4 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 5', description: 'Chương 5 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 6', description: 'Chương 6 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 7', description: 'Chương 7 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 8', description: 'Chương 8 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 9', description: 'Chương 9 — nội dung đang được cập nhật.', lessons: [] },
    { title: 'Chapter 10', description: 'Chương 10 — nội dung đang được cập nhật.', lessons: [] },
  ],
  quizzes: [],
};

export const SEED_SUBJECTS: SeedSubject[] = [pythonCourse, aiCourse, artifSelfCourse];
