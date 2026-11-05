import {
  lay,
  opposite,
  product,
  range,
  rep,
  type Ctx,
  type Generator,
} from "./gardenRounds.ts";

/**
 * Kapitel 1–3: Reihenfolge-Level ohne Schleifen haben eine feste Welt. Nur die beiden
 * Level, in denen es gerade um den Wechsel der Welt geht (derselbe Plan, anderer Start
 * und andere Wegstücke), erzeugen je Weltschlüssel eine neue Welt samt Musterlösung.
 */
const T = (ctx: Ctx) => ctx.pick(["L", "R"]);

/** Ein Plan, neuer Start: gerade Stücke wechseln ihre Länge, die Form bleibt. */
const andererStart: Generator = (c) => {
  const [a, b] = c.sweep(product(range(1, 4), range(1, 4)));
  return lay(rep("F", a) + "L" + rep("F", b));
};

/** Ein Plan, mehrere Welten: Länge und Reihenfolge der Wegstücke wechseln. */
const einPlanDreiWelten: Generator = (c) => {
  const first = T(c);
  return lay(
    rep("F", c.int(1, 3)) +
      first +
      rep("F", c.int(1, 3)) +
      opposite(first) +
      rep("F", c.int(0, 2)),
  );
};

export const sequenceGenerators: Record<string, Generator> = {
  "anderer-start": andererStart,
  "ein-plan-drei-welten": einPlanDreiWelten,
};
