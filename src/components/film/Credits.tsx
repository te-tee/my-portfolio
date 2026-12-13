"use client";

/**
 * Scene 6 · End credits. Skills as a credits roll: role on the left, names on the right, and
 * where a skill was used, the episode numbers it appears in (they link to the episode).
 */
import { motion } from "motion/react";
import { useLang } from "@/lib/i18n";
import { useContent } from "@/content/useContent";
import { season } from "@/content/film";
import { CutLink } from "@/components/system/Curtain";
import { Heading } from "./Reveal";

const ep = (slug: string) =>
  season.indexOf(slug as (typeof season)[number]) + 1;

function Row({ role, children }: { role: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ y: 30, filter: "blur(10px)" }}
      whileInView={{ y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-12% 0px" }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      className="border-t border-line-2 pt-5"
    >
      <h3 className="slate text-accent">{role}</h3>
      <div className="mt-6">{children}</div>
    </motion.div>
  );
}

export default function Credits() {
  const { t } = useLang();
  const { skillGroups, languages, projects } = useContent();
  const titleOf = (slug: string) =>
    projects.find((p) => p.slug === slug)?.title ?? slug;

  return (
    <section
      id="skills"
      aria-labelledby="skills-h"
      className="relative border-t border-line py-[clamp(6rem,16vh,12rem)]"
    >
      <div className="mx-auto max-w-[1600px] px-[5vw]">
        <div className="pb-6">
          <p className="slate text-faint">{t("Toolkit", "Werkzeuge")}</p>
          <Heading
            id="skills-h"
            className="display mt-3 text-[clamp(2.8rem,7vw,7.5rem)]"
            text={t("Skills", "Skills")}
          />
          <p className="mt-6 max-w-[44ch] text-muted">
            {t(
              "Each skill links to the projects where I used it.",
              "Jede Fähigkeit verlinkt die Projekte, in denen ich sie eingesetzt habe.",
            )}
          </p>
        </div>

        <div className="mt-8 grid gap-x-12 gap-y-14 md:grid-cols-3">
          {skillGroups.map((g) => (
            <Row key={g.name} role={g.label}>
              <ul className="space-y-3">
                {g.skills.map((s, k) => (
                  <motion.li
                    key={s.name}
                    initial={{ x: -18, filter: "blur(6px)" }}
                    whileInView={{ x: 0, filter: "blur(0px)" }}
                    viewport={{ once: true, margin: "-8% 0px" }}
                    transition={{
                      duration: 0.8,
                      delay: k * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="text-[clamp(1.05rem,1.35vw,1.3rem)] leading-snug text-paper"
                  >
                    <span>{s.label}</span>
                    {!!s.projects?.length && (
                      <span className="mt-0.5 flex flex-wrap gap-x-3">
                        {[...(s.projects ?? [])]
                          .sort((a, b) => ep(a) - ep(b))
                          .map((slug) => (
                            <CutLink
                              key={slug}
                              href={`/work/${slug}`}
                              className="slate inline-flex min-h-6 items-center !text-[11px] text-faint transition-colors hover:text-accent"
                            >
                              <span className="sr-only">{s.label}: </span>
                              {titleOf(slug)}
                            </CutLink>
                          ))}
                      </span>
                    )}
                  </motion.li>
                ))}
              </ul>
            </Row>
          ))}
        </div>

        <div className="mt-16 grid gap-x-12 gap-y-14 md:grid-cols-3">
          <Row role={t("Languages", "Sprachen")}>
            <ul className="space-y-2">
              {languages.map((l) => (
                <li
                  key={l.name}
                  className="flex items-baseline gap-3 text-[clamp(1.1rem,1.7vw,1.45rem)] text-paper"
                >
                  {l.name}{" "}
                  <span className="slate !text-[11px] text-faint">
                    {l.level}
                  </span>
                </li>
              ))}
            </ul>
          </Row>

          <Row role={t("Lived in", "Gelebt in")}>
            <p className="text-[clamp(1.1rem,1.7vw,1.45rem)] leading-snug text-paper">
              {t(
                "Myanmar · Singapore · Hildesheim, Germany",
                "Myanmar · Singapur · Hildesheim, Deutschland",
              )}
            </p>
          </Row>
        </div>
      </div>
    </section>
  );
}
