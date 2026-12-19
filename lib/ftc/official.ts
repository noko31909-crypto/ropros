/** Official FIRST pages the FTC Academy and the FIRST journey link to (checked 2026-12-19). */
export const OFFICIAL = {
  ftc: "https://www.firstinspires.org/programs/ftc/",
  getStarted: "https://www.firstinspires.org/programs/ftc/get-started",
  teamSearch: "https://www.firstinspires.org/team-event-search",
  events: "https://ftc-events.firstinspires.org/",
  docs: "https://ftc-docs.firstinspires.org/",
  manual: "https://ftc-resources.firstinspires.org/ftc/game/manual",
  season: "https://www.firstinspires.org/programs/ftc/game-and-season",
  volunteer: "https://www.firstinspires.org/community/volunteers",
  about: "https://www.firstinspires.org/about",
  sdk: "https://github.com/FIRST-Tech-Challenge/FtcRobotController",
  cost: "https://www.firstinspires.org/programs/cost-and-registration",
  ypp: "https://www.firstinspires.org/hubfs/web/about/policy/FIRST-YPP-ProgramGuide.pdf",
} as const;

/** The season the season-specific lessons describe, and the manual section they quote. Update every autumn. */
export const SEASON = { name: "2026-2027", manualVersion: "TU14", judgingFrom: "2026-01-01", sdk: "FTC SDK 12.0", portfolioPages: 15, portfolioMaxMb: 15 } as const;

/** Kazakhstan: the partner site and the FTC event region (checked 2026-12-19). */
export const KAZAKHSTAN = {
  partner: "https://firstrobotics.kz",
  events: "https://ftc-events.firstinspires.org/2026/region/KZ",
  championship: "https://ftc-events.firstinspires.org/2026/KZCMP",
  checkedOn: "2026-12-19",
} as const;
