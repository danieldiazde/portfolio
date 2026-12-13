// The page scrolls in its own box (#lab-scroll), so its scrollbar is not the window's.
// The fixed nav sits clear of it via --sbw, and sizes use --vw (1% of the content
// width). LabStage measures both after hydration; until then they were 0px and 1vw, so
// the menu button painted a scrollbar's width too far right and then jumped. This runs
// while the HTML is still parsing, before first paint, and measures the same thing with
// a probe styled like #lab-scroll. LabStage keeps them current afterwards.
const MEASURE = `(function(){var p=document.createElement("div");p.style.cssText="position:absolute;top:-999px;width:100px;height:100px;overflow-y:scroll;color-scheme:dark";document.body.appendChild(p);var s=p.offsetWidth-p.clientWidth;p.remove();var r=document.documentElement;r.style.setProperty("--sbw",s+"px");r.style.setProperty("--vw",(r.clientWidth-s)/100+"px")})()`;

/** Server-rendered: place it before <LabStage />. */
export function ScrollbarMetrics() {
  return <script dangerouslySetInnerHTML={{ __html: MEASURE }} />;
}
