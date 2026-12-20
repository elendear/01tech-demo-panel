# NordBet · Панель поддержки

В интерактивном прототипе можно принять обращение игрока, проверить выплату, передать решение тимлиду и восстановить историю операции в аудите.

**[Открыть демо](https://01tech-demo.vercel.app/)** · [Скачать задания в PDF](output/pdf/support-tasks.pdf) · [Прочитать кейс о выплате €640](docs/case-study.md)

| Для входа | Данные |
| --- | --- |
| Логин | `igor@example.com` |
| Пароль | `Demo-4821` |
| Начальная роль | Саппорт L2 |

> Все данные вымышлены. Авторизация, платежи и ответы игроков имитируются в браузере. Не вводите реальные данные клиентов.

## Пройти демо

Откройте панель на компьютере. На телефонах вместо входа и рабочей области доступны [видеодемо](https://01tech-demo.vercel.app/demo.mp4) и [PDF с разбором кейса](https://01tech-demo.vercel.app/case.pdf).

1. **Начните с очереди.** После входа нажмите **Начать демо**. Над рабочей областью появится первое из семи заданий. После выполнения откроется следующее.
2. **Меняйте роль по ходу работы.** Нужная роль указана рядом с заданием. Нажмите на имя сотрудника справа вверху и выберите роль. Кнопка **RU** или **EN** переключает язык.
3. **Вернитесь к пропущенному шагу** через **Задания демо** в левом меню. Там же можно записать впечатления и скопировать отзыв для отправки.

Отзыв и прогресс хранятся в текущем браузере. [Инструкция в PDF](output/pdf/support-tasks.pdf) содержит ссылку, данные для входа и те же семь заданий. Участнику достаточно отправить один файл.

## Запустить локально

Понадобятся Node.js 22.12+ и pnpm. Для браузерных тестов установите Google Chrome.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5190 --strictPort
```

Откройте [локальную панель](http://127.0.0.1:5190/). Данные для входа те же. Локальная версия и Vercel сохраняют прогресс независимо.

## Где менять интерфейс

Начните с [правил проекта](AGENTS.md). В [руководстве разработчика](docs/development.md) разобраны типовые правки и проверки. [Карта архитектуры и замеры](docs/frontend-architecture.md) показывают, как устроена панель и где проходят границы модулей.

| Область | Функции и файлы | Тест после сборки |
| --- | --- | --- |
| Очередь и фильтры | [ListPage](src/app/ListPage.tsx), [useQueue](src/features/tickets/useQueue.ts), [TicketTable](src/features/tickets/TicketTable.tsx) | `node queue.test.mjs` |
| Сортировка и столбцы | [Table](src/shared/Table.tsx), [style.css](src/styles/style.css) | `node sort.test.mjs` |
| Тикет и уведомления | [TicketWorkspace](src/features/tickets/TicketWorkspace.tsx), [useReplies](src/app/useReplies.ts), [ответы игроков](src/features/tickets/playerReplies.ts) | `node replies.test.mjs` |
| Игрок, раунд и согласование | [Игроки](src/features/players), [раунды](src/features/rounds), [заявки](src/features/approvals), [финансовые операции](src/domain/finance.ts) | `node spec.test.mjs` |
| Формы и ошибки | [OperationEditor](src/features/finance/OperationEditor.tsx), [Validation](components/ui/validation.tsx) | `node validation.test.mjs` |
| Диалоги и списки | [Modal и ActionDialog](src/shared/Dialogs.tsx), [компоненты](components/ui) | `pnpm test:fields` |
| Цвета и контраст | [theme.css](src/styles/theme.css), [style.css](src/styles/style.css) | `pnpm test:borders` |
| Анимации | [motion.css](src/styles/motion.css), [motion.tsx](src/shared/motion.tsx) | `node motion.test.mjs` |
| Русский и английский | [english.ts](src/shared/english.ts), [language.tsx](src/shared/language.tsx) | `node language.test.mjs` |
| Вход | [Login.tsx](src/features/auth/Login.tsx), [login.css](src/styles/login.css) | `node login.test.mjs` |
| Данные и сохранение | [data.ts](src/domain/data.ts), [storage.ts](src/app/storage.ts) | `node persistence.test.mjs` |
| Задания и отзыв | `checkTask`, [guide.tsx](src/features/onboarding/guide.tsx), [guide.css](src/styles/guide.css) | `node guide.test.mjs` |
| Черновики по ролям, закрытие форм, активные фильтры, форматы ввода и поиск | [Черновики](src/features/tickets/drafts.ts), [модель панели](src/app/useDeskModel.ts), [поиск](src/features/search/GlobalSearch.tsx) | `node ux.test.mjs` |

## Проверить изменения

Тесты открывают сборку из `dist`. После правки исходников запустите `pnpm build`, затем выберите тест из таблицы. Для полной проверки выполните команды по очереди. Некоторые тесты используют один и тот же порт.

```sh
pnpm build
pnpm test
pnpm test:borders
pnpm test:fields
pnpm audit:ui
```

Снимки и отчёт `audit-output/report.json` остаются локально. Для обновления раздаточного материала есть [отдельная команда сборки PDF](docs/development.md#как-обновить-pdf).

## Сохранение и сброс

| Действие | Что произойдёт |
| --- | --- |
| Обновить страницу | Восстановятся тикет, фильтры, черновики, настройки и прогресс. SLA учитывает прошедшее время. |
| Выйти из профиля | Вход в текущей вкладке завершится. Данные демо сохранятся. |
| Открыть демо в другом профиле браузера | Появится отдельная копия с начальными данными. |
| Подтвердить **Сбросить демо** | Изменения, прогресс и черновик отзыва для этого адреса будут удалены. Сначала скопируйте отзыв. |

## Публикация и отчёты

Отправка в `main` репозитория [elendear/01tech-demo-panel](https://github.com/elendear/01tech-demo-panel) запускает сборку [01tech-demo на Vercel](https://vercel.com/2nge1/01tech-demo). См. [проверку публикации](docs/development.md#проверка-публикации).

В [UX-аудите по Nielsen Norman Group и Laws of UX](docs/ux-audit.md) собраны результаты повторной проверки и сценарии для воспроизведения.

Предыдущие проверки собраны в отдельных отчётах — [сверка с ТЗ](SPEC-AUDIT.md), [аудит интерфейса](UI-AUDIT.md) и [веб-практики](MODERN-WEB-AUDIT.md).
