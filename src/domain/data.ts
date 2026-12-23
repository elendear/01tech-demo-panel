import { compare } from "@/src/shared/sort";
export const roles = ["Саппорт L1", "Саппорт L2", "Тимлид", "Head of Support"],
  staff = ["Анна Лис", "Игорь Петров", "Мария Ковач", "Дмитрий Орлов"],
  plans = ["Basic", "Plus", "Pro"],
  statuses = ["Новый", "В работе", "Ждёт клиента", "Эскалация", "Решён"],
  cats = [
    "Пополнение",
    "Вывод",
    "Торговля",
    "Комиссии",
    "KYC",
    "Аккаунт",
    "Ограничения",
    "Дивиденды",
  ],
  priorities = ["Высокий", "Средний", "Низкий"],
  exchanges = ["Xetra", "Paris", "Amsterdam"],
  symbols = ["SAP", "AIR", "ASML", "SIE", "MC", "ADYEN", "EUNL"];
const decimal = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const money = (n: number, p: Client) =>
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
  const clients = [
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
      "C-" +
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
    account: "A-" + (70400 + i),
    plan: plans[i % plans.length],
    kyc: i === 1 || i === 3 ? "На проверке" : "Пройден",
    blocked: i === 1,
    email: name.toLowerCase().replace(" ", ".") + "@example.com",
    phone: "+4670000" + (3030 + i),
    cash: i ? 125 * i + 19 : 342.1,
    unit: "€",
    notes: [
      {
        pinned: true,
        text:
          [
            "Предпочитает общение по почте.",
            "Запрошено подтверждение источника средств",
            "Комиссия за обслуживание по тарифу Pro — €150",
          ][i] || "Язык общения — английский.",
      },
    ],
  }));
  const tickets = [
    "Нет денег от продажи SAP",
    "Задержка вывода средств",
    "Блокировка аккаунта",
    "Не зачислено пополнение",
    "Возврат комиссии за обслуживание",
    "Проверка документов",
    "Не пришли дивиденды",
    "Ордер не исполняется",
    "Смена номера телефона",
    "Лимит пополнения",
    "Двойное списание",
    "Не приходит код входа",
    "История выводов",
    "Комиссия по тарифу",
    "Подтверждение адреса",
  ].map((title, i) => {
    const p = clients[[0, 3, 1, 5, 2, 7, 4, 6, 8, 9, 0, 2, 3, 4, 1][i]];
    const priority =
      priorities[[0, 0, 0, 1, 1, 1, 2, 0, 1, 2, 1, 2, 2, 1, 2][i]];
    return {
      id: 4821 - i,
      title,
      p,
      s: [1, 3, 0, 0, 1, 2, 0, 3, 1, 0, 2, 1, 4, 4, 4][i],
      a: [1, 0, -1, -1, 1, 2, -1, 1, 0, -1, 2, 1, 0, 1, 0][i],
      cat: cats[[2, 1, 6, 0, 3, 4, 7, 2, 5, 6, 3, 5, 1, 3, 4][i]],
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
              "Здравствуйте! Продала 4 акции SAP по €160. Ордер исполнен, но €640 на счёт не поступили. Можете проверить?",
              "Вывод уже второй день в обработке. Когда придут деньги?",
              "Какие документы нужны, чтобы снять блокировку со счёта?",
              "Пополнила брокерский счёт с карты, но баланс не изменился.",
              "Списали €150 за обслуживание. Можно вернуть комиссию?",
            ][i] ||
            "Здравствуйте! Помогите, пожалуйста, с вопросом «" + title + "».",
          kind: "client",
        },
      ] as Message[],
    };
  });
  const orders = clients.flatMap((p) =>
    Array.from({ length: 9 }, (_, j) => {
      const n = p.i * 9 + j;
      const index = n % symbols.length;
      const symbol = symbols[index];
      const exchange = exchanges[index % exchanges.length];
      const time = date(32 + j * 499);
      const side = j % 2 ? "Покупка" : "Продажа";
      const quantity = j + 4;
      const price = [160, 142, 612, 180, 548, 1240, 98][index] + j;
      const gross = quantity * price;
      const waiting = n === 54 || j === 1;
      const cancelled = j === 7;
      const status = cancelled ? "Отменён" : waiting ? "Открыт" : "Исполнен";
      const expected =
        waiting || cancelled ? 0 : side === "Продажа" ? gross : -gross;
      const paid = n === 0 ? 0 : expected;
      const anomaly =
        n === 0 ? "Нет зачисления" : n === 54 ? "Нет ответа биржи" : "";
      const events = waiting
        ? ["submitted"]
        : cancelled
          ? ["submitted", "cancelled"]
          : ["submitted", "filled", "settlement"];
      const callbacks = events.map((type) => {
        const timeout = type === "settlement" && expected !== paid;
        return {
          type,
          time,
          amount: type === "submitted" ? gross : expected,
          http: timeout ? "504 Timeout" : "200",
          retries: timeout ? 3 : 0,
        };
      });
      return {
        p,
        id: "O-" + (884261 - n),
        symbol,
        exchange,
        time,
        callbacks,
        initialPaid: paid,
        j,
        anomaly,
        expected,
        paid,
        side,
        quantity,
        price,
        gross,
        status,
      };
    }),
  );
  const tx = clients.flatMap((p) =>
    ["Комиссия", "Пополнение", "Вывод", "Дивиденды", "Комиссия"].map(
      (type, j) => ({
        p,
        type,
        orderId: "",
        id: "TX-" + (93824 - p.i * 5 - j),
        sum: [p.i === 2 ? -150 : -10, 250, -120, 48, -12][j],
        time: date(33 + j * 380),
        status: p.i === 3 && j === 2 ? "В обработке" : "Выполнена",
        method: j === 1 || j === 2 ? "Visa •• 4231" : "Брокерский счёт",
      }),
    ),
  );
  for (const [i, order] of orders.entries()) {
    if (!order.initialPaid) continue;
    tx.push({
      p: order.p,
      type: order.side,
      orderId: order.id,
      id: "TX-" + (92000 - i),
      sum: order.initialPaid,
      time: order.time,
      status: "Выполнена",
      method: order.exchange,
    });
  }
  tx.sort((a, b) => compare(a.time, b.time, -1));
  const requests = [4, 3].map((k, i) => ({
    id: 301 - i,
    t: tickets[k],
    amount: i ? 1250 : 150,
    owner: i ? 0 : 1,
    type: "Начисление",
    reason: i
      ? "Ошибка пополнения · Платёж подтверждён банком, деньги не поступили"
      : "Возврат комиссии · Клиент оспаривает комиссию за обслуживание счёта",
    orderId: "",
    time: date(15 + i),
    status: "Ожидает",
    appliedAt: "",
    decision: "",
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
  return { clients, tickets, orders, tx, requests, audit };
}
export type Data = ReturnType<typeof seed>;
export type Ticket = Data["tickets"][number];
export type Client = Ticket["p"];
export type Request = Data["requests"][number];
