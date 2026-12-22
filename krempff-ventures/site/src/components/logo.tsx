export function Mark({ size = 28 }: { size?: number }) {
  return <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden="true" className="mark"><rect width="18" height="96" fill="currentColor" /><polygon points="96,0 68,0 26,48 68,96 96,96 54,48" className="mark-v" /></svg>;
}
export function Logo() {
  return <span className="logo"><Mark size={34} /><span className="logo-text"><b>KREMPFF</b>{" "}<span>VENTURES</span></span></span>;
}
