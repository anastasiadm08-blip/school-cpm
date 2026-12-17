import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Code2,
  Play,
  CheckCircle2,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  Clock,
  Users,
  FileText,
  Video,
  Trophy,
  Layers,
  ShieldCheck,
  Send,
  Phone,
  MessageCircle,
  Sparkles,
  UserCheck,
  AlertCircle,
  ExternalLink,
  Check,
  FolderGit2,
  Braces,
  GraduationCap,
  Sliders,
  FastForward,
  Target,
  Cpu,
  Copy
} from 'lucide-react';

// Единая константа названия школы — динамически подставляется во все секции, документы и подвал
const BRAND_NAME = "CodeTrack";

// Прямая ссылка на Telegram школы
const TELEGRAM_CONTACT_URL = "https://t.me/codetrack_school";

// Адрес вашей CRM на Amvera для приема заявок с сайта
const CRM_LEAD_API_URL = "https://srm-anastasiadm08.msk1.amvera.tech/api/lead";

// Исходный код для кнопки копирования в интерактивном окне IDE
const IDE_RAW_SNIPPETS = {
  'bot.py': `from aiogram import Router, types
from aiogram.filters import Command
import aiosqlite

router = Router()

@router.message(Command("deadlines"))
async def cmd_deadlines(message: types.Message) -> None:
    async with aiosqlite.connect("school.db") as db:
        cursor = await db.execute(
            "SELECT subject, due_date FROM tasks "
            "WHERE user_id = ? AND done = 0 ORDER BY due_date LIMIT 5",
            (message.from_user.id,),
        )
        rows = await cursor.fetchall()

    if not rows:
        await message.answer("Активных дедлайнов нет — все задачи закрыты.")
        return

    lines = [f"• {subj} — до {due}" for subj, due in rows]
    await message.answer("Ближайшие сдачи:\\n" + "\\n".join(lines))`,

  'olymp.py': `import sys

def can_place(coords: list[int], k: int, min_dist: int) -> bool:
    placed, last = 1, coords[0]
    for x in coords[1:]:
        if x - last >= min_dist:
            placed += 1
            last = x
            if placed >= k:
                return True
    return False

def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, k, coords = data[0], data[1], sorted(data[2:])
    lo, hi = 0, coords[-1] - coords[0] + 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if can_place(coords, k, mid):
            lo = mid
        else:
            hi = mid
    print(lo)

if __name__ == "__main__":
    solve()`,

  'kege_27.py': `K = 89

def solve_file(path: str) -> int:
    with open(path) as f:
        n = int(f.readline())
        min_pref: list[int | None] = [None] * K
        min_pref[0] = 0
        pref, best_sum = 0, 0

        for _ in range(n):
            pref += int(f.readline())
            rem = pref % K
            if min_pref[rem] is not None:
                best_sum = max(best_sum, pref - min_pref[rem])
            else:
                min_pref[rem] = pref
    return best_sum

print(solve_file("27_A.txt"), solve_file("27_B.txt"))`
};

// 4 сценария «Конструктора точки старта» (#track)
const START_SCENARIOS = [
  {
    id: 'age_9_10_zero',
    badge: 'Сценарий 01 • Мягкий старт',
    title: '9–10 лет, совсем с нуля',
    skipTag: 'МЯГКИЙ ВХОД → PYTHON',
    skipHighlight: false,
    route: 'Короткий старт со Scratch → плавный переход в текстовый код на Python',
    description:
      'Короткий старт со Scratch для понимания циклов, условий и координат без страха перед клавиатурой и синтаксическими опечатками, затем плавный переход в настоящий Python.',
    formDirection: 'Программирование с нуля (9–17 лет)',
    suggestedAge: '10'
  },
  {
    id: 'age_11_17_or_scratch',
    badge: 'Сценарий 02 • Без детских блоков',
    title: '11–17 лет с нуля (или уже знаком со Scratch)',
    skipTag: '✓ SCRATCH ПОЛНОСТЬЮ ПРОПУСКАЕМ!',
    skipHighlight: true,
    route: 'Начинаем с 1-го урока со взрослого текстового кода на Python и алгоритмической логики',
    description:
      'Scratch полностью пропускаем! Сразу настраиваем взрослую IDE, изучаем структуры данных, условия, циклы, функции и учимся самостоятельно проектировать алгоритмы.',
    formDirection: 'Программирование с нуля (9–17 лет)',
    suggestedAge: '13'
  },
  {
    id: 'knows_python_base',
    badge: 'Сценарий 03 • Для продолжающих',
    title: 'Уже знает базу Python',
    skipTag: '✓ SCRATCH И БАЗОВЫЕ ТЕМЫ ПРОПУСКАЕМ!',
    skipHighlight: true,
    route: 'Сразу углубленный Python, прикладные IT-проекты (боты, веб, БД, Git) или олимпиадный трек',
    description:
      'Scratch и базовые темы пропускаем! Входная диагностика определяет ученика сразу на его реальный уровень: создание сервисов для портфолио на GitHub или спортивные алгоритмы.',
    formDirection: 'Для продолжающих (пропускаем Scratch / базу)',
    suggestedAge: '14'
  },
  {
    id: 'exam_prep_target',
    badge: 'Сценарий 04 • Целевой экзамен',
    title: 'Нужна подготовка к ОГЭ или ЕГЭ',
    skipTag: '✓ ОТДЕЛЬНЫЙ ЭКЗАМЕНАЦИОННЫЙ КУРС',
    skipHighlight: true,
    route: 'Без лишних общих модулей: входной срез по кодификатору ФИПИ и работа строго на целевой балл',
    description:
      'Самостоятельный курс для 8–9 или 10–11 классов. Определяем текущий балл на диагностике, закрываем пробелы в Python и системно отрабатываем все задания экзамена.',
    formDirection: 'Отдельный курс ЕГЭ / КЕГЭ по информатике (10–11 кл.)',
    suggestedAge: '16'
  }
];

// Карточки проектов и результатов учеников (#projects)
const STUDENT_PROJECTS = [
  {
    id: 1,
    category: 'dev',
    categoryLabel: 'Промышленная разработка',
    title: 'Асинхронный Telegram-бот планировщик',
    age: '13–17 лет',
    stack: ['Python 3.12', 'aiogram 3', 'aiosqlite', 'FSM', 'Linux VPS'],
    learned:
      'Учится работать с асинхронностью (async/await), реляционными базами данных и SQL-запросами, машиной состояний FSM и деплоем бота на удаленный VPS-сервер.',
    terminalPreview: [
      { type: 'cmd', text: '$ python3 -m bot.app' },
      { type: 'info', text: 'INFO:aiogram.dispatcher:Start polling @planner_school_bot' },
      { type: 'info', text: 'SQLite FSM state updated • user_id=481920 (1.8 ms)' },
      { type: 'ok', text: '[200 OK] Уведомления о дедлайнах доставлены' }
    ]
  },
  {
    id: 2,
    category: 'dev',
    categoryLabel: 'Промышленная разработка',
    title: 'Многостраничный веб-сервис с API',
    age: '12–17 лет',
    stack: ['HTML/CSS', 'JS', 'FastAPI', 'REST API', 'GitHub'],
    learned:
      'Учится клиент-серверной архитектуре, проектированию эндпоинтов, асинхронным HTTP-запросам fetch, адаптивной верстке и командной культуре работы с ветками в Git.',
    terminalPreview: [
      { type: 'cmd', text: '$ uvicorn main:app --host 0.0.0.0 --port 8000' },
      { type: 'info', text: 'GET /api/v1/projects HTTP/1.1 -> 200 OK (11 ms)' },
      { type: 'info', text: 'git push origin main -> GitHub Actions CI passed' },
      { type: 'ok', text: 'Production deploy ready • Репозиторий в портфолио' }
    ]
  },
  {
    id: 3,
    category: 'olymp',
    categoryLabel: 'Олимпиады',
    title: 'Решение олимпиадных контестов на время',
    age: '11–17 лет',
    stack: ['Python', 'Алгоритмы', 'Бинпоиск', 'ДП', 'Графы'],
    learned:
      'Учится строго оценивать асимптотическую сложность по времени и памяти O(N log N), находить краевые случаи и проходить жесткие стресс-тесты в системах автопроверки.',
    terminalPreview: [
      { type: 'cmd', text: 'Submitting problem D (Binary Search + Greedy)...' },
      { type: 'info', text: 'Limits: N = 100_000 • Time: 1.0s • Memory: 256 MB' },
      { type: 'info', text: 'Running test #1 ... #14 ... #48' },
      { type: 'ok', text: 'Verdict: OK • 46 ms / 11.2 MB • Score: 100 / 100' }
    ]
  },
  {
    id: 4,
    category: 'exams',
    categoryLabel: 'ОГЭ / ЕГЭ',
    title: 'Задачи №24–27 КЕГЭ и №15.2 ОГЭ на полный балл',
    age: '14–17 лет (8–11 кл.)',
    stack: ['Python', 'Потоковое чтение файлов', 'Префиксные суммы', 'Сортировки'],
    learned:
      'Учится писать безошибочный алгоритмический код без переполнения памяти на файлах в 2.5 миллиона строк и перепроверять ответы аналитическим и программным способом.',
    terminalPreview: [
      { type: 'cmd', text: '$ python3 kege_27.py' },
      { type: 'info', text: '27_A.txt (N = 950) -> 184408 | Verification: OK' },
      { type: 'info', text: '27_B.txt (N = 2_500_000) -> 49182735491 (0.64 sec)' },
      { type: 'ok', text: 'Итог по критериям ФИПИ: 2/2 первичных балла' }
    ]
  },
  {
    id: 5,
    category: 'games',
    categoryLabel: '2D-игры',
    title: 'Аркадная 2D-игра с физикой и коллизиями',
    age: '9–12 лет',
    stack: ['Python', 'Pygame', 'ООП', '60 FPS Loop'],
    learned:
      'Учится проектировать классы и объекты (ООП), управлять игровым циклом 60 FPS, рассчитывать физику столкновений, векторы движения и сохранять таблицу рекордов.',
    terminalPreview: [
      { type: 'cmd', text: '$ python3 game_engine.py' },
      { type: 'info', text: 'Pygame Window 1280x720 • 60 FPS locked' },
      { type: 'info', text: 'Entities spawned: 24 • AABB Collisions active' },
      { type: 'ok', text: 'Level completed • Highscore saved to state.json' }
    ]
  }
];

