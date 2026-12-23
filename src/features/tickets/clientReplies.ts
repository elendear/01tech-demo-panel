import { formatDate, money, type Data, type Ticket } from "@/src/domain/data";
import { english } from "@/src/shared/english";

type Reply = { text: string; en: string };

function details(db: Data, t: Ticket): Reply {
  const { p } = t;
  if (t.id === 4821 || t.id === 4814) {
    const order = db.orders.find((r) => r.p === p && r.j === 0);
    if (order) {
      const { time, symbol, id, expected, quantity } = order;
      return t.id === 4821
        ? {
            text:
              "Продала " +
              quantity +
              " SAP на сумму " +
              money(expected, p) +
              ". Ордер " +
              id +
              ", " +
              time +
              ".",
            en:
              "I sold " +
              quantity +
              " SAP shares for " +
              money(expected, p) +
              ". Order " +
              id +
              ", " +
              time +
              ".",
          }
        : {
            text:
              "Ордер " +
              id +
              " на продажу " +
              symbol +
              " от " +
              time +
              ". Статус не меняется.",
            en:
              "My sell order " +
              id +
              " for " +
              symbol +
              " from " +
              time +
              " has not changed status.",
          };
    }
  }
  if (t.id === 4818) {
    const deposit = db.requests.find((r) => r.t === t && r.id === 300);
    if (deposit) {
      const sum = money(deposit.amount, p);
      const time = t.feed[0].time;
      return {
        text: `С карты списали ${sum} примерно в то время, когда я вам написала (${time}). Могу прислать чек.`,
        en: `My card was charged ${sum} around the time I first messaged you (${time}). I can send the receipt.`,
      };
    }
  }
  if (t.cat === "Вывод" || t.id === 4811) {
    const withdrawal = t.cat === "Вывод";
    const tx = db.tx.find(
      (x) => x.p === p && x.type === (withdrawal ? "Вывод" : "Комиссия"),
    );
    if (tx) {
      const sum = money(Math.abs(tx.sum), p);
      return withdrawal
        ? {
            text: `Заявка на вывод ${sum} от ${tx.time}. Номер операции — ${tx.id}.`,
            en: `I requested a withdrawal of ${sum} on ${tx.time}. The transaction ID is ${tx.id}.`,
          }
        : {
            text: `Вижу два списания по ${sum} около ${tx.time}. Номер первой операции — ${tx.id}.`,
            en: `I see two charges of ${sum} around ${tx.time}. The first one is ${tx.id}.`,
          };
    }
  }
  if (t.cat === "Комиссии")
    return {
      text: "Где посмотреть расчёт комиссии по моему тарифу?",
      en: "Where can I see the fee breakdown for my plan?",
    };
  return {
    text: `У меня вопрос по теме «${t.title}». Подскажите, какую именно операцию нужно найти?`,
    en: `My question is about “${english[t.title]}”. Which transaction should I look for?`,
  };
}

const responses: Record<string, (db: Data, t: Ticket) => Reply> = {
  "Уточните, пожалуйста, дату, время и сумму операции.": details,
  "Мы начали проверку и сообщим вам о результате в этом чате.": () => ({
    text: "Спасибо, подожду здесь. Сколько обычно занимает проверка?",
    en: "Thanks, I’ll wait here. How long does the check usually take?",
  }),
  "Корректировка выполнена. Средства зачислены на ваш баланс. Спасибо за ожидание!":
    (db, t) =>
      db.requests.some(
        (r) => r.t === t && r.type === "Начисление" && r.appliedAt,
      )
        ? {
            text: "Да, теперь вижу деньги на балансе. Спасибо за помощь!",
            en: "Yes, I can see the money in my balance now. Thanks for your help!",
          }
        : {
            text: "Пока баланс прежний. Нужно обновить страницу или ещё немного подождать?",
            en: "My balance hasn’t changed yet. Should I refresh the page or wait a little longer?",
          },
  "Дождитесь, пожалуйста, окончания проверки документов. Мы сообщим, когда она завершится.":
    () => ({
      text: "Хорошо, подожду. Уведомление придёт сюда или на почту?",
      en: "Okay, I’ll wait. Will you let me know here or by email?",
    }),
  "Мы сверили комиссию с вашим тарифом. Сумма списана верно.": () => ({
    text: "Понял, а где найти отчёт по сделкам?",
    en: "Understood. Where can I find my trade report?",
  }),
};

export const templates = Object.keys(responses);

export function scheduleReply(
  db: Data,
  t: Ticket,
  message: string,
  recipient: number,
) {
  const template = templates.find(
    (s) => message.includes(s) || message.includes(english[s]),
  );
  if (!template) return;
  // Existing sessions may predate simulated replies.
  const queue = (t.pendingReplies ??= []);
  queue.push({
    due: Date.now() + 2500,
    recipient,
    ...responses[template](db, t),
  });
}

export function deliverReplies(db: Data, now: number) {
  let changed = false;
  for (const t of db.tickets) {
    const queue = t.pendingReplies;
    while (queue?.length && queue[0].due <= now) {
      const { due, text, en, recipient } = queue.shift()!;
      t.updated = formatDate(due);
      t.feed.push({ who: t.p.name, time: t.updated, kind: "client", text, en });
      // Older drafts in storage have no recipient. The author is in the audit log.
      const owner =
        recipient ??
        db.audit.find((a) => a.t === t && a.action === "Ответ")?.actor;
      if (owner !== undefined) {
        t.unreadReplies ??= {};
        t.unreadReplies[owner] = { index: t.feed.length - 1, receivedAt: due };
      }
      changed = true;
    }
  }
  return changed;
}
