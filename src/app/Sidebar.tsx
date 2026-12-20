import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { TechLogo } from "@/src/shared/TechLogo";
import { guideTitle, tasks } from "@/src/features/onboarding/guide";
import { Button } from "@/components/ui/button";
import { brands } from "@/src/domain/data";
import { pages } from "@/src/app/navigation";
import { ShiftWidget } from "@/src/features/shift/ShiftWidget";
import { useDesk } from "@/src/app/useDeskModel";
import { canManageTeam } from "@/src/domain/permissions";

export default function Sidebar() {
  const tr = useTranslate();
  const {
    navigation: { sectionsOpen, setSectionsOpen, page, home },
    session: { role, brand },
    data: { tickets },
    inbox: { count },
    dialogs: { setPopup },
    activity: { guide },
  } = useDesk();
  return (
    <>
      <Button
        className="sections-toggle flat"
        variant="ghost"
        aria-controls="sections"
        aria-expanded={sectionsOpen}
        onClick={() => setSectionsOpen(!sectionsOpen)}
      >
        {tr("Разделы")} <I.ChevronDown aria-hidden />
      </Button>
      <nav id="sections" aria-label={tr("Разделы")}>
        <div className="logo">
          {brand ? (
            <>
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                aria-hidden="true"
                fill="var(--brand)"
              >
                {brand === brands[1] ? (
                  <path d="M1 22 12 3l6 10 5-7 9 16H1Zm1 3h28l-5 5H7Z" />
                ) : (
                  <path
                    d="M16 1 30 6v11q-2 9-14 14Q4 26 2 17V6Z M9 22h4V14l6 8h4V9h-4v8l-6-8H9Z"
                    fillRule="evenodd"
                  />
                )}
              </svg>
              <strong>{brand}</strong>
            </>
          ) : (
            <TechLogo />
          )}
        </div>
        {[0, 1, 2, 3, 5, 4].map((i) => {
          const x = pages[i];
          return (
            <Button
              variant="outline"
              key={x}
              title={tr(
                i === 3 && !canManageTeam(role) ? "Доступно тимлиду и Head" : x,
              )}
              data-upcoming={i === 4}
              aria-current={page === i ? "page" : undefined}
              disabled={i === 4 || (i === 3 && !canManageTeam(role))}
              onClick={() => home(i)}
              className={page === i ? "current" : ""}
            >
              <span>{tr(x)}</span>
              {(i === 0 || i === 3 || i === 4) && (
                <b>
                  {i === 0 ? tickets.length : i === 3 ? count : tr("Скоро")}
                </b>
              )}
            </Button>
          );
        })}
        <Button
          variant="ghost"
          className="flat"
          onClick={() => setPopup(guideTitle)}
        >
          {tr(guideTitle)}
          <b>
            {guide.done.length}/{tasks.length}
          </b>
        </Button>
        <ShiftWidget />
      </nav>
    </>
  );
}
