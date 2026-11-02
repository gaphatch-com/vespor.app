import { Container, Eyebrow, Section } from "./ui"
import { Reveal, Stagger, StaggerItem, TiltCard } from "./motion"
import { OfflineMock, ScreenCrop } from "./showcase"

/** Original feature coverage, carried into the new editorial design. */
export function SemesterEssentials() {
  return (
    <>
      <Section>
        <Container>
          <Reveal>
            <div className="mb-10 flex flex-col justify-between gap-4 border-b border-m-line pb-7 sm:flex-row sm:items-end">
              <div>
                <Eyebrow>The rest of your day, accounted for.</Eyebrow>
                <h2 className="mt-3 text-4xl sm:text-5xl">
                  Tasks, marks and more.
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-m-ink-muted">
                Tasks, marks and offline access. Everything you need to keep the
                semester moving.
              </p>
            </div>
          </Reveal>
          <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <StaggerItem>
              <TiltCard className="h-full">
                <article className="h-full overflow-hidden rounded-xl border border-m-line bg-m-surface p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-m-ink-muted">
                    01 / Deadlines
                  </p>
                  <h3 className="mt-6 text-3xl">
                    Due today.
                    <br />
                    Already in view.
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-m-ink-muted">
                    Overdue first, then today, then what&rsquo;s next. Every
                    task stays connected to its subject.
                  </p>
                  <ScreenCrop
                    screen="tasks"
                    finish="blue"
                    className="mt-7 aspect-[5/4]"
                  />
                </article>
              </TiltCard>
            </StaggerItem>
            <StaggerItem>
              <TiltCard className="h-full">
                <article className="h-full rounded-xl border border-m-line bg-m-butter/30 p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-m-ink-muted">
                    02 / Marks &amp; CGPA
                  </p>
                  <h3 className="mt-6 text-3xl">
                    All the marks.
                    <br />
                    The bigger picture.
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-m-ink-muted">
                    Log quizzes and mid-sems. Add published grades on your
                    college&rsquo;s grading scale.
                  </p>
                  <div className="mt-8 flex h-24 items-end gap-3" aria-hidden>
                    {[45, 65, 55, 80, 72, 95].map((height, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-t-sm bg-m-mint/80"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                  <p className="mt-3 font-mono text-[9px] uppercase tracking-wider text-m-ink-muted">
                    Illustrative semester marks
                  </p>
                </article>
              </TiltCard>
            </StaggerItem>
            <StaggerItem>
              <TiltCard className="h-full">
                <article className="h-full rounded-xl border border-m-line bg-m-surface p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-m-ink-muted">
                    03 / Offline first
                  </p>
                  <h3 className="mt-6 text-3xl">
                    No signal.
                    <br />
                    Still sorted.
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-m-ink-muted">
                    Mark attendance and tick off tasks in the basement lab.
                    Everything syncs when you reconnect.
                  </p>
                  <div className="mt-8">
                    <OfflineMock />
                  </div>
                </article>
              </TiltCard>
            </StaggerItem>
          </Stagger>
        </Container>
      </Section>
    </>
  )
}