// Тарифы обучения (#pricing)
const PRICING_PLANS = [
  {
    id: 'group',
    name: 'Мини-группа (3–5 чел.)',
    badge: 'Оптимальный старт',
    popular: false,
    basePrice: 6800,
    description:
      'Живые занятия в малой группе строго одного уровня: для основного трека Python или отдельного курса ОГЭ / ЕГЭ.',
    features: [
      '4 занятия в месяц по 100 минут (90 мин урок + 10 мин перерыв)',
      'Подбор мини-группы 3–5 человек строго по уровню и возрасту',
      'Проверка ДЗ с ручным ревью кода и разбором ошибок',
      'Закрытый чат с преподавателем для вопросов между уроками',
      'Подробный ежемесячный отчет родителю в мессенджер',
      'Записи всех занятий и мини-разбор при пропуске по болезни'
    ]
  },
  {
    id: 'hybrid',
    name: 'Гибрид: Группа + Ментор',
    badge: 'Хит выбора',
    popular: true,
    basePrice: 10500,
    description:
      'Командная динамика мини-группы + регулярные личные созвоны 1-на-1 для сложных задач и своего проекта.',
    features: [
      'Всё, что входит в тариф «Мини-группа (3–5 чел.)»',
      '+ 2 индивидуальных урока по 45 минут с ментором каждый месяц',
      'Докрутка архитектуры личного проекта для портфолио на GitHub',
      'Персональный разбор сложных задач КЕГЭ (№24–27) или олимпиад',
      'Гибкая корректировка сложности под растущий темп ученика'
    ]
  },
  {
    id: 'individual',
    name: 'Индивидуально 1-на-1',
    badge: 'Персональный трек',
    popular: false,
    basePrice: 13600,
    description:
      'Полностью персональная программа, гибкое расписание и 100% внимания преподавателя под конкретную цель.',
    features: [
      'Индивидуальные занятия 1-на-1 по персональной траектории',
      'Старт ровно с вашей точки — пропускаем все знакомые темы',
      'Гибкое расписание с учетом школы, секций и смен',
      'Целевой фокус: интенсив к ЕГЭ/ОГЭ, перечневые олимпиады или проект',
      'Прямой контакт преподавателя с родителем и личный трекер прогресса'
    ]
  }
];

// Вопросы и ответы FAQ (#faq — 6 вопросов)
const FAQ_ITEMS = [
  {
    q: 'Подойдет ли обучение с нуля, а если ребенок уже программировал — придется ли начинать сначала?',
    a: 'Обучение выстроено для школьников 9–17 лет как с полного нуля, так и для продолжающих. Никакой уравниловки нет: для ребят 9–10 лет с нуля предусмотрен мягкий старт со Scratch и плавным переходом в Python. Если ученику 11–17 лет ИЛИ он уже знаком со Scratch — мы полностью пропускаем Scratch и сразу пишем текстовый код на Python. А продолжающих тестируем на бесплатной диагностике и берем сразу на их реальный уровень: углубленный Python, создание IT-проектов или алгоритмический трек.'
  },
  {
    q: 'Можно ли записаться отдельно только на курс подготовки к ОГЭ или ЕГЭ по информатике?',
    a: 'Да, это полностью самостоятельные целевые курсы для 8–9 классов (ОГЭ) и 10–11 классов (КЕГЭ). Проходить перед ними базовые общеразвивающие модули школы с первого года не нужно: на диагностике мы проводим стартовый срез по кодификатору ФИПИ и выстраиваем личный маршрут строго под высокий экзаменационный балл.'
  },
  {
    q: 'Какой компьютер или ноутбук нужен для занятий?',
    a: 'Подойдет любой исправный домашний ноутбук или стационарный компьютер на Windows 10/11, macOS или Linux со стабильным интернетом, микрофоном и наушниками. Мощная игровая видеокарта не нужна: Python 3.12, VS Code / PyCharm и тренажеры КЕГЭ быстро работают даже на обычных учебных ноутбуках. С установкой программ бесплатно помогаем перед стартом.'
  },
  {
    q: 'Что делать, если ребенок пропустит групповое занятие по болезни?',
    a: 'Знания и тема не теряются. После каждого урока сохраняется HD-запись и весь написанный код, а перед следующим занятием группы преподаватель проводит с учеником короткий индивидуальный мини-разбор темы, чтобы он спокойно выполнил практику и уверенно продолжил работу вместе со всеми.'
  },
  {
    q: 'Как выбрать между олимпиадным треком, промышленной разработкой и курсом ОГЭ/ЕГЭ?',
    a: 'Выбирать вслепую заранее не нужно. На бесплатном 45-минутном уроке-диагностике мы смотрим, как школьник рассуждает на реальных задачах, и обсуждаем цели семьи. Если впереди 9 или 11 класс — фокусируемся на ОГЭ/КЕГЭ или перечневых олимпиадах (дающих шанс на БВИ в топ-вузы). Если ученик в 5–8 классе или хочет создавать работающие сервисы — идем в Python и промышленную разработку с портфолио на GitHub.'
  },
  {
    q: 'Как производится оплата и выдаются ли чеки?',
    a: 'Работаем полностью официально на территории РФ по прозрачному публичному договору-оферте — без банковских рассрочек и кредитов на годы вперед. Оплата производится онлайн картой или через СБП помесячно либо за модуль из 3 месяцев (со скидкой 10%), а сразу после оплаты вам автоматически приходит официальный электронный чек ФНС.'
  }
];

