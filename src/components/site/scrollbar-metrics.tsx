// The page scrolls in its own box (#page-scroll), whose scrollbar takes width. Sizes use
// --vw (1% of the content width), which HomeStage measures after hydration; until then
// it was plain 1vw, a scrollbar's width too wide. This runs while the HTML is still
// parsing, before first paint, measuring with a probe styled like #page-scroll, so the
// first frame already has the final sizes. HomeStage keeps them current afterwards.
const MEASURE = `(function(){var p=document.createElement("div");p.style.cssText="position:absolute;top:-999px;width:100px;height:100px;overflow-y:scroll;color-scheme:dark";document.body.appendChild(p);var s=p.offsetWidth-p.clientWidth;p.remove();var r=document.documentElement;r.style.setProperty("--sbw",s+"px");r.style.setProperty("--vw",(r.clientWidth-s)/100+"px")})()`;

/** Server-rendered: place it before <HomeStage />. */
export function ScrollbarMetrics() {
  return <script dangerouslySetInnerHTML={{ __html: MEASURE }} />;
}
