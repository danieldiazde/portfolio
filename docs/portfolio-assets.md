# Portfolio content and visual sources

Updated September 2026. English and Spanish portfolio copy use CV (13), the
project repositories, and Daniel's confirmation that he built the entire
current RoBorregos implementation. Fledge and RoBorregos remain in progress.

## Resume

`public/resumes/daniel-diaz-de-leon.pdf` is the supplied
`CV_DanielDiazdeLeonMorales (13).pdf`, unchanged. Both locales link to this
English PDF directly. The previous environment-based Drive link is unused.

## Project images

All paths below are relative to `public/images/projects/`.

| Asset                                                               | Source                                                                                                                                                                                                                |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `irongrad-xor.png`                                                  | Current `examples/xor.cpp` training-loop excerpt and actual output from the CMake-built `xor_demo`.                                                                                                                   |
| `archer-forecasts.png`                                              | Archer `reports/forecasts_vs_realized.png`, copied without changing the plot.                                                                                                                                         |
| `archer-vix-spread.png`                                             | Archer `reports/vix_variance_spread.png`, copied without changing the plot.                                                                                                                                           |
| `roborregos-architecture.png`                                       | PNG export of `RoborregosCandidates/docs/architecture.drawio.svg`.                                                                                                                                                    |
| `fledge-dashboard.png`, `fledge-mission.png`, `fledge-progress.png` | Actual iOS simulator captures, using a sample profile and sample completed missions.                                                                                                                                  |
| `teccoach-preview.png`, `teccoach-entering.png`                     | Dashboard and calendar captured from `https://teccoach.vercel.app/dashboard?demo=1`.                                                                                                                                  |
| `stelle-fit.png`, `stelle-tracker.png`                              | Actual Stelle frontend in an isolated local checkout, with browser-intercepted sample API responses. The fit score and fictional companies are demonstration data, not real applications or model evaluation results. |
| SAP architecture/dashboard and Pong gameplay images                 | Retained existing project assets.                                                                                                                                                                                     |

Images render at their natural aspect ratios in the project drawers. Portrait
screens use equal columns on desktop and stack on mobile. Each opens
the original file in a new tab for inspecting small code, chart, or diagram text.

## Fledge reproduction

The isolated branch
[`portfolio/native-screenshots`](https://github.com/danieldiazde/fledge/tree/portfolio/native-screenshots)
contains the screenshot workflow and capture-only view routing. Fledge's main
branch is unchanged. The workflow uses a macOS 26 runner with Xcode 26.2,
builds the actual app for iOS Simulator without signing, and captures its
DashboardView, MissionDetailView, and SkyView with `simctl io screenshot`.
No native screens were recreated in HTML or generated as illustrations.

## Claims and publication checks

- Irongrad's 3.76x matmul result is specific to the documented 1024x1024 run;
  it is not a general speed guarantee. The old Python bindings and cache-blocking
  speedup claims were removed.
- Archer's 25.7% result is mean QLIKE loss reduction versus the naive baseline
  over 3,129 out-of-sample forecasts. It does not describe investment returns.
- Banco Plata figures and dates come from the supplied CV. No internal employer
  screenshots or data are published.
- Verify actual public HTML after deployment, not only the GitHub deployment
  status: the previous production domain served older content despite a
  successful deployment record pointing at the checkout's commit.

## Production design baseline

On September 16, 2026, the public `/en` page still displayed the Writing
section and original project cards from `70e5dc0`, despite a newer successful
GitHub deployment record for `c4cfeeb`. Restored the original project carousel,
visuals, Writing showcase, bilingual articles, article routes, and sitemap.
The homepage uses Experience, Projects, and Writing; the later Honors &
Activities section is not rendered. CV updates and project screenshots are
applied to this production design. Original timeline activities are retained,
with CV dates and spelling corrections where applicable.
