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
          return (
            <Button
              variant="outline"
              key={x}
              title={tr(
                i === 3 && !canManageTeam(role) ? "Доступно тимлиду и Head" : x,
              )}
              aria-current={page === i ? "page" : undefined}
              disabled={i === 3 && !canManageTeam(role)}
              onClick={() => home(i)}
              className={page === i ? "current" : ""}
            >
              <span>{tr(x)}</span>
              {(i === 0 || i === 3) && (
                <b>{i === 0 ? tickets.length : count}</b>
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
