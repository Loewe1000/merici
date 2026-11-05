// Bildauswahl: öffnet den ImagePicker der Bild-Werkstatt (Ablage, Hochladen, KI-Bild).
import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { ImagePicker } from "../ai";
import { Btn } from "./fields";

export function PickImage({ onPick }: { onPick: (src: string, alt: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="wv-add"><Btn onClick={() => setOpen(true)}><ImageIcon size={15} aria-hidden="true" /> Bild wählen</Btn></div>
      {open && <ImagePicker onPick={(src, alt) => { setOpen(false); onPick(src, alt); }} onClose={() => setOpen(false)} />}
    </>
  );
}
