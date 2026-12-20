export const roles = ["Саппорт L1", "Саппорт L2", "Тимлид", "Head of Support"],
  staff = ["Анна Лис", "Игорь Петров", "Мария Ковач", "Дмитрий Орлов"],
  brands = ["NordBet", "LuckyFjord"],
  statuses = ["Новый", "В работе", "Ждёт игрока", "Эскалация", "Решён"],
  cats = [
    "Депозит",
    "Вывод",
    "Раунд или ставка",
    "Бонус",
    "KYC",
    "Аккаунт",
    "Ответственная игра",
  ],
  priorities = ["Высокий", "Средний", "Низкий"],
  providers = ["NovaPlay", "ReelForge", "AuroraLive"],
  games = [
    "Polar Rush",
    "Ember Vale",
    "Neon Crest",
    "Silver Peak",
    "Frost Circuit",
    "Solar Drift",
    "Hidden Tides",
  ];
const decimal = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const money = (n: number, p: Player) =>
  p.unit + "\u00a0" + decimal.format(n);
type Message = {
  who: string;
  time: string;
  text: string;
  en?: string;
  kind: string;
};
export const date = (n = 0) => formatDate(Date.now() - n * 60000);
export const formatDate = (timestamp: number) =>
  new Date(timestamp)
    .toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", "");
