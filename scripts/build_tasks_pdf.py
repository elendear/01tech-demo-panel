"""Build the two-page participant handout from the in-app tasks (ReportLab 4)."""
import json
import os
import re
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/pdf/invest-desk-tasks.pdf"
URL = os.environ.get("DEMO_URL", "http://127.0.0.1:5190/")
W, H = A4
M = 40
R = W - M
INK, BODY, MUTED = "#181B22", "#303844", "#505B6A"
ACCENT, LINE = "#305D95", "#DDE1E6"


def tasks():
    data = (ROOT / "src/domain/data.ts").read_text(encoding="utf-8")
    guide = (ROOT / "src/features/onboarding/guide.tsx").read_text(encoding="utf-8")
    roles = json.loads(re.search(r"const roles\s*=\s*(\[.*?\])", data, re.S)[1])
    block = guide.split("export const tasks: Task[] = [", 1)[1].split("\n];", 1)[0]
    items = []
    for entry in re.findall(r"^  \{\n(.*?)^  \},", block, re.M | re.S):
        fields = dict(re.findall(
            r'^    (title|role|text):\s*("(?:\\.|[^"\\])*"|\d+),', entry, re.M
        ))
        items.append((json.loads(fields["title"]), roles[int(fields["role"])],
                      json.loads(fields["text"])))
    if len(items) != 7 or block.count("title:") != len(items):
        raise ValueError("Check guide.tsx and update the handout layout.")
    return items


def make_pdf():
    items = tasks()
    for name, font in [("Body", "segoeui"), ("Bold", "segoeuib")]:
        pdfmetrics.registerFont(TTFont(name, f"C:/Windows/Fonts/{font}.ttf"))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    c = Canvas(str(OUT), pagesize=A4, lang="ru-RU", invariant=True)
    c.setTitle("Панель поддержки | Семь заданий для тестирования")
    c.setAuthor("Invest Support")
    c.setSubject("Вход в демо, смена ролей, задания и обратная связь")

    def text(x, y, value, size=11, font="Body", color=INK, right=False):
        width = pdfmetrics.stringWidth(value, font, size)
        if (x - width if right else x) < M - 1 or (x if right else x + width) > R + 1:
            raise ValueError(f"Outside page margins: {value}")
        c.setFillColor(color)
        c.setFont(font, size)
        (c.drawRightString if right else c.drawString)(x, H - y, value)

    def paragraph(x, y, value, width, size=11.5, leading=16, max_lines=3):
        lines = simpleSplit(value, "Body", size, width)
        if len(lines) > max_lines:
            raise ValueError(f"Too many lines: {value}")
        for i, line in enumerate(lines):
            text(x, y + leading * i, line, size, "Body", BODY)

    def rule(y):
        c.setStrokeColor(LINE)
        c.setLineWidth(0.7)
        c.line(M, H - y, R, H - y)

    def page(number, section):
        c.bookmarkPage(str(number))
        c.addOutlineEntry(section, str(number))
        c.setFillColor("#64A6FF")
        for i in range(4):
            c.rect(M + i % 2 * 10, H - 47 + i // 2 * 10, 8, 8, stroke=0, fill=1)
        text(68, 43, "ПАНЕЛЬ ПОДДЕРЖКИ", 10, "Bold")
        text(R, 43, section, 10.5, "Body", MUTED, True)
        rule(782)
        text(M, 804, "Открыть Invest Support", 10, "Bold", ACCENT)
        c.linkURL(URL, (M, H - 810, M + 122, H - 790))
        text(R, 804, f"{number} / 2", 10, "Bold", MUTED, True)

    page(1, "Инструкция")
    text(M, 100, "Смена в службе поддержки", 27, "Bold")
    paragraph(M, 133,
              "Привет! Помоги мне проверить, удобно ли работать в панели. Все клиенты и операции "
              "вымышлены. На шаблонные сообщения клиенты могут ответить, даже если ты уже "
              "перешёл в другой тикет.", R - M, 12, 17)
    c.setFillColor("#F2F4F7")
    c.roundRect(M, H - 257, R - M, 66, 9, stroke=0, fill=1)
    for x, label, value in [(56, "Логин", "igor@example.com"), (222, "Пароль", "Demo-4821")]:
        text(x, 216, label, 10, "Body", MUTED)
        text(x, 236, value, 12, "Bold")
    c.setFillColor(ACCENT)
    c.roundRect(R - 161, H - 242, 145, 36, 6, stroke=0, fill=1)
    c.setFillColor("#FFFFFF")
    c.setFont("Bold", 11.5)
    c.drawCentredString(R - 88.5, H - 228, "Открыть прототип")
    c.linkURL(URL, (R - 161, H - 242, R - 16, H - 206))

    text(M, 302, "Как пройти демо", 18, "Bold")
    steps = [
        ("Нажми «Начать демо» вверху экрана",
         "Все семь заданий появятся прямо в панели. На второй странице тот же список "
         "для справки. Если приглашение уже закрыто, открой «Задания демо» слева."),
        ("Следи за ролью рядом с заданием",
         "Чтобы сменить роль, нажми на имя сотрудника справа вверху и выбери нужную роль. "
         "Входить заново не придётся. Кнопка RU или EN меняет язык."),
        ("Продолжай в своём темпе",
         "После выполнения шага панель автоматически покажет следующий. "
         "Если застрянешь, нажми «Пропустить». Вернуться к шагу можно через «Задания демо»."),
    ]
    for i, (title, body) in enumerate(steps):
        y = 337 + 78 * i
        text(M, y, f"0{i+1}", 12, "Bold", ACCENT)
        text(71, y, title, 12.5, "Bold")
        paragraph(71, y + 20, body, R - 71, 11.5, 16)
    rule(566)
    text(M, 605, "Как поделиться впечатлениями", 18, "Bold")
    paragraph(M, 635,
              "Что было понятно сразу? Что пришлось искать? Где результат оказался неожиданным? "
              "Если что-то не получилось, укажи номер задания и расскажи, где возникла сложность. "
              "Можно приложить скриншот или записать голосовое сообщение.", R - M)
    paragraph(M, 703,
              "В «Заданиях демо» можно записать впечатления по ходу работы. "
              "Нажми «Скопировать отзыв», вставь текст в наш чат и отправь мне. "
              "Черновик хранится только в этом браузере и удаляется при сбросе демо.", R - M)
    text(M, 763, "Спасибо за помощь!", 12, "Bold")
    c.showPage()

    page(2, "Список заданий")
    text(M, 97, "Семь заданий", 27, "Bold")
    paragraph(M, 126,
              "Выполняйте задания по порядку в одном браузере. Для смены роли нажмите "
              "на имя сотрудника справа вверху и выберите роль, указанную в списке.", R - M)
    for i, (title, role, body) in enumerate(items):
        y = 192 + i * 89
        rule(y - 24)
        text(M, y, f"{i+1:02}", 12.5, "Bold", ACCENT)
        text(71, y, title, 13, "Bold")
        text(R, y, role, 10.5, "Bold", MUTED, True)
        if 71 + pdfmetrics.stringWidth(title, "Bold", 13) + 12 > R - pdfmetrics.stringWidth(role, "Bold", 10.5):
            raise ValueError(f"Title overlaps role: {title}")
        paragraph(71, y + 20, body, R - 71, 11.3, 15.5)
    c.showPage()
    c.save()


if __name__ == "__main__":
    make_pdf()
