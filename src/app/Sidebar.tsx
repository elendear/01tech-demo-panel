import { sectionHref } from "./routes";
import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { DeskLogo } from "@/src/shared/DeskLogo";
import { guideTitle, tasks } from "@/src/features/onboarding/guide";
import { Button } from "@/components/ui/button";
import { pages } from "@/src/app/navigation";
import { ShiftWidget } from "@/src/features/shift/ShiftWidget";
import { useDesk } from "@/src/app/useDeskModel";
import { canManageTeam } from "@/src/domain/permissions";

export default function Sidebar() {
  const tr = useTranslate();
  const {
    navigation: { sectionsOpen, setSectionsOpen, page, home },
    session: { role },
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
          <DeskLogo />
        </div>
        {pages.map((x, i) => {
          if (i === 3 && !canManageTeam(role))
            return (
              <Button
                data-section={i + 1}
                key={x}
                variant="outline"
                title={tr("Доступно тимлиду и Head")}
                disabled
              >
                <span>{tr(x)}</span>
                <b>{count}</b>
              </Button>
            );
          return (
            <a
              key={x}
              href={sectionHref(i)}
              data-section={i + 1}
              aria-current={page === i ? "page" : undefined}
              className={page === i ? "current" : ""}
              onClick={(event) => {
                if (
                  event.button ||
                  event.ctrlKey ||
                  event.metaKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                home(i);
              }}
            >
              <span>{tr(x)}</span>
              {(i === 0 || i === 3) && (
                <b>{i === 0 ? tickets.length : count}</b>
              )}
            </a>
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