export function seed() {
  const players = [
    "Marta Kowalska",
    "Erik Lindqvist",
    "Tomás Rivera",
    "Aiko Tanaka",
    "Jonas Weber",
    "Sofia Rossi",
    "Lukas Berg",
    "Emma Nielsen",
    "Adam Nowak",
    "Lena Fischer",
    "Emil Hansen",
    "Julia Novak",
    "Marco Bianchi",
    "Liv Olsen",
    "Hugo Martin",
    "Nora Bergman",
    "Pablo Diaz",
    "Ella Wilson",
    "Max Braun",
    "Iris Smit",
  ].map((name, i) => ({
    name,
    i,
    id:
      "P-" +
      [
        100482, 100731, 100296, 100915, 100158, 100612, 100385, 100742, 100324,
        100822, 101001, 101002, 101003, 101004, 101005, 101006, 101007, 101008,
        101009, 101010,
      ][i],
    country: [
      "Польша",
      "Швеция",
      "Испания",
      "Нидерланды",
      "Германия",
      "Италия",
      "Норвегия",
      "Дания",
      "Польша",
      "Австрия",
      "Дания",
      "Чехия",
      "Италия",
      "Норвегия",
      "Франция",
      "Швеция",
      "Испания",
      "Ирландия",
      "Германия",
      "Нидерланды",
    ][i],
    brand: brands[i % 2],
    vip: [
      "Gold",
      "",
      "Platinum",
      "",
      "",
      "Silver",
      "",
      "Gold",
      "",
      "",
      "Silver",
      "",
      "Gold",
      "",
      "",
      "Platinum",
      "",
      "Silver",
      "",
      "",
    ][i],
    kyc: i === 3 ? "На проверке" : "Пройден",
    blocked: i === 1,
    email: name.toLowerCase().replace(" ", ".") + "@example.com",
    phone: "+4670000" + (3030 + i),
    cash: i ? 125 * i + 19 : 342.1,
    bonus: 50,
    unit: i === 1 ? "SEK" : "€",
    notes: [
      {
        pinned: true,
        text:
          [
            "Предпочитает общение по почте.",
            "Самоисключение до 30.06.2027",
            "Проверять условия VIP-акций",
          ][i] || "Язык общения — английский.",
      },
    ],
  }));
  const tickets = [
    "Не пришёл выигрыш",
    "Задержка вывода средств",
    "Блокировка аккаунта",
    "Не зачислен депозит",
    "Запрос на VIP-бонус",
    "Проверка документов",
    "Бонус не начислен",
    "Зависла ставка",
    "Смена номера телефона",
    "Лимит на депозит",
    "Двойное списание",
    "Не приходит код входа",
    "История выплат",
    "Условия акции",
    "Подтверждение адреса",
  ].map((title, i) => {
    const p = players[[0, 3, 1, 5, 2, 7, 4, 6, 8, 9, 0, 2, 3, 4, 1][i]];
    const priority =
      priorities[[0, 0, 0, 1, 1, 1, 2, 0, 1, 2, 1, 2, 2, 1, 2][i]];
    return {
      id: 4821 - i,
      title,
      p,
      s: [1, 3, 0, 0, 1, 2, 0, 3, 1, 0, 2, 1, 4, 4, 4][i],
      a: [1, 0, -1, -1, 1, 2, -1, 1, 0, -1, 2, 1, 0, 1, 0][i],
      cat: cats[[2, 1, 6, 0, 3, 4, 3, 2, 5, 6, 0, 5, 1, 3, 4][i]],
      priority,
      slaDuration:
        priority === "Высокий" ? 3600 : priority === "Средний" ? 7200 : 14400,
      sla: [
        -832, -302, 156, 391, 636, 1190, 1610, 1830, 2491, 3521, 4532, 6650, 0,
        0, 0,
      ][i],
      updated: date(2 + i * 4),
      pendingReplies: [] as {
        due: number;
        text: string;
        en: string;
        recipient?: number;
      }[],
      unreadReplies: {} as Record<
        number,
        { index: number; receivedAt: number }
      >,
      feed: [
        {
          who: p.name,
          time: date(25 + i * 5),
          text:
            [
              "Здравствуйте! В Polar Rush выиграла 640 €, но на баланс деньги так и не поступили. Можете проверить?",
              "Вывод уже второй день в обработке. Когда придут деньги?",
              "Можно ли снять самоисключение и вернуть доступ к аккаунту?",
              "Оплатил картой, а баланс не изменился.",
              "Можно получить дополнительный бонус за активность?",
            ][i] ||
            "Здравствуйте! Помогите, пожалуйста, с вопросом «" + title + "».",
          kind: "player",
        },
      ] as Message[],
    };
  });
  const rounds = players.flatMap((p) =>
    Array.from({ length: 9 }, (_, j) => {
      const n = p.i * 9 + j,
        anomaly =
          n === 0
            ? "Нет выплаты"
            : n === 54
              ? "Раунд завис"
              : n === 36
                ? "Дубль колбэка"
                : n === 18
                  ? "Rollback без компенсации"
                  : "",
        win = n === 0 ? 640 : n === 18 ? 25 : (j % 3) * 12;
      const time = date(32 + j * 499);
      const bet = n === 18 ? 25 : 10 + j;
      const paid = anomaly ? 0 : win;
      const waiting = n === 54 || j === 1;
      const callbacks = (
        waiting ? ["bet"] : ["bet", n === 18 ? "rollback" : "win"]
      ).map((type, index) => {
        const timeout = index === 1 && win !== paid;
        return {
          type,
          time,
          amount: index ? win : bet,
          http: timeout ? "504 Timeout" : "200",
          retries: timeout ? 3 : n === 36 && index === 1 ? 1 : 0,
        };
      });
      return {
        p,
        id: "R-" + (884261 - n),
        game: games[n % 7],
        provider: providers[n % 3],
        time,
        callbacks,
        initialPaid: paid,
        j,
        anomaly,
        win,
        paid,
        bet,
        status:
          n === 18
            ? "Отменён"
            : n === 54 || !n
              ? "Не закрыт"
              : j === 1
                ? "В процессе"
                : "Завершён",
      };
    }),
  );
  const tx = players.flatMap((p) =>
    ["Ставка", "Депозит", "Вывод", "Выигрыш", "Ставка"].map((type, j) => ({
      p,
      type,
      id: "TX-" + (93824 - p.i * 5 - j),
      sum: [-10, 250, -120, 48, -12][j],
      time: date(33 + j * 380),
      status: p.i === 3 && j === 2 ? "В обработке" : "Выполнена",
      method: j === 1 || j === 2 ? "Visa •• 4231" : "Кошелёк",
    })),
  );
  const requests = [4, 3].map((k, i) => ({
    id: 301 - i,
    t: tickets[k],
    amount: i ? 1250 : 150,
    owner: i ? 0 : 1,
    type: i ? "Начисление" : "Бонусные деньги",
    wallet: i ? "cash" : "bonus",
    reason: i
      ? "Ошибка депозита · Платёж подтверждён банком, деньги не поступили"
      : "Лояльность · Поощрение за активность в декабре",
    rid: "",
    time: date(15 + i),
    status: "Ожидает",
    appliedAt: "",
    decision: "",
    terms: i ? "" : "x10 · 7 дней",
    unread: false,
  }));
  const audit = tickets
    .filter((t) => t.a >= 0)
    .map((t) => ({
      t,
      actor: t.a,
      time: t.updated,
      action: "Тикет обновлён",
      detail: statuses[t.s],
      operation: null as (typeof requests)[number] | null,
    }));
  return { players, tickets, rounds, tx, requests, audit };
}
export type Data = ReturnType<typeof seed>;
export type Ticket = Data["tickets"][number];
export type Player = Ticket["p"];
export type Request = Data["requests"][number];
