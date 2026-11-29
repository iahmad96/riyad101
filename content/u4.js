// الوحدة الرابعة: المصفوفات والمحددات (الحقيبة ص49-65)
const R = String.raw;

export const UNIT = {
  id: 'u4', n: 4, title: 'المصفوفات والمحددات', pages: [49, 65], hours: 10,
  goal: 'معرفة المصفوفات والمحددات والقدرة على أداء العمليات على المصفوفات وحساب المحددات.',
  objectives: ['يُعرّف المصفوفات.', 'يميز رتبة المصفوفات.', 'يميز أنواع المصفوفات.', 'يحسب العمليات الحسابية على المصفوفات.', 'يحسب المحددات.', 'يحسب مقلوب المصفوفة.'],
  exercisesPage: [63, 65]
};

export const LESSONS = [
  {
    id: 'u4-l1', title: 'مفهوم المصفوفة وأنواعها', pages: [50, 52],
    objectives: ['يعرّف المصفوفة ويحدد رتبتها.', R`يحدد موقع العنصر $a_{ij}$.`, 'يميز أنواع المصفوفات: الصفية، العمودية، المربعة، الصفرية، القطرية، الوحدة.'],
    prereq: [], skills: ['mat-order', 'mat-types'],
    blocks: [
      { t: 'def', title: 'المصفوفة', page: 50, x: R`هي عبارة عن مجموعة من الأعداد أو الرموز مرتبة على شكل صفوف وأعمدة مكتوبة بين قوسين $[\ ]$، ويرمز لاسم المصفوفة بأحد الأحرف الإنجليزية الكبيرة $A, B, C, \dots$\n$$A = \begin{bmatrix} a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} \end{bmatrix}$$\nحيث عدد الصفوف يرمز له بالرمز $m$ وعدد الأعمدة بالرمز $n$.` },
      { t: 'law', id: 'mat-order', title: 'رتبة المصفوفة', page: 50, x: R`رتبة المصفوفة هي حاصل ضرب عدد الصفوف في عدد الأعمدة: رتبة $A = m \times n$ (الصفوف أولًا).\nالعنصر $a_{ij}$ يقع في الصف $i$ والعمود $j$.` },
      { t: 'ex', title: 'الرتبة والعنصر', page: 50, q: R`$A = \begin{bmatrix} 3 & 9 \\ 0 & 1 \\ 5 & 8 \end{bmatrix}$ ما رتبتها؟ وما قيمة $a_{31}$؟`, s: [R`عدد الصفوف 3 وعدد الأعمدة 2، إذن الرتبة $3 \times 2$`, R`$a_{31}$: الصف 3 العمود 1 ، قيمته $5$`] },
      { t: 'visual', kind: 'matrixexplorer' },
      { t: 'check', skill: 'mat-order', level: 1 },
      { t: 'def', title: 'أنواع المصفوفات', page: 51, x: R`• **الصفية**: صف واحد فقط، مثل $\begin{bmatrix} 1 & 0 & -6 \end{bmatrix}_{1 \times 3}$\n• **العمودية**: عمود واحد فقط، مثل $\begin{bmatrix} 2 \\ 9 \end{bmatrix}_{2 \times 1}$\n• **المربعة**: عدد صفوفها يساوي عدد أعمدتها، مثل $\begin{bmatrix} 1 & -3 \\ 0 & 2 \end{bmatrix}_{2 \times 2}$\n• **الصفرية**: جميع عناصرها أصفار.\n• **القطرية**: مربعة، جميع عناصرها أصفار ما عدا القطر الرئيسي، مثل $\begin{bmatrix} 2 & 0 & 0 \\ 0 & 5 & 0 \\ 0 & 0 & 4 \end{bmatrix}$\n• **الوحدة** $I_n$: مربعة، عناصرها أصفار ما عدا القطر الرئيسي يساوي 1، مثل $I_2 = \begin{bmatrix} 1 & 0 \\ 0 & 1 \end{bmatrix}$` },
      { t: 'mistake', x: R`✗ كتابة رتبة $\begin{bmatrix} 3 & 9 \\ 0 & 1 \\ 5 & 8 \end{bmatrix}$ على أنها $2 \times 3$\n✓ الصفوف أولًا ثم الأعمدة: $3 \times 2$` },
      { t: 'check', skill: 'mat-types', level: 1 }
    ],
    summary: [R`الرتبة $m \times n$: الصفوف × الأعمدة.`, R`$a_{ij}$: الصف $i$ ثم العمود $j$.`, 'مصفوفة الوحدة قطرية وقطرها 1.']
  },
  {
    id: 'u4-l2', title: 'تساوي المصفوفات وجمعها وطرحها وضربها في عدد', pages: [53, 55],
    objectives: ['يحدد شروط تساوي مصفوفتين.', 'يجمع ويطرح المصفوفات من نفس الرتبة.', 'يضرب المصفوفة في عدد حقيقي أو يقسمها عليه.'],
    prereq: ['f-int'], skills: ['mat-equal', 'mat-addsub', 'mat-scalar'],
    blocks: [
      { t: 'law', id: 'mat-equal', title: 'شروط تساوي مصفوفتين', page: 53, x: R`نقول عن المصفوفة $A$ تساوي المصفوفة $B$ إذا تحقق الشرطان:\n1. إذا كانتا من نفس الرتبة.\n2. عناصرهما المتناظرة متساوية.` },
      { t: 'ex', title: 'إيجاد قيمة مجهول', page: 53, q: R`أوجد $x$ التي تجعل $\begin{bmatrix} 1 & 2 & 5 \\ 3 & 4 & 7 \end{bmatrix} = \begin{bmatrix} x & 2 & 5 \\ 3 & 4 & 7 \end{bmatrix}$`, s: ['المصفوفتان لهما نفس الرتبة $2 \\times 3$، والعناصر المتناظرة متساوية.', R`إذن $x = 1$`] },
      { t: 'check', skill: 'mat-equal', level: 1 },
      { t: 'law', id: 'mat-add', title: 'قاعدة الجمع والطرح', page: 54, x: R`لجمع أو طرح مصفوفتين لهما الرتبة نفسها نجمع أو نطرح العناصر المتناظرة:\n$$\begin{bmatrix} a & b \\ c & d \end{bmatrix} \pm \begin{bmatrix} e & f \\ g & h \end{bmatrix} = \begin{bmatrix} a \pm e & b \pm f \\ c \pm g & d \pm h \end{bmatrix}$$` },
      { t: 'ex', title: 'جمع وطرح', page: 54, q: R`$A = \begin{bmatrix} 7 & 5 \\ -2 & 1 \end{bmatrix}$ ، $B = \begin{bmatrix} 0 & -2 \\ 5 & 4 \end{bmatrix}$ ، $C = \begin{bmatrix} 8 \\ 6 \end{bmatrix}$. أوجد $A + B$ ، $A - B$ ، $B + C$`, s: [R`$A + B = \begin{bmatrix} 7 & 3 \\ 3 & 5 \end{bmatrix}$`, R`$A - B = \begin{bmatrix} 7 - 0 & 5 - (-2) \\ -2 - 5 & 1 - 4 \end{bmatrix} = \begin{bmatrix} 7 & 7 \\ -7 & -3 \end{bmatrix}$`, R`$B + C$: لا يمكن إجراء الجمع لأن المصفوفتين ليس لهما نفس الرتبة.`] },
      { t: 'check', skill: 'mat-addsub', level: 2 },
      { t: 'law', id: 'mat-scalar', title: 'ضرب المصفوفة في عدد حقيقي أو القسمة عليه', page: 55, x: R`نضرب العدد في جميع عناصر المصفوفة أو نقسم جميع عناصرها على العدد:\n$$kA = \begin{bmatrix} ka & kb \\ kc & kd \end{bmatrix} \qquad \frac{A}{k} = \begin{bmatrix} \frac{a}{k} & \frac{b}{k} \\ \frac{c}{k} & \frac{d}{k} \end{bmatrix}$$` },
      { t: 'ex', title: 'ضرب في عدد', page: 55, q: R`$A = \begin{bmatrix} 2 & 8 \\ 1 & 3 \end{bmatrix}$ ، $B = \begin{bmatrix} 6 & -4 \\ 2 & 8 \end{bmatrix}$. أوجد $2A$ ، $2A + B$ ، $\frac{B}{2}$`, s: [R`$2A = \begin{bmatrix} 4 & 16 \\ 2 & 6 \end{bmatrix}$`, R`$2A + B = \begin{bmatrix} 10 & 12 \\ 4 & 14 \end{bmatrix}$`, R`$\frac{B}{2} = \begin{bmatrix} 3 & -2 \\ 1 & 4 \end{bmatrix}$`] },
      { t: 'check', skill: 'mat-scalar', level: 1 }
    ],
    summary: ['التساوي: نفس الرتبة وعناصر متناظرة متساوية.', 'الجمع والطرح لمصفوفات من نفس الرتبة فقط.', 'الضرب في عدد: نضرب كل العناصر.']
  },
  {
    id: 'u4-l3', title: 'ضرب المصفوفات', pages: [56, 58],
    objectives: ['يضرب صفًا في عمود.', 'يحدد إمكانية ضرب مصفوفتين ورتبة الناتج.', 'يضرب مصفوفتين.', 'يستنتج أن ضرب المصفوفات غير إبدالي.'],
    prereq: ['f-int', 'f-mult'], skills: ['mat-mulorder', 'mat-mul'],
    blocks: [
      { t: 'law', id: 'row-col', title: 'ضرب صف في عمود', page: 56, x: R`حاصل ضرب صف في عمود له عدد العناصر نفسه هو مجموع حاصل ضرب كل عنصر من الصف في العنصر الموافق له من العمود:\n$$\begin{bmatrix} a & b \end{bmatrix}\begin{bmatrix} c \\ d \end{bmatrix} = \begin{bmatrix} a \times c + b \times d \end{bmatrix}$$\nمثال: $\begin{bmatrix} 2 & 4 \end{bmatrix}\begin{bmatrix} 1 \\ 3 \end{bmatrix} = [2 + 12] = [14]$` },
      { t: 'note', x: R`لا يمكن حساب $\begin{bmatrix} 1 & 4 & 6 \end{bmatrix}\begin{bmatrix} 5 \\ 3 \end{bmatrix}$ لأن عدد عناصر الصف لا يساوي عدد عناصر العمود.`, page: 56 },
      { t: 'law', id: 'mat-mul', title: 'القاعدة العامة لضرب المصفوفات', page: 56, x: R`لضرب مصفوفة $A$ ذات رتبة $m \times n$ في مصفوفة $B$ ذات رتبة $n \times p$ يجب أن يتساوى عدد أعمدة $A$ مع عدد صفوف $B$ (الرقم الداخلي $n$). الناتج مصفوفة $C$ ذات رتبة $m \times p$. العنصر $c_{ij}$ = الصف $i$ من $A$ × العمود $j$ من $B$:\n$$\begin{bmatrix} a & b \\ c & d \end{bmatrix}\begin{bmatrix} e & f \\ g & h \end{bmatrix} = \begin{bmatrix} ae + bg & af + bh \\ ce + dg & cf + dh \end{bmatrix}$$` },
      { t: 'ex', title: 'رتبة الناتج', page: 57, q: R`أوجد رتبة $A_{3 \times 4} \cdot B_{4 \times 2}$ و $A_{5 \times 3} \cdot B_{3 \times 4}$`, s: [R`$3 \times 2$`, R`$5 \times 4$`] },
      { t: 'check', skill: 'mat-mulorder', level: 1 },
      { t: 'visual', kind: 'matmul' },
      { t: 'ex', title: 'ضرب مصفوفتين', page: 57, q: R`أوجد: $\begin{bmatrix} 2 & 3 \\ 1 & 4 \end{bmatrix}\begin{bmatrix} 5 & 6 \\ 7 & 8 \end{bmatrix}$`, s: [R`$\begin{bmatrix} 2 \times 5 + 3 \times 7 & 2 \times 6 + 3 \times 8 \\ 1 \times 5 + 4 \times 7 & 1 \times 6 + 4 \times 8 \end{bmatrix}$`, R`$= \begin{bmatrix} 31 & 36 \\ 33 & 38 \end{bmatrix}$`] },
      { t: 'ex', title: 'الضرب غير إبدالي', page: 58, q: R`$A = \begin{bmatrix} 2 & 8 \\ 1 & 3 \end{bmatrix}$ ، $B = \begin{bmatrix} 2 & 8 \\ 1 & -3 \end{bmatrix}$. قارن $A \cdot B$ و $B \cdot A$`, s: [R`$A \cdot B = \begin{bmatrix} 12 & -8 \\ 5 & -1 \end{bmatrix}$`, R`$B \cdot A = \begin{bmatrix} 12 & 40 \\ -1 & -1 \end{bmatrix}$`, R`استنتاج: $A \cdot B \ne B \cdot A$ ، أي أن ضرب المصفوفات غير إبدالي.`] },
      { t: 'mistake', x: R`✗ ضرب العناصر المتناظرة مباشرة: $\begin{bmatrix} 2 & 3 \\ 1 & 4 \end{bmatrix}\begin{bmatrix} 5 & 6 \\ 7 & 8 \end{bmatrix} = \begin{bmatrix} 10 & 18 \\ 7 & 32 \end{bmatrix}$\n✓ كل عنصر = صف × عمود ثم الجمع.` },
      { t: 'check', skill: 'mat-mul', level: 2 },
      { t: 'app', x: 'تُستخدم المصفوفات في الرسومات الحاسوبية لتدوير الصور وتكبيرها، وفي الشبكات الكهربائية لحل معادلات التيارات، وفي جداول الإنتاج (كمية × سعر).' }
    ],
    summary: ['شرط الضرب: أعمدة الأولى = صفوف الثانية.', 'رتبة الناتج: صفوف الأولى × أعمدة الثانية.', R`$A \cdot B \ne B \cdot A$ غالبًا.`]
  },
  {
    id: 'u4-l4', title: 'المحددات', pages: [59, 60],
    objectives: ['يعرّف المحدد.', 'يحسب محدد 2×2.', 'يحسب محدد 3×3 بطريقة الأقطار.'],
    prereq: ['f-int', 'f-mult'], skills: ['det2', 'det3'],
    blocks: [
      { t: 'def', title: 'المحدد', page: 59, x: R`إذا كانت $A$ مصفوفة مربعة فإن عددًا ما يُعبّر عنه بعدد حقيقي ويرمز له بمحدد المصفوفة $A$ بالرمز $|A|$. (المحدد يُحسب للمصفوفة المربعة فقط).` },
      { t: 'law', id: 'det2', title: 'حساب المحدد 2×2', page: 59, x: R`$$|A| = \begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc$$` },
      { t: 'ex', title: 'محدد 2×2', page: 59, q: R`أوجد: $\begin{vmatrix} 4 & 5 \\ 3 & 6 \end{vmatrix}$ و $\begin{vmatrix} 2 & 1 \\ -4 & 3 \end{vmatrix}$`, s: [R`$(4 \times 6) - (5 \times 3) = 24 - 15 = 9$`, R`$(2 \times 3) - (1 \times (-4)) = 6 - (-4) = 10$`] },
      { t: 'note', x: R`لا يمكن حساب محدد المصفوفة $\begin{bmatrix} 1 & -2 & 7 \\ 3 & 1 & 9 \end{bmatrix}$ لأنها ليست مربعة.`, page: 59 },
      { t: 'check', skill: 'det2', level: 2 },
      { t: 'law', id: 'det3', title: 'طريقة الأقطار لحساب محدد 3×3', page: 60, x: R`نضيف العمودين الأول والثاني على يمين المحدد، ثم: مجموع حواصل ضرب عناصر الأقطار الموازية للقطر الرئيسي (من أعلى إلى أسفل) **ناقص** مجموع حواصل ضرب عناصر الأقطار غير الرئيسية (من أسفل إلى أعلى):\n$$|A| = (a_1b_2c_3 + b_1c_2a_3 + c_1a_2b_3) - (a_3b_2c_1 + b_3c_2a_1 + c_3a_2b_1)$$\nحيث $|A| = \begin{vmatrix} a_1 & b_1 & c_1 \\ a_2 & b_2 & c_2 \\ a_3 & b_3 & c_3 \end{vmatrix}$` },
      { t: 'visual', kind: 'sarrus' },
      { t: 'ex', title: 'محدد 3×3', page: 60, q: R`أوجد: $\begin{vmatrix} 4 & -1 & 3 \\ -3 & 2 & 6 \\ -2 & 5 & 1 \end{vmatrix}$`, s: [R`الأقطار الرئيسية: $(4 \times 2 \times 1) + (-1 \times 6 \times -2) + (3 \times -3 \times 5) = 8 + 12 - 45 = -25$`, R`الأقطار الأخرى: $(-2 \times 2 \times 3) + (5 \times 6 \times 4) + (1 \times -3 \times -1) = -12 + 120 + 3 = 111$`, R`$|A| = -25 - 111 = -136$`] },
      { t: 'mistake', x: R`✗ $-25 - 111 = 86$ أو نسيان أن الطرح يشمل مجموع الأقطار الثانية كاملًا.\n✓ احسب كل مجموعة على حدة ثم اطرح: $-25 - (111) = -136$` },
      { t: 'check', skill: 'det3', level: 2 }
    ],
    summary: [R`$\begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc$`, '3×3: الأقطار الرئيسية − الأقطار الأخرى.', 'المحدد للمصفوفة المربعة فقط.']
  },
  {
    id: 'u4-l5', title: 'مقلوب (معكوس) المصفوفة', pages: [61, 62],
    objectives: ['يحدد هل للمصفوفة مقلوب.', 'يوجد مقلوب مصفوفة 2×2.'],
    prereq: ['f-frac'], skills: ['mat-inv'],
    blocks: [
      { t: 'def', title: 'معكوس مصفوفة', page: 61, x: R`إذا كانت $A$ مصفوفة مربعة وكان محددها لا يساوي الصفر، فإنه يوجد مقلوب للمصفوفة $A$ ويرمز لها بالرمز $A^{-1}$ ، أي أن: $AA^{-1} = A^{-1}A = I$\n(نتطرق في هذه الوحدة على معكوس مصفوفة 2×2 فقط).` },
      { t: 'law', id: 'inv2', title: 'مقلوب مصفوفة 2×2', page: 61, x: R`إذا كانت $A = \begin{bmatrix} a & b \\ c & d \end{bmatrix}$ و $|A| = ad - bc \ne 0$ فإن:\n$$A^{-1} = \frac{1}{|A|}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}$$\n(نبدّل عنصري القطر الرئيسي، ونغيّر إشارة عنصري القطر الآخر، ونقسم على المحدد).` },
      { t: 'ex', title: 'إيجاد المقلوب', page: 61, q: R`أوجد مقلوب: $A = \begin{bmatrix} 2 & 1 \\ 6 & 3 \end{bmatrix}$ و $B = \begin{bmatrix} 2 & 2 \\ 3 & 4 \end{bmatrix}$`, s: [R`$|A| = (2 \times 3) - (1 \times 6) = 0$ إذن لا يمكن إيجاد $A^{-1}$`, R`$|B| = 8 - 6 = 2 \ne 0$`, R`$B^{-1} = \frac{1}{2}\begin{bmatrix} 4 & -2 \\ -3 & 2 \end{bmatrix} = \begin{bmatrix} 2 & -1 \\ -1.5 & 1 \end{bmatrix}$`] },
      { t: 'mistake', x: R`✗ تغيير إشارة عنصري القطر الرئيسي بدل تبديلهما.\n✓ القطر الرئيسي ($a$ و $d$) يتبادلان، والقطر الآخر ($b$ و $c$) تتغير إشارته فقط.` },
      { t: 'check', skill: 'mat-inv', level: 1 },
      { t: 'check', skill: 'mat-inv', level: 2 },
      { t: 'app', x: 'التحقق: اضرب المصفوفة في مقلوبها، يجب أن يكون الناتج مصفوفة الوحدة. هذه طريقة ممتازة لتتأكد من إجابتك في الاختبار.' }
    ],
    summary: [R`يوجد المقلوب فقط إذا $|A| \ne 0$.`, R`$A^{-1} = \frac{1}{|A|}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}$`, R`تحقق: $AA^{-1} = I$`]
  }
];