export default function App() {
  // Мобильное бургер-меню
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Состояние интерактивного окна IDE в Hero-секции
  const [activeIdeTab, setActiveIdeTab] = useState('bot.py'); // 'bot.py' | 'olymp.py' | 'kege_27.py'
  const [terminalVisible, setTerminalVisible] = useState(true);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [runCounter, setRunCounter] = useState(1);

  // Состояние «Конструктора точки старта» (#track)
  const [activeScenarioId, setActiveScenarioId] = useState('age_11_17_or_scratch');

  // Состояние фильтра этапов Дорожной карты (#track)
  const [roadmapStage, setRoadmapStage] = useState('all'); // 'all' | 'year1' | 'year2' | 'exams'

  // Состояние фильтра проектов учеников (#projects)
  const [projectCategory, setProjectCategory] = useState('all');

  // Переключатель периода оплаты в тарифах (#pricing)
  const [billingCycle, setBillingCycle] = useState('module3'); // 'monthly' | 'module3'

  // Открытый вопрос в аккордеоне FAQ (#faq)
  const [openFaq, setOpenFaq] = useState(0);

  // Модальные окна для юридических документов ('privacy' | 'offer' | null)
  const [activeLegalModal, setActiveLegalModal] = useState(null);

  // Состояние полей формы заявки (#lead-form)
  const [formState, setFormState] = useState({
    parentName: '',
    contact: '',
    childAge: '13 лет',
    direction: 'Подобрать программу на диагностике',
    contactMethod: 'Telegram',
    selectedPlanBadge: ''
  });

  // СТРОГО ПО 152-ФЗ РФ: чекбокс согласия по умолчанию НЕ отмечен
  const [consentChecked, setConsentChecked] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Подключение шрифтов Inter и JetBrains Mono
  useEffect(() => {
    const id = 'codetrack-edtech-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Плавный переход к секции и предзаполнение направления/тарифа в форме заявки
  const navigateTo = (sectionId, preset = {}) => {
    setMobileMenuOpen(false);

    if (preset.direction || preset.planName || preset.age) {
      setIsSuccess(false);
      setFormState((prev) => ({
        ...prev,
        ...(preset.direction ? { direction: preset.direction } : {}),
        ...(preset.age ? { childAge: `${preset.age} лет` } : {}),
        ...(preset.planName
          ? {
              selectedPlanBadge: `${preset.planName} (${
                billingCycle === 'module3' ? 'Модуль 3 мес −10%' : 'Помесячно'
              })`
            }
          : {})
      }));
    }

    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Кнопка «Запустить» в окне IDE
  const handleRunCode = () => {
    setTerminalVisible(true);
    setIsRunningCode(true);
    setTimeout(() => {
      setIsRunningCode(false);
      setRunCounter((c) => c + 1);
    }, 340);
  };

  // Копирование кода активной вкладки IDE
  const handleCopyCode = async () => {
    const raw = IDE_RAW_SNIPPETS[activeIdeTab];
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(raw);
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  // Форматирование цен с неразрывными тысячами (6 800)
  const formatRub = (value) => value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  // Активный сценарий конструктора точки старта
  const currentScenario =
    START_SCENARIOS.find((item) => item.id === activeScenarioId) || START_SCENARIOS[1];

  // Отфильтрованные проекты учеников
  const visibleProjects =
    projectCategory === 'all'
      ? STUDENT_PROJECTS
      : STUDENT_PROJECTS.filter((p) => p.category === projectCategory);

  // Валидация полей формы и обязательного чекбокса 152-ФЗ
  const validateLeadForm = () => {
    const nextErrors = {};

    if (!formState.parentName.trim() || formState.parentName.trim().length < 2) {
      nextErrors.parentName = 'Укажите имя родителя (минимум 2 символа)';
    }

    const cleanContact = formState.contact.trim();
    const isTelegramHandle = /^@[a-zA-Z0-9_]{3,32}$/.test(cleanContact) || /^[a-zA-Z][a-zA-Z0-9_]{3,32}$/.test(cleanContact);
    const digitsCount = cleanContact.replace(/\D/g, '').length;
    if (!cleanContact || (!isTelegramHandle && digitsCount < 10)) {
      nextErrors.contact = 'Введите корректный телефон (+7...) или @username в Telegram';
    }

    if (!consentChecked) {
      nextErrors.consent =
        'Для отправки заявки необходимо отметить согласие на обработку персональных данных и условия Публичной оферты (152-ФЗ РФ)';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Отправка заявки напрямую в CRM школы на Amvera
  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateLeadForm()) return;

    setIsSending(true);
    const payload = {
      brand: BRAND_NAME,
      parentName: formState.parentName.trim(),
      contact: formState.contact.trim(),
      childAge: formState.childAge,
      direction: formState.direction,
      preferredChannel: formState.contactMethod,
      selectedPlan: formState.selectedPlanBadge || 'Не выбран (определим на диагностике)',
      consent152FZ: true,
      timestamp: new Date().toISOString()
    };

    try {
      const res = await fetch(CRM_LEAD_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      setIsSuccess(true);
    } catch {
      setSubmitError(
        'Не удалось отправить заявку на сервер CRM. Проверьте интернет или напишите нам напрямую в Telegram.'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-indigo-600 selection:text-white"
      style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      <style>{`
        .font-mono {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .ide-dots {
          background-image: radial-gradient(rgba(148, 163, 184, 0.11) 1px, transparent 1px);
          background-size: 18px 18px;
        }
      `}</style>

      {/* =====================================================================
          1) STICKY HEADER (ШАПКА)
      ===================================================================== */}
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-3">
          {/* Логотип с BRAND_NAME + бейдж 9–17 лет */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow-xs group-hover:bg-indigo-600 transition-colors">
              <Terminal className="w-4 h-4 text-emerald-400 group-hover:text-white transition-colors" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-950">
                {BRAND_NAME}
              </span>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                9–17 лет
              </span>
            </div>
          </button>

          {/* Десктопная навигация */}
          <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => navigateTo('track')}
              className="hover:text-slate-950 transition-colors cursor-pointer"
            >
              Трек обучения
            </button>
            <button
              type="button"
              onClick={() => navigateTo('exams')}
              className="inline-flex items-center gap-1.5 text-slate-900 hover:text-indigo-600 font-semibold transition-colors cursor-pointer"
            >
              <span>ОГЭ и ЕГЭ</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                8–11 кл
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('format')}
              className="hover:text-slate-950 transition-colors cursor-pointer"
            >
              Как проходят уроки
            </button>
            <button
              type="button"
              onClick={() => navigateTo('pricing')}
              className="hover:text-slate-950 transition-colors cursor-pointer"
            >
              Тарифы
            </button>
            <button
              type="button"
              onClick={() => navigateTo('teacher')}
              className="hover:text-slate-950 transition-colors cursor-pointer"
            >
              О преподавателе
            </button>
            <button
              type="button"
              onClick={() => navigateTo('faq')}
              className="hover:text-slate-950 transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </nav>

          {/* CTA + кнопка мобильного меню */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigateTo('lead-form')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white text-sm font-semibold transition-all shadow-xs cursor-pointer"
            >
              <span>Бесплатная диагностика</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Меню навигации"
              className="xl:hidden p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Раскрывающееся мобильное бургер-меню */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-5 space-y-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => navigateTo('track')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Трек обучения
            </button>
            <button
              type="button"
              onClick={() => navigateTo('exams')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 flex items-center justify-between"
            >
              <span>ОГЭ и ЕГЭ по информатике</span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-indigo-200">
                8–11 кл.
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('format')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Как проходят уроки
            </button>
            <button
              type="button"
              onClick={() => navigateTo('pricing')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Тарифы
            </button>
            <button
              type="button"
              onClick={() => navigateTo('teacher')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              О преподавателе
            </button>
            <button
              type="button"
              onClick={() => navigateTo('faq')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              FAQ
            </button>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigateTo('lead-form')}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Бесплатная диагностика</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          2) HERO-СЕКЦИЯ (ПЕРВЫЙ ЭКРАН + НАСТОЯЩЕЕ ИНТЕРАКТИВНОЕ ОКНО IDE)
      ===================================================================== */}
      <section className="relative overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-24 border-b border-slate-200 bg-gradient-to-b from-white via-slate-50 to-slate-100/60">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-1/4 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-8 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Левая часть: тексты и CTA */}
            <div className="lg:col-span-6 space-y-5">
              {/* Бейдж над заголовком */}
              <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-mono text-[11px] sm:text-xs font-medium text-slate-700">
                  Индивидуальный подбор программы • Для новичков и продолжающих • Курсы ОГЭ и КЕГЭ
                </span>
              </div>

              {/* Главный заголовок */}
              <h1 className="text-2xl sm:text-4xl lg:text-[38px] font-extrabold tracking-tight text-slate-950 leading-[1.16]">
                Онлайн-школа программирования для школьников 9–17 лет:{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600">
                  от базы Python до реальных IT-проектов, олимпиад и высоких баллов на ОГЭ / ЕГЭ
                </span>
              </h1>

              {/* Подзаголовок */}
              <p className="text-base sm:text-[17px] text-slate-600 leading-relaxed">
                Живые занятия в мини-группах по 3–5 человек по уровню или 1-на-1. Программа
                подбирается индивидуально: если ребенок уже знаком с базой или старше 10–11 лет —{' '}
                <strong className="text-slate-900 font-semibold underline decoration-indigo-500/70 decoration-2 underline-offset-3">
                  Scratch пропускаем
                </strong>{' '}
                и сразу переходим к настоящему коду и алгоритмам.
              </p>

              {/* Тезисы-буллеты под подзаголовком */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-start gap-3 bg-white/90 border border-slate-200 rounded-2xl p-3.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                    <FastForward className="w-4 h-4" />
                  </div>
                  <p className="text-sm text-slate-700 leading-snug">
                    <strong className="text-slate-950">Никакой уравниловки:</strong> стартуем с
                    реального уровня ученика без повтора знакомых тем.
                  </p>
                </div>

                <div className="flex items-start gap-3 bg-white/90 border border-slate-200 rounded-2xl p-3.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <p className="text-sm text-slate-700 leading-snug">
                    <strong className="text-slate-950">Отдельные целевые курсы</strong> подготовки к
                    ОГЭ (8–9 кл.) и КЕГЭ (10–11 кл.) по информатике.
                  </p>
                </div>
              </div>

              {/* Главная кнопка CTA + микро-подпись */}
              <div className="pt-2 space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('lead-form')}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm sm:text-base shadow-lg shadow-indigo-600/20 transition-all active:scale-[0.99] cursor-pointer"
                  >
                    <span>Записаться на бесплатный урок-диагностику</span>
                    <ArrowRight className="w-5 h-5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('exams')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <span>Курсы ОГЭ и ЕГЭ</span>
                  </button>
                </div>

                <p className="font-mono text-xs text-slate-500 leading-relaxed">
                  45 минут онлайн • Проверим уровень, пропустим лишнее и составим личный план •{' '}
                  <span className="text-emerald-700 font-semibold">Бесплатно</span>
                </p>
              </div>
            </div>

            {/* Правая часть: НАСТОЯЩЕЕ ИНТЕРАКТИВНОЕ ОКНО IDE (VS Code / PyCharm #0D1117) */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#0D1117] border border-slate-800 shadow-2xl overflow-hidden text-slate-200">
                {/* Верхняя панель вкладок IDE + кнопки Копировать и Запустить */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-[#161B22] border-b border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="hidden sm:flex items-center gap-1.5 mr-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                    </div>

                    {/* Вкладка 1: bot.py */}
                    <button
                      type="button"
                      onClick={() => setActiveIdeTab('bot.py')}
                      className={`font-mono text-[11px] sm:text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                        activeIdeTab === 'bot.py'
                          ? 'bg-[#0D1117] text-white border border-slate-700 shadow-2xs'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>bot.py</span>
                    </button>

                    {/* Вкладка 2: olymp.py */}
                    <button
                      type="button"
                      onClick={() => setActiveIdeTab('olymp.py')}
                      className={`font-mono text-[11px] sm:text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                        activeIdeTab === 'olymp.py'
                          ? 'bg-[#0D1117] text-white border border-slate-700 shadow-2xs'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>olymp.py</span>
                    </button>

                    {/* Вкладка 3: kege_27.py */}
                    <button
                      type="button"
                      onClick={() => setActiveIdeTab('kege_27.py')}
                      className={`font-mono text-[11px] sm:text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                        activeIdeTab === 'kege_27.py'
                          ? 'bg-[#0D1117] text-white border border-slate-700 shadow-2xs'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>kege_27.py</span>
                    </button>
                  </div>

                  {/* Действия IDE: Копировать + Запустить */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      title="Скопировать код"
                      className="font-mono text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span className="hidden sm:inline">Копировать</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleRunCode}
                      className="font-mono text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                      <span>{isRunningCode ? 'Запуск...' : 'Запустить'}</span>
                    </button>
                  </div>
                </div>

                {/* Подпись трека активного файла */}
                <div className="px-4 py-1.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                  <span>
                    {activeIdeTab === 'bot.py' &&
                      'Промышленная разработка • aiogram 3 + aiosqlite (SQLite)'}
                    {activeIdeTab === 'olymp.py' &&
                      'Олимпиадный трек • Бинарный поиск по ответу за O(N log X)'}
                    {activeIdeTab === 'kege_27.py' &&
                      'КЕГЭ №27 Файл B • Префиксные суммы по модулю K=89 за O(N)'}
                  </span>
                  <span className="text-slate-500">Python 3.12 • UTF-8</span>
                </div>

                {/* Область кода с номерами строк и подсветкой синтаксиса */}
                <div className="p-3.5 sm:p-4 overflow-x-auto font-mono text-[11.5px] sm:text-[12.2px] leading-[1.55] ide-dots">
                  {activeIdeTab === 'bot.py' && (
                    <div className="min-w-[475px] space-y-0.5">
                      <div className="flex"><span className="w-7 text-slate-600 select-none">01</span><span><span className="text-purple-400">from</span> <span className="text-sky-300">aiogram</span> <span className="text-purple-400">import</span> Router, types</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">02</span><span><span className="text-purple-400">from</span> <span className="text-sky-300">aiogram.filters</span> <span className="text-purple-400">import</span> Command</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">03</span><span><span className="text-purple-400">import</span> <span className="text-sky-300">aiosqlite</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">04</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">05</span><span>router = <span className="text-amber-300">Router</span>()</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">06</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">07</span><span className="text-amber-300">@router.message(Command(&quot;deadlines&quot;))</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">08</span><span><span className="text-purple-400">async def</span> <span className="text-sky-400">cmd_deadlines</span>(message: types.Message) -&gt; <span className="text-purple-400">None</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">09</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">async with</span> aiosqlite.connect(<span className="text-emerald-300">&quot;school.db&quot;</span>) <span className="text-purple-400">as</span> db:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">10</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;cursor = <span className="text-purple-400">await</span> db.execute(</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">11</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-emerald-300">&quot;SELECT subject, due_date FROM tasks &quot;</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">12</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-emerald-300">&quot;WHERE user_id = ? AND done = 0 ORDER BY due_date LIMIT 5&quot;</span>,</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">13</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(message.from_user.id,),</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">14</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">15</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;rows = <span className="text-purple-400">await</span> cursor.fetchall()</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">16</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">17</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">if not</span> rows:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">18</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">await</span> message.answer(<span className="text-emerald-300">&quot;Активных дедлайнов нет — все задачи закрыты.&quot;</span>)</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">19</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">return</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">20</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">21</span><span>&nbsp;&nbsp;&nbsp;&nbsp;lines = [<span className="text-emerald-300">f&quot;• &#123;subj&#125; — до &#123;due&#125;&quot;</span> <span className="text-purple-400">for</span> subj, due <span className="text-purple-400">in</span> rows]</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">22</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">await</span> message.answer(<span className="text-emerald-300">&quot;Ближайшие сдачи:\n&quot;</span> + <span className="text-emerald-300">&quot;\n&quot;</span>.join(lines))</span></div>
                    </div>
                  )}

                  {activeIdeTab === 'olymp.py' && (
                    <div className="min-w-[475px] space-y-0.5">
                      <div className="flex"><span className="w-7 text-slate-600 select-none">01</span><span><span className="text-purple-400">import</span> <span className="text-sky-300">sys</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">02</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">03</span><span><span className="text-purple-400">def</span> <span className="text-sky-400">can_place</span>(coords: list[int], k: int, min_dist: int) -&gt; bool:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">04</span><span>&nbsp;&nbsp;&nbsp;&nbsp;placed, last = <span className="text-amber-300">1</span>, coords[<span className="text-amber-300">0</span>]</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">05</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">for</span> x <span className="text-purple-400">in</span> coords[<span className="text-amber-300">1</span>:]:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">06</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">if</span> x - last &gt;= min_dist:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">07</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;placed += <span className="text-amber-300">1</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">08</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;last = x</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">09</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">if</span> placed &gt;= k:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">10</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">return True</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">11</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">return False</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">12</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">13</span><span><span className="text-purple-400">def</span> <span className="text-sky-400">solve</span>() -&gt; <span className="text-purple-400">None</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">14</span><span>&nbsp;&nbsp;&nbsp;&nbsp;data = <span className="text-amber-200">list</span>(<span className="text-amber-200">map</span>(int, sys.stdin.read().split()))</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">15</span><span>&nbsp;&nbsp;&nbsp;&nbsp;n, k, coords = data[<span className="text-amber-300">0</span>], data[<span className="text-amber-300">1</span>], <span className="text-amber-200">sorted</span>(data[<span className="text-amber-300">2</span>:])</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">16</span><span>&nbsp;&nbsp;&nbsp;&nbsp;lo, hi = <span className="text-amber-300">0</span>, coords[-<span className="text-amber-300">1</span>] - coords[<span className="text-amber-300">0</span>] + <span className="text-amber-300">1</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">17</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">while</span> hi - lo &gt; <span className="text-amber-300">1</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">18</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;mid = (lo + hi) // <span className="text-amber-300">2</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">19</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">if</span> can_place(coords, k, mid):</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">20</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;lo = mid</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">21</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">else</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">22</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;hi = mid</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">23</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-amber-200">print</span>(lo)</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">24</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">25</span><span><span className="text-purple-400">if</span> __name__ == <span className="text-emerald-300">&quot;__main__&quot;</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">26</span><span>&nbsp;&nbsp;&nbsp;&nbsp;solve()</span></div>
                    </div>
                  )}

                  {activeIdeTab === 'kege_27.py' && (
                    <div className="min-w-[475px] space-y-0.5">
                      <div className="flex"><span className="w-7 text-slate-600 select-none">01</span><span>K = <span className="text-amber-300">89</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">02</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">03</span><span><span className="text-purple-400">def</span> <span className="text-sky-400">solve_file</span>(path: str) -&gt; int:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">04</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">with</span> <span className="text-amber-200">open</span>(path) <span className="text-purple-400">as</span> f:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">05</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;n = <span className="text-amber-200">int</span>(f.readline())</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">06</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;min_pref: list[int | <span className="text-purple-400">None</span>] = [<span className="text-purple-400">None</span>] * K</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">07</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;min_pref[<span className="text-amber-300">0</span>] = <span className="text-amber-300">0</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">08</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;pref, best_sum = <span className="text-amber-300">0</span>, <span className="text-amber-300">0</span></span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">09</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">10</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">for</span> _ <span className="text-purple-400">in</span> <span className="text-amber-200">range</span>(n):</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">11</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;pref += <span className="text-amber-200">int</span>(f.readline())</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">12</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;rem = pref % K</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">13</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">if</span> min_pref[rem] <span className="text-purple-400">is not None</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">14</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;best_sum = <span className="text-amber-200">max</span>(best_sum, pref - min_pref[rem])</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">15</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">else</span>:</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">16</span><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;min_pref[rem] = pref</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">17</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-purple-400">return</span> best_sum</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">18</span><span>&nbsp;</span></div>
                      <div className="flex"><span className="w-7 text-slate-600 select-none">19</span><span><span className="text-amber-200">print</span>(solve_file(<span className="text-emerald-300">&quot;27_A.txt&quot;</span>), solve_file(<span className="text-emerald-300">&quot;27_B.txt&quot;</span>))</span></div>
                    </div>
                  )}
                </div>

                {/* Нижняя панель терминала с реалистичным stdout и метриками времени/памяти */}
                {terminalVisible && (
                  <div className="bg-[#090D13] border-t border-slate-800 px-4 py-3 font-mono text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                      <span>TERMINAL • python3 {activeIdeTab} (run #{runCounter})</span>
                      <div className="flex items-center gap-3">
                        <span className="text-emerald-400 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {isRunningCode ? 'running...' : 'exit code 0'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTerminalVisible(false)}
                          className="text-slate-500 hover:text-slate-300 cursor-pointer"
                          title="Скрыть терминал"
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    {isRunningCode ? (
                      <div className="text-slate-400 py-2 text-[11px]">
                        Выполнение интерпретатором Python 3.12...
                      </div>
                    ) : activeIdeTab === 'bot.py' ? (
                      <div className="space-y-1 text-[11px] leading-relaxed">
                        <div className="text-slate-400">
                          INFO:aiogram.dispatcher:Start polling
                        </div>
                        <div className="text-sky-400">
                          Update: /deadlines from user_id=481920 | SQL query: 1.8 ms
                        </div>
                        <div className="text-emerald-400">
                          Ближайшие сдачи: • Информатика (КЕГЭ №27) — до 18.12 | • Алгоритмы на графах — до 20.12
                        </div>
                      </div>
                    ) : activeIdeTab === 'olymp.py' ? (
                      <div className="space-y-1 text-[11px] leading-relaxed">
                        <div className="text-slate-400">
                          Judge Runner • Binary search on answer O(N log X)
                        </div>
                        <div className="text-emerald-400 font-medium">
                          Test #14 (N = 100_000, K = 24_500): Answer = 38419 | Time: 46 ms | Memory: 11.2 MB | Verdict: OK (100/100)
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 text-[11px] leading-relaxed">
                        <div className="text-sky-400">
                          stdout: 184408 49182735491
                        </div>
                        <div className="text-emerald-400 font-medium">
                          27_A.txt (N = 950): 184408 | 27_B.txt (N = 2_500_000): 49182735491 | O(N) single pass • 0.64 sec • 2/2 первичных балла
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3) ИНТЕРАКТИВНАЯ КАРТА ТРЕКА И КОНСТРУКТОР ТОЧКИ СТАРТА (#track)
      ===================================================================== */}
      <section id="track" className="py-16 sm:py-24 bg-white border-b border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              // Индивидуальная траектория в {BRAND_NAME} • 9–17 лет
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
              Конструктор точки старта и карта трека на 2+ года
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Программа подбирается строго под возраст и текущий опыт ребенка. Выберите сценарий
              ниже, чтобы увидеть, с какого модуля начнется обучение:
            </p>
          </div>

          {/* ИНТЕРАКТИВНЫЙ «КОНСТРУКТОР ТОЧКИ СТАРТА» (4 СЦЕНАРИЯ) */}
          <div className="rounded-3xl bg-slate-950 text-white border border-slate-800 p-5 sm:p-7 mb-12 shadow-xl">
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400 mb-4">
              <Sliders className="w-4 h-4" />
              <span>КОНСТРУКТОР ТОЧКИ СТАРТА — ВЫБЕРИТЕ СИТУАЦИЮ УЧЕНИКА:</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              {START_SCENARIOS.map((item) => {
                const isSelected = item.id === activeScenarioId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveScenarioId(item.id)}
                    className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20'
                        : 'bg-[#0D1117] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`font-mono text-[11px] font-semibold mb-1.5 ${
                        isSelected ? 'text-indigo-100' : 'text-indigo-400'
                      }`}
                    >
                      {item.badge}
                    </div>
                    <div className="font-bold text-sm leading-snug">{item.title}</div>
                  </button>
                );
              })}
            </div>

            {/* Вывод маршрута по выбранному сценарию */}
            <div className="rounded-2xl bg-[#0D1117] border border-slate-800 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`font-mono text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                      currentScenario.skipHighlight
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {currentScenario.skipTag}
                  </span>
                  <span className="font-bold text-sm sm:text-base text-white">
                    {currentScenario.route}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-3xl">
                  {currentScenario.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigateTo('lead-form', {
                    direction: currentScenario.formDirection,
                    age: currentScenario.suggestedAge
                  })
                }
                className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <span>Подобрать план на диагностике</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ДОРОЖНАЯ КАРТА (ROADMAP) С ПЕРЕКЛЮЧЕНИЕМ ЭТАПОВ */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950">
              Дорожная карта обучения (Roadmap)
            </h3>

            <div className="inline-flex flex-wrap p-1.5 rounded-xl bg-slate-100 border border-slate-200 self-start">
              {[
                { id: 'all', label: 'Все этапы' },
                { id: 'year1', label: 'Год 1: Фундамент и Python' },
                { id: 'year2', label: 'Год 2+: Развилка' },
                { id: 'exams', label: 'Отдельные треки ОГЭ / КЕГЭ' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoadmapStage(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    roadmapStage === tab.id
                      ? 'bg-white text-slate-950 shadow-2xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-8">
            {/* ГОД 1. Фундамент, логика и Python */}
            {(roadmapStage === 'all' || roadmapStage === 'year1') && (
              <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <span className="font-mono px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">
                      ГОД 1
                    </span>
                    <h4 className="text-xl sm:text-2xl font-bold text-slate-950">
                      Фундамент, логика и Python
                    </h4>
                  </div>
                  <span className="font-mono text-xs text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                    Знакомые темы пропускаем по результатам диагностики
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Карточка Scratch (4 колонки — компактная, с четкой пометкой пропуска) */}
                  <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-4">
                        <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-300 leading-snug">
                          Опционально для 9–10 лет • Пропускаем, если ребенок старше или уже знаком с базой
                        </span>
                        <Layers className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      </div>
                      <h5 className="text-lg font-bold text-slate-950 mb-2">
                        Вводный модуль Scratch
                      </h5>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Понимание циклов, условий, координат и событий через создание собственных
                        мини-игр без страха перед синтаксисом — только для младших новичков 9–10
                        лет перед переходом к Python.
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 font-mono text-[11px] text-emerald-700 font-semibold">
                      → С 11+ лет или с опытом сразу переходим к карточке справа
                    </div>
                  </div>

                  {/* Основная большая карточка База и практика Python (7 колонок) */}
                  <div className="lg:col-span-7 bg-white rounded-2xl border-2 border-indigo-200 p-6 sm:p-7 flex flex-col justify-between shadow-xs">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Основной старт для 11–17 лет и ступень после Scratch
                        </span>
                        <Terminal className="w-5 h-5 text-indigo-600 shrink-0" />
                      </div>
                      <h5 className="text-xl font-bold text-slate-950 mb-2.5">
                        База и практика Python
                      </h5>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        Взрослый текстовый код в профессиональной IDE: типы данных, условия, циклы,
                        коллекции (списки, словари, множества, кортежи), функции, работа с файлами,
                        отладка ошибок и первые самостоятельные консольные и графические проекты.
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-700">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100">Python 3.12</span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-100">Коллекции и функции</span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-100">Файлы и отладка</span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-100">Консольные и GUI-проекты</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ГОД 2+ (или сразу для продолжающих). Развилка по сильным сторонам */}
            {(roadmapStage === 'all' || roadmapStage === 'year2') && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono px-3 py-1 rounded-lg bg-slate-950 text-emerald-400 text-xs font-bold">
                    ГОД 2+ (ИЛИ СРАЗУ ДЛЯ ПРОДОЛЖАЮЩИХ)
                  </span>
                  <h4 className="text-xl sm:text-2xl font-bold text-slate-950">
                    Развилка по сильным сторонам ученика
                  </h4>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Направление 1: Олимпиадное программирование */}
                  <div className="rounded-3xl bg-[#0D1117] text-white border border-slate-800 p-6 sm:p-8 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-mono text-xs px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                          Направление 01 • Алгоритмы и БВИ
                        </span>
                        <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                      </div>
                      <h5 className="text-xl sm:text-2xl font-bold text-white mb-3">
                        Олимпиадное программирование
                      </h5>
                      <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-5">
                        Оценка асимптотики O(), бинарный поиск, метод двух указателей, динамическое
                        программирование, теория графов и структуры данных. Работа с системами
                        автопроверки (Codeforces / Яндекс.Контест) и подготовка к перечневым
                        олимпиадам — реальный шанс поступить в топ-вузы{' '}
                        <span className="text-amber-300 font-semibold">
                          БВИ (без вступительных испытаний)
                        </span>
                        .
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-800 flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-300">
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">O(N log N)</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">Бинпоиск и ДП</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">Графы</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">Codeforces / Яндекс.Контест</span>
                    </div>
                  </div>

                  {/* Направление 2: Промышленная разработка */}
                  <div className="rounded-3xl bg-[#0D1117] text-white border border-slate-800 p-6 sm:p-8 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-mono text-xs px-3 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                          Направление 02 • Продукты и GitHub
                        </span>
                        <FolderGit2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      </div>
                      <h5 className="text-xl sm:text-2xl font-bold text-white mb-3">
                        Промышленная разработка
                      </h5>
                      <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-5">
                        Создание реальных IT-продуктов: асинхронные Telegram-боты, клиент-серверные
                        веб-приложения, интеграция с внешними REST API, проектирование реляционных
                        баз данных и SQL, работа с системой контроля версий Git и сборка личного
                        портфолио проектов на GitHub.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-800 flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-300">
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">aiogram 3</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">FastAPI / REST</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">SQL и БД</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800/90">Git &amp; GitHub Portfolio</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ОТДЕЛЬНЫЕ ТРЕКИ (8–11 класс). Экзамены ОГЭ и КЕГЭ */}
            {(roadmapStage === 'all' || roadmapStage === 'exams') && (
              <div className="rounded-3xl bg-gradient-to-r from-indigo-50 via-white to-emerald-50/70 border-2 border-indigo-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-3xl">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-indigo-700 bg-indigo-100/80 px-3 py-1 rounded-full">
                    <GraduationCap className="w-4 h-4" />
                    <span>ОТДЕЛЬНЫЕ ТРЕКИ (8–11 КЛАСС) • БЕЗ ЛИШНИХ ОБЩИХ МОДУЛЕЙ</span>
                  </div>
                  <h4 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                    Целевые курсы подготовки к ОГЭ и КЕГЭ по информатике
                  </h4>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Самостоятельные экзаменационные потоки: стартуем с диагностического пробника по
                    кодификатору ФИПИ и системно готовим на оценку «5» (ОГЭ) или 85–95+ баллов (ЕГЭ).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('exams')}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <span>Перейти к программе ОГЭ и ЕГЭ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          4) ОТДЕЛЬНЫЙ КРУПНЫЙ РАЗДЕЛ: КУРСЫ ОГЭ И ЕГЭ ПО ИНФОРМАТИКЕ (#exams)
      ===================================================================== */}
      <section
        id="exams"
        className="py-16 sm:py-24 bg-slate-950 text-white border-b border-slate-900 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
              <Target className="w-4 h-4" />
              <span>// Самостоятельные экзаменационные курсы {BRAND_NAME}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
              Курсы подготовки к ОГЭ и ЕГЭ по информатике
            </h2>
            <p className="text-slate-300 mt-3 text-base sm:text-lg leading-relaxed">
              Можно записаться как на самостоятельный курс — не обязательно проходить базовые модули
              школы с первого года. Строим личный маршрут от текущего пробника до целевого балла.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            {/* Карточка 1: ОГЭ по информатике (8–9 класс) */}
            <div className="rounded-3xl bg-[#0D1117] border border-slate-800 p-6 sm:p-8 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Цель: уверенная «5» (19–21 балл)
                  </span>
                  <span className="font-mono text-xs text-slate-400">8–9 класс</span>
                </div>

                <h3 className="text-2xl font-extrabold text-white mb-4">
                  ОГЭ по информатике (8–9 класс)
                </h3>

                <ul className="space-y-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Разбор всех заданий актуальной демоверсии ФИПИ:
                      </strong>{' '}
                      математическая логика, графы, системы счисления, алгоритмы, практическая
                      работа с файлами и формулами в электронных таблицах.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Пишем задание 15.2 на настоящем Python вместо школьного Кумира
                      </strong>{' '}
                      — навык остается с учеником для профильного 10 класса, КЕГЭ и реальных задач.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Ежемесячные пробники с проверкой второй части
                      </strong>{' '}
                      по критериям экспертов и детальным разбором типичных ловушек на
                      невнимательность.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="font-mono text-xs text-slate-400">
                  Мини-группа по уровню или 1-на-1
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('lead-form', {
                      direction: 'Отдельный курс ОГЭ по информатике (8–9 кл.)',
                      age: 15
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  <span>Записаться на диагностику по ОГЭ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Карточка 2: ЕГЭ (КЕГЭ) по информатике (10–11 класс) */}
            <div className="rounded-3xl bg-gradient-to-b from-[#131B2E] to-[#0D1117] border-2 border-indigo-500/60 p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/40">
                    Цель: 85–95+ баллов для бюджета в IT-вуз
                  </span>
                  <span className="font-mono text-xs text-indigo-300">10–11 класс</span>
                </div>

                <h3 className="text-2xl font-extrabold text-white mb-4">
                  ЕГЭ (КЕГЭ) по информатике (10–11 класс)
                </h3>

                <ul className="space-y-4 text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Программное и аналитическое решение первой части на Python:
                      </strong>{' '}
                      <code className="font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded text-indigo-200">
                        itertools
                      </code>
                      , рекурсия с{' '}
                      <code className="font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded text-indigo-200">
                        @lru_cache
                      </code>
                      , обработка строк, маски IP-сетей (`ipaddress`), теория игр №19–21 — с
                      пониманием сути, а не заучиванием шаблонов, которые ломаются на реальном
                      экзамене.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Глубокая проработка сложных задач №24, 25, 26 и 27:
                      </strong>{' '}
                      эффективные алгоритмы за O(N) и O(N log N) для обработки больших файлов B на
                      2+ миллиона строк.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">
                        Полноценные компьютерные симуляции КЕГЭ (3 ч 55 мин)
                      </strong>{' '}
                      + личная матрица прогресса ученика по всем 27 номерам экзамена.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="font-mono text-xs text-slate-300">
                  Стартовый срез уровня по ФИПИ — бесплатно
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('lead-form', {
                      direction: 'Отдельный курс ЕГЭ / КЕГЭ по информатике (10–11 кл.)',
                      age: 16
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  <span>Записаться на диагностику по ЕГЭ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5) КАК УСТРОЕНЫ ЗАНЯТИЯ (#format — BENTO-СЕТКА ИЗ 5 КАРТОЧЕК)
      ===================================================================== */}
      <section id="format" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              // Методика и организация уроков
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
              Как проходят занятия в {BRAND_NAME}
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Пять принципов, благодаря которым подростки вовлечены в код, а родители видят
              измеримый прогресс каждый месяц.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {/* Карточка 1: Формат 100 минут с перерывом */}
            <div className="md:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-950 mb-2">
                  Формат 100 минут с перерывом
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  45 минут разбор новой темы и лайв-кодинг вместе с преподавателем + 10 минут
                  обязательный перерыв для отдыха глаз + 45 минут самостоятельная практика над своим
                  кодом и задачами.
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-10 gap-1.5 font-mono text-[11px]">
                <div className="col-span-4 rounded-xl bg-indigo-600 text-white px-2.5 py-2 text-center">
                  <div className="font-bold">45 мин</div>
                  <div className="text-[10px] text-indigo-100 truncate">Теория + Live</div>
                </div>
                <div className="col-span-2 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-200 px-1.5 py-2 text-center">
                  <div className="font-bold">10 м</div>
                  <div className="text-[10px] truncate">Отдых</div>
                </div>
                <div className="col-span-4 rounded-xl bg-slate-950 text-white px-2.5 py-2 text-center">
                  <div className="font-bold">45 мин</div>
                  <div className="text-[10px] text-slate-300 truncate">Практика кода</div>
                </div>
              </div>
            </div>

            {/* Карточка 2: Мини-группы 3–5 человек по уровню */}
            <div className="md:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-950 mb-2">
                  Мини-группы 3–5 человек по уровню
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Формируем группы не просто по возрасту в паспорте, а по реальному уровню и темпу
                  мышления. Преподаватель видит экран и код каждого ученика в реальном времени — в
                  отличие от потоковых школ на 12–15 детей.
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3">
                  <div className="font-bold text-emerald-950">{BRAND_NAME}: 3–5 чел.</div>
                  <div className="text-[11px] text-emerald-800 mt-1">
                    Ревью кода каждого на уроке
                  </div>
                </div>
                <div className="rounded-xl bg-slate-100 border border-slate-200 p-3">
                  <div className="font-bold text-slate-600">Поток: 12–15 чел.</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Общая лекция по презентации
                  </div>
                </div>
              </div>
            </div>

            {/* Карточка 3: Индивидуальная программа без воды */}
            <div className="md:col-span-2 bg-[#0D1117] text-white rounded-3xl border border-slate-800 p-6 flex flex-col justify-between shadow-sm">
              <div>
                <div className="w-10 h-10 rounded-xl bg-slate-800 text-emerald-400 flex items-center justify-center mb-4">
                  <FastForward className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">
                  Индивидуальная программа без воды
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Знаете Scratch или базу циклов — пропускаем и идем дальше. Никто не ждет отстающих
                  и не топчется на месте полгода ради растягивания курса.
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 font-mono text-[11px] text-emerald-400">
                ✓ Старт строго с актуального уровня
              </div>
            </div>

            {/* Карточка 4: Отчеты родителям каждый месяц */}
            <div className="md:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-950 mb-2">
                  Отчеты родителям каждый месяц
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Понятная обратная связь в мессенджер: какие темы освоили, какой проект собрали в
                  GitHub или на сколько баллов вырос пробник ОГЭ / ЕГЭ.
                </p>
              </div>

              <div className="mt-5 rounded-xl bg-slate-900 text-slate-200 p-3 text-[11px] border border-slate-800">
                <span className="font-mono text-[10px] text-emerald-400 block mb-1">
                  Ежемесячный отчет • {BRAND_NAME}
                </span>
                «Артем освоил SQL + aiogram, задеплоил бота; пробник КЕГЭ: 72 → 84 балла».
              </div>
            </div>

            {/* Карточка 5: Записи уроков и помощь с пропусками */}
            <div className="md:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                  <Video className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-950 mb-2">
                  Записи уроков и помощь с пропусками
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Если ребенок заболел, он получает запись занятия и индивидуальный мини-разбор темы
                  с ментором до следующего урока, чтобы не отстать от группы.
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between font-mono text-[11px] text-slate-600">
                <span>HD-запись + код урока</span>
                <span className="text-indigo-600 font-semibold">+ мини-разбор</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          6) ПРИМЕРЫ ПРОЕКТОВ И РЕЗУЛЬТАТОВ УЧЕНИКОВ (#projects)
      ===================================================================== */}
      <section id="projects" className="py-16 sm:py-24 bg-white border-b border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
                // Реальная практика вместо сухих слайдов
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
                Примеры проектов и результатов учеников
              </h2>
              <p className="text-slate-600 mt-3 text-base">
                Каждый модуль завершается рабочим кодом, решенным контестом или ростом балла в
                экзаменационном бланке.
              </p>
            </div>

            {/* Интерактивный фильтр направлений */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Все' },
                { id: 'dev', label: 'Промышленная разработка' },
                { id: 'olymp', label: 'Олимпиады' },
                { id: 'exams', label: 'ОГЭ / ЕГЭ' },
                { id: 'games', label: '2D-игры' }
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setProjectCategory(filter.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    projectCategory === filter.id
                      ? 'bg-slate-950 text-white border-slate-950 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleProjects.map((project) => (
              <div
                key={project.id}
                className="rounded-3xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all shadow-2xs"
              >
                {/* Консольный блок-превью проекта */}
                <div className="bg-[#0D1117] px-5 py-4 border-b border-slate-800 font-mono text-xs">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-2.5">
                    <span className="text-slate-200 font-semibold">{project.categoryLabel}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {project.age}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] leading-relaxed">
                    {project.terminalPreview.map((row, i) => (
                      <div
                        key={i}
                        className={
                          row.type === 'cmd'
                            ? 'text-sky-300'
                            : row.type === 'ok'
                            ? 'text-emerald-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {row.text}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Описание и стек */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-slate-950 mb-2">{project.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{project.learned}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {project.stack.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          7) БЛОК ПРО ОСНОВАТЕЛЯ И ВЕДУЩЕГО ПРЕПОДАВАТЕЛЯ (#teacher)
      ===================================================================== */}
      <section id="teacher" className="py-16 sm:py-24 bg-slate-950 text-white border-b border-slate-900 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Стильный технологичный плейсхолдер под живое фото */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#0D1117] border border-slate-800 p-6 sm:p-8 ide-dots">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 mb-5">
                  <span>LEAD MENTOR &amp; FOUNDER</span>
                  <span className="text-emerald-400">{BRAND_NAME}</span>
                </div>

                <div className="aspect-square max-h-80 mx-auto rounded-2xl border border-dashed border-slate-700 bg-slate-900/80 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center mb-4">
                    <Braces className="w-8 h-8 text-indigo-400" />
                  </div>
                  <div className="font-bold text-base text-white">
                    Основатель и ведущий преподаватель {BRAND_NAME}
                  </div>
                  <p className="font-mono text-xs text-slate-400 mt-2 max-w-xs leading-relaxed">
                    [Место под живое портретное фото основателя школы за рабочим ноутбуком]
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between font-mono text-xs text-slate-400">
                  <span>Лично проводит диагностику</span>
                  <span className="text-indigo-400">Python • Алгоритмы • ФИПИ</span>
                </div>
              </div>
            </div>

            {/* Цитата и 3 карточки фактов */}
            <div className="lg:col-span-7 space-y-6">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
                // О преподавателе
              </div>

              <blockquote className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white leading-snug">
                «Говорим с учениками на одном языке без школьного занудства, но требуем реального
                понимания каждой строчки кода. Если ученик уже знает базу — не тратим его время на
                Scratch и элементарные циклы, а сразу даем задачи, от которых растут мозги».
              </blockquote>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl bg-[#0D1117] border border-slate-800 p-5">
                  <div className="font-mono text-2xl font-extrabold text-emerald-400 mb-1.5">
                    4+ года
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    опыта индивидуального преподавания и менторства
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1117] border border-slate-800 p-5">
                  <div className="font-mono text-2xl font-extrabold text-indigo-400 mb-1.5">
                    2 года
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    ведения групп в профильных офлайн-школах программирования
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1117] border border-slate-800 p-5">
                  <div className="font-mono text-2xl font-extrabold text-amber-400 mb-1.5">
                    ОГЭ / ЕГЭ
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    целевая подготовка к ОГЭ, КЕГЭ и перечневым олимпиадам школьников
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          8) ТАРИФЫ И ФОРМАТЫ (#pricing)
      ===================================================================== */}
      <section id="pricing" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
                // Прозрачная оплата без банковских кредитов
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
                Тарифы и форматы обучения
              </h2>
              <p className="text-slate-600 mt-3 text-base">
                Тарифы действуют как для основных треков программирования и олимпиад, так и для
                отдельных курсов подготовки к ОГЭ и ЕГЭ по информатике.
              </p>
            </div>

            {/* Переключатель Помесячно / Модуль 3 месяца — скидка 10% */}
            <div className="inline-flex p-1.5 rounded-2xl bg-white border border-slate-200 shadow-2xs self-start">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-slate-950 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Помесячно
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('module3')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                  billingCycle === 'module3'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <span>Модуль 3 месяца — скидка 10%</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => {
              const discountedMonth = Math.round(plan.basePrice * 0.9);
              const activeMonthPrice =
                billingCycle === 'module3' ? discountedMonth : plan.basePrice;
              const moduleTotal = discountedMonth * 3;
              const moduleSavings = (plan.basePrice - discountedMonth) * 3;

              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all ${
                    plan.popular
                      ? 'bg-slate-950 text-white border-2 border-indigo-500 shadow-xl'
                      : 'bg-white text-slate-900 border border-slate-200 shadow-2xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`font-mono text-xs font-bold px-3 py-1 rounded-full ${
                          plan.popular
                            ? 'bg-indigo-500 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {plan.badge}
                      </span>
                      {plan.popular && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
                          <Sparkles className="w-3.5 h-3.5" />
                          Максимум результата
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-xl sm:text-2xl font-extrabold ${
                        plan.popular ? 'text-white' : 'text-slate-950'
                      }`}
                    >
                      {plan.name}
                    </h3>

                    <p
                      className={`text-sm mt-2 leading-relaxed ${
                        plan.popular ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {plan.description}
                    </p>

                    <div
                      className={`my-6 pb-6 border-b ${
                        plan.popular ? 'border-slate-800' : 'border-slate-100'
                      }`}
                    >
                      {billingCycle === 'module3' && (
                        <div className="font-mono text-xs line-through text-slate-400 mb-1">
                          {formatRub(plan.basePrice)} ₽/мес
                        </div>
                      )}

                      <div className="flex items-baseline gap-1.5">
                        <span className="font-mono text-3xl sm:text-4xl font-extrabold tracking-tight">
                          {formatRub(activeMonthPrice)} ₽
                        </span>
                        <span
                          className={`text-sm ${
                            plan.popular ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          /мес
                        </span>
                      </div>

                      {billingCycle === 'module3' ? (
                        <div
                          className={`font-mono text-xs mt-2 ${
                            plan.popular ? 'text-emerald-400' : 'text-emerald-700 font-medium'
                          }`}
                        >
                          Сумма за модуль: {formatRub(moduleTotal)} ₽ • Выгода{' '}
                          {formatRub(moduleSavings)} ₽
                        </div>
                      ) : (
                        <div
                          className={`font-mono text-xs mt-2 ${
                            plan.popular ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          Оплата за 4 недели • Официальный чек ФНС
                        </div>
                      )}
                    </div>

                    <ul className="space-y-3 text-sm">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              plan.popular ? 'text-indigo-400' : 'text-indigo-600'
                            }`}
                          />
                          <span className={plan.popular ? 'text-slate-200' : 'text-slate-700'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={() => navigateTo('lead-form', { planName: plan.name })}
                      className={`w-full py-3.5 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        plan.popular
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25'
                          : 'bg-slate-950 hover:bg-indigo-600 text-white'
                      }`}
                    >
                      <span>Выбрать и записаться на диагностику</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          9) КАК ПРОХОДИТ БЕСПЛАТНЫЙ УРОК-ДИАГНОСТИКА (#diagnostics — 45 МИНУТ)
      ===================================================================== */}
      <section
        id="diagnostics"
        className="py-16 sm:py-24 bg-white border-b border-slate-200 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              // 3 шага по таймингу • Всего 45 минут онлайн
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
              Как проходит бесплатный урок-диагностика
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Никаких навязчивых менеджеров по продажам — встречу ведет преподаватель, чтобы точно
              определить уровень и составить честный план обучения.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Шаг 1 */}
            <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-7">
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-slate-950 text-white">
                  ШАГ 1
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                  10 минут
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-950 mb-2">
                Знакомство без стресса
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Узнаем интересы школьника, прошлый опыт в коде и математике (кружки, Scratch,
                самостоятельный Python) или целевой балл на предстоящем ОГЭ / ЕГЭ.
              </p>
            </div>

            {/* Шаг 2 */}
            <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-7">
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-indigo-600 text-white">
                  ШАГ 2
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                  25 минут
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-950 mb-2">
                Практика в реальном времени
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Решаем логические задачи или пишем рабочий код на Python (либо мини-срез по ФИПИ для
                ОГЭ/ЕГЭ), чтобы точно определить стартовый уровень и не повторять уже изученное.
              </p>
            </div>

            {/* Шаг 3 */}
            <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 sm:p-7">
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-emerald-600 text-white">
                  ШАГ 3
                </span>
                <span className="font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                  10 минут
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-950 mb-2">
                Встреча с родителем
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Даем честную оценку знаний, показываем персональный план (с пропуском Scratch и
                базы, если ребенок готов идти дальше) и рекомендуем оптимальную группу или формат.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          10) FAQ (#faq — РАСКРЫВАЮЩИЙСЯ АККОРДЕОН НА 6 ВОПРОСОВ)
      ===================================================================== */}
      <section id="faq" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200 scroll-mt-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              // Ответы на частые вопросы
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950">
              FAQ для родителей и учеников
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const expanded = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(expanded ? -1 : idx)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-slate-950">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                        expanded ? 'rotate-180 text-indigo-600' : ''
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-5 sm:px-6 pb-5 pt-3.5 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          11) ФОРМА ЗАПИСИ НА БЕСПЛАТНУЮ ДИАГНОСТИКУ + 152-ФЗ РФ (#lead-form)
      ===================================================================== */}
      <section id="lead-form" className="py-16 sm:py-24 bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-slate-950 text-white border border-slate-800 overflow-hidden shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Левая информационная колонка */}
              <div className="lg:col-span-5 p-6 sm:p-10 bg-gradient-to-br from-slate-950 via-[#0D1117] to-indigo-950/75 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs px-3 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                    Школьники 9–17 лет • 45 минут • Бесплатно
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-5">
                    Запишитесь на бесплатный урок-диагностику в {BRAND_NAME}
                  </h2>

                  <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed">
                    Проверим реальный уровень в коде или по кодификатору ФИПИ, пропустим уже
                    знакомые модули (и Scratch для ребят с опытом или 11+ лет) и составим личный
                    маршрут обучения.
                  </p>

                  <div className="mt-8 space-y-3.5 text-sm text-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4 text-emerald-400" />
                      </div>
                      <span>Точный подбор группы по уровню или 1-на-1</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                        <Cpu className="w-4 h-4 text-indigo-400" />
                      </div>
                      <span>Практика на Python или срез по ОГЭ / КЕГЭ</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-sky-400" />
                      </div>
                      <span>Никаких обязательств оплачивать курс сразу</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800 font-mono text-xs text-slate-400">
                  Ответ в мессенджере в течение 30 минут (10:00–21:00 МСК)
                </div>
              </div>

              {/* Правая колонка: форма заявки */}
              <div className="lg:col-span-7 p-6 sm:p-10 bg-white text-slate-900">
                {isSuccess ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10 px-3">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-5">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-slate-950">
                      Заявка принята!
                    </h3>
                    <p className="text-slate-600 text-sm sm:text-base mt-2.5 max-w-md leading-relaxed">
                      Заявка принята! Напишите нам в Telegram или дождитесь сообщения в течение 30
                      минут.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href={TELEGRAM_CONTACT_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
                      >
                        <Send className="w-4 h-4" />
                        <span>Написать нам в Telegram</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSuccess(false);
                          setConsentChecked(false);
                          setFormState((prev) => ({
                            ...prev,
                            parentName: '',
                            contact: ''
                          }));
                        }}
                        className="px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium cursor-pointer"
                      >
                        Отправить еще одну заявку
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleLeadSubmit} noValidate className="space-y-4">
                    {/* Бейдж выбранного тарифа с возможностью сбросить */}
                    {formState.selectedPlanBadge && (
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs sm:text-sm text-indigo-950">
                        <div className="flex items-center gap-2 font-medium">
                          <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span>
                            Выбранный тариф: <strong>{formState.selectedPlanBadge}</strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({ ...prev, selectedPlanBadge: '' }))
                          }
                          className="text-xs font-mono text-indigo-700 hover:text-indigo-950 underline cursor-pointer shrink-0"
                        >
                          Сбросить
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Имя родителя */}
                      <div>
                        <label
                          htmlFor="leadParentName"
                          className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
                        >
                          Имя родителя *
                        </label>
                        <input
                          id="leadParentName"
                          type="text"
                          required
                          value={formState.parentName}
                          onChange={(e) => {
                            setFormState({ ...formState, parentName: e.target.value });
                            if (errors.parentName) {
                              setErrors({ ...errors, parentName: undefined });
                            }
                          }}
                          placeholder="Например, Анна"
                          className={`w-full px-4 py-3 rounded-xl border text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                            errors.parentName
                              ? 'border-rose-400 focus:ring-rose-100'
                              : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                          }`}
                        />
                        {errors.parentName && (
                          <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.parentName}</span>
                          </p>
                        )}
                      </div>

                      {/* Возраст ребенка — СТРОГО 9–17 ЛЕТ */}
                      <div>
                        <label
                          htmlFor="leadChildAge"
                          className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
                        >
                          Возраст ребенка *
                        </label>
                        <select
                          id="leadChildAge"
                          value={formState.childAge}
                          onChange={(e) =>
                            setFormState({ ...formState, childAge: e.target.value })
                          }
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                        >
                          {[
                            '9 лет',
                            '10 лет',
                            '11 лет',
                            '12 лет',
                            '13 лет',
                            '14 лет',
                            '15 лет',
                            '16 лет',
                            '17 лет'
                          ].map((ageLabel) => (
                            <option key={ageLabel} value={ageLabel}>
                              {ageLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Телефон или @username в Telegram */}
                    <div>
                      <label
                        htmlFor="leadContact"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
                      >
                        Телефон или @username в Telegram *
                      </label>
                      <input
                        id="leadContact"
                        type="text"
                        required
                        value={formState.contact}
                        onChange={(e) => {
                          setFormState({ ...formState, contact: e.target.value });
                          if (errors.contact) {
                            setErrors({ ...errors, contact: undefined });
                          }
                        }}
                        placeholder="+7 (999) 123-45-67 или @username"
                        className={`w-full px-4 py-3 rounded-xl border text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                          errors.contact
                            ? 'border-rose-400 focus:ring-rose-100'
                            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                        }`}
                      />
                      {errors.contact && (
                        <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.contact}</span>
                        </p>
                      )}
                    </div>

                    {/* Направление / цель */}
                    <div>
                      <label
                        htmlFor="leadDirection"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5"
                      >
                        Направление / цель
                      </label>
                      <select
                        id="leadDirection"
                        value={formState.direction}
                        onChange={(e) =>
                          setFormState({ ...formState, direction: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                      >
                        <option value="Подобрать программу на диагностике">
                          Подобрать программу на диагностике
                        </option>
                        <option value="Программирование с нуля (9–17 лет)">
                          Программирование с нуля (9–17 лет)
                        </option>
                        <option value="Для продолжающих (пропускаем Scratch / базу)">
                          Для продолжающих (пропускаем Scratch / базу)
                        </option>
                        <option value="Отдельный курс ОГЭ по информатике (8–9 кл.)">
                          Отдельный курс ОГЭ по информатике (8–9 кл.)
                        </option>
                        <option value="Отдельный курс ЕГЭ / КЕГЭ по информатике (10–11 кл.)">
                          Отдельный курс ЕГЭ / КЕГЭ по информатике (10–11 кл.)
                        </option>
                        <option value="Олимпиадное программирование">
                          Олимпиадное программирование
                        </option>
                      </select>
                    </div>

                    {/* Предпочтительный способ связи */}
                    <div>
                      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                        Предпочтительный способ связи
                      </span>
                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { id: 'Telegram', icon: Send },
                          { id: 'WhatsApp', icon: MessageCircle },
                          { id: 'Позвонить', icon: Phone }
                        ].map((method) => {
                          const Icon = method.icon;
                          const selected = formState.contactMethod === method.id;
                          return (
                            <button
                              key={method.id}
                              type="button"
                              onClick={() =>
                                setFormState({ ...formState, contactMethod: method.id })
                              }
                              className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-slate-950 text-white border-slate-950 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{method.id}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {submitError && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* КНОПКА ОТПРАВКИ ФОРМЫ */}
                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={isSending}
                        className={`w-full py-4 px-6 rounded-2xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                          consentChecked
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20 active:scale-[0.99]'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <span>
                          {isSending
                            ? 'Отправляем...'
                            : 'Записаться на бесплатный урок-диагностику'}
                        </span>
                        {!isSending && <ArrowRight className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* НЕПОСРЕДСТВЕННО ПОД КНОПКОЙ ОТПРАВКИ: ЧЕКБОКС 152-ФЗ (по умолчанию НЕ отмечен) */}
                    <div
                      className={`p-3.5 rounded-2xl border transition-colors ${
                        errors.consent
                          ? 'bg-rose-50/80 border-rose-300'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <label className="flex items-start gap-3 cursor-pointer select-none">
                        <span className="relative flex items-center justify-center mt-0.5">
                          <input
                            type="checkbox"
                            checked={consentChecked}
                            onChange={(e) => {
                              setConsentChecked(e.target.checked);
                              if (e.target.checked && errors.consent) {
                                setErrors({ ...errors, consent: undefined });
                              }
                            }}
                            className="sr-only"
                          />
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                              consentChecked
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : errors.consent
                                ? 'bg-white border-rose-500'
                                : 'bg-white border-slate-300 hover:border-indigo-500'
                            }`}
                          >
                            {consentChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                        </span>

                        <span className="text-xs text-slate-600 leading-relaxed">
                          Я даю согласие на обработку персональных данных и соглашаюсь с{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveLegalModal('privacy');
                            }}
                            className="text-indigo-600 hover:text-indigo-800 underline underline-offset-2 font-semibold cursor-pointer"
                          >
                            Политикой конфиденциальности
                          </button>{' '}
                          и{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveLegalModal('offer');
                            }}
                            className="text-indigo-600 hover:text-indigo-800 underline underline-offset-2 font-semibold cursor-pointer"
                          >
                            Публичной офертой
                          </button>
                          .
                        </span>
                      </label>

                      {errors.consent && (
                        <p className="mt-2 text-xs font-medium text-rose-700 flex items-start gap-1.5 pl-8">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{errors.consent}</span>
                        </p>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          12) FOOTER (ПОДВАЛ)
      ===================================================================== */}
      <footer className="bg-[#0D1117] text-slate-400 border-t border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-slate-800">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-800 text-emerald-400 flex items-center justify-center">
                  <Terminal className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-lg text-white tracking-tight">
                  {BRAND_NAME}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  9–17 лет
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                Онлайн-школа программирования и подготовки к ОГЭ/ЕГЭ по информатике для школьников
                9–17 лет.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
              <a
                href={TELEGRAM_CONTACT_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 text-xs sm:text-sm font-medium transition-colors"
              >
                <Send className="w-4 h-4 text-sky-400" />
                <span>Telegram школы</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </a>

              <button
                type="button"
                onClick={() => setActiveLegalModal('offer')}
                className="text-xs sm:text-sm text-slate-400 hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
              >
                Публичная оферта
              </button>

              <button
                type="button"
                onClick={() => setActiveLegalModal('privacy')}
                className="text-xs sm:text-sm text-slate-400 hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
              >
                Политика конфиденциальности
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 font-mono">
            <div>ИП / Самозанятый [ФИО], ИНН [000000000000]</div>
            <div>
              © {new Date().getFullYear()} {BRAND_NAME}. Все права защищены.
            </div>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          МОДАЛЬНЫЕ ОКНА ЮРИДИЧЕСКИХ ДОКУМЕНТОВ (152-ФЗ РФ / ПУБЛИЧНАЯ ОФЕРТА)
      ===================================================================== */}
      {activeLegalModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveLegalModal(null)}
        >
          <div
            className="bg-white text-slate-900 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
              <div>
                <div className="font-mono text-[11px] text-indigo-600 font-semibold">
                  ДОКУМЕНТ • {BRAND_NAME}
                </div>
                <h3 className="text-lg font-bold text-slate-950">
                  {activeLegalModal === 'privacy'
                    ? 'Политика конфиденциальности и обработки персональных данных (152-ФЗ)'
                    : 'Публичная оферта на оказание образовательных услуг'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                aria-label="Закрыть модальное окно"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-600 leading-relaxed">
              {activeLegalModal === 'privacy' ? (
                <>
                  <p className="text-xs font-mono bg-amber-50 text-amber-900 border border-amber-200 rounded-xl p-3">
                    Шаблон Политики конфиденциальности по Федеральному закону РФ № 152-ФЗ. Перед
                    публикацией укажите ФИО, ИНН и контактный e-mail Оператора.
                  </p>
                  <p>
                    <strong>1. Общие положения.</strong> Настоящая Политика определяет порядок
                    обработки и защиты персональных данных пользователей сайта онлайн-школы{' '}
                    <strong>{BRAND_NAME}</strong> (Оператор: ИП / Самозанятый [ФИО], ИНН
                    [000000000000]) в соответствии с ФЗ РФ от 27.07.2006 № 152-ФЗ «О персональных
                    данных».
                  </p>
                  <p>
                    <strong>2. Перечень обрабатываемых данных.</strong> Оператор обрабатывает
                    данные, добровольно заполненные родителем (законным представителем) школьника
                    9–17 лет в форме записи: имя родителя, контактный телефон или имя пользователя в
                    Telegram, возраст ребенка, интересующее направление обучения и выбранный способ
                    связи.
                  </p>
                  <p>
                    <strong>3. Цели обработки персональных данных.</strong> Связь с родителем для
                    согласования и проведения бесплатного онлайн-урока диагностики в{' '}
                    <strong>{BRAND_NAME}</strong>, подбор индивидуальной образовательной траектории
                    (программирование, олимпиадный трек, курсы ОГЭ / ЕГЭ), заключение и исполнение
                    Публичной оферты.
                  </p>
                  <p>
                    <strong>4. Хранение и отзыв согласия.</strong> Обработка и хранение данных
                    осуществляются с соблюдением требований законодательства РФ. Субъект
                    персональных данных вправе в любой момент отозвать согласие, направив запрос
                    Оператору по контактам, указанным на сайте <strong>{BRAND_NAME}</strong>.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-mono bg-amber-50 text-amber-900 border border-amber-200 rounded-xl p-3">
                    Шаблон Публичной оферты для онлайн-школы {BRAND_NAME}. Перед запуском заполните
                    реквизиты Исполнителя.
                  </p>
                  <p>
                    <strong>1. Предмет оферты.</strong> Исполнитель (ИП / Самозанятый [ФИО], ИНН
                    [000000000000], проект <strong>{BRAND_NAME}</strong>) обязуется оказывать
                    дистанционные образовательные услуги по обучению программированию и подготовке к
                    ОГЭ / ЕГЭ по информатике для школьников 9–17 лет, а Заказчик (родитель / законный
                    представитель) — оплачивать услуги на условиях выбранного тарифа.
                  </p>
                  <p>
                    <strong>2. Вводная диагностика и подбор программы.</strong> Первый онлайн-урок
                    диагностика (45 минут) проводится бесплатно. По его итогам определяется реальный
                    уровень знаний ученика, согласуется индивидуальная точка старта (включая пропуск
                    начальных модулей при наличии базы) и формат обучения.
                  </p>
                  <p>
                    <strong>3. Порядок оплаты и чеки.</strong> Оплата производится безналичным путем
                    помесячно или за модуль из 3 месяцев (со скидкой 10%). После поступления оплаты
                    Заказчику формируется и направляется официальный электронный чек ФНС.
                  </p>
                  <p>
                    <strong>4. Пропуски занятий и возврат средств.</strong> При пропуске группового
                    занятия по уважительной причине ученику предоставляется запись урока и
                    индивидуальный мини-разбор темы с ментором. Возврат денежных средств за
                    непройденные уроки осуществляется в соответствии с законодательством РФ о защите
                    прав потребителей.
                  </p>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Закрыть документ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}