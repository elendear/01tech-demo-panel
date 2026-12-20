import * as I from "lucide-react";
import { useTranslate, LanguageSwitch } from "@/src/shared/language";
import { resetDemo } from "@/src/app/storage";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, ActionMenu } from "@/components/ui/dropdown";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { staff, roles, brands } from "@/src/domain/data";
import { ThemeButton } from "@/src/shared/motion";
import { useDesk } from "@/src/app/useDeskModel";
import { canManageTeam } from "@/src/domain/permissions";

export default function Header({
  dark,
  toggle,
  logout,
}: {
  dark: boolean;
  toggle: () => void;
  logout: () => void;
}) {
  const tr = useTranslate();
  const {
    display: { storageFailed, showTools, setTools },
    session: { role, setRole, brand, switchBrand, palette, setPalette, color },
    navigation: { lookup, page, home },
    inbox: { notificationCount, seen, setSeen },
    dialogs: { setPopup, ask },
    actions: { clearRetry, fail, setFail },
    shift: { checkpoint },
    queueState: { clear },
  } = useDesk();
  return (
    <>
      {storageFailed && (
        <div role="alert" className="alert">
          {tr(
            "Браузер не смог сохранить изменения. Проверьте доступ к локальному хранилищу и свободное место.",
          )}
        </div>
      )}
      <header className="row">
        <I.Layers />
        <Select
          label="Все бренды"
          value={brand}
          options={brands}
          on={switchBrand}
        />
        <Button
          variant="outline"
          className="global"
          title={tr("Глобальный поиск")}
          aria-keyshortcuts="Control+k Meta+k"
          onClick={lookup}
        >
          <I.Search className="compact-icon" />
          <span>{tr("Глобальный поиск")}</span>
          <Kbd aria-hidden="true" className="end">
            Ctrl K
          </Kbd>
        </Button>
        <LanguageSwitch />
        <ThemeButton dark={dark} toggle={toggle} />
        <Button
          variant="ghost"
          className="flat"
          aria-label={
            notificationCount
              ? tr("Уведомления · новых") + " " + notificationCount
              : tr("Уведомления")
          }
          title={tr("Новых уведомлений —") + " " + notificationCount}
          onClick={() => {
            if (!seen.includes(role)) setSeen([...seen, role]);
            setPopup("Уведомления");
          }}
        >
          <I.Bell />
          {notificationCount > 0 && (
            <span className="notice-count">{notificationCount}</span>
          )}
        </Button>
        <div className="row reset-tools">
          <Button
            variant="ghost"
            className="flat"
            aria-label={tr("Сбросить демо")}
            title={tr("Сбросить демо")}
            onClick={() =>
              ask({
                text: "Сбросить демо и удалить изменения?",
                go: resetDemo,
              })
            }
          >
            <I.RotateCcw className="compact-icon" />
            <span>{tr("Сбросить демо")}</span>
          </Button>
          <Button
            className="flat"
            variant="ghost"
            title={tr("Параметры демо")}
            aria-label={tr("Параметры демо")}
            aria-expanded={showTools}
            aria-controls="demo-tools"
            onClick={() => setTools(!showTools)}
          >
            <I.ChevronDown />
          </Button>
        </div>
        <Separator orientation="vertical" className="profile-rule" />
        <ActionMenu
          label="Роль"
          onLogout={logout}
          options={roles}
          value={roles[role]}
          on={(v) => {
            const i = roles.indexOf(v);
            clearRetry();
            checkpoint(false);
            setRole(i);
            clear();
            if (page === 3 && !canManageTeam(i)) home();
          }}
        >
          <div>
            {tr(staff[role])}
            <small>{tr(roles[role])}</small>
          </div>
        </ActionMenu>
      </header>
      {showTools && (
        <div
          className="row demo-tools"
          id="demo-tools"
          role="region"
          aria-label={tr("Параметры демо")}
        >
          <h3>{tr("Акцентный цвет")}</h3>
          <div className="row">
            {["#ff681c", "#64a6ff", "#b599ff", "#36cba0", "#ff89b8"].map(
              (x, i) => (
                <Button
                  variant="outline"
                  className="swatch"
                  key={x}
                  aria-pressed={color === x}
                  aria-label={tr(
                    ["Оранжевый", "Голубой", "Фиолетовый", "Мятный", "Розовый"][
                      i
                    ],
                  )}
                  style={{ background: x, color: "black" }}
                  onClick={() => setPalette({ ...palette, [brand]: x })}
                >
                  {color === x && <I.Check />}
                </Button>
              ),
            )}
          </div>
          <label className="row failure">
            <Switch
              aria-label={tr("Ошибка следующего действия")}
              checked={fail}
              onCheckedChange={setFail}
            />{" "}
            {tr("Ошибка следующего действия")}
          </label>
        </div>
      )}
    </>
  );
}
