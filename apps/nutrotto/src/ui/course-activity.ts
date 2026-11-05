// Kurse als Aktivität der Oberfläche (packages/kern/src/ui/activities.ts)
import { registerActivityUi } from "@schule/kern/src/ui/activity-registry";

const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

registerActivityUi({
  id: "kurse",
  praiseHead: (r) => {
    if (r.kind !== "kapitel") return null;
    const titles = r.titles ?? [];
    return titles.length === 1 ? `Kapitel „${titles[0]}“ geschafft` : `${pl(r.count ?? titles.length, "Kapitel", "Kapitel")} geschafft`;
  },
});
